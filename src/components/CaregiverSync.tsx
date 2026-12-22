import React, { useState } from 'react';
import {
  Bell,
  Heart,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Phone,
  Share2,
  TrendingUp,
  Copy,
  RefreshCw,
  UserPlus,
  Unlink,
  KeyRound,
  Check,
  Siren
} from 'lucide-react';
import {
  PatientProfile,
  CareTask,
  HealthMetric,
  CaregiverNotification,
  LinkedPatient,
  LinkedCaregiver
} from '../types';

interface CaregiverSyncProps {
  profile: PatientProfile;
  tasks: CareTask[];
  latestMetric?: HealthMetric;
  notifications: CaregiverNotification[];
  userRole: 'patient' | 'caregiver';
  linkedPatients: LinkedPatient[];
  selectedPatientId: number | null;
  inviteCode: string | null;
  linkedCaregivers: LinkedCaregiver[];
  onSelectPatient: (id: number) => void;
  onLinkPatient: (inviteCode: string, relation: string) => Promise<void>;
  onUnlinkPatient: (id: number) => Promise<void>;
  onRotateInviteCode: () => Promise<string>;
  onTriggerSyncAlert: () => Promise<{ ok: boolean; deliveryNote?: string }>;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

export const CaregiverSync: React.FC<CaregiverSyncProps> = ({
  profile,
  tasks,
  latestMetric,
  notifications,
  userRole,
  linkedPatients,
  selectedPatientId,
  inviteCode,
  linkedCaregivers,
  onSelectPatient,
  onLinkPatient,
  onUnlinkPatient,
  onRotateInviteCode,
  onTriggerSyncAlert
}) => {
  const [alertSent, setAlertSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [deliveryNote, setDeliveryNote] = useState<string | null>(null);

  const [inviteInput, setInviteInput] = useState('');
  const [relationInput, setRelationInput] = useState('Family Caregiver');
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [unlinkConfirmId, setUnlinkConfirmId] = useState<number | null>(null);
  const [unlinkingId, setUnlinkingId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [rotateConfirm, setRotateConfirm] = useState(false);

  const completedTasks = tasks.filter((t) => t.completed).length;
  const totalTasks = tasks.length;
  const adherenceRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const handleSendFamilySync = async () => {
    setSending(true);
    setSendError(null);
    setDeliveryNote(null);
    const result = await onTriggerSyncAlert();
    setSending(false);
    if (result.ok) {
      setAlertSent(true);
      setDeliveryNote(result.deliveryNote || null);
      setTimeout(() => setAlertSent(false), 6000);
    } else {
      setSendError('Could not send the update. Check the backend server.');
    }
  };

  const handleCopyInvite = async () => {
    if (!inviteCode) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteCode);
      } else {
        const temp = document.createElement('textarea');
        temp.value = inviteCode;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleRotate = async () => {
    setRotating(true);
    setLinkError(null);
    try {
      await onRotateInviteCode();
      setRotateConfirm(false);
    } catch (err: any) {
      setLinkError(err?.message || 'Could not create a new invite code.');
    } finally {
      setRotating(false);
    }
  };

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = inviteInput.trim().toUpperCase();
    if (code.length < 4) {
      setLinkError('Enter a valid invite code.');
      return;
    }
    setLinking(true);
    setLinkError(null);
    try {
      await onLinkPatient(code, relationInput.trim() || 'Caregiver');
      setInviteInput('');
      setRelationInput('Family Caregiver');
    } catch (err: any) {
      setLinkError(err?.message || 'Could not link this patient.');
    } finally {
      setLinking(false);
    }
  };

  const handleUnlink = async (id: number) => {
    setUnlinkingId(id);
    setLinkError(null);
    try {
      await onUnlinkPatient(id);
      setUnlinkConfirmId(null);
    } catch (err: any) {
      setLinkError(err?.message || 'Could not unlink this patient.');
    } finally {
      setUnlinkingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-gray-100 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-3xl font-bold text-[#17324D] tracking-tight">
              {userRole === 'caregiver' ? 'Family Care Hub' : 'Caregiver & Family Sync'}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#3E754B] text-xs font-bold shrink-0">
              {userRole === 'caregiver' ? 'Live Monitor' : 'Shared Tracking'}
            </span>
          </div>
          <p className="text-sm text-[#343B38]/70 mt-1">
            {userRole === 'caregiver'
              ? 'Monitor linked patients, check their updates and manage who you care for.'
              : 'Share updates with your caregivers and manage who can see your health data.'}
          </p>
        </div>

        {userRole === 'patient' && (
          <button
            onClick={handleSendFamilySync}
            disabled={sending}
            className="px-4 py-2.5 rounded-full bg-[#17324D] hover:bg-black text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0 disabled:opacity-60"
          >
            <Share2 className="w-3.5 h-3.5 text-[#8BC43F]" />
            <span>{sending ? 'Sending...' : 'Send Update to Caregivers'}</span>
          </button>
        )}
      </div>

      {userRole === 'patient' && alertSent && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-3 animate-fade-in-up">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p>
              Status update saved to your caregivers' alert stream for <strong>{profile.emergencyCaregiverName}</strong>.
            </p>
            {deliveryNote && <p className="text-[11px] text-emerald-700/90">{deliveryNote}</p>}
          </div>
        </div>
      )}

      {sendError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {sendError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* Left column */}
        <div className="lg:col-span-6 space-y-6">

          {/* Caregiver: linked patients + add patient */}
          {userRole === 'caregiver' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Your Patients
                </span>
                <span className="text-[11px] text-gray-400">{linkedPatients.length} linked</span>
              </div>

              <div className="space-y-2">
                {linkedPatients.map((p) => {
                  const active = p.id === selectedPatientId;
                  return (
                    <div
                      key={p.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                        active ? 'bg-[#F7F9F4] border-[#8BC43F]' : 'bg-white border-gray-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectPatient(p.id)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
                      >
                        <span className="w-9 h-9 rounded-full bg-[#17324D] text-white flex items-center justify-center text-xs font-bold shrink-0">
                          {initials(p.name)}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-bold text-[#17324D] truncate">{p.name}</span>
                          <span className="block text-[11px] text-gray-500 leading-snug">
                            {p.age > 0 ? `${p.age} yrs • ` : ''}Adherence {p.adherenceScore}% • {p.relation}
                          </span>
                        </span>
                      </button>

                      {unlinkConfirmId === p.id ? (
                        <span className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleUnlink(p.id)}
                            disabled={unlinkingId === p.id}
                            className="px-2.5 py-1.5 rounded-full bg-red-600 text-white text-[10px] font-bold disabled:opacity-60"
                          >
                            {unlinkingId === p.id ? '...' : 'Unlink'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setUnlinkConfirmId(null)}
                            className="px-2.5 py-1.5 rounded-full border border-gray-200 text-[10px] font-semibold text-gray-600"
                          >
                            Keep
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setUnlinkConfirmId(p.id)}
                          title="Unlink this patient"
                          className="p-2 rounded-full text-gray-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                        >
                          <Unlink className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleLinkSubmit} className="pt-3 border-t border-gray-100 space-y-3">
                <p className="text-xs font-bold text-[#17324D] flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-[#3E754B]" /> Add another patient
                </p>
                {linkError && <p className="text-xs text-red-600 font-medium">{linkError}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={inviteInput}
                      onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                      placeholder="Patient invite code"
                      className="w-full pl-9 pr-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs text-[#17324D] tracking-wide focus:outline-none focus:border-[#8BC43F]"
                      maxLength={16}
                    />
                  </div>
                  <input
                    type="text"
                    value={relationInput}
                    onChange={(e) => setRelationInput(e.target.value)}
                    placeholder="Relation (e.g. Daughter)"
                    className="w-full px-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs text-[#17324D] focus:outline-none focus:border-[#8BC43F]"
                    maxLength={120}
                  />
                </div>
                <button
                  type="submit"
                  disabled={linking}
                  className="px-4 py-2 rounded-full bg-[#3E754B] hover:bg-[#34623f] text-white text-xs font-semibold disabled:opacity-60"
                >
                  {linking ? 'Linking...' : 'Link Patient'}
                </button>
              </form>
            </div>
          )}

          {/* Patient: invite code sharing */}
          {userRole === 'patient' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Share Your Invite Code
                </span>
                <KeyRound className="w-4 h-4 text-[#8BC43F]" />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 px-4 py-3 rounded-2xl bg-[#F7F9F4] border border-dashed border-[#8BC43F]/60 text-center">
                  <span className="text-2xl font-extrabold tracking-[0.25em] text-[#17324D] select-all">
                    {inviteCode || '—'}
                  </span>
                </div>
                <div className="flex sm:flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    disabled={!inviteCode}
                    className="flex-1 px-4 py-2 rounded-full bg-[#17324D] hover:bg-black text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#8BC43F]" /> : <Copy className="w-3.5 h-3.5 text-[#8BC43F]" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  {rotateConfirm ? (
                    <span className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleRotate}
                        disabled={rotating}
                        className="flex-1 px-3 py-2 rounded-full bg-amber-500 text-white text-[11px] font-bold disabled:opacity-60"
                      >
                        {rotating ? '...' : 'Confirm new code'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRotateConfirm(false)}
                        className="px-3 py-2 rounded-full border border-gray-200 text-[11px] font-semibold text-gray-600"
                      >
                        No
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRotateConfirm(true)}
                      className="flex-1 px-4 py-2 rounded-full border border-gray-200 hover:bg-[#F7F9F4] text-[#17324D] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#3E754B]" />
                      <span>New code</span>
                    </button>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-[#343B38]/70 leading-relaxed">
                Share this code only with people you trust. A caregiver enters it at sign up or in Caregiver Sync to join your care team.
                A new code stops old links from being reused.
              </p>

              {linkedCaregivers.length > 0 && (
                <div className="pt-2 border-t border-gray-100 space-y-2">
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                    Linked Caregivers ({linkedCaregivers.length})
                  </p>
                  {linkedCaregivers.map((c) => (
                    <div key={c.id} className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#17324D]">{c.name}</span>
                      <span className="text-[11px] text-gray-500 truncate ml-2">{c.email}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Caregiver identity card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-xs space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                {userRole === 'caregiver' ? "Patient's Emergency Contact" : 'Primary Designated Caregiver'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-[11px] font-semibold text-[#3E754B]">
                <span className="w-2 h-2 rounded-full bg-[#8BC43F] animate-pulse" />
                Live Sync Active
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#3E754B] text-white flex items-center justify-center font-bold text-lg">
                {initials(profile.emergencyCaregiverName)}
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#17324D]">{profile.emergencyCaregiverName}</h3>
                <p className="text-xs text-gray-500">{profile.emergencyCaregiverRelation || 'Caregiver'}</p>
                <div className="flex items-center gap-3 text-xs text-[#343B38]/80 mt-1">
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#8BC43F]" /> {profile.emergencyCaregiverPhone}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#F7F9F4] border border-gray-100 grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-gray-400 text-[11px] block">Patient Under Care</span>
                <span className="font-bold text-[#17324D]">{profile.name}{profile.age > 0 ? ` (Age: ${profile.age})` : ''}</span>
              </div>
              <div>
                <span className="text-gray-400 text-[11px] block">Blood Group</span>
                <span className="font-bold text-[#3E754B]">{profile.bloodGroup}</span>
              </div>
            </div>
          </div>

          {/* Adherence score card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Today's Care Adherence</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-4xl font-extrabold text-[#17324D]">{adherenceRate}</span>
                  <span className="text-sm font-semibold text-gray-400">/ 100</span>
                </div>
              </div>
              <div className="w-14 h-14 rounded-full bg-[#8BC43F]/20 text-[#3E754B] flex items-center justify-center">
                <TrendingUp className="w-7 h-7" />
              </div>
            </div>

            <p className="text-xs text-[#343B38]/80 leading-relaxed">
              CareBridge AI calculates this score from the care tasks completed today.
            </p>

            <div className="pt-2">
              <div className="flex justify-between text-xs font-semibold text-[#17324D] mb-1.5">
                <span>Today's Task Completion ({completedTasks}/{totalTasks})</span>
                <span>{adherenceRate}%</span>
              </div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#8BC43F] rounded-full transition-all duration-500"
                  style={{ width: `${adherenceRate}%` }}
                />
              </div>
            </div>
          </div>

        </div>

        {/* Right column */}
        <div className="lg:col-span-6 space-y-6">

          {/* Shared vitals */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#17324D]">
                {userRole === 'caregiver' ? "Patient's Vitals Telemetry" : 'Shared Vitals Telemetry'}
              </h3>
              <span className="text-xs text-gray-400 shrink-0">Latest saved entry</span>
            </div>

            {latestMetric ? (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#F7F9F4] border border-gray-100">
                  <div className="flex items-center justify-between text-gray-400 mb-1">
                    <span>Blood Pressure</span>
                    <Heart className="w-3.5 h-3.5 text-red-500" />
                  </div>
                  <p className="text-xl font-bold text-[#17324D]">{latestMetric.systolic}/{latestMetric.diastolic} mmHg</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#F7F9F4] border border-gray-100">
                  <div className="flex items-center justify-between text-gray-400 mb-1">
                    <span>Heart Rate</span>
                    <Activity className="w-3.5 h-3.5 text-[#8BC43F]" />
                  </div>
                  <p className="text-xl font-bold text-[#17324D]">{latestMetric.heartRate} bpm</p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-400">No vitals logged yet.</p>
            )}
          </div>

          {/* Alert stream */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#3E754B]" />
                <h3 className="text-base font-bold text-[#17324D]">
                  {userRole === 'caregiver' ? 'Alert Stream' : 'Caregiver Alert Stream'}
                </h3>
              </div>
              <span className="text-xs text-gray-400 shrink-0">{notifications.length} alerts</span>
            </div>

            {notifications.length === 0 && (
              <p className="text-xs text-gray-400">No alerts yet.</p>
            )}

            <div className="space-y-3 max-h-[28rem] overflow-y-auto pr-1">
              {notifications.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl border text-xs space-y-1 ${
                    item.severity === 'urgent'
                      ? 'bg-red-50 border-red-300 text-red-900'
                      : !item.read && item.type === 'alert'
                      ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                      : 'bg-[#F7F9F4] border-gray-100 text-[#343B38]'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold gap-2">
                    <span className="flex items-center gap-1.5 min-w-0">
                      {item.severity === 'urgent' && <Siren className="w-3.5 h-3.5 text-red-600 shrink-0 animate-pulse" />}
                      {item.severity !== 'urgent' && item.type === 'streak' && <CheckCircle2 className="w-3.5 h-3.5 text-[#8BC43F] shrink-0" />}
                      {item.severity !== 'urgent' && item.type === 'vital' && <Heart className="w-3.5 h-3.5 text-blue-500 shrink-0" />}
                      {item.severity !== 'urgent' && item.type === 'alert' && <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                      <span className="truncate">{item.title}</span>
                      {item.severity === 'urgent' && !item.read && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-red-600 text-white font-bold shrink-0">NEW</span>
                      )}
                    </span>
                    <span className={`text-[10px] font-normal shrink-0 ${item.severity === 'urgent' ? 'text-red-500' : 'text-gray-400'}`}>{item.time}</span>
                  </div>
                  <p className={`text-[11px] leading-relaxed pl-5 ${item.severity === 'urgent' ? 'text-red-800' : 'text-[#343B38]/85'}`}>
                    {item.message}
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
