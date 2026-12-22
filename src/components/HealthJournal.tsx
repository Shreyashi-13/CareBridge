import React, { useState } from 'react';
import {
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { HealthJournalEntry } from '../types';

interface HealthJournalProps {
  entries: HealthJournalEntry[];
  onAddEntry: (entry: HealthJournalEntry) => Promise<void> | void;
}

const COMMON_SYMPTOMS = [
  'Headache',
  'Fatigue',
  'Joint Pain',
  'Acid Reflux',
  'Restless Sleep',
  'Normal Energy',
  'Mild Dizziness',
  'Muscle Tightness'
];

const MOOD_SCORE: Record<HealthJournalEntry['mood'], number> = {
  Energetic: 5,
  Good: 4,
  Neutral: 3,
  Fatigued: 2,
  Unwell: 1
};

export const HealthJournal: React.FC<HealthJournalProps> = ({ entries, onAddEntry }) => {
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [severity, setSeverity] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [mood, setMood] = useState<HealthJournalEntry['mood']>('Good');
  const [waterIntake, setWaterIntake] = useState<number>(2.0);
  const [systolic, setSystolic] = useState<number>(120);
  const [diastolic, setDiastolic] = useState<number>(80);
  const [heartRate, setHeartRate] = useState<number>(72);
  const [notes, setNotes] = useState<string>('');
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleSymptom = (symptom: string) => {
    if (selectedSymptoms.includes(symptom)) {
      setSelectedSymptoms(selectedSymptoms.filter(s => s !== symptom));
    } else {
      setSelectedSymptoms([...selectedSymptoms, symptom]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (systolic < 50 || systolic > 300 || diastolic < 30 || diastolic > 200) {
      setError('Enter a realistic blood pressure reading.');
      return;
    }
    const newEntry: HealthJournalEntry = {
      id: `jrn-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      symptoms: selectedSymptoms.length > 0 ? selectedSymptoms : ['Normal Day, No Acute Symptoms'],
      severity,
      mood,
      waterIntakeLiters: Number(waterIntake),
      systolicBP: Number(systolic),
      diastolicBP: Number(diastolic),
      heartRate: Number(heartRate),
      notes: notes || 'No extra notes added.'
    };

    setSaving(true);
    setError(null);
    try {
      await onAddEntry(newEntry);
      setNotes('');
      setSelectedSymptoms([]);
      setShowSavedFeedback(true);
      setTimeout(() => setShowSavedFeedback(false), 4000);
    } catch (err: any) {
      setError(err?.message || 'Could not save the journal entry.');
    } finally {
      setSaving(false);
    }
  };

  // Summary built from the entries list.
  const moodAvg = entries.length
    ? entries.reduce((sum, e) => sum + (MOOD_SCORE[e.mood] || 3), 0) / entries.length
    : 0;
  const avgWater = entries.length
    ? entries.reduce((sum, e) => sum + (e.waterIntakeLiters || 0), 0) / entries.length
    : 0;
  const avgSeverity = entries.length
    ? entries.reduce((sum, e) => sum + (e.severity || 1), 0) / entries.length
    : 0;
  const symptomCounts = new Map<string, number>();
  entries.forEach((e) => e.symptoms.forEach((s) => symptomCounts.set(s, (symptomCounts.get(s) || 0) + 1)));
  const topSymptom = [...symptomCounts.entries()].sort((a, b) => b[1] - a[1])[0];

  return (
    <div className="space-y-8">
      <div className="border-b border-gray-100 pb-5">
        <h1 className="text-3xl font-bold text-[#17324D] tracking-tight">Daily Health Journal</h1>
        <p className="text-sm text-[#343B38]/70 mt-1">
          Record everyday observations, track hydration, and keep a clear health log.
        </p>
      </div>

      {showSavedFeedback && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <span>Journal entry saved. Your vitals, trends, and caregiver alert stream are updated.</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* Entry form */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-[#17324D]">Log Today's Health State</h2>
              <p className="text-xs text-[#343B38]/70">Takes under 60 seconds. Syncs to your caregiver view.</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F7F9F4] text-[#3E754B]">
              Today: {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Mood */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2.5">
                Current Feeling & Energy
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[
                  { label: 'Energetic', emoji: '⚡' },
                  { label: 'Good', emoji: '😊' },
                  { label: 'Neutral', emoji: '😐' },
                  { label: 'Fatigued', emoji: '🥱' },
                  { label: 'Unwell', emoji: '🤒' }
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setMood(item.label as HealthJournalEntry['mood'])}
                    className={`py-3 px-2 rounded-2xl text-center border transition-all ${
                      mood === item.label
                        ? 'border-[#8BC43F] bg-[#8BC43F]/10 ring-1 ring-[#8BC43F]'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="text-xl mb-1">{item.emoji}</div>
                    <span className="text-[11px] font-semibold text-[#17324D] block truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Symptoms */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                Noticed Any Symptoms? (Select all that apply)
              </label>
              <div className="flex flex-wrap gap-2">
                {COMMON_SYMPTOMS.map((symp) => {
                  const isSelected = selectedSymptoms.includes(symp);
                  return (
                    <button
                      key={symp}
                      type="button"
                      onClick={() => toggleSymptom(symp)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                        isSelected
                          ? 'bg-[#3E754B] text-white shadow-2xs'
                          : 'bg-[#F7F9F4] text-[#343B38] hover:bg-gray-200/60 border border-gray-200'
                      }`}
                    >
                      {symp}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Severity */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Discomfort or Symptom Severity
                </label>
                <span className="text-xs font-semibold text-[#3E754B]">Level {severity} of 5</span>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                step="1"
                value={severity}
                onChange={(e) => setSeverity(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                className="w-full accent-[#8BC43F] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-gray-400 mt-1">
                <span>1 - Minimal/None</span>
                <span>3 - Noticeable</span>
                <span>5 - Severe</span>
              </div>
            </div>

            {/* Vitals */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-gray-100">
              <div>
                <label className="block text-xs font-semibold text-[#17324D] mb-1">Systolic (mmHg)</label>
                <input
                  type="number"
                  value={systolic}
                  onChange={(e) => setSystolic(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs font-bold text-[#17324D] focus:outline-none focus:border-[#8BC43F]"
                  required
                  min={50}
                  max={300}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#17324D] mb-1">Diastolic (mmHg)</label>
                <input
                  type="number"
                  value={diastolic}
                  onChange={(e) => setDiastolic(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs font-bold text-[#17324D] focus:outline-none focus:border-[#8BC43F]"
                  required
                  min={30}
                  max={200}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#17324D] mb-1">Heart Rate (bpm)</label>
                <input
                  type="number"
                  value={heartRate}
                  onChange={(e) => setHeartRate(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs font-bold text-[#17324D] focus:outline-none focus:border-[#8BC43F]"
                  required
                  min={30}
                  max={250}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#17324D] mb-1">Water Intake (Liters)</label>
                <input
                  type="number"
                  step="0.1"
                  value={waterIntake}
                  onChange={(e) => setWaterIntake(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs font-bold text-[#17324D] focus:outline-none focus:border-[#8BC43F]"
                  min={0}
                  max={15}
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                Notes & Observations
              </label>
              <textarea
                rows={3}
                placeholder="Mention any physical activities, diet notes, or changes in how you feel today..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-3.5 bg-[#F7F9F4] rounded-2xl border border-gray-200 text-xs text-[#17324D] placeholder-gray-400 focus:outline-none focus:border-[#8BC43F]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-full bg-[#8BC43F] hover:bg-[#7cb435] text-white font-semibold text-xs shadow-xs transition-colors disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Journal Entry'}
            </button>
          </form>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-5 space-y-6">

          {/* Summary from real entries */}
          <div className="bg-[#F7F9F4] rounded-3xl p-6 border border-[#8BC43F]/30 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#17324D]">
              <Sparkles className="w-4 h-4 text-[#8BC43F]" />
              <span>Journal Summary</span>
            </div>
            {entries.length === 0 ? (
              <p className="text-xs text-[#343B38]/85 leading-relaxed">No entries yet. Your summary appears after the first log.</p>
            ) : (
              <p className="text-xs text-[#343B38]/85 leading-relaxed">
                {entries.length} entries logged. Average mood: <strong>{moodAvg.toFixed(1)}/5</strong>.
                Average water intake: <strong>{avgWater.toFixed(1)} L</strong>.
                Average symptom severity: <strong>{avgSeverity.toFixed(1)}/5</strong>.
                {topSymptom ? <> Most reported tag: <strong>{topSymptom[0]}</strong> ({topSymptom[1]} times).</> : null}
              </p>
            )}
          </div>

          {/* Recent entries */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="text-base font-bold text-[#17324D]">Recent Journal Entries</h2>
              <span className="text-xs text-gray-400">{entries.length} total</span>
            </div>

            <div className="space-y-3">
              {entries.map((entry) => (
                <div key={entry.id} className="p-4 rounded-2xl bg-[#F7F9F4] border border-gray-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#17324D]">{entry.date} at {entry.time}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white text-[#3E754B] font-semibold border border-gray-200 text-[10px]">
                      Mood: {entry.mood}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {entry.symptoms.map((s, idx) => (
                      <span key={idx} className="text-[10px] px-2 py-0.5 rounded-md bg-white text-gray-600 border border-gray-200">
                        {s}
                      </span>
                    ))}
                  </div>

                  {entry.notes && (
                    <p className="text-xs text-[#343B38]/80 italic pt-1">
                      "{entry.notes}"
                    </p>
                  )}

                  <div className="pt-2 border-t border-gray-200/60 flex items-center justify-between text-[11px] text-gray-500">
                    <span>BP: {entry.systolicBP ? `${entry.systolicBP}/${entry.diastolicBP} mmHg` : '—'}</span>
                    <span>Water: {entry.waterIntakeLiters}L</span>
                    <span>HR: {entry.heartRate ? `${entry.heartRate} bpm` : '—'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
