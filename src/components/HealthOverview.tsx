import React from 'react';
import {
  Heart,
  Activity,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Droplet,
  ArrowRight,
  Users
} from 'lucide-react';
import { CareTask, Appointment, HealthMetric, MedicalRecord, PatientProfile } from '../types';

interface HealthOverviewProps {
  profile: PatientProfile;
  metrics: HealthMetric[];
  tasks: CareTask[];
  appointments: Appointment[];
  records: MedicalRecord[];
  onToggleTask: (taskId: string) => void;
  onNavigate: (tab: string) => void;
  onOpenProfileModal: () => void;
  userRole: 'patient' | 'caregiver';
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

export const HealthOverview: React.FC<HealthOverviewProps> = ({
  profile,
  metrics,
  tasks,
  appointments,
  onToggleTask,
  onNavigate,
  onOpenProfileModal,
  userRole
}) => {
  const isPatient = userRole === 'patient';
  const latestMetric = metrics[metrics.length - 1] || {
    date: '',
    systolic: 0,
    diastolic: 0,
    heartRate: 0,
    glucose: 0,
    weight: 0,
    sleepHours: 0
  };

  const completedTasks = tasks.filter(t => t.completed).length;
  const totalTasks = tasks.length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const nextAppointment = appointments.find((a) => a.status !== 'Cancelled');

  const recent = metrics.slice(-7);
  const bpReadings = recent.filter(m => m.systolic > 0);
  const avgSys = bpReadings.length ? Math.round(bpReadings.reduce((s, m) => s + m.systolic, 0) / bpReadings.length) : 0;
  const avgDia = bpReadings.length ? Math.round(bpReadings.reduce((s, m) => s + m.diastolic, 0) / bpReadings.length) : 0;

  const bpStatus = !latestMetric.systolic
    ? { text: 'No reading yet', color: 'text-gray-400' }
    : latestMetric.systolic < 120 && latestMetric.diastolic < 80
    ? { text: 'Normal resting range', color: 'text-emerald-600' }
    : latestMetric.systolic < 140 && latestMetric.diastolic < 90
    ? { text: 'Above target range', color: 'text-amber-600' }
    : { text: 'High reading - consult doctor', color: 'text-red-600' };

  const hrStatus = !latestMetric.heartRate
    ? { text: 'No reading yet', color: 'text-gray-400' }
    : latestMetric.heartRate >= 60 && latestMetric.heartRate <= 100
    ? { text: 'Normal resting range', color: 'text-emerald-600' }
    : { text: 'Outside resting range', color: 'text-amber-600' };

  const glucoseStatus = !latestMetric.glucose
    ? { text: 'No reading yet', color: 'text-gray-400' }
    : latestMetric.glucose < 100
    ? { text: 'Normal fasting range', color: 'text-emerald-600' }
    : latestMetric.glucose < 126
    ? { text: 'Elevated', color: 'text-amber-600' }
    : { text: 'High - consult doctor', color: 'text-red-600' };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl font-bold text-[#17324D] tracking-tight">
              {isPatient ? 'Your Health Overview' : "Patient's Health Overview"}
            </h1>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#3E754B] border border-emerald-200 text-xs font-bold shrink-0">
              <TrendingUp className="w-3.5 h-3.5 text-[#8BC43F]" />
              <span>Adherence: {profile.adherenceScore}/100</span>
            </div>
          </div>
          <p className="text-sm text-[#343B38]/70 mt-1">
            {isPatient ? 'Status for ' : 'Monitoring '}{profile.name}{profile.age > 0 ? ` (Age: ${profile.age})` : ''}
            {profile.chronicConditions.length > 0 ? ` • ${profile.chronicConditions.join(', ')}` : ''}.
          </p>
        </div>

        {isPatient && (
          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              onClick={onOpenProfileModal}
              className="px-3.5 py-2 rounded-full bg-white hover:bg-gray-50 text-[#17324D] text-xs font-semibold border border-gray-200 transition-colors"
            >
              Edit Context / Allergies
            </button>

            <button
              onClick={() => onNavigate('journal')}
              className="px-4 py-2 rounded-full bg-[#8BC43F] hover:bg-[#7cb435] text-white text-xs font-semibold shadow-xs transition-colors"
            >
              + Log Daily Vitals
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* Main column */}
        <div className="lg:col-span-8 space-y-8">

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-xs">
              <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                <span>Blood Pressure</span>
                <Heart className="w-3.5 h-3.5 text-red-500" />
              </div>
              <p className="text-xl font-bold text-[#17324D] whitespace-nowrap">
                {latestMetric.systolic ? `${latestMetric.systolic}/${latestMetric.diastolic}` : '—'}{' '}
                <span className="text-[11px] font-normal text-gray-400">mmHg</span>
              </p>
              <p className={`text-[11px] font-medium mt-1 ${bpStatus.color}`}>{bpStatus.text}</p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-xs">
              <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                <span>Heart Rate</span>
                <Activity className="w-3.5 h-3.5 text-[#8BC43F]" />
              </div>
              <p className="text-xl font-bold text-[#17324D] whitespace-nowrap">
                {latestMetric.heartRate || '—'} <span className="text-[11px] font-normal text-gray-400">bpm</span>
              </p>
              <p className={`text-[11px] font-medium mt-1 ${hrStatus.color}`}>{hrStatus.text}</p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-xs">
              <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                <span>Fasting Glucose</span>
                <Droplet className="w-3.5 h-3.5 text-blue-500" />
              </div>
              <p className="text-xl font-bold text-[#17324D] whitespace-nowrap">
                {latestMetric.glucose || '—'} <span className="text-[11px] font-normal text-gray-400">mg/dL</span>
              </p>
              <p className={`text-[11px] font-medium mt-1 ${glucoseStatus.color}`}>{glucoseStatus.text}</p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-xs">
              <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                <span>Body Weight</span>
                <TrendingUp className="w-3.5 h-3.5 text-[#3E754B]" />
              </div>
              <p className="text-xl font-bold text-[#17324D] whitespace-nowrap">
                {latestMetric.weight || '—'} <span className="text-[11px] font-normal text-gray-400">kg</span>
              </p>
              <p className="text-[11px] text-[#343B38]/70 font-medium mt-1">Last saved entry</p>
            </div>
          </div>

          {/* Today's care tasks */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-[#17324D]">Today's Care Tasks</h2>
                <p className="text-xs text-[#343B38]/70">
                  {completedTasks} of {totalTasks} tasks completed ({progressPercent}%)
                </p>
              </div>
              <button
                onClick={() => onNavigate('care-plan')}
                className="text-xs font-semibold text-[#3E754B] hover:text-[#8BC43F] flex items-center gap-1"
              >
                Full Care Plan <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mb-5">
              <div
                className="h-full bg-[#8BC43F] rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {tasks.length === 0 && (
              <p className="text-xs text-gray-400 text-center py-4">
                {isPatient ? 'No care tasks yet. Add one from the Care Plan page.' : 'No care tasks added yet.'}
              </p>
            )}

            <div className="space-y-2.5">
              {tasks.slice(0, 4).map((task) => (
                <div
                  key={task.id}
                  onClick={isPatient ? () => onToggleTask(task.id) : undefined}
                  className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                    isPatient ? 'cursor-pointer' : 'cursor-default'
                  } ${
                    task.completed
                      ? 'bg-[#F7F9F4]/70 border-gray-200/50 opacity-75'
                      : isPatient
                      ? 'bg-white border-gray-200 hover:border-[#8BC43F] shadow-2xs'
                      : 'bg-white border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center transition-colors ${
                        task.completed
                          ? 'bg-[#8BC43F] text-white'
                          : 'border-2 border-gray-300'
                      }`}
                    >
                      {task.completed && <CheckCircle2 className="w-4 h-4" />}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className={`text-sm font-semibold ${task.completed ? 'line-through text-gray-400' : 'text-[#17324D]'}`}>
                          {task.title}
                        </p>
                        {task.openFdaVerified && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-50 text-[#3E754B] font-bold border border-emerald-200">
                            FDA
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#343B38]/70">
                        {task.dosageOrDetail}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-medium text-gray-500 flex items-center gap-1 whitespace-nowrap">
                      <Clock className="w-3 h-3 text-gray-400" />
                      {task.time}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-[#343B38] font-medium whitespace-nowrap">
                      {task.type}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Dr. Priya summary from real data */}
          <div className="bg-[#F7F9F4] rounded-3xl p-6 border border-[#8BC43F]/30 relative overflow-hidden">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#8BC43F] shrink-0 shadow-sm">
                <img
                  src="/dr-priya.jpg"
                  alt="Dr. Priya"
                  className="w-full h-full object-cover object-top"
                />
              </div>

              <div className="space-y-1.5 flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#17324D] uppercase tracking-wide flex items-center gap-1.5">
                    <span>Dr. Priya AI Care Summary</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 text-[#3E754B] font-bold">Clinical AI</span>
                  </h3>
                  <span className="text-xs font-semibold text-[#3E754B] shrink-0">
                    {isPatient ? 'From your saved data' : "From the patient's saved data"}
                  </span>
                </div>
                <p className="text-sm text-[#343B38]/85 leading-relaxed">
                  {isPatient ? `"Hello ${profile.name}! ` : `"Summary for ${profile.name}. `}
                  {avgSys > 0
                    ? <>The 7-day average resting blood pressure is <strong>{avgSys}/{avgDia} mmHg</strong> across {bpReadings.length} readings.</>
                    : 'No saved blood pressure readings yet.'}{' '}
                  Today {isPatient ? 'you completed' : 'the patient completed'} <strong>{completedTasks} of {totalTasks}</strong> care tasks (adherence {profile.adherenceScore}/100).
                  {isPatient ? ` Caregiver ${profile.emergencyCaregiverName} can see your updates in the Family Sync tab."` : '"'}
                </p>
                <div className="pt-2 flex items-center gap-4 flex-wrap text-xs font-medium text-[#3E754B]">
                  <button
                    onClick={() => onNavigate('caregiver')}
                    className="flex items-center gap-1 hover:underline text-[#17324D]"
                  >
                    <Users className="w-3.5 h-3.5 text-[#3E754B]" /> {isPatient ? 'View Family Sync Dashboard' : 'Open Family Hub'}
                  </button>
                  <span>•</span>
                  <button
                    onClick={() => onNavigate('trends')}
                    className="underline hover:text-[#17324D]"
                  >
                    View Health Trends →
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Side column */}
        <div className="lg:col-span-4 space-y-6">

          {/* Caregiver mini card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                {isPatient ? 'Connected Caregiver' : 'Emergency Contact on File'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#3E754B] text-white flex items-center justify-center font-bold text-xs">
                {initials(profile.emergencyCaregiverName)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-[#17324D] truncate">{profile.emergencyCaregiverName}</p>
                <p className="text-xs text-gray-400 truncate">{profile.emergencyCaregiverPhone}</p>
              </div>
            </div>

            <button
              onClick={() => onNavigate('caregiver')}
              className="w-full py-2 rounded-xl bg-[#F7F9F4] hover:bg-gray-100 text-[#17324D] text-xs font-semibold border border-gray-200 transition-colors flex items-center justify-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5 text-[#3E754B]" />
              <span>{isPatient ? 'Open Caregiver Hub' : 'Open Family Hub'}</span>
            </button>
          </div>

          {/* Next appointment */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#17324D]">Next Appointment</h3>
              {nextAppointment && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-[#3E754B] font-semibold">
                  {nextAppointment.status}
                </span>
              )}
            </div>

            {nextAppointment ? (
              <div className="space-y-3 p-4 rounded-2xl bg-[#F7F9F4] border border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#17324D] text-white flex items-center justify-center font-bold text-xs">
                    {nextAppointment.doctorName.split(' ')[1]?.[0] || 'D'}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#17324D]">{nextAppointment.doctorName}</p>
                    <p className="text-xs text-gray-500">{nextAppointment.specialty}</p>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-gray-200/60 text-xs text-[#343B38]/80">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-[#3E754B]" />
                    <span>{nextAppointment.date} at {nextAppointment.time}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-[#3E754B]" />
                    <span>{nextAppointment.clinic}</span>
                  </div>
                </div>

                <button
                  onClick={() => onNavigate('appointments')}
                  className="w-full py-2 rounded-xl bg-white text-[#17324D] hover:bg-gray-100 text-xs font-semibold border border-gray-200 transition-colors"
                >
                  {isPatient ? 'Manage Appointment Details' : 'View Appointment Details'}
                </button>
              </div>
            ) : (
              <p className="text-xs text-gray-400">No appointments scheduled.</p>
            )}
          </div>

          {/* Quick SOS: patient only */}
          {isPatient && (
            <div className="p-5 rounded-3xl bg-red-50 border border-red-200 space-y-3">
              <div className="flex items-center gap-2 text-red-700 font-bold text-sm">
                <AlertCircle className="w-4 h-4 text-red-600" />
                <span>Immediate Assistance</span>
              </div>
              <p className="text-xs text-red-900/80 leading-relaxed">
                Experiencing acute chest pain, sudden numbness, or shortness of breath? Open the emergency page.
              </p>
              <button
                onClick={() => onNavigate('emergency')}
                className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs transition-colors"
              >
                Access Emergency SOS Hub
              </button>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
