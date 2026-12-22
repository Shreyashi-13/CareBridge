import React, { useEffect, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Video,
  MapPin,
  Plus,
  CheckCircle2,
  ExternalLink,
  XCircle,
  Clock,
  Stethoscope
} from 'lucide-react';
import { Appointment } from '../types';
import { carebridgeApi, Doctor, DoctorSlot } from '../services/api';

interface AppointmentsProps {
  appointments: Appointment[];
  onRefresh: () => Promise<void> | void;
  userRole: 'patient' | 'caregiver';
}

function localIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const Appointments: React.FC<AppointmentsProps> = ({ appointments, onRefresh, userRole }) => {
  const isPatient = userRole === 'patient';
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [isBooking, setIsBooking] = useState(false);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [doctorsError, setDoctorsError] = useState<string | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [selectedDate, setSelectedDate] = useState(localIsoDate(tomorrow));
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlotIso, setSelectedSlotIso] = useState('');
  const [consultType, setConsultType] = useState<'In-Person' | 'Video Consultation'>('Video Consultation');
  const [booking, setBooking] = useState(false);
  const [showBookSuccess, setShowBookSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const today = new Date();
  const todayIso = localIsoDate(today);

  // Load the real doctor directory from the backend.
  useEffect(() => {
    let active = true;
    carebridgeApi
      .getDoctors()
      .then((res) => {
        if (!active) return;
        setDoctors(res.doctors);
        setDoctorsError(null);
        setSelectedDoctor((prev) => prev || res.doctors[0]?.name || '');
      })
      .catch((err: any) => {
        if (active) setDoctorsError(err?.message || 'Could not load the doctor list.');
      });
    return () => {
      active = false;
    };
  }, []);

  // Caregivers can view appointments but cannot book or cancel.
  useEffect(() => {
    if (!isPatient && isBooking) setIsBooking(false);
  }, [isPatient, isBooking]);

  // Load live slots for the chosen doctor and date.
  useEffect(() => {
    if (!isPatient || !isBooking || !selectedDoctor || !selectedDate) return;
    let active = true;
    setSlotsLoading(true);
    setSelectedSlotIso('');
    carebridgeApi
      .getAppointmentSlots(selectedDoctor, selectedDate)
      .then((res) => {
        if (!active) return;
        setSlots(res.slots);
        const firstFree = res.slots.find((s) => s.available);
        setSelectedSlotIso(firstFree ? firstFree.iso : '');
        setError(null);
      })
      .catch((err: any) => {
        if (!active) return;
        setSlots([]);
        setError(err?.message || 'Could not load time slots.');
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isBooking, selectedDoctor, selectedDate]);

  const selectedDoctorInfo = doctors.find((d) => d.name === selectedDoctor);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor || !selectedSlotIso) {
      setError('Choose a doctor, date and an available time slot.');
      return;
    }
    setBooking(true);
    setError(null);
    try {
      await carebridgeApi.addAppointment({
        doctor_name: selectedDoctor,
        scheduled_at: selectedSlotIso,
        mode: consultType === 'In-Person' ? 'In-Clinic' : 'Telehealth'
      });
      await onRefresh();
      setSuccessMessage(
        `Appointment confirmed with ${selectedDoctor}${
          consultType === 'Video Consultation'
            ? '. A secure video room link is ready in your appointment card.'
            : ` at ${selectedDoctorInfo?.clinic || 'the clinic'}.`
        }`
      );
      setIsBooking(false);
      setShowBookSuccess(true);
      setSelectedSlotIso('');
      setTimeout(() => setShowBookSuccess(false), 5000);
    } catch (err: any) {
      setError(err?.message || 'Could not book the appointment.');
    } finally {
      setBooking(false);
    }
  };

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    setError(null);
    try {
      await carebridgeApi.cancelAppointment(Number(id));
      await onRefresh();
      setConfirmCancelId(null);
    } catch (err: any) {
      setError(err?.message || 'Could not cancel the appointment.');
    } finally {
      setCancellingId(null);
    }
  };

  // Build a 7-day strip starting today from real dates.
  const calendarDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const iso = localIsoDate(d);
    const hasApt = appointments.some((apt) => {
      if (apt.status === 'Cancelled' || !apt.scheduledAt) return false;
      const dt = new Date(apt.scheduledAt);
      return !Number.isNaN(dt.getTime()) && localIsoDate(dt) === iso;
    });
    return {
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      date: String(d.getDate()),
      iso,
      hasApt,
      current: iso === todayIso
    };
  });

  const upcoming = [...appointments].sort((a, b) => {
    const ta = a.scheduledAt ? new Date(a.scheduledAt).getTime() : Number.MAX_SAFE_INTEGER;
    const tb = b.scheduledAt ? new Date(b.scheduledAt).getTime() : Number.MAX_SAFE_INTEGER;
    return ta - tb;
  });

  const activeCount = appointments.filter((a) => a.status !== 'Cancelled' && a.status !== 'Completed').length;

  return (
    <div className="space-y-8">
      <div className="border-b border-gray-100 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-3xl font-bold text-[#17324D] tracking-tight">Appointments & Consultations</h1>
            {!isPatient && (
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                Read only
              </span>
            )}
          </div>
          <p className="text-sm text-[#343B38]/70 mt-1">
            {isPatient
              ? "Book a real slot from the doctor's schedule and join video visits from this page."
              : "View the patient's upcoming visits. Only the patient can book or cancel appointments."}
          </p>
        </div>

        {isPatient && (
          <button
            onClick={() => {
              setIsBooking(!isBooking);
              setError(null);
            }}
            className="px-4 py-2.5 rounded-full bg-[#8BC43F] hover:bg-[#7cb435] text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isBooking ? 'Cancel Booking' : 'Schedule Appointment'}</span>
          </button>
        )}
      </div>

      {showBookSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-3 animate-fade-in-up">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {error && !isBooking && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {error}
        </div>
      )}

      {isPatient && isBooking && (
        <form onSubmit={handleBook} className="p-6 rounded-3xl bg-[#F7F9F4] border border-[#8BC43F]/30 space-y-4 animate-fade-in-up">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-[#3E754B]" />
            <h2 className="text-sm font-bold text-[#17324D]">Book a New Consultation</h2>
          </div>

          {doctorsError && <p className="text-xs text-red-600 font-medium">{doctorsError}</p>}
          {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#17324D] mb-1">Physician</label>
              <select
                value={selectedDoctor}
                onChange={(e) => setSelectedDoctor(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#8BC43F]"
                required
              >
                {doctors.length === 0 && <option value="">Loading doctors...</option>}
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.name}>
                    {doc.name} ({doc.specialty})
                  </option>
                ))}
              </select>
              {selectedDoctorInfo && (
                <p className="text-[11px] text-gray-500 mt-1">{selectedDoctorInfo.clinic}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17324D] mb-1">Date</label>
              <input
                type="date"
                value={selectedDate}
                min={todayIso}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#8BC43F]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17324D] mb-1.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#3E754B]" /> Available Time Slots
            </label>
            {slotsLoading ? (
              <p className="text-xs text-gray-400">Checking the doctor's schedule...</p>
            ) : slots.length === 0 ? (
              <p className="text-xs text-gray-400">No slots for this date.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {slots.map((slot) => {
                  const selected = selectedSlotIso === slot.iso;
                  return (
                    <button
                      key={slot.iso}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedSlotIso(slot.iso)}
                      className={`px-4 py-2 rounded-xl border text-xs font-semibold ${
                        !slot.available
                          ? 'bg-gray-100 text-gray-400 border-gray-200 line-through cursor-not-allowed'
                          : selected
                          ? 'bg-[#3E754B] text-white border-[#3E754B] shadow-xs'
                          : 'bg-white text-[#17324D] border-gray-200 hover:border-[#8BC43F]'
                      }`}
                    >
                      {slot.time}
                      {!slot.available ? ' • Booked' : ''}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17324D] mb-1">Consultation Mode</label>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs text-[#17324D] cursor-pointer">
                <input
                  type="radio"
                  name="consultType"
                  checked={consultType === 'Video Consultation'}
                  onChange={() => setConsultType('Video Consultation')}
                  className="accent-[#8BC43F]"
                />
                <span>Video Consultation (secure Jitsi room)</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#17324D] cursor-pointer">
                <input
                  type="radio"
                  name="consultType"
                  checked={consultType === 'In-Person'}
                  onChange={() => setConsultType('In-Person')}
                  className="accent-[#8BC43F]"
                />
                <span>In-Person Clinic Visit</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsBooking(false)}
              className="px-4 py-2 rounded-full bg-white text-xs font-semibold text-gray-600 border border-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={booking || slotsLoading || !selectedSlotIso}
              className="px-5 py-2 rounded-full bg-[#3E754B] text-white text-xs font-semibold hover:bg-[#34623f] disabled:opacity-50"
            >
              {booking ? 'Booking...' : 'Confirm Appointment'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* Calendar */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-gray-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-[#17324D]">Next 7 Days</h2>
              <p className="text-xs text-[#343B38]/70">
                {today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs">
            {calendarDays.map((d) => (
              <div
                key={d.iso}
                className={`py-3 px-1 rounded-2xl flex flex-col items-center justify-between transition-colors ${
                  d.hasApt
                    ? 'bg-[#8BC43F]/20 text-[#3E754B] font-bold border border-[#8BC43F]'
                    : d.current
                    ? 'bg-[#17324D] text-white font-bold'
                    : 'bg-[#F7F9F4] text-gray-600'
                }`}
              >
                <span className={`text-[10px] uppercase ${d.current && !d.hasApt ? 'text-gray-300' : 'text-gray-400'}`}>{d.day}</span>
                <span className="text-base font-bold my-1">{d.date}</span>
                {d.hasApt && <span className="w-1.5 h-1.5 rounded-full bg-[#3E754B]" />}
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-[#F7F9F4] border border-gray-100 space-y-2">
            <p className="text-xs font-bold text-[#17324D]">Appointment Preparation Checklist</p>
            <ul className="text-xs text-[#343B38]/80 space-y-1">
              <li>• Have your latest BP logs ready (auto-synced from Journal).</li>
              <li>• List any medication side effects or allergy changes.</li>
              <li>• For video visits, test your audio/camera 5 minutes before.</li>
            </ul>
          </div>
        </div>

        {/* Upcoming list */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#17324D]">
              {isPatient ? 'Your Appointments' : "Patient's Appointments"}
            </h2>
            <span className="text-xs text-gray-400 font-medium shrink-0">{activeCount} active</span>
          </div>

          {upcoming.length === 0 && (
            <div className="bg-white rounded-3xl p-8 border border-gray-100 text-center text-sm text-gray-400">
              {isPatient
                ? 'No appointments scheduled yet. Use the button above to book one.'
                : 'No appointments scheduled for this patient yet.'}
            </div>
          )}

          <div className="space-y-3">
            {upcoming.map((apt) => {
              const isCancelled = apt.status === 'Cancelled';
              const isVideo = apt.type === 'Video Consultation';
              return (
                <div
                  key={apt.id}
                  className={`bg-white rounded-3xl p-6 border shadow-xs transition-all space-y-4 lift-card ${
                    isCancelled ? 'border-gray-100 opacity-70' : 'border-gray-200/80 hover:border-[#8BC43F]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full text-white flex items-center justify-center font-bold text-xs shrink-0 ${isCancelled ? 'bg-gray-400' : 'bg-[#17324D]'}`}>
                        {apt.doctorName.replace('Dr. ', '').split(' ')[0]?.[0] || 'D'}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#17324D]">{apt.doctorName}</h3>
                        <p className="text-xs text-gray-500">{apt.specialty}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-[#F7F9F4] text-[#3E754B] border border-gray-200 flex items-center gap-1.5">
                        {isVideo ? <Video className="w-3.5 h-3.5 text-[#3E754B]" /> : <MapPin className="w-3.5 h-3.5 text-[#3E754B]" />}
                        {apt.type}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                          isCancelled
                            ? 'bg-gray-100 text-gray-500'
                            : apt.status === 'Completed'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {apt.status}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#343B38]/80">
                    <div className="flex items-center gap-2">
                      <CalendarIcon className="w-4 h-4 text-[#8BC43F]" />
                      <span><strong>Date:</strong> {apt.date} at {apt.time}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#8BC43F]" />
                      <span className="truncate"><strong>Location:</strong> {apt.clinic}</span>
                    </div>
                  </div>

                  <p className="text-xs text-gray-500 bg-[#F7F9F4] p-3 rounded-xl">
                    {apt.locationNotes}
                  </p>

                  {!isCancelled && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {isVideo && apt.meetingLink && (
                        <a
                          href={apt.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 rounded-full bg-[#8BC43F] hover:bg-[#7cb435] text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Join Video Call</span>
                          <ExternalLink className="w-3 h-3.5" />
                        </a>
                      )}
                      {isVideo && !apt.meetingLink && apt.status !== 'Completed' && (
                        <span className="text-[11px] text-gray-400">
                          No video room is attached to this older booking.
                        </span>
                      )}

                      {isPatient && apt.status !== 'Completed' && Number(apt.id) > 0 && (
                        confirmCancelId === apt.id ? (
                          <span className="inline-flex items-center gap-2 text-xs">
                            <span className="text-gray-500">Cancel this appointment?</span>
                            <button
                              type="button"
                              onClick={() => handleCancel(apt.id)}
                              disabled={cancellingId === apt.id}
                              className="px-3 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold disabled:opacity-60"
                            >
                              {cancellingId === apt.id ? 'Cancelling...' : 'Yes, cancel'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(null)}
                              className="px-3 py-1.5 rounded-full bg-white border border-gray-200 text-[11px] font-semibold text-gray-600"
                            >
                              Keep
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(apt.id)}
                            className="px-4 py-2 rounded-full border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Cancel</span>
                          </button>
                        )
                      )}
                    </div>
                  )}

                  {isVideo && apt.meetingLink && !isCancelled && (
                    <p className="text-[11px] text-gray-400">
                      Opens a secure Jitsi Meet room in a new tab. Share the room only with your doctor.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};
