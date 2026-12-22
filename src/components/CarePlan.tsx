import React, { useState } from 'react';
import {
  CheckSquare,
  Calendar,
  Clock,
  Pill,
  Plus,
  CheckCircle2,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { CareTask, Appointment, PatientProfile } from '../types';
import { checkDrugSafetyWithOpenFDA, DrugSafetyResult } from '../services/clinicalAiService';
import { carebridgeApi, getSessionToken } from '../services/api';

interface CarePlanProps {
  tasks: CareTask[];
  appointments: Appointment[];
  profile: PatientProfile;
  onToggleTask: (taskId: string) => void;
  onAddTask: (task: CareTask) => void;
  onNavigate: (tab: string) => void;
  userRole: 'patient' | 'caregiver';
}

export const CarePlan: React.FC<CarePlanProps> = ({
  tasks,
  appointments,
  profile,
  onToggleTask,
  onAddTask,
  onNavigate,
  userRole
}) => {
  const isPatient = userRole === 'patient';
  const [filterType, setFilterType] = useState<string>('all');
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<'Medication' | 'Measurement' | 'Exercise' | 'Diet'>('Medication');
  const [newTime, setNewTime] = useState('09:00 AM');
  const [newDetail, setNewDetail] = useState('');

  const [isVerifyingFDA, setIsVerifyingFDA] = useState(false);
  const [fdaSafetyResult, setFdaSafetyResult] = useState<(DrugSafetyResult & { source?: string }) | null>(null);

  const completedTasks = tasks.filter(t => t.completed);
  const pendingTasks = tasks.filter(t => !t.completed);

  const filteredPending = filterType === 'all'
    ? pendingTasks
    : pendingTasks.filter(t => t.type.toLowerCase() === filterType.toLowerCase());

  const handleVerifyWithOpenFDA = async () => {
    if (!newTitle.trim()) return;
    setIsVerifyingFDA(true);
    try {
      if (getSessionToken()) {
        const result = await carebridgeApi.checkFda(newTitle.trim());
        setFdaSafetyResult(result);
      } else {
        const result = await checkDrugSafetyWithOpenFDA(newTitle.trim());
        setFdaSafetyResult({ ...result, source: 'Browser fallback' });
      }
    } catch {
      const result = await checkDrugSafetyWithOpenFDA(newTitle.trim());
      setFdaSafetyResult({ ...result, source: 'Offline fallback' });
    } finally {
      setIsVerifyingFDA(false);
    }
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const task: CareTask = {
      id: `tsk-${Date.now()}`,
      title: newTitle.trim(),
      type: newType,
      time: newTime,
      frequency: 'Daily',
      dosageOrDetail: newDetail || (fdaSafetyResult?.purpose || 'Follow the prescribed schedule.'),
      completed: false,
      priority: 'medium',
      openFdaVerified: fdaSafetyResult?.verified || false,
      fdaWarning: fdaSafetyResult?.warnings?.[0]
    };

    onAddTask(task);
    setNewTitle('');
    setNewDetail('');
    setFdaSafetyResult(null);
    setIsAddingTask(false);
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-gray-100 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-3xl font-bold text-[#17324D] tracking-tight">
              {isPatient ? 'Personalized Care Plan' : "Patient's Care Plan"}
            </h1>
            {!isPatient && (
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                Read only
              </span>
            )}
          </div>
          <p className="text-sm text-[#343B38]/70 mt-1">
            {isPatient
              ? 'Daily routines, OpenFDA-checked medications, and shared caregiver updates.'
              : 'Daily routines and OpenFDA-checked medications. Only the patient can update tasks.'}
          </p>
        </div>

        {isPatient && (
          <button
            onClick={() => setIsAddingTask(!isAddingTask)}
            className="px-4 py-2.5 rounded-full bg-[#8BC43F] hover:bg-[#7cb435] text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isAddingTask ? 'Close Form' : 'Add Care Task (OpenFDA)'}</span>
          </button>
        )}
      </div>

      {isPatient && isAddingTask && (
        <form onSubmit={handleCreateTask} className="p-6 rounded-3xl bg-[#F7F9F4] border border-[#8BC43F]/30 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#17324D] flex items-center gap-2">
              <Pill className="w-4 h-4 text-[#3E754B]" />
              <span>Add Medication / Care Task</span>
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-200">
              OpenFDA Check
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#17324D] mb-1">Medication or Task Name</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Metformin, Lisinopril, Aspirin"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-white rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#8BC43F]"
                  required
                />
                <button
                  type="button"
                  onClick={handleVerifyWithOpenFDA}
                  disabled={isVerifyingFDA || !newTitle.trim()}
                  className="px-3 py-2 rounded-xl bg-[#17324D] hover:bg-black text-white text-[11px] font-semibold shrink-0 disabled:opacity-40"
                  title="Check drug label with OpenFDA"
                >
                  {isVerifyingFDA ? 'Checking...' : 'Check FDA'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17324D] mb-1">Category</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as 'Medication' | 'Measurement' | 'Exercise' | 'Diet')}
                className="w-full px-3 py-2 bg-white rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#8BC43F]"
              >
                <option value="Medication">Medication</option>
                <option value="Measurement">Measurement</option>
                <option value="Exercise">Exercise</option>
                <option value="Diet">Diet</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17324D] mb-1">Scheduled Time</label>
              <input
                type="text"
                placeholder="e.g. 09:30 AM"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#8BC43F]"
              />
            </div>
          </div>

          {fdaSafetyResult && (
            <div className={`p-4 rounded-2xl bg-white border space-y-2 text-xs ${fdaSafetyResult.verified ? 'border-emerald-200' : 'border-amber-300'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`font-bold flex items-center gap-1.5 ${fdaSafetyResult.verified ? 'text-[#3E754B]' : 'text-amber-700'}`}>
                  <ShieldCheck className="w-4 h-4 text-[#8BC43F]" />
                  {fdaSafetyResult.verified ? `OpenFDA Found: ${fdaSafetyResult.drugName}` : `Not Found in OpenFDA: ${fdaSafetyResult.drugName}`}
                </span>
                <span className="text-[10px] text-gray-400">{fdaSafetyResult.source || 'OpenFDA'}</span>
              </div>
              <p className="text-gray-600"><strong>Purpose:</strong> {fdaSafetyResult.purpose}</p>
              <p className="text-amber-700 bg-amber-50 p-2 rounded-xl">
                <strong>Caution:</strong> {fdaSafetyResult.warnings[0]}
              </p>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#17324D] mb-1">Instructions / Dosage</label>
            <input
              type="text"
              placeholder="e.g. Take 500mg orally with breakfast"
              value={newDetail}
              onChange={(e) => setNewDetail(e.target.value)}
              className="w-full px-3 py-2 bg-white rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#8BC43F]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddingTask(false)}
              className="px-4 py-2 rounded-full bg-white text-xs font-semibold text-gray-600 border border-gray-200 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#3E754B] text-white text-xs font-semibold hover:bg-[#34623f]"
            >
              Add to Schedule
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* Main column */}
        <div className="lg:col-span-8 space-y-6">

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {['all', 'medication', 'measurement', 'exercise', 'diet'].map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterType(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${
                  filterType === cat
                    ? 'bg-[#17324D] text-white'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider">
              Upcoming Tasks ({filteredPending.length})
            </h2>

            {filteredPending.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white border border-gray-100 text-center">
                <CheckCircle2 className="w-8 h-8 text-[#8BC43F] mx-auto mb-2" />
                <p className="text-sm font-bold text-[#17324D]">All tasks completed for this category!</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredPending.map((task) => (
                  <div
                    key={task.id}
                    onClick={isPatient ? () => onToggleTask(task.id) : undefined}
                    className={`p-4 rounded-2xl bg-white border border-gray-200 shadow-2xs transition-all flex items-center justify-between gap-3 group ${
                      isPatient ? 'hover:border-[#8BC43F] cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className={`w-7 h-7 shrink-0 rounded-full border-2 border-gray-300 flex items-center justify-center transition-colors ${isPatient ? 'group-hover:border-[#8BC43F]' : ''}`}>
                        <CheckSquare className={`w-3.5 h-3.5 text-transparent ${isPatient ? 'group-hover:text-[#8BC43F]' : ''}`} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-bold text-[#17324D]">{task.title}</p>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F7F9F4] text-[#3E754B] font-semibold border border-gray-200">
                            {task.type}
                          </span>
                          {task.openFdaVerified && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-50 text-[#3E754B] font-bold border border-emerald-200 flex items-center gap-1">
                              <ShieldCheck className="w-2.5 h-2.5 text-[#8BC43F]" /> FDA Verified
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#343B38]/70 mt-0.5">{task.dosageOrDetail}</p>
                        {task.fdaWarning && (
                          <p className="text-[10px] text-amber-700 italic mt-0.5">{task.fdaWarning}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 shrink-0">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      <span className="whitespace-nowrap">{task.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {completedTasks.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-gray-100">
              <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider">
                Completed Today ({completedTasks.length})
              </h2>

              <div className="space-y-2">
                {completedTasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={isPatient ? () => onToggleTask(task.id) : undefined}
                    className={`p-3.5 rounded-2xl bg-[#F7F9F4] border border-gray-200/50 opacity-75 flex items-center justify-between gap-3 ${isPatient ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-6 h-6 shrink-0 rounded-full bg-[#8BC43F] text-white flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-500 line-through truncate">{task.title}</p>
                        <p className="text-xs text-gray-400 truncate">{task.dosageOrDetail}</p>
                      </div>
                    </div>

                    <span className="text-xs text-gray-400 font-medium shrink-0 whitespace-nowrap">{task.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Right column */}
        <div className="lg:col-span-4 space-y-6">

          <div className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#17324D]">Appointment Reminders</h2>
              <button
                onClick={() => onNavigate('appointments')}
                className="text-xs font-semibold text-[#3E754B] hover:underline"
              >
                Calendar
              </button>
            </div>

            {appointments.length === 0 && (
              <p className="text-xs text-gray-400">No appointments booked.</p>
            )}

            <div className="space-y-3">
              {appointments.slice(0, 2).map((apt) => (
                <div key={apt.id} className="p-3.5 rounded-2xl bg-[#F7F9F4] border border-gray-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#17324D]">{apt.doctorName}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white text-[#3E754B] font-semibold border border-gray-200">
                      {apt.type}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">{apt.specialty}</p>
                  <div className="flex items-center gap-2 text-[11px] text-[#343B38]/80 font-medium pt-1">
                    <Calendar className="w-3.5 h-3.5 text-[#3E754B]" />
                    <span>{apt.date} • {apt.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-emerald-50/70 border border-emerald-200/80 space-y-3">
            <div className="text-xs font-bold text-[#3E754B] uppercase tracking-wide">
              Today's Care Adherence
            </div>
            <p className="text-2xl font-bold text-[#17324D]">{profile.adherenceScore} / 100</p>
            <p className="text-xs text-[#343B38]/80 leading-relaxed">
              {completedTasks.length} of {tasks.length} care tasks completed today. This score resets each day and updates for {isPatient ? 'your caregiver' : 'linked caregivers'}.
            </p>
            {isPatient && (
              <button
                onClick={() => onNavigate('journal')}
                className="text-xs font-semibold text-[#3E754B] hover:underline flex items-center gap-1"
              >
                Log today's vitals <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
