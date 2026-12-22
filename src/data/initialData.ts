import { MedicalRecord, HealthMetric, HealthJournalEntry, CareTask, Appointment, Facility, PatientProfile, CaregiverNotification } from '../types';

// Local fallback data. The app replaces it with server data after login.
export const INITIAL_PROFILE: PatientProfile = {
  name: 'Guest',
  age: 0,
  gender: '',
  bloodGroup: '—',
  chronicConditions: [],
  knownAllergies: [],
  medications: [],
  primaryDoctor: '',
  emergencyCaregiverName: '—',
  emergencyCaregiverRelation: '',
  emergencyCaregiverPhone: '—',
  adherenceScore: 0
};

export const INITIAL_CAREGIVER_NOTIFICATIONS: CaregiverNotification[] = [];

export const INITIAL_METRICS: HealthMetric[] = [];

export const INITIAL_RECORDS: MedicalRecord[] = [];

export const INITIAL_TASKS: CareTask[] = [];

export const INITIAL_APPOINTMENTS: Appointment[] = [];

export const INITIAL_JOURNAL: HealthJournalEntry[] = [];

export const NEARBY_FACILITIES: Facility[] = [
  {
    id: 'fac-1',
    name: 'Metro General Level 1 Trauma Center',
    type: 'Trauma Center',
    distance: '1.8 miles',
    eta: '5-7 min drive',
    phone: '+1 (800) 555-0199',
    address: '840 Medical Arts Parkway, Downtown',
    emergencyBeds: 14,
    openNow: true
  },
  {
    id: 'fac-2',
    name: 'CareBridge Community Memorial Hospital',
    type: 'Hospital',
    distance: '3.1 miles',
    eta: '9-12 min drive',
    phone: '+1 (800) 555-0144',
    address: '1202 Healing Way, West District',
    emergencyBeds: 8,
    openNow: true
  },
  {
    id: 'fac-3',
    name: 'Northstar Immediate Care & Rapid Lab',
    type: 'Urgent Care',
    distance: '0.9 miles',
    eta: '3 min drive',
    phone: '+1 (800) 555-0182',
    address: '310 Pine Street, Suite 100',
    emergencyBeds: 4,
    openNow: true
  },
  {
    id: 'fac-4',
    name: 'Walgreens 24-Hour Emergency Pharmacy',
    type: '24/7 Pharmacy',
    distance: '0.6 miles',
    eta: '2 min drive',
    phone: '+1 (800) 555-0112',
    address: '500 Central Avenue',
    emergencyBeds: 0,
    openNow: true
  }
];
