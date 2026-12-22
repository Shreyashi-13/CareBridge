import React from 'react';
import { Siren, Phone, CheckCircle2, BellRing } from 'lucide-react';
import { CaregiverNotification } from '../types';

interface SosAlertBannerProps {
  alert: CaregiverNotification;
  patientName: string;
  acknowledging?: boolean;
  onAcknowledge: (alertId: string) => void;
  notificationsSupported?: boolean;
  notificationsEnabled?: boolean;
  onEnableNotifications?: () => void;
}

export const SosAlertBanner: React.FC<SosAlertBannerProps> = ({
  alert,
  patientName,
  acknowledging = false,
  onAcknowledge,
  notificationsSupported = false,
  notificationsEnabled = false,
  onEnableNotifications
}) => {
  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 pt-5">
      <div
        role="alert"
        aria-live="assertive"
        className="rounded-3xl bg-red-600 text-white shadow-lg shadow-red-600/20 border-2 border-red-700 overflow-hidden relative animate-fade-in-up"
      >
        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-red-500/50 blur-2xl pointer-events-none" />
        <div className="relative p-5 sm:p-6 flex flex-col md:flex-row md:items-center gap-5">
          <div className="flex items-start gap-4 flex-1 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center shrink-0">
              <Siren className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] bg-white text-red-700 px-2 py-0.5 rounded-full">
                  Emergency SOS
                </span>
                <span className="text-[11px] font-semibold text-red-100">{alert.time}</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold leading-snug">
                {patientName} needs help now
              </h2>
              <p className="text-sm text-red-50 leading-relaxed break-words">
                {alert.message}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 md:flex-col md:items-stretch shrink-0">
            <button
              type="button"
              onClick={() => onAcknowledge(alert.id)}
              disabled={acknowledging}
              className="px-4 py-2.5 rounded-full bg-white text-red-700 hover:bg-red-50 text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{acknowledging ? 'Saving...' : 'Acknowledge Alert'}</span>
            </button>
            <a
              href="tel:112"
              className="px-4 py-2.5 rounded-full bg-red-800 hover:bg-red-900 text-white text-xs font-bold border border-red-400 inline-flex items-center justify-center gap-2"
            >
              <Phone className="w-4 h-4" />
              <span>Call 112</span>
            </a>
            {notificationsSupported && onEnableNotifications && !notificationsEnabled && (
              <button
                type="button"
                onClick={onEnableNotifications}
                className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold border border-white/30 inline-flex items-center justify-center gap-2"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Enable browser alerts</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
