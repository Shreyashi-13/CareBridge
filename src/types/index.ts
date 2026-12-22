export interface HealthMetric {
  date: string;
  systolic: number;
  diastolic: number;
  heartRate: number;
  glucose: number;
  weight: number;
  sleepHours: number;
}

export interface MedicalRecord {
  id: string;
  title: string;
  category: 'Lab Report' | 'Prescription' | 'Cardiology' | 'Imaging' | 'Clinical Summary' | 'Vaccination';
  doctor: string;
  hospital: string;
  date: string;
  fileSize: string;
  status: 'Reviewed' | 'Pending Review' | 'Critical Flag' | 'Normal';
  summary: string;
  aiInsights: string[];
  fileName?: string;
  hasFile?: boolean;
  mimeType?: string;
  findings?: {
    testName: string;
    result: string;
    reference: string;
    status: 'Normal' | 'Elevated' | 'Optimal';
  }[];
}

export interface HealthJournalEntry {
  id: string;
  date: string;
  time: string;
  symptoms: string[];
  severity: 1 | 2 | 3 | 4 | 5;
  notes: string;
  mood: 'Energetic' | 'Good' | 'Neutral' | 'Fatigued' | 'Unwell';
  waterIntakeLiters: number;
  systolicBP?: number;
  diastolicBP?: number;
  heartRate?: number;
}

export interface CareTask {
  id: string;
  title: string;
  type: 'Medication' | 'Measurement' | 'Exercise' | 'Appointment' | 'Diet';
  time: string;
  frequency: string;
  dosageOrDetail: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  openFdaVerified?: boolean;
  fdaWarning?: string;
}

export interface Appointment {
  id: string;
  doctorName: string;
  specialty: string;
  clinic: string;
  date: string;
  time: string;
  type: 'In-Person' | 'Video Consultation';
  status: 'Confirmed' | 'Upcoming' | 'Completed' | 'Cancelled';
  locationNotes: string;
  scheduledAt?: string;
  meetingLink?: string;
}

export interface LinkedPatient {
  id: number;
  name: string;
  age: number;
  relation: string;
  adherenceScore: number;
}

export interface LinkedCaregiver {
  id: number;
  name: string;
  email: string;
  relation: string;
}

export interface Facility {
  id: string;
  name: string;
  type: 'Trauma Center' | 'Hospital' | 'Urgent Care' | '24/7 Pharmacy';
  distance: string;
  eta: string;
  phone: string;
  address: string;
  emergencyBeds: number;
  openNow: boolean;
}

export interface PatientProfile {
  name: string;
  age: number;
  gender: string;
  bloodGroup: string;
  chronicConditions: string[];
  knownAllergies: string[];
  medications: string[];
  primaryDoctor: string;
  emergencyCaregiverName: string;
  emergencyCaregiverRelation?: string;
  emergencyCaregiverPhone: string;
  adherenceScore: number;
}

export interface AvatarChatMessage {
  id: string;
  sender: 'user' | 'priya';
  text: string;
  timestamp: string;
  triageLevel?: 'safe' | 'consult_doctor' | 'urgent_er';
  actionableStep?: string;
  fdaSafetyCheck?: string;
  engine?: string;
}

export interface CaregiverNotification {
  id: string;
  title: string;
  type: 'alert' | 'streak' | 'vital';
  time: string;
  read: boolean;
  message: string;
  severity?: 'info' | 'success' | 'warning' | 'urgent';
  createdAt?: string;
}
