import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area
} from 'recharts';
import { HealthMetric } from '../types';

interface HealthTrendsProps {
  metrics: HealthMetric[];
}

function avg(values: number[]): number {
  const clean = values.filter((v) => v > 0);
  if (clean.length === 0) return 0;
  return clean.reduce((a, b) => a + b, 0) / clean.length;
}

export const HealthTrends: React.FC<HealthTrendsProps> = ({ metrics }) => {
  const [activeMetric, setActiveMetric] = useState<'bp' | 'glucose' | 'hr' | 'sleep'>('bp');

  if (metrics.length === 0) {
    return (
      <div className="space-y-6">
        <div className="border-b border-gray-100 pb-5">
          <h1 className="text-3xl font-bold text-[#17324D] tracking-tight">Health Trends & Analytics</h1>
          <p className="text-sm text-[#343B38]/70 mt-1">Your saved vitals will show here.</p>
        </div>
        <div className="p-10 rounded-3xl bg-white border border-gray-100 text-center text-sm text-gray-400">
          No health data yet. Log an entry in the Daily Health Journal.
        </div>
      </div>
    );
  }

  const recent = metrics.slice(-7);
  const systolicMean = avg(recent.map((m) => m.systolic));
  const diastolicMean = avg(recent.map((m) => m.diastolic));
  const glucoseMean = avg(recent.map((m) => m.glucose));
  const hrMean = avg(recent.map((m) => m.heartRate));
  const sleepMean = avg(recent.map((m) => m.sleepHours));

  const bpStatus =
    systolicMean === 0
      ? 'No BP data'
      : systolicMean < 120 && diastolicMean < 80
      ? 'Normal range'
      : systolicMean < 140 && diastolicMean < 90
      ? 'Slightly above target'
      : 'High readings - talk to your doctor';
  const bpIsNormal = bpStatus === 'Normal range';

  const glucoseStatus =
    glucoseMean === 0 ? 'No glucose data' : glucoseMean < 100 ? 'Normal range' : glucoseMean < 126 ? 'Elevated' : 'High';

  const hrStatus = hrMean === 0 ? 'No HR data' : hrMean >= 60 && hrMean <= 100 ? 'Normal resting range' : 'Outside resting range';

  const sleepStatus = sleepMean === 0 ? 'No sleep data' : sleepMean >= 7 ? 'Good recovery' : 'Below 7 hours';

  // Find the highest systolic day and the lowest sleep day from real data.
  const highestBp = recent.reduce((best, m) => (m.systolic > best.systolic ? m : best), recent[0]);
  const lowestSleep = recent.reduce((worst, m) => (m.sleepHours > 0 && (worst.sleepHours === 0 || m.sleepHours < worst.sleepHours) ? m : worst), recent[0]);

  return (
    <div className="space-y-8">
      <div className="border-b border-gray-100 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#17324D] tracking-tight">Health Trends & Analytics</h1>
          <p className="text-sm text-[#343B38]/70 mt-1">
            Trends from your last {recent.length} saved daily readings.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-[#F7F9F4] p-1.5 rounded-full border border-gray-200 overflow-x-auto">
          <button
            onClick={() => setActiveMetric('bp')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
              activeMetric === 'bp' ? 'bg-[#17324D] text-white shadow-xs' : 'text-gray-600 hover:text-[#17324D]'
            }`}
          >
            Blood Pressure
          </button>
          <button
            onClick={() => setActiveMetric('glucose')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
              activeMetric === 'glucose' ? 'bg-[#17324D] text-white shadow-xs' : 'text-gray-600 hover:text-[#17324D]'
            }`}
          >
            Fasting Glucose
          </button>
          <button
            onClick={() => setActiveMetric('hr')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
              activeMetric === 'hr' ? 'bg-[#17324D] text-white shadow-xs' : 'text-gray-600 hover:text-[#17324D]'
            }`}
          >
            Heart Rate
          </button>
          <button
            onClick={() => setActiveMetric('sleep')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
              activeMetric === 'sleep' ? 'bg-[#17324D] text-white shadow-xs' : 'text-gray-600 hover:text-[#17324D]'
            }`}
          >
            Sleep Duration
          </button>
        </div>
      </div>

      {/* Metric summaries from real data */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-xs">
          <p className="text-xs text-gray-500 font-medium">7-Day Systolic Mean</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold text-[#17324D]">{systolicMean ? systolicMean.toFixed(1) : '—'}</span>
            <span className="text-xs text-gray-400">mmHg</span>
          </div>
          <p className={`text-[11px] font-medium mt-1 ${bpIsNormal ? 'text-emerald-600' : 'text-amber-600'}`}>{bpStatus}</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-xs">
          <p className="text-xs text-gray-500 font-medium">Average Glucose</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold text-[#17324D]">{glucoseMean ? glucoseMean.toFixed(1) : '—'}</span>
            <span className="text-xs text-gray-400">mg/dL</span>
          </div>
          <p className={`text-[11px] font-medium mt-1 ${glucoseStatus === 'Normal range' ? 'text-emerald-600' : 'text-amber-600'}`}>{glucoseStatus}</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-xs">
          <p className="text-xs text-gray-500 font-medium">Resting Heart Rate</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold text-[#17324D]">{hrMean ? hrMean.toFixed(1) : '—'}</span>
            <span className="text-xs text-gray-400">bpm</span>
          </div>
          <p className={`text-[11px] font-medium mt-1 ${hrStatus === 'Normal resting range' ? 'text-emerald-600' : 'text-amber-600'}`}>{hrStatus}</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-gray-100 shadow-xs">
          <p className="text-xs text-gray-500 font-medium">Average Sleep</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold text-[#17324D]">{sleepMean ? sleepMean.toFixed(1) : '—'}</span>
            <span className="text-xs text-gray-400">hrs/night</span>
          </div>
          <p className={`text-[11px] font-medium mt-1 ${sleepStatus === 'Good recovery' ? 'text-emerald-600' : 'text-amber-600'}`}>{sleepStatus}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[#17324D]">
              {activeMetric === 'bp' && 'Blood Pressure Trajectory (Systolic vs Diastolic)'}
              {activeMetric === 'glucose' && 'Fasting Blood Glucose Curve'}
              {activeMetric === 'hr' && 'Resting Heart Rate Consistency'}
              {activeMetric === 'sleep' && 'Sleep Duration'}
            </h2>
            <p className="text-xs text-[#343B38]/70">Saved daily readings. Empty points mean no data was logged that day.</p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#F7F9F4] text-[#3E754B]">
            {bpStatus}
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {activeMetric === 'bp' ? (
              <LineChart data={metrics} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis domain={[60, 150]} stroke="#94a3b8" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#17324D', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px' }} />
                <Line type="monotone" dataKey="systolic" stroke="#3E754B" strokeWidth={3} dot={{ fill: '#3E754B', r: 4 }} name="Systolic (mmHg)" />
                <Line type="monotone" dataKey="diastolic" stroke="#8BC43F" strokeWidth={3} dot={{ fill: '#8BC43F', r: 4 }} name="Diastolic (mmHg)" />
              </LineChart>
            ) : activeMetric === 'glucose' ? (
              <AreaChart data={metrics} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorGlucose" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8BC43F" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#8BC43F" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis domain={[70, 130]} stroke="#94a3b8" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#17324D', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px' }} />
                <Area type="monotone" dataKey="glucose" stroke="#3E754B" strokeWidth={2.5} fillOpacity={1} fill="url(#colorGlucose)" name="Glucose (mg/dL)" />
              </AreaChart>
            ) : activeMetric === 'hr' ? (
              <LineChart data={metrics} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis domain={[50, 110]} stroke="#94a3b8" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#17324D', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px' }} />
                <Line type="monotone" dataKey="heartRate" stroke="#17324D" strokeWidth={3} dot={{ fill: '#17324D', r: 4 }} name="Heart Rate (bpm)" />
              </LineChart>
            ) : (
              <AreaChart data={metrics} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSleep" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#17324D" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#17324D" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis domain={[4, 10]} stroke="#94a3b8" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#17324D', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px' }} />
                <Area type="monotone" dataKey="sleepHours" stroke="#17324D" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSleep)" name="Sleep (Hours)" />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Alerts computed from data */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-[#17324D]">Health Change Notes</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`p-5 rounded-2xl border flex items-start gap-4 ${bpIsNormal ? 'bg-[#F7F9F4] border-[#8BC43F]/40' : 'bg-amber-50/70 border-amber-200/80'}`}>
            <div className="w-9 h-9 rounded-xl bg-white/70 text-[#3E754B] flex items-center justify-center shrink-0">
              {bpIsNormal ? <CheckCircle2 className="w-5 h-5 text-[#3E754B]" /> : <AlertCircle className="w-5 h-5 text-amber-600" />}
            </div>
            <div>
              <p className="text-sm font-bold text-[#17324D]">Blood Pressure Summary</p>
              <p className="text-xs text-[#343B38]/80 mt-1 leading-relaxed">
                {systolicMean
                  ? `Your 7-day average is ${systolicMean.toFixed(0)}/${diastolicMean.toFixed(0)} mmHg across ${recent.filter((m) => m.systolic > 0).length} readings. ${bpStatus}.`
                  : 'No blood pressure readings saved yet.'}
              </p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-4">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#17324D]">Highest BP Day & Lowest Sleep</p>
              <p className="text-xs text-[#343B38]/80 mt-1 leading-relaxed">
                Highest systolic reading: {highestBp.systolic}/{highestBp.diastolic} mmHg on {highestBp.date}.
                Lowest sleep: {lowestSleep.sleepHours ? `${lowestSleep.sleepHours} hrs on ${lowestSleep.date}` : 'no sleep data'}.
                These are simple facts from your log, not a diagnosis.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
