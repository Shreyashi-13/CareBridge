import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  HeartPulse,
  User,
  Users,
  ArrowRightLeft,
  RefreshCw,
  Bell,
  BellRing,
  Settings,
  CalendarClock,
  Pill
} from 'lucide-react';
import { Reminder } from '../services/api';

interface HeaderProps {
  currentTab: string;
  onNavigate: (tab: string) => void;
  onOpenLogin: () => void;
  onExploreDemo: () => void;
  isAuthenticated: boolean;
  userRole: 'patient' | 'caregiver';
  userName: string;
  onSwitchRole: () => void;
  onLogout: () => void;
  onManualSync?: () => void;
  isSyncing?: boolean;
  onOpenAccount?: () => void;
  reminders?: Reminder[];
  notificationsEnabled?: boolean;
  notificationsSupported?: boolean;
  onEnableNotifications?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onNavigate,
  onOpenLogin,
  onExploreDemo,
  isAuthenticated,
  userRole,
  userName,
  onSwitchRole,
  onLogout,
  onManualSync,
  isSyncing = false,
  onOpenAccount,
  reminders = [],
  notificationsEnabled = false,
  notificationsSupported = false,
  onEnableNotifications
}) => {
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!bellOpen) return;
    const close = (event: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [bellOpen]);

  useEffect(() => {
    setBellOpen(false);
  }, [currentTab, isAuthenticated]);

  const dueCount = reminders.filter((r) => r.status === 'overdue' || r.status === 'due').length;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-20 flex items-center justify-between gap-3">

        {/* LEFT: Logo & Subtitle */}
        <div
          onClick={() => onNavigate(isAuthenticated ? (userRole === 'caregiver' ? 'caregiver' : 'overview') : 'landing')}
          className="flex items-center gap-3 cursor-pointer group shrink-0"
        >
          <div className="w-10 h-10 rounded-full bg-[#8BC43F] flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-105">
            <HeartPulse className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-[#17324D] flex items-center gap-1.5">
              CareBridge <span className="text-[#8BC43F] text-sm font-semibold px-1.5 py-0.5 rounded bg-[#8BC43F]/15">AI</span>
            </div>
            <p className="hidden sm:block text-xs text-[#343B38]/70 font-medium tracking-wide">
              Your Personal Healthcare Companion
            </p>
          </div>
        </div>

        {/* CENTER: Website nav (landing) or live sync button (logged in) */}
        {isAuthenticated ? (
          <button
            type="button"
            onClick={onManualSync}
            title="Click to sync the latest data from the server"
            className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F7F9F4] hover:bg-[#8BC43F]/15 border border-[#8BC43F]/30 text-xs font-semibold text-[#3E754B] transition-all cursor-pointer active:scale-95"
          >
            <span className="w-2 h-2 rounded-full bg-[#8BC43F] animate-pulse" />
            <span>{userRole === 'caregiver' ? 'Caregiver Live Monitor' : 'Patient App'} • Live Sync</span>
            <RefreshCw className={`w-3.5 h-3.5 text-[#3E754B] ${isSyncing ? 'animate-spin' : ''}`} />
          </button>
        ) : (
          <nav className="hidden md:flex items-center gap-8">
            <button
              onClick={() => onNavigate('about')}
              className={`text-sm font-medium transition-colors hover:text-[#3E754B] ${currentTab === 'about' ? 'text-[#3E754B] font-semibold' : 'text-[#343B38]/80'}`}
            >
              About
            </button>
            <button
              onClick={() => onNavigate('how-it-works')}
              className={`text-sm font-medium transition-colors hover:text-[#3E754B] ${currentTab === 'how-it-works' ? 'text-[#3E754B] font-semibold' : 'text-[#343B38]/80'}`}
            >
              How It Works
            </button>
            <button
              onClick={() => onNavigate('features')}
              className={`text-sm font-medium transition-colors hover:text-[#3E754B] ${currentTab === 'features' ? 'text-[#3E754B] font-semibold' : 'text-[#343B38]/80'}`}
            >
              Features
            </button>
            <button
              onClick={() => onNavigate('emergency')}
              className="text-sm font-medium transition-colors hover:text-[#3E754B] text-[#343B38]/80"
            >
              Health Support
            </button>
            <button
              onClick={() => onNavigate('contact')}
              className={`text-sm font-medium transition-colors hover:text-[#3E754B] ${currentTab === 'contact' ? 'text-[#3E754B] font-semibold' : 'text-[#343B38]/80'}`}
            >
              Contact
            </button>
          </nav>
        )}

        {/* RIGHT: Login / account controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-2 sm:gap-2.5">

              {/* Reminders bell */}
              <div className="relative" ref={bellRef}>
                <button
                  type="button"
                  onClick={() => setBellOpen((v) => !v)}
                  title="Medicine and appointment reminders"
                  aria-label="Reminders"
                  className="relative p-2 rounded-full text-[#17324D] hover:bg-[#F7F9F4] border border-transparent hover:border-gray-200"
                >
                  {dueCount > 0 ? (
                    <BellRing className="w-4 h-4 text-[#3E754B]" />
                  ) : (
                    <Bell className="w-4 h-4 text-gray-500" />
                  )}
                  {reminders.length > 0 && (
                    <span
                      className={`absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold text-white flex items-center justify-center ${
                        dueCount > 0 ? 'bg-red-500' : 'bg-[#8BC43F]'
                      }`}
                    >
                      {reminders.length}
                    </span>
                  )}
                </button>

                {bellOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[86vw] bg-white rounded-2xl border border-gray-200 shadow-xl p-4 space-y-3 animate-pop-in origin-top-right z-50">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                      <p className="text-xs font-bold text-[#17324D]">Reminders</p>
                      <span className="text-[10px] text-gray-400">
                        {dueCount > 0 ? `${dueCount} due now` : 'All caught up'}
                      </span>
                    </div>

                    {reminders.length === 0 ? (
                      <p className="text-xs text-gray-400 py-3 text-center">
                        No medicine or appointment reminders right now.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {reminders.map((rem) => (
                          <button
                            key={rem.id}
                            type="button"
                            onClick={() => {
                              setBellOpen(false);
                              onNavigate(rem.type === 'appointment' ? 'appointments' : 'care-plan');
                            }}
                            className={`w-full text-left p-2.5 rounded-xl border flex items-start gap-2.5 ${
                              rem.status === 'overdue'
                                ? 'bg-red-50/70 border-red-200 hover:bg-red-50'
                                : rem.status === 'due'
                                ? 'bg-amber-50/70 border-amber-200 hover:bg-amber-50'
                                : 'bg-[#F7F9F4] border-gray-100 hover:bg-[#eef3e8]'
                            }`}
                          >
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                rem.type === 'appointment'
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-white text-[#3E754B] border border-gray-200'
                              }`}
                            >
                              {rem.type === 'appointment' ? (
                                <CalendarClock className="w-3.5 h-3.5" />
                              ) : (
                                <Pill className="w-3.5 h-3.5" />
                              )}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[11px] font-bold text-[#17324D] truncate">{rem.title}</span>
                              <span className="block text-[10px] text-gray-500 leading-snug">{rem.message}</span>
                              {rem.status === 'overdue' && (
                                <span className="inline-block mt-1 text-[9px] font-bold uppercase tracking-wider text-red-600">
                                  Overdue
                                </span>
                              )}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {notificationsSupported && onEnableNotifications && (
                      <button
                        type="button"
                        onClick={onEnableNotifications}
                        className={`w-full py-2 rounded-xl text-[11px] font-semibold border ${
                          notificationsEnabled
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-white border-gray-200 text-[#3E754B] hover:bg-[#F7F9F4]'
                        }`}
                      >
                        {notificationsEnabled ? 'Browser reminders are on' : 'Enable browser reminders'}
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button
                onClick={onSwitchRole}
                className={`flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${
                  userRole === 'caregiver'
                    ? 'bg-[#17324D] text-white border-[#17324D] hover:bg-black'
                    : 'bg-[#F7F9F4] text-[#17324D] border-gray-200 hover:border-[#8BC43F]'
                }`}
                title="Sign out and open the other role's login"
              >
                {userRole === 'caregiver' ? (
                  <>
                    <Users className="w-3.5 h-3.5 text-[#8BC43F]" />
                    <span className="hidden md:inline max-w-[140px] truncate">Caregiver: {userName}</span>
                    <span className="md:hidden">Caregiver</span>
                  </>
                ) : (
                  <>
                    <User className="w-3.5 h-3.5 text-[#8BC43F]" />
                    <span className="hidden md:inline max-w-[140px] truncate">Patient: {userName}</span>
                    <span className="md:hidden">Patient</span>
                  </>
                )}
                <ArrowRightLeft className="w-3 h-3 text-gray-400" />
              </button>

              <button
                onClick={() => onNavigate(userRole === 'caregiver' ? 'caregiver' : 'overview')}
                className="hidden lg:inline text-xs font-semibold text-[#3E754B] hover:underline px-2"
              >
                {userRole === 'caregiver' ? 'Family Hub' : 'Dashboard'}
              </button>

              {onOpenAccount && (
                <button
                  onClick={onOpenAccount}
                  title="Account settings"
                  aria-label="Account settings"
                  className="p-2 rounded-full text-gray-500 hover:text-[#17324D] hover:bg-[#F7F9F4]"
                >
                  <Settings className="w-4 h-4" />
                </button>
              )}

              <button
                onClick={onLogout}
                className="text-xs text-gray-400 hover:text-red-600 transition-colors"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                onClick={onOpenLogin}
                className="text-sm font-medium text-[#17324D] hover:text-[#3E754B] transition-colors px-3 py-1.5"
              >
                Login
              </button>
              <button
                onClick={onExploreDemo}
                className="px-5 py-2.5 rounded-full bg-[#8BC43F] hover:bg-[#7cb435] text-white text-sm font-semibold shadow-sm transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center gap-2"
              >
                <Activity className="w-4 h-4" />
                <span>Get Started</span>
              </button>
            </div>
          )}
        </div>

      </div>
    </header>
  );
};
