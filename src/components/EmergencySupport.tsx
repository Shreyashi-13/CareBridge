import React, { useState } from 'react';
import {
  Phone,
  MapPin,
  ShieldAlert,
  FileWarning,
  Ambulance,
  CheckCircle2,
  Send,
  Navigation
} from 'lucide-react';
import { Facility, PatientProfile } from '../types';
import { carebridgeApi, DeliveryResult } from '../services/api';

interface EmergencySupportProps {
  facilities: Facility[];
  profile: PatientProfile;
}

export const EmergencySupport: React.FC<EmergencySupportProps> = ({ facilities, profile }) => {
  const [reportedSymptom, setReportedSymptom] = useState('');
  const [selectedUrgency, setSelectedUrgency] = useState<'high' | 'critical'>('high');
  const [patientNotes, setPatientNotes] = useState('');
  const [sosActive, setSosActive] = useState(false);
  const [sosResult, setSosResult] = useState<{ caregiverNotified: string; urgency: string; symptom: string; deliveries: DeliveryResult[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleTriggerSOS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportedSymptom) return;
    setSosActive(true);
    setError(null);
    setSosResult(null);
    const fullSymptom = patientNotes.trim()
      ? `${reportedSymptom} (${selectedUrgency}). ${patientNotes.trim()}`
      : `${reportedSymptom} (${selectedUrgency})`;
    try {
      const res = await carebridgeApi.triggerSos(fullSymptom, 'Home Residence');
      setSosResult({
        caregiverNotified: res.caregiverNotified || profile.emergencyCaregiverName,
        urgency: selectedUrgency === 'critical' ? 'Critical' : 'Urgent',
        symptom: reportedSymptom,
        deliveries: Array.isArray(res.deliveries) ? res.deliveries : [],
      });
      setPatientNotes('');
    } catch (err: any) {
      setError(err?.message || 'Could not send the SOS alert. Call 112 directly.');
    } finally {
      setSosActive(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-gray-100 pb-5">
        <h1 className="text-3xl font-bold text-[#17324D] tracking-tight">Emergency Support & Rapid Triage</h1>
        <p className="text-sm text-[#343B38]/70 mt-1">
          24/7 crisis guidance, emergency facility list, and a caregiver SOS alert.
        </p>
      </div>

      {/* Red emergency alert section */}
      <div className="bg-red-600 rounded-3xl p-6 sm:p-8 text-white shadow-lg space-y-5 relative overflow-hidden">
        <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-red-700/60 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider backdrop-blur-xs">
              <ShieldAlert className="w-4 h-4 text-white" />
              <span>Immediate Life-Threatening Situation?</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold">Call 112 Immediately or Dial 108 Ambulance</h2>
            <p className="text-sm text-red-100 leading-relaxed">
              If you or someone nearby is experiencing chest tightness radiating down the arm, sudden facial drooping or loss of speech, severe bleeding, or sudden difficulty breathing, do not wait for online triage.
            </p>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row gap-3">
            <a
              href="tel:112"
              className="px-8 py-4 rounded-full bg-white text-red-600 font-bold text-center text-sm shadow-md hover:bg-red-50 transition-colors flex items-center justify-center gap-2.5"
            >
              <Phone className="w-5 h-5 text-red-600 animate-bounce" />
              <span>Dial 112 Now</span>
            </a>
            <a
              href="tel:108"
              className="px-6 py-4 rounded-full bg-red-800/80 hover:bg-red-800 text-white font-semibold text-center text-sm border border-red-400 transition-colors flex items-center justify-center gap-2"
            >
              <span>108 Ambulance</span>
            </a>
          </div>
        </div>
      </div>

      {sosResult && (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 space-y-2 animate-fade-in-up">
          <div className="flex items-center gap-2 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>SOS alert saved for {sosResult.caregiverNotified || 'your caregiver'}</span>
          </div>
          <p className="text-xs text-emerald-800">
            The caregiver dashboard now shows {profile.name}'s alert: {sosResult.symptom} ({sosResult.urgency}). Blood group on profile: {profile.bloodGroup}. This alert does not call emergency services. Call 112 yourself for real help.
          </p>
          {sosResult.deliveries.length > 0 && (
            <div className="pt-2 border-t border-emerald-200 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Email / SMS delivery</p>
              {sosResult.deliveries.slice(0, 5).map((d, idx) => (
                <p key={`${d.channel}-${d.target}-${idx}`} className="text-[11px] text-emerald-800">
                  <strong>{d.channel === 'email' ? 'Email' : 'SMS'}</strong> to {d.target || 'caregiver'}:{' '}
                  <span className={d.status === 'sent' ? 'font-bold text-emerald-700' : d.status === 'failed' ? 'font-bold text-red-700' : 'font-bold text-amber-700'}>
                    {d.status}
                  </span>{' '}
                  {d.detail ? `— ${d.detail}` : ''}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* Emergency report form */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-xs space-y-6">
          <div className="border-b border-gray-100 pb-4">
            <h2 className="text-lg font-bold text-[#17324D] flex items-center gap-2">
              <Ambulance className="w-5 h-5 text-red-600" />
              <span>Rapid Emergency Triage Intake</span>
            </h2>
            <p className="text-xs text-[#343B38]/70 mt-0.5">
              Sends an urgent alert to your caregiver dashboard and your alert history.
            </p>
          </div>

          <form onSubmit={handleTriggerSOS} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                Primary Acute Symptom
              </label>
              <select
                value={reportedSymptom}
                onChange={(e) => setReportedSymptom(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs font-semibold text-[#17324D] focus:outline-none focus:border-red-500"
                required
              >
                <option value="">-- Choose acute emergency category --</option>
                <option value="Severe Chest Pressure or Palpitations">Severe Chest Pressure or Palpitations</option>
                <option value="Sudden Shortness of Breath / Wheezing">Sudden Shortness of Breath / Wheezing</option>
                <option value="Neurological: Numbness, Blurred Vision, Vertigo">Neurological: Numbness, Blurred Vision, Vertigo</option>
                <option value="Severe Abdominal Pain or Hemorrhage">Severe Abdominal Pain or Hemorrhage</option>
                <option value="Anaphylaxis / Severe Allergic Reaction">Anaphylaxis / Severe Allergic Reaction</option>
                <option value="Deep Laceration or Musculoskeletal Trauma">Deep Laceration or Musculoskeletal Trauma</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                Assessed Urgency Level
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedUrgency('high')}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                    selectedUrgency === 'high'
                      ? 'border-amber-400 bg-amber-50 text-amber-800'
                      : 'border-gray-200 text-gray-500 bg-white'
                  }`}
                >
                  Urgent (within 1 Hour)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedUrgency('critical')}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                    selectedUrgency === 'critical'
                      ? 'border-red-500 bg-red-50 text-red-800'
                      : 'border-gray-200 text-gray-500 bg-white'
                  }`}
                >
                  Critical (Immediate Attention)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                Current State & Additional Details
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Patient is conscious, sitting upright. Symptom started 15 minutes ago after light exertion..."
                value={patientNotes}
                onChange={(e) => setPatientNotes(e.target.value)}
                className="w-full p-3 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs text-[#17324D] placeholder-gray-400 focus:outline-none focus:border-red-500"
              />
            </div>

            <button
              type="submit"
              disabled={sosActive}
              className="w-full py-3.5 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{sosActive ? 'Sending SOS alert...' : 'Send SOS Alert to Caregiver'}</span>
            </button>
          </form>
        </div>

        {/* Safety instructions */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-[#F7F9F4] rounded-3xl p-6 sm:p-8 border border-gray-200/80 space-y-4">
            <h2 className="text-base font-bold text-[#17324D] flex items-center gap-2">
              <FileWarning className="w-5 h-5 text-red-600" />
              <span>Critical First-Response Safety Protocols</span>
            </h2>

            <div className="space-y-3 text-xs text-[#343B38]/85 leading-relaxed">
              <div className="p-3 rounded-xl bg-white border border-gray-200/80 flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-red-100 text-red-700 font-bold flex items-center justify-center shrink-0">1</span>
                <div>
                  <p className="font-bold text-[#17324D]">Chest Pain & Heart Attack Signs</p>
                  <p className="mt-0.5">Sit the patient comfortably in a semi-upright posture. Loosen tight neckwear. Medical dispatch may advise chewing 325mg non-enteric coated aspirin if the patient is not allergic.</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white border border-gray-200/80 flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-red-100 text-red-700 font-bold flex items-center justify-center shrink-0">2</span>
                <div>
                  <p className="font-bold text-[#17324D]">Suspected Stroke (F.A.S.T.)</p>
                  <p className="mt-0.5">Check for Face drooping, Arm weakness, and Slurred Speech. Note the exact time symptoms started and do not give food, water, or medications.</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white border border-gray-200/80 flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-red-100 text-red-700 font-bold flex items-center justify-center shrink-0">3</span>
                <div>
                  <p className="font-bold text-[#17324D]">Bleeding & Traumatic Injury</p>
                  <p className="mt-0.5">Apply firm, continuous direct pressure with a clean cloth. Elevate the injured limb if possible without causing more joint trauma.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Facility list */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#17324D]">Nearby Emergency Facilities</h2>
            <p className="text-xs text-[#343B38]/70">Sample facility list for the demo. Check live hours and beds by phone before you travel.</p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-gray-100 text-gray-600 border border-gray-200 shrink-0">
            Sample data
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {facilities.map((fac) => (
            <div key={fac.id} className="bg-white rounded-3xl p-5 border border-gray-200/80 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                    fac.type === 'Trauma Center'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'bg-[#F7F9F4] text-[#3E754B] border border-gray-200'
                  }`}>
                    {fac.type}
                  </span>
                  <span className="text-emerald-600 font-semibold text-xs">{fac.openNow ? 'Open 24/7' : 'Closed'}</span>
                </div>

                <h3 className="text-sm font-bold text-[#17324D] leading-tight">{fac.name}</h3>
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="truncate">{fac.address}</span>
                </p>

                <div className="mt-3 pt-3 border-t border-gray-100 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-gray-400 text-[10px] block">Distance</span>
                    <span className="font-bold text-[#17324D]">{fac.distance} ({fac.eta})</span>
                  </div>
                  <div>
                    <span className="text-gray-400 text-[10px] block">ER Capacity</span>
                    <span className="font-bold text-emerald-700">{fac.emergencyBeds} Beds</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2">
                <a
                  href={`tel:${fac.phone.replace(/[^0-9]/g, '')}`}
                  className="flex-1 py-2 rounded-xl bg-[#F7F9F4] hover:bg-gray-100 text-[#17324D] text-xs font-semibold text-center border border-gray-200 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-[#3E754B]" />
                  <span>Call ER</span>
                </a>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fac.name + ' ' + fac.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2 rounded-xl bg-[#17324D] hover:bg-black text-white text-xs font-semibold text-center transition-colors flex items-center justify-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#8BC43F]" />
                  <span>Directions</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
