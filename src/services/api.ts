// In dev the API runs on port 8000. In a production build with no VITE_API_URL,
// the frontend calls the same origin (FastAPI serves the built dist folder).
const API_BASE = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '');

// sessionStorage keeps two browser tabs logged into different roles at the same time.
const TOKEN_KEY = 'carebridge_session_token';
const ROLE_KEY = 'carebridge_session_role';
const USER_KEY = 'carebridge_session_user';

export interface SessionUser {
  role: 'patient' | 'caregiver';
  fullName: string;
  patientId: number | null;
  email?: string;
  emailVerified?: boolean;
}

export interface AuthResponse {
  access_token: string;
  token_type?: string;
  role: 'patient' | 'caregiver';
  full_name: string;
  email: string;
  patient_id: number | null;
  email_verified?: boolean;
}

export interface RegisterResponse {
  status: string;
  email: string;
  message: string;
  email_sent: boolean;
  verification_link?: string | null;
}

export interface ForgotPasswordResponse {
  message: string;
  email_sent: boolean;
  reset_link?: string | null;
}

export interface DeliveryResult {
  channel: 'email' | 'sms';
  target: string;
  status: 'sent' | 'failed' | 'skipped';
  detail: string;
}

export interface Reminder {
  id: string;
  type: 'medication' | 'task' | 'appointment';
  taskId?: number;
  title: string;
  time: string;
  dueAt: string;
  status: 'overdue' | 'due' | 'upcoming';
  message: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  clinic: string;
  slots: string[];
}

export interface DoctorSlot {
  iso: string;
  time: string;
  available: boolean;
}

export function getApiBase(): string {
  return API_BASE;
}

export function getWsUrl(token: string): string {
  const base = (API_BASE || window.location.origin).replace(/^http/, 'ws');
  return `${base}/ws?token=${encodeURIComponent(token)}`;
}

export function getSessionToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function getSessionRole(): 'patient' | 'caregiver' | null {
  const r = sessionStorage.getItem(ROLE_KEY);
  return r === 'patient' || r === 'caregiver' ? r : null;
}

export function getSessionUser(): SessionUser | null {
  try {
    const raw = sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSessionAuth(
  token: string,
  role: string,
  fullName: string,
  patientId: number | null,
  extra?: { email?: string; emailVerified?: boolean }
) {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(ROLE_KEY, role);
  sessionStorage.setItem(
    USER_KEY,
    JSON.stringify({
      role,
      fullName,
      patientId: patientId ?? null,
      email: extra?.email,
      emailVerified: extra?.emailVerified,
    })
  );
}

export function clearSessionAuth() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(ROLE_KEY);
  sessionStorage.removeItem(USER_KEY);
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getSessionToken();
  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
  };
  // Let the browser set the multipart boundary for uploaded files.
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error('Cannot reach the CareBridge server. Start the backend and try again.');
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    const detail =
      typeof err.detail === 'string'
        ? err.detail
        : Array.isArray(err.detail)
        ? err.detail.map((d: any) => d.msg || '').join(', ') || 'Request failed'
        : 'Request failed';
    throw new Error(detail);
  }
  return res.json();
}

export const carebridgeApi = {
  health: () => apiFetch<{ status: string }>('/api/health'),

  login: (email: string, password: string, role?: string) =>
    apiFetch<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, role }),
    }),

  register: (email: string, password: string, full_name: string, role: string, inviteCode?: string) =>
    apiFetch<RegisterResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name, role, invite_code: inviteCode ?? null }),
    }),

  verifyEmail: (token: string) =>
    apiFetch<AuthResponse>('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),

  resendVerification: (email: string) =>
    apiFetch<RegisterResponse>('/api/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  forgotPassword: (email: string) =>
    apiFetch<ForgotPasswordResponse>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (token: string, new_password: string) =>
    apiFetch<{ status: string; message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, new_password }),
    }),

  updateAccount: (payload: {
    full_name?: string;
    email?: string;
    current_password?: string;
    new_password?: string;
  }) =>
    apiFetch<AuthResponse & { message: string; verification_link?: string | null }>('/api/account', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteAccount: (password: string) =>
    apiFetch<{ status: string }>('/api/account', {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    }),

  getDashboard: (patientId?: number | null) =>
    apiFetch<any>(`/api/dashboard${patientId ? `?patient_id=${patientId}` : ''}`),

  updateProfile: (payload: any) =>
    apiFetch('/api/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  toggleTask: (taskId: number) =>
    apiFetch<{ completed: boolean; adherenceScore: number }>(`/api/careplan/tasks/${taskId}/toggle`, {
      method: 'POST',
    }),

  addTask: (title: string, category = 'medication', time_slot = '09:00 AM') =>
    apiFetch<{ id: number; title: string }>('/api/careplan/tasks', {
      method: 'POST',
      body: JSON.stringify({ title, category, time_slot }),
    }),

  checkFda: (drug: string, taskId?: number) =>
    apiFetch<{
      drugName: string;
      verified: boolean;
      source?: string;
      activeIngredients: string[];
      purpose: string;
      warnings: string[];
      interactions: string[];
    }>(`/api/fda/check?drug=${encodeURIComponent(drug)}${taskId ? `&task_id=${taskId}` : ''}`),

  addJournal: (payload: {
    mood: string;
    symptoms: string[];
    severity: number;
    bp: string;
    heart_rate: number;
    water_intake_liters: number;
    notes: string;
  }) => apiFetch('/api/journal', { method: 'POST', body: JSON.stringify(payload) }),

  addRecord: (payload: {
    title: string;
    record_type: string;
    provider: string;
    date_label: string;
    summary: string;
    status?: string;
  }) => apiFetch<{ status: string; id: number }>('/api/records', { method: 'POST', body: JSON.stringify(payload) }),

  uploadRecord: (file: File, meta: { title: string; record_type: string; provider: string; date_label: string }) => {
    const form = new FormData();
    form.append('file', file);
    form.append('title', meta.title);
    form.append('record_type', meta.record_type);
    form.append('provider', meta.provider);
    form.append('date_label', meta.date_label);
    return apiFetch<any>('/api/records/upload', { method: 'POST', body: form });
  },

  fetchRecordFile: async (recordId: string): Promise<Blob> => {
    const token = getSessionToken();
    let res: Response;
    try {
      res = await fetch(`${API_BASE}/api/records/${recordId}/file`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {
      throw new Error('Cannot reach the CareBridge server. Start the backend and try again.');
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(typeof err.detail === 'string' ? err.detail : 'Could not load the file.');
    }
    return res.blob();
  },

  deleteRecord: (recordId: string) =>
    apiFetch<{ status: string }>(`/api/records/${recordId}`, { method: 'DELETE' }),

  getDoctors: () => apiFetch<{ doctors: Doctor[] }>('/api/doctors'),

  getAppointmentSlots: (doctorName: string, date: string) =>
    apiFetch<{ doctorName: string; specialty: string; clinic: string; date: string; slots: DoctorSlot[] }>(
      `/api/appointments/slots?doctor_name=${encodeURIComponent(doctorName)}&date=${encodeURIComponent(date)}`
    ),

  addAppointment: (payload: {
    doctor_name: string;
    scheduled_at: string;
    mode: 'Telehealth' | 'In-Clinic';
  }) =>
    apiFetch<{ status: string; id: number; scheduledAt: string; meetingLink?: string | null; clinic?: string }>(
      '/api/appointments',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  rescheduleAppointment: (appointmentId: number, scheduledAt: string) =>
    apiFetch<{ status: string; scheduledAt: string }>(`/api/appointments/${appointmentId}/reschedule`, {
      method: 'PUT',
      body: JSON.stringify({ scheduled_at: scheduledAt }),
    }),

  cancelAppointment: (appointmentId: number) =>
    apiFetch<{ status: string }>(`/api/appointments/${appointmentId}/cancel`, { method: 'POST' }),

  caregiverSync: () =>
    apiFetch<{ status: string; caregiverNotified: string; deliveries: DeliveryResult[] }>('/api/caregiver/sync', {
      method: 'POST',
    }),

  linkPatient: (inviteCode: string, relation = 'Caregiver') =>
    apiFetch<{ status: string; patientId: number; name: string }>('/api/caregiver/link', {
      method: 'POST',
      body: JSON.stringify({ invite_code: inviteCode, relation }),
    }),

  unlinkPatient: (patientId: number) =>
    apiFetch<{ status: string }>(`/api/caregiver/patients/${patientId}`, { method: 'DELETE' }),

  rotateInviteCode: () =>
    apiFetch<{ inviteCode: string }>('/api/patient/invite-code/rotate', { method: 'POST' }),

  getReminders: () =>
    apiFetch<{ now: string; reminders: Reminder[] }>('/api/reminders'),

  triageChat: (query: string) =>
    apiFetch<{
      speech: string;
      triageLevel: 'safe' | 'consult_doctor' | 'urgent_er';
      actionableStep: string;
      fdaSafetyCheck?: string;
      engine?: string;
    }>('/api/triage/chat', { method: 'POST', body: JSON.stringify({ query }) }),

  markAlertRead: (alertId: number) =>
    apiFetch<{ status: string }>(`/api/alerts/${alertId}/read`, { method: 'POST' }),

  triggerSos: (symptoms: string, location = 'Home Residence') =>
    apiFetch<{ status: string; caregiverNotified: string; deliveries: DeliveryResult[] }>('/api/emergency/sos', {
      method: 'POST',
      body: JSON.stringify({ symptoms, location }),
    }),
};
