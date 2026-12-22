import React, { useEffect, useState } from 'react';
import {
  HeartPulse,
  ShieldCheck,
  CheckCircle2,
  X
} from 'lucide-react';
import { PatientProfile } from '../types';

interface PatientProfileModalProps {
  isOpen: boolean;
  currentProfile: PatientProfile;
  onClose: () => void;
  onSaveProfile: (profile: PatientProfile) => Promise<void>;
}

export const PatientProfileModal: React.FC<PatientProfileModalProps> = ({
  isOpen,
  currentProfile,
  onClose,
  onSaveProfile
}) => {
  const [name, setName] = useState(currentProfile.name);
  const [age, setAge] = useState(currentProfile.age);
  const [bloodGroup, setBloodGroup] = useState(currentProfile.bloodGroup);
  const [conditions, setConditions] = useState(currentProfile.chronicConditions.join(', '));
  const [allergies, setAllergies] = useState(currentProfile.knownAllergies.join(', '));
  const [medications, setMedications] = useState(currentProfile.medications.join(', '));
  const [caregiverName, setCaregiverName] = useState(currentProfile.emergencyCaregiverName);
  const [caregiverPhone, setCaregiverPhone] = useState(currentProfile.emergencyCaregiverPhone);
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName(currentProfile.name);
    setAge(currentProfile.age);
    setBloodGroup(currentProfile.bloodGroup);
    setConditions(currentProfile.chronicConditions.join(', '));
    setAllergies(currentProfile.knownAllergies.join(', '));
    setMedications(currentProfile.medications.join(', '));
    setCaregiverName(currentProfile.emergencyCaregiverName);
    setCaregiverPhone(currentProfile.emergencyCaregiverPhone);
    setIsSaved(false);
    setError(null);
  }, [isOpen, currentProfile]);

  if (!isOpen) return null;

  const splitList = (value: string) =>
    value.split(',').map((s) => s.trim()).filter(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const updated: PatientProfile = {
      ...currentProfile,
      name,
      age: Number(age),
      bloodGroup,
      chronicConditions: splitList(conditions),
      knownAllergies: splitList(allergies),
      medications: splitList(medications),
      emergencyCaregiverName: caregiverName,
      emergencyCaregiverPhone: caregiverPhone
    };
    try {
      await onSaveProfile(updated);
      setIsSaved(true);
      setTimeout(() => {
        setIsSaved(false);
        onClose();
      }, 1200);
    } catch (err: any) {
      setError(err?.message || 'Could not save the profile. Check the backend server.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-2xl border border-gray-100 relative space-y-6 max-h-[92vh] overflow-y-auto">

        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
          <div className="w-10 h-10 rounded-2xl bg-[#8BC43F] text-white flex items-center justify-center shadow-xs">
            <HeartPulse className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#17324D]">Health Profile & Context Setup</h2>
            <p className="text-xs text-[#343B38]/70">Saved to your account on the server</p>
          </div>
        </div>

        {isSaved ? (
          <div className="py-10 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h3 className="text-lg font-bold text-[#17324D]">Profile Saved!</h3>
            <p className="text-xs text-gray-500">Dr. Priya and the caregiver dashboard now use this profile.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {error && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-bold text-gray-500 uppercase tracking-wider mb-1">Patient Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-gray-500 uppercase tracking-wider mb-1">Age</label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                  required
                  min={0}
                  max={130}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-500 uppercase tracking-wider mb-1">Blood Group</label>
                <input
                  type="text"
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-500 uppercase tracking-wider mb-1">Known Allergies</label>
                <input
                  type="text"
                  placeholder="e.g. Penicillin, Peanuts"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-500 uppercase tracking-wider mb-1">Chronic Conditions (comma separated)</label>
              <input
                type="text"
                placeholder="e.g. Essential Hypertension, Mild Hyperlipidemia"
                value={conditions}
                onChange={(e) => setConditions(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-500 uppercase tracking-wider mb-1">Active Medications (comma separated)</label>
              <input
                type="text"
                placeholder="e.g. Lisinopril 10mg, Metformin 500mg"
                value={medications}
                onChange={(e) => setMedications(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
              />
            </div>

            <div className="pt-2 border-t border-gray-100">
              <p className="font-bold text-[#17324D] mb-2 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#3E754B]" />
                <span>Caregiver Notification Contact</span>
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-500 uppercase tracking-wider mb-1">Caregiver Name</label>
                  <input
                    type="text"
                    value={caregiverName}
                    onChange={(e) => setCaregiverName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-500 uppercase tracking-wider mb-1">Caregiver Phone</label>
                  <input
                    type="text"
                    value={caregiverPhone}
                    onChange={(e) => setCaregiverPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F7F9F4] rounded-xl border border-gray-200 text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full bg-white text-gray-600 border border-gray-200 hover:bg-gray-100 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 rounded-full bg-[#8BC43F] hover:bg-[#7cb435] text-white font-bold transition-colors shadow-xs disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Patient Profile'}
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
};
