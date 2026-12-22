import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { HeroSection } from './components/HeroSection';
import { EditorialShowcase } from './components/EditorialShowcase';
import { Sidebar } from './components/Sidebar';
import { HealthOverview } from './components/HealthOverview';
import { MedicalRecords } from './components/MedicalRecords';
import { HealthJournal } from './components/HealthJournal';
import { CarePlan } from './components/CarePlan';
import { EmergencySupport } from './components/EmergencySupport';
import { Appointments } from './components/Appointments';
import { CaregiverSync } from './components/CaregiverSync';
import { AvatarCompanion } from './components/AvatarCompanion';
import { PatientProfileModal } from './components/PatientProfileModal';
import { LoginModal } from './components/LoginModal';
import { AccountModal } from './components/AccountModal';
import { SosAlertBanner } from './components/SosAlertBanner';
import { AboutSection, HowItWorksSection, ContactSection } from './components/StaticSections';
import {
  INITIAL_PROFILE,
  INITIAL_CAREGIVER_NOTIFICATIONS,
  INITIAL_METRICS,
  INITIAL_RECORDS,
  INITIAL_TASKS,
  INITIAL_APPOINTMENTS,
  INITIAL_JOURNAL,
  NEARBY_FACILITIES
} from './data/initialData';
import {
  MedicalRecord,
  HealthMetric,
  HealthJournalEntry,
  CareTask,
  Appointment,
  Facility,
  PatientProfile,
  CaregiverNotification,
  LinkedPatient,
  LinkedCaregiver
} from './types';
import { HeartPulse, Users, KeyRound, X, CheckCircle2, ArrowRight } from 'lucide-react';
import {
  carebridgeApi,
  clearSessionAuth,
  getSessionRole,
  getSessionToken,
  getSessionUser,
  getWsUrl,
  setSessionAuth,
  AuthResponse,
  DeliveryResult,
  Reminder
} from './services/api';

// Charts library is heavy. Load the trends page only when it is opened.
const HealthTrends = React.lazy(() =>
  import('./components/HealthTrends').then((m) => ({ default: m.HealthTrends }))
);

const STORAGE_KEYS = [
  'carebridge_auth',
  'carebridge_role',
  'carebridge_profile',
  'carebridge_notifications',
  'carebridge_metrics',
  'carebridge_records',
  'carebridge_tasks',
  'carebridge_appointments',
  'carebridge_journal'
];

const ALLOWED_MOODS: HealthJournalEntry['mood'][] = ['Energetic', 'Good', 'Neutral', 'Fatigued', 'Unwell'];
const VALID_RECORD_CATEGORIES: MedicalRecord['category'][] = ['Lab Report', 'Prescription', 'Cardiology', 'Imaging', 'Clinical Summary', 'Vaccination'];
const VALID_RECORD_STATUSES: MedicalRecord['status'][] = ['Reviewed', 'Pending Review', 'Critical Flag', 'Normal'];

function mapApiRecord(r: any): MedicalRecord {
  const rawCat = String(r.recordType || 'Lab Report');
  const category = ((VALID_RECORD_CATEGORIES as string[]).includes(rawCat)
    ? rawCat
    : rawCat.toLowerCase().includes('ecg') || rawCat.toLowerCase().includes('imag')
    ? 'Imaging'
    : 'Lab Report') as MedicalRecord['category'];
  const status = (VALID_RECORD_STATUSES.includes(r.status) ? r.status : 'Reviewed') as MedicalRecord['status'];
  return {
    id: String(r.id),
    title: r.title || 'Clinical Record',
    category,
    doctor: r.provider || 'CareBridge Physician',
    hospital: r.hasFile ? 'Uploaded document' : 'CareBridge Diagnostics',
    date: r.dateLabel || 'Today',
    fileSize: r.fileSizeLabel || '—',
    status,
    summary: r.summary || 'No summary added.',
    aiInsights: [],
    fileName: r.fileName || undefined,
    hasFile: Boolean(r.hasFile),
    mimeType: r.mimeType || undefined,
  };
}

function summarizeDeliveries(deliveries: DeliveryResult[] | undefined): string {
  if (!deliveries || deliveries.length === 0) {
    return 'No caregiver email or phone is saved, so only the dashboard alert was created.';
  }
  const parts = deliveries.slice(0, 3).map((d) => {
    const channel = d.channel === 'email' ? 'Email' : 'SMS';
    const target = d.target || 'caregiver';
    if (d.status === 'sent') return `${channel} sent to ${target}.`;
    if (d.status === 'failed') return `${channel} to ${target} failed (${d.detail}).`;
    return `${channel} skipped: ${d.detail}.`;
  });
  const extra = deliveries.length > 3 ? ` +${deliveries.length - 3} more` : '';
  return `${parts.join(' ')}${extra}`;
}

export function App() {
  const [currentTab, setCurrentTab] = useState<string>('landing');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => Boolean(getSessionToken()));
  const [userRole, setUserRole] = useState<'patient' | 'caregiver'>(() => getSessionRole() || 'patient');
  const [userName, setUserName] = useState<string>(() => getSessionUser()?.fullName || '');
  const [accountEmail, setAccountEmail] = useState<string>(() => getSessionUser()?.email || '');
  const [emailVerified, setEmailVerified] = useState<boolean>(() => getSessionUser()?.emailVerified ?? true);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [loginDefaultRole, setLoginDefaultRole] = useState<'patient' | 'caregiver'>('patient');
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState<string | null>(null);

  const [profile, setProfile] = useState<PatientProfile>(INITIAL_PROFILE);
  const [caregiverNotifications, setCaregiverNotifications] = useState<CaregiverNotification[]>(INITIAL_CAREGIVER_NOTIFICATIONS);
  const [metrics, setMetrics] = useState<HealthMetric[]>(INITIAL_METRICS);
  const [records, setRecords] = useState<MedicalRecord[]>(INITIAL_RECORDS);
  const [tasks, setTasks] = useState<CareTask[]>(INITIAL_TASKS);
  const [appointments, setAppointments] = useState<Appointment[]>(INITIAL_APPOINTMENTS);
  const [journalEntries, setJournalEntries] = useState<HealthJournalEntry[]>(INITIAL_JOURNAL);
  const [facilities] = useState<Facility[]>(NEARBY_FACILITIES);

  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(
    () => getSessionUser()?.patientId ?? null
  );
  const selectedPatientRef = useRef<number | null>(getSessionUser()?.patientId ?? null);
  const [linkedPatients, setLinkedPatients] = useState<LinkedPatient[]>([]);
  const [linkedCaregivers, setLinkedCaregivers] = useState<LinkedCaregiver[]>([]);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [noLinkedPatient, setNoLinkedPatient] = useState<boolean>(false);

  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(
    () => typeof Notification !== 'undefined' && Notification.permission === 'granted'
  );
  const notifiedRef = useRef<Set<string>>(new Set());
  const knownUrgentAlertsRef = useRef<Set<string>>(new Set());
  const alertsInitializedRef = useRef(false);
  const [acknowledgingAlertId, setAcknowledgingAlertId] = useState<string | null>(null);

  const [linkCode, setLinkCode] = useState('');
  const [linkRelation, setLinkRelation] = useState('Family Caregiver');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linking, setLinking] = useState(false);

  const updateSelectedPatient = (id: number | null) => {
    selectedPatientRef.current = id;
    setSelectedPatientId(id);
  };

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const clearLocalState = () => {
    setProfile(INITIAL_PROFILE);
    setCaregiverNotifications([]);
    setMetrics([]);
    setRecords([]);
    setTasks([]);
    setAppointments([]);
    setJournalEntries([]);
    setUserName('');
    setAccountEmail('');
    setEmailVerified(true);
    setBackendError(null);
    setSelectedPatientId(null);
    selectedPatientRef.current = null;
    setLinkedPatients([]);
    setLinkedCaregivers([]);
    setInviteCode(null);
    setNoLinkedPatient(false);
    setReminders([]);
    notifiedRef.current = new Set();
    knownUrgentAlertsRef.current = new Set();
    alertsInitializedRef.current = false;
    setAcknowledgingAlertId(null);
    setResetToken(null);
    setIsAccountModalOpen(false);
    setLinkCode('');
    setLinkError(null);
  };

  const handleLogout = () => {
    clearSessionAuth();
    STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    clearLocalState();
    setIsAuthenticated(false);
    setCurrentTab('landing');
  };

  const syncFromBackend = async (showSpinner = false, patientIdOverride?: number | null) => {
    if (!getSessionToken()) return;
    if (showSpinner) setIsSyncing(true);
    const sessionRole = getSessionRole() || 'patient';
    const pid = patientIdOverride !== undefined ? patientIdOverride : selectedPatientRef.current;
    try {
      const data = await carebridgeApi.getDashboard(sessionRole === 'caregiver' ? pid : null);
      setBackendError(null);

      if (data?.viewerRole === 'patient' || data?.viewerRole === 'caregiver') setUserRole(data.viewerRole);
      if (data?.viewerName) setUserName(data.viewerName);
      if (data?.viewerEmail) setAccountEmail(data.viewerEmail);
      if (typeof data?.emailVerified === 'boolean') setEmailVerified(data.emailVerified);
      if (Array.isArray(data?.linkedPatients)) setLinkedPatients(data.linkedPatients);
      if (Array.isArray(data?.linkedCaregivers)) setLinkedCaregivers(data.linkedCaregivers);
      if (typeof data?.inviteCode === 'string') setInviteCode(data.inviteCode);

      if (!data?.profile) {
        // A caregiver can have no linked patient yet, or a patient was just removed.
        setNoLinkedPatient(true);
        setCaregiverNotifications([]);
        setMetrics([]);
        setRecords([]);
        setTasks([]);
        setAppointments([]);
        setJournalEntries([]);
        setReminders([]);
        alertsInitializedRef.current = false;
        return;
      }

      setNoLinkedPatient(false);
      if (sessionRole === 'caregiver' && data.profile.id && selectedPatientRef.current === null) {
        updateSelectedPatient(data.profile.id);
      }

      setProfile((prev) => ({
        ...prev,
        name: data.profile.name || prev.name,
        age: data.profile.age ?? prev.age,
        bloodGroup: data.profile.bloodGroup || prev.bloodGroup,
        chronicConditions: Array.isArray(data.profile.conditions) ? data.profile.conditions : prev.chronicConditions,
        knownAllergies: Array.isArray(data.profile.allergies) ? data.profile.allergies : prev.knownAllergies,
        medications: Array.isArray(data.profile.medications) ? data.profile.medications : prev.medications,
        adherenceScore: data.profile.adherenceScore ?? prev.adherenceScore,
        emergencyCaregiverName: data.profile.caregiverName || prev.emergencyCaregiverName,
        emergencyCaregiverRelation: data.profile.caregiverRelation || prev.emergencyCaregiverRelation,
        emergencyCaregiverPhone: data.profile.caregiverPhone || prev.emergencyCaregiverPhone
      }));

      if (Array.isArray(data?.tasks)) {
        const typeMap: Record<string, CareTask['type']> = {
          medication: 'Medication',
          measurement: 'Measurement',
          exercise: 'Exercise',
          lifestyle: 'Exercise',
          appointment: 'Appointment',
          diet: 'Diet'
        };
        setTasks(
          data.tasks.map((t: any) => {
            const cat = String(t.category || 'medication').toLowerCase();
            return {
              id: String(t.id),
              title: t.title || 'Care Protocol',
              type: typeMap[cat] || 'Medication',
              time: t.timeSlot || '08:00 AM',
              frequency: 'Daily',
              dosageOrDetail: t.fdaSummary || 'Follow the prescribed schedule.',
              completed: Boolean(t.completed),
              priority: cat === 'medication' ? 'high' : 'medium',
              openFdaVerified: Boolean(t.openFdaVerified)
            };
          })
        );
      }

      if (Array.isArray(data?.metrics)) {
        setMetrics(
          data.metrics.map((m: any) => ({
            date: m.date,
            systolic: m.systolic ?? 0,
            diastolic: m.diastolic ?? 0,
            heartRate: m.heartRate ?? 0,
            glucose: m.glucose ?? 0,
            weight: m.weight ?? 0,
            sleepHours: m.sleepHours ?? 0
          }))
        );
      }

      if (Array.isArray(data?.journal)) {
        setJournalEntries(
          data.journal.map((j: any) => {
            const parts = String(j.bp || '120/80').split('/');
            const dt = j.createdAt ? new Date(j.createdAt) : new Date();
            const mood = ALLOWED_MOODS.includes(j.mood) ? j.mood : 'Good';
            const severity = Math.min(5, Math.max(1, Number(j.severity) || 1)) as HealthJournalEntry['severity'];
            return {
              id: String(j.id),
              date: dt.toISOString().split('T')[0],
              time: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              mood,
              severity,
              waterIntakeLiters: Number(j.waterIntakeLiters) || 0,
              symptoms: Array.isArray(j.symptoms) ? j.symptoms : [],
              notes: j.notes || '',
              systolicBP: parseInt(parts[0], 10) || 0,
              diastolicBP: parseInt(parts[1], 10) || 0,
              heartRate: j.heartRate || 0
            };
          })
        );
      }

      if (Array.isArray(data?.records)) {
        setRecords(data.records.map(mapApiRecord));
      }

      if (Array.isArray(data?.appointments)) {
        setAppointments(
          data.appointments.map((a: any) => {
            const dt = a.scheduledAt ? new Date(a.scheduledAt) : null;
            const isClinic = a.mode === 'In-Clinic' || a.mode === 'In-Person';
            const status: Appointment['status'] =
              a.status === 'Cancelled'
                ? 'Cancelled'
                : a.status === 'Completed'
                ? 'Completed'
                : a.status === 'Upcoming'
                ? 'Upcoming'
                : 'Confirmed';
            return {
              id: String(a.id),
              doctorName: a.doctorName || 'Doctor',
              specialty: a.specialty || 'General',
              clinic: isClinic ? a.clinic || 'CareBridge Clinic' : 'Video Consultation',
              date: dt ? dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : a.dateLabel || 'TBD',
              time: dt ? dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : a.timeLabel || 'TBD',
              type: isClinic ? 'In-Person' : 'Video Consultation',
              status,
              locationNotes:
                status === 'Cancelled'
                  ? 'This appointment was cancelled. Book a new slot if you still need it.'
                  : isClinic
                  ? `Clinic visit at ${a.clinic || 'CareBridge Clinic'}. Please arrive 10 minutes early.`
                  : 'Secure Jitsi video room. Join opens in a new tab and works on phone or computer.',
              scheduledAt: a.scheduledAt || undefined,
              meetingLink: a.meetingLink || undefined
            };
          })
        );
      }

      if (Array.isArray(data?.alerts)) {
        const mappedAlerts: CaregiverNotification[] = data.alerts.map((a: any) => ({
          id: String(a.id),
          title: a.title || 'Care Update',
          message: a.message || '',
          time: a.createdAt
            ? new Date(a.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
            : 'Just now',
          type: a.severity === 'urgent' ? 'alert' : a.severity === 'success' ? 'streak' : 'vital',
          read: Boolean(a.isRead),
          severity: ['info', 'success', 'warning', 'urgent'].includes(a.severity) ? a.severity : 'info',
          createdAt: a.createdAt || undefined
        }));
        setCaregiverNotifications(mappedAlerts);

        // Caregiver gets a browser notification for every new urgent SOS alert.
        const viewerRole = data.viewerRole || sessionRole;
        if (viewerRole === 'caregiver') {
          const urgentUnread = mappedAlerts.filter((a) => a.severity === 'urgent' && !a.read);
          if (!alertsInitializedRef.current) {
            alertsInitializedRef.current = true;
            urgentUnread.forEach((a) => knownUrgentAlertsRef.current.add(a.id));
          } else {
            urgentUnread.forEach((a) => {
              if (knownUrgentAlertsRef.current.has(a.id)) return;
              knownUrgentAlertsRef.current.add(a.id);
              if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                try {
                  new Notification(`Emergency SOS: ${data.profile?.name || 'Patient'}`, {
                    body: a.message,
                    tag: `carebridge-sos-${a.id}`,
                    requireInteraction: true
                  });
                } catch {
                  // Browser notification is best effort.
                }
              }
            });
          }
        }
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (/invalid or expired|user not found|invalid token|invalid email/i.test(msg)) {
        handleLogout();
        return;
      }
      if (sessionRole === 'caregiver' && /no patient linked|not linked/i.test(msg)) {
        setNoLinkedPatient(true);
        return;
      }
      setBackendError(msg || 'Cannot reach the CareBridge server.');
    } finally {
      if (showSpinner) setTimeout(() => setIsSyncing(false), 400);
    }
  };

  const fetchReminders = async () => {
    if (!getSessionToken()) return;
    try {
      const res = await carebridgeApi.getReminders();
      const list = Array.isArray(res.reminders) ? res.reminders : [];
      setReminders(list);

      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        const todayKey = new Date().toISOString().slice(0, 10);
        list.forEach((rem) => {
          if (rem.status === 'upcoming') return;
          const key = `${rem.id}-${rem.status}-${todayKey}`;
          if (!notifiedRef.current.has(key)) {
            notifiedRef.current.add(key);
            try {
              new Notification(rem.status === 'overdue' ? 'CareBridge: reminder overdue' : 'CareBridge reminder', {
                body: rem.message,
                tag: key
              });
            } catch {
              // Browser notification is best effort.
            }
          }
        });
      }
    } catch {
      // No linked patient or backend offline. The banner handles backend errors.
    }
  };

  // Deep links from verification and password reset emails.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const verifyToken = params.get('verify_token');
    const reset = params.get('reset_token');

    if (verifyToken) {
      window.history.replaceState({}, '', window.location.pathname);
      carebridgeApi
        .verifyEmail(verifyToken)
        .then((res) => {
          setSessionAuth(res.access_token, res.role, res.full_name, res.patient_id, {
            email: res.email,
            emailVerified: true
          });
          updateSelectedPatient(res.patient_id ?? null);
          setUserRole(res.role);
          setUserName(res.full_name);
          setAccountEmail(res.email);
          setEmailVerified(true);
          setIsAuthenticated(true);
          setCurrentTab(res.role === 'caregiver' ? 'caregiver' : 'overview');
          setNotice('Email verified. Welcome to CareBridge AI.');
        })
        .catch(() => {
          setLoginDefaultRole('patient');
          setIsLoginModalOpen(true);
        });
    } else if (reset) {
      window.history.replaceState({}, '', window.location.pathname);
      setResetToken(reset);
      setLoginDefaultRole('patient');
      setIsLoginModalOpen(true);
    }
  }, []);

  // Sync and poll while logged in. WebSocket handles instant updates; polling is a backup.
  useEffect(() => {
    if (!isAuthenticated || !getSessionToken()) return;
    syncFromBackend();
    fetchReminders();
    const syncTimer = setInterval(() => syncFromBackend(false), 15000);
    const reminderTimer = setInterval(() => fetchReminders(), 60000);
    return () => {
      clearInterval(syncTimer);
      clearInterval(reminderTimer);
    };
  }, [isAuthenticated]);

  // Live updates over WebSocket for both patient and caregiver tabs.
  useEffect(() => {
    if (!isAuthenticated) return;
    const token = getSessionToken();
    if (!token) return;

    let stopped = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: number | undefined;
    let pingTimer: number | undefined;

    const connect = () => {
      if (stopped) return;
      try {
        socket = new WebSocket(getWsUrl(token));
      } catch {
        reconnectTimer = window.setTimeout(connect, 4000);
        return;
      }
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data?.type === 'dashboard_updated') {
            syncFromBackend(false);
            fetchReminders();
          }
        } catch {
          // Ignore malformed messages.
        }
      };
      socket.onclose = () => {
        if (!stopped) reconnectTimer = window.setTimeout(connect, 3000);
      };
      socket.onerror = () => {
        try {
          socket?.close();
        } catch {
          // Ignore close errors.
        }
      };
      pingTimer = window.setInterval(() => {
        if (socket?.readyState === WebSocket.OPEN) socket.send('ping');
      }, 25000);
    };

    connect();
    return () => {
      stopped = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pingTimer) clearInterval(pingTimer);
      try {
        socket?.close();
      } catch {
        // Ignore close errors.
      }
    };
  }, [isAuthenticated]);

  // Handlers
  const handleToggleTask = (taskId: string) => {
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)));
    if (getSessionToken() && !Number.isNaN(Number(taskId))) {
      carebridgeApi
        .toggleTask(Number(taskId))
        .then((res) => {
          setProfile((p) => ({ ...p, adherenceScore: res.adherenceScore }));
          fetchReminders();
        })
        .catch(() => {
          setBackendError('Could not save this change. Syncing again...');
          syncFromBackend();
        });
    }
  };

  const handleAddTask = async (newTask: CareTask) => {
    const category = newTask.type.toLowerCase();
    if (!getSessionToken()) return;
    try {
      const res = await carebridgeApi.addTask(newTask.title, category, newTask.time);
      setTasks((prev) => [{ ...newTask, id: String(res.id) }, ...prev]);
      setBackendError(null);
      syncFromBackend();
      fetchReminders();
    } catch (err: any) {
      setBackendError(err?.message || 'Could not add the task.');
    }
  };

  const handleUploadRecord = async (
    file: File,
    meta: { title: string; category: MedicalRecord['category']; provider: string; date: string }
  ): Promise<MedicalRecord> => {
    const res = await carebridgeApi.uploadRecord(file, {
      title: meta.title,
      record_type: meta.category,
      provider: meta.provider || 'Patient Upload',
      date_label: meta.date || 'Today',
    });
    const rec = mapApiRecord(res);
    setRecords((prev) => [rec, ...prev.filter((r) => r.id !== rec.id)]);
    setBackendError(null);
    return rec;
  };

  const handleDeleteRecord = async (recordId: string): Promise<void> => {
    await carebridgeApi.deleteRecord(recordId);
    setRecords((prev) => prev.filter((r) => r.id !== recordId));
  };

  const handleLoadRecordFile = (record: MedicalRecord): Promise<Blob> => {
    return carebridgeApi.fetchRecordFile(record.id);
  };

  const handleOpenRecordFile = async (record: MedicalRecord, download = false): Promise<void> => {
    const blob = await carebridgeApi.fetchRecordFile(record.id);
    const url = URL.createObjectURL(blob);
    if (download) {
      const link = document.createElement('a');
      link.href = url;
      link.download = record.fileName || `${record.title}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  const handleAddJournalEntry = async (newEntry: HealthJournalEntry) => {
    if (!getSessionToken()) return;
    const bpStr = `${newEntry.systolicBP}/${newEntry.diastolicBP}`;
    try {
      await carebridgeApi.addJournal({
        mood: newEntry.mood,
        symptoms: newEntry.symptoms,
        severity: newEntry.severity,
        bp: bpStr,
        heart_rate: newEntry.heartRate || 72,
        water_intake_liters: newEntry.waterIntakeLiters,
        notes: newEntry.notes
      });
      setJournalEntries((prev) => [newEntry, ...prev]);
      setBackendError(null);
      syncFromBackend();
    } catch (err: any) {
      setBackendError(err?.message || 'Could not save the journal entry.');
    }
  };

  const handleSaveProfile = async (updated: PatientProfile): Promise<void> => {
    if (getSessionToken()) {
      await carebridgeApi.updateProfile({
        name: updated.name,
        age: updated.age,
        blood_group: updated.bloodGroup,
        conditions: updated.chronicConditions,
        allergies: updated.knownAllergies,
        medications: updated.medications,
        caregiver_name: updated.emergencyCaregiverName,
        caregiver_phone: updated.emergencyCaregiverPhone
      });
    }
    setProfile(updated);
    setBackendError(null);
    await syncFromBackend();
  };

  const handleTriggerCaregiverSync = async (): Promise<{ ok: boolean; deliveryNote?: string }> => {
    if (!getSessionToken()) return { ok: false };
    try {
      const res = await carebridgeApi.caregiverSync();
      await syncFromBackend();
      setBackendError(null);
      return { ok: true, deliveryNote: summarizeDeliveries(res.deliveries) };
    } catch (err: any) {
      setBackendError(err?.message || 'Could not send the sync update.');
      return { ok: false };
    }
  };

  const handleSelectPatient = (id: number) => {
    updateSelectedPatient(id);
    setBackendError(null);
    syncFromBackend(false, id);
    fetchReminders();
  };

  const handleLinkPatient = async (code: string, relation: string) => {
    const res = await carebridgeApi.linkPatient(code, relation);
    updateSelectedPatient(res.patientId);
    setNoLinkedPatient(false);
    await syncFromBackend(false, res.patientId);
    fetchReminders();
  };

  const handleUnlinkPatient = async (id: number) => {
    await carebridgeApi.unlinkPatient(id);
    const remaining = linkedPatients.filter((p) => p.id !== id);
    setLinkedPatients(remaining);
    let next: number | null = selectedPatientRef.current;
    if (next === id) {
      next = remaining[0]?.id ?? null;
      updateSelectedPatient(next);
    }
    await syncFromBackend(false, next);
    fetchReminders();
  };

  const handleRotateInviteCode = async (): Promise<string> => {
    const res = await carebridgeApi.rotateInviteCode();
    setInviteCode(res.inviteCode);
    return res.inviteCode;
  };

  const handleNoPatientLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = linkCode.trim().toUpperCase();
    if (code.length < 4) {
      setLinkError('Enter a valid invite code.');
      return;
    }
    setLinking(true);
    setLinkError(null);
    try {
      await handleLinkPatient(code, linkRelation.trim() || 'Caregiver');
      setLinkCode('');
    } catch (err: any) {
      setLinkError(err?.message || 'Could not link this patient.');
    } finally {
      setLinking(false);
    }
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    if (!getSessionToken()) return;
    setAcknowledgingAlertId(alertId);
    try {
      await carebridgeApi.markAlertRead(Number(alertId));
      setCaregiverNotifications((prev) => prev.map((n) => (n.id === alertId ? { ...n, read: true } : n)));
      setBackendError(null);
      await syncFromBackend(false);
    } catch (err: any) {
      setBackendError(err?.message || 'Could not acknowledge this alert.');
    } finally {
      setAcknowledgingAlertId(null);
    }
  };

  const handleLoginSuccess = (selectedRole: 'patient' | 'caregiver') => {
    const sessionUser = getSessionUser();
    knownUrgentAlertsRef.current = new Set();
    alertsInitializedRef.current = false;
    setIsAuthenticated(true);
    setUserRole(getSessionRole() || selectedRole);
    setUserName(sessionUser?.fullName || '');
    setAccountEmail(sessionUser?.email || '');
    setEmailVerified(sessionUser?.emailVerified ?? true);
    updateSelectedPatient(sessionUser?.patientId ?? null);
    setIsLoginModalOpen(false);
    setResetToken(null);
    setNotice(null);
    setCurrentTab((getSessionRole() || selectedRole) === 'caregiver' ? 'caregiver' : 'overview');
  };

  const handleAccountUpdated = (res: AuthResponse & { message?: string; verification_link?: string | null }) => {
    setSessionAuth(res.access_token, res.role, res.full_name, res.patient_id ?? null, {
      email: res.email,
      emailVerified: res.email_verified ?? true
    });
    setUserName(res.full_name);
    setAccountEmail(res.email);
    setEmailVerified(res.email_verified ?? true);
    if (res.patient_id) updateSelectedPatient(res.patient_id);
    syncFromBackend(false, res.patient_id ?? selectedPatientRef.current);
    fetchReminders();
  };

  const handleAccountDeleted = () => {
    handleLogout();
  };

  const handleEnableNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const permission = await Notification.requestPermission();
      setNotificationsEnabled(permission === 'granted');
      if (permission === 'granted') {
        await fetchReminders();
      }
    } catch {
      setNotificationsEnabled(false);
    }
  };

  const handleExploreDemo = () => {
    if (isAuthenticated) {
      setCurrentTab(userRole === 'caregiver' ? 'caregiver' : 'overview');
    } else {
      setLoginDefaultRole('patient');
      setIsLoginModalOpen(true);
    }
  };

  const protectedTabs = ['overview', 'records', 'journal', 'trends', 'care-plan', 'caregiver', 'appointments', 'emergency'];
  const patientOnlyTabs = ['journal', 'emergency'];

  // Caregivers never see patient-only screens (journal or SOS).
  useEffect(() => {
    if (isAuthenticated && userRole === 'caregiver' && patientOnlyTabs.includes(currentTab)) {
      setCurrentTab('caregiver');
    }
  }, [isAuthenticated, userRole, currentTab]);

  const handleNavigate = (tab: string) => {
    if (!isAuthenticated && protectedTabs.includes(tab)) {
      setLoginDefaultRole('patient');
      setIsLoginModalOpen(true);
      return;
    }
    if (isAuthenticated && userRole === 'caregiver' && patientOnlyTabs.includes(tab)) {
      setCurrentTab('caregiver');
      return;
    }
    setCurrentTab(tab);
  };

  // Switching role needs the right account, so we sign out and open login for that role.
  const handleSwitchRole = () => {
    const nextRole = userRole === 'patient' ? 'caregiver' : 'patient';
    clearSessionAuth();
    STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    clearLocalState();
    setIsAuthenticated(false);
    setLoginDefaultRole(nextRole);
    setIsLoginModalOpen(true);
    setCurrentTab('landing');
  };

  const isDashboardView = protectedTabs.includes(currentTab);
  const activeMedNames = tasks.filter((t) => t.type === 'Medication').map((t) => t.title);
  const latestMetric = metrics[metrics.length - 1];
  const notificationsSupported = typeof Notification !== 'undefined';
  const activeSosAlert =
    userRole === 'caregiver'
      ? caregiverNotifications.find((n) => n.severity === 'urgent' && !n.read) || null
      : null;

  return (
    <div className="min-h-screen bg-white text-[#343B38] flex flex-col font-sans selection:bg-[#8BC43F]/20">

      <Header
        currentTab={currentTab}
        onNavigate={handleNavigate}
        onOpenLogin={() => {
          setLoginDefaultRole('patient');
          setIsLoginModalOpen(true);
        }}
        onExploreDemo={handleExploreDemo}
        isAuthenticated={isAuthenticated}
        userRole={userRole}
        userName={userName}
        onSwitchRole={handleSwitchRole}
        onLogout={handleLogout}
        onManualSync={() => {
          syncFromBackend(true);
          fetchReminders();
        }}
        isSyncing={isSyncing}
        onOpenAccount={() => setIsAccountModalOpen(true)}
        reminders={reminders}
        notificationsEnabled={notificationsEnabled}
        notificationsSupported={notificationsSupported}
        onEnableNotifications={handleEnableNotifications}
      />

      {isAuthenticated && notice && (
        <div className="bg-emerald-50 border-b border-emerald-200 text-emerald-900 text-xs px-4 py-2.5 flex items-center justify-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="ml-2 text-emerald-700 hover:text-emerald-900" aria-label="Dismiss">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {isAuthenticated && backendError && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs px-4 py-2 text-center">
          {backendError}
        </div>
      )}

      {isAuthenticated && userRole === 'caregiver' && !noLinkedPatient && activeSosAlert && (
        <SosAlertBanner
          alert={activeSosAlert}
          patientName={profile.name}
          acknowledging={acknowledgingAlertId === activeSosAlert.id}
          onAcknowledge={handleAcknowledgeAlert}
          notificationsSupported={notificationsSupported}
          notificationsEnabled={notificationsEnabled}
          onEnableNotifications={handleEnableNotifications}
        />
      )}

      <div className="flex-1 flex flex-col">
        {currentTab === 'landing' && (
          <main className="flex-1">
            <HeroSection
              onExplore={handleExploreDemo}
              onLearnMore={() => setCurrentTab('about')}
            />
            <EditorialShowcase onSelectFeature={handleNavigate} />
          </main>
        )}

        {currentTab === 'about' && (
          <main className="flex-1">
            <AboutSection />
            <EditorialShowcase onSelectFeature={handleNavigate} />
          </main>
        )}

        {currentTab === 'how-it-works' && (
          <main className="flex-1">
            <HowItWorksSection onExplore={handleExploreDemo} />
          </main>
        )}

        {currentTab === 'features' && (
          <main className="flex-1">
            <EditorialShowcase onSelectFeature={handleNavigate} />
          </main>
        )}

        {currentTab === 'contact' && (
          <main className="flex-1">
            <ContactSection />
          </main>
        )}

        {isDashboardView && userRole === 'caregiver' && noLinkedPatient && (
          <div className="flex-1 max-w-7xl w-full mx-auto p-6 sm:p-10">
            <div className="max-w-xl mx-auto bg-white rounded-3xl border border-gray-200/80 shadow-xs p-8 space-y-5 animate-fade-in-up">
              <div className="w-12 h-12 rounded-2xl bg-[#8BC43F]/20 text-[#3E754B] flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-bold text-[#17324D]">Link a patient to your account</h1>
                <p className="text-sm text-[#343B38]/75 leading-relaxed">
                  Ask the patient for their invite code. They can find it in Caregiver Sync → Share Your Invite Code.
                  You can link more than one patient.
                </p>
              </div>

              {linkError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {linkError}
                </div>
              )}

              <form onSubmit={handleNoPatientLinkSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                    Patient Invite Code
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={linkCode}
                      onChange={(e) => setLinkCode(e.target.value.toUpperCase())}
                      placeholder="e.g. JOHN2026"
                      className="w-full pl-10 pr-4 py-3 bg-[#F7F9F4] rounded-xl border border-gray-200 text-sm text-[#17324D] font-semibold tracking-wider focus:outline-none focus:border-[#8BC43F]"
                      maxLength={16}
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                    Your Relation
                  </label>
                  <input
                    type="text"
                    value={linkRelation}
                    onChange={(e) => setLinkRelation(e.target.value)}
                    placeholder="e.g. Daughter"
                    className="w-full px-4 py-3 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs text-[#17324D] focus:outline-none focus:border-[#8BC43F]"
                    maxLength={120}
                  />
                </div>
                <button
                  type="submit"
                  disabled={linking}
                  className="w-full py-3.5 rounded-full bg-[#8BC43F] hover:bg-[#7cb435] text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <span>{linking ? 'Linking...' : 'Link Patient'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        )}

        {isDashboardView && !(userRole === 'caregiver' && noLinkedPatient) && (
          <div className="flex-1 flex max-w-7xl w-full mx-auto">
            <Sidebar
              currentTab={currentTab}
              profile={profile}
              userRole={userRole}
              userName={userName}
              onNavigate={(tab) => setCurrentTab(tab)}
              pendingTasksCount={tasks.filter((t) => !t.completed).length}
              criticalRecordsCount={records.filter((r) => r.status === 'Critical Flag').length}
              onOpenProfileModal={() => setIsProfileModalOpen(true)}
              onSwitchRole={handleSwitchRole}
              onLogout={handleLogout}
            />

            <main key={currentTab} className="flex-1 min-w-0 p-6 sm:p-10 bg-[#F7F9F4]/40 min-h-[calc(100vh-5rem)] pb-24 lg:pb-10 animate-fade-in-up">
              {currentTab === 'overview' && (
                <HealthOverview
                  profile={profile}
                  metrics={metrics}
                  tasks={tasks}
                  appointments={appointments}
                  records={records}
                  onToggleTask={handleToggleTask}
                  onNavigate={(tab) => setCurrentTab(tab)}
                  onOpenProfileModal={() => setIsProfileModalOpen(true)}
                  userRole={userRole}
                />
              )}

              {currentTab === 'records' && (
                <MedicalRecords
                  records={records}
                  onUploadRecord={handleUploadRecord}
                  onDeleteRecord={handleDeleteRecord}
                  onOpenRecordFile={handleOpenRecordFile}
                  onLoadRecordFile={handleLoadRecordFile}
                  userRole={userRole}
                />
              )}

              {currentTab === 'journal' && userRole === 'patient' && (
                <HealthJournal
                  entries={journalEntries}
                  onAddEntry={handleAddJournalEntry}
                />
              )}

              {currentTab === 'trends' && (
                <React.Suspense fallback={<div className="p-10 text-sm text-gray-400">Loading health trends...</div>}>
                  <HealthTrends metrics={metrics} />
                </React.Suspense>
              )}

              {currentTab === 'care-plan' && (
                <CarePlan
                  tasks={tasks}
                  appointments={appointments}
                  profile={profile}
                  onToggleTask={handleToggleTask}
                  onAddTask={handleAddTask}
                  onNavigate={(tab) => setCurrentTab(tab)}
                  userRole={userRole}
                />
              )}

              {currentTab === 'caregiver' && (
                <CaregiverSync
                  profile={profile}
                  tasks={tasks}
                  latestMetric={latestMetric}
                  notifications={caregiverNotifications}
                  userRole={userRole}
                  linkedPatients={linkedPatients}
                  selectedPatientId={selectedPatientId}
                  inviteCode={inviteCode}
                  linkedCaregivers={linkedCaregivers}
                  onSelectPatient={handleSelectPatient}
                  onLinkPatient={handleLinkPatient}
                  onUnlinkPatient={handleUnlinkPatient}
                  onRotateInviteCode={handleRotateInviteCode}
                  onTriggerSyncAlert={handleTriggerCaregiverSync}
                />
              )}

              {currentTab === 'appointments' && (
                <Appointments
                  appointments={appointments}
                  onRefresh={() => syncFromBackend(false)}
                  userRole={userRole}
                />
              )}

              {currentTab === 'emergency' && userRole === 'patient' && (
                <EmergencySupport facilities={facilities} profile={profile} />
              )}
            </main>
            <BottomNav
              currentTab={currentTab}
              onSelectTab={(tab) => setCurrentTab(tab)}
              userRole={userRole}
            />
          </div>
        )}
      </div>

      {latestMetric && isAuthenticated && userRole === 'patient' && (
        <AvatarCompanion
          profile={profile}
          activeMeds={activeMedNames}
          recentVitals={{ bp: `${latestMetric.systolic}/${latestMetric.diastolic}`, hr: latestMetric.heartRate }}
          onNavigateToEmergency={() => handleNavigate('emergency')}
        />
      )}

      <footer className="bg-white border-t border-gray-100 py-10 mt-auto">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#343B38]/70 text-center md:text-left">
          <div className="flex items-center justify-center gap-2 font-medium text-[#17324D]">
            <HeartPulse className="w-4 h-4 text-[#8BC43F] shrink-0" />
            <span>CareBridge AI • Personal Healthcare & Caregiver Sync</span>
          </div>
          <div>OpenFDA Verified • Patient & Caregiver Portal</div>
          <div className="flex items-center justify-center flex-wrap gap-4">
            <button onClick={() => handleNavigate('about')} className="hover:text-[#3E754B]">About</button>
            <button onClick={() => handleNavigate('caregiver')} className="hover:text-blue-600 font-semibold">Caregiver Sync</button>
            {(!isAuthenticated || userRole === 'patient') && (
              <button onClick={() => handleNavigate('emergency')} className="hover:text-red-600 font-semibold">Emergency SOS</button>
            )}
            <button onClick={() => handleNavigate('contact')} className="hover:text-[#3E754B]">Contact</button>
          </div>
        </div>
      </footer>

      <LoginModal
        isOpen={isLoginModalOpen}
        initialRole={loginDefaultRole}
        onClose={() => {
          setIsLoginModalOpen(false);
          setResetToken(null);
        }}
        onLoginSuccess={handleLoginSuccess}
        resetToken={resetToken}
        onResetTokenClear={() => setResetToken(null)}
      />

      <PatientProfileModal
        isOpen={isProfileModalOpen}
        currentProfile={profile}
        onClose={() => setIsProfileModalOpen(false)}
        onSaveProfile={handleSaveProfile}
      />

      <AccountModal
        isOpen={isAccountModalOpen}
        fullName={userName}
        email={accountEmail}
        emailVerified={emailVerified}
        role={userRole}
        onClose={() => setIsAccountModalOpen(false)}
        onAccountUpdated={handleAccountUpdated}
        onAccountDeleted={handleAccountDeleted}
      />
    </div>
  );
}

export default App;
