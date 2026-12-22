import React from 'react';
import {
  LayoutDashboard,
  FileText,
  Calendar,
  TrendingUp,
  AlertTriangle,
  BookOpen,
  CheckSquare,
  LogOut,
  Users,
  Shield,
  Settings,
  ArrowRightLeft
} from 'lucide-react';
import { PatientProfile } from '../types';

interface SidebarProps {
  currentTab: string;
  profile: PatientProfile;
  userRole: 'patient' | 'caregiver';
  userName: string;
  onNavigate: (tab: string) => void;
  pendingTasksCount: number;
  criticalRecordsCount: number;
  onOpenProfileModal: () => void;
  onSwitchRole: () => void;
  onLogout: () => void;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  profile,
  userRole,
  userName,
  onNavigate,
  pendingTasksCount,
  criticalRecordsCount,
  onOpenProfileModal,
  onSwitchRole,
  onLogout
}) => {
  const patientMenuItems = [
    { id: 'overview', label: 'Health Overview', icon: LayoutDashboard },
    {
      id: 'records',
      label: 'Medical Records',
      icon: FileText,
      badge: criticalRecordsCount > 0 ? `${criticalRecordsCount}` : undefined,
      badgeColor: 'bg-red-100 text-red-800'
    },
    { id: 'journal', label: 'Daily Health Journal', icon: BookOpen },
    { id: 'trends', label: 'Health Trends', icon: TrendingUp },
    {
      id: 'care-plan',
      label: 'Care Plan',
      icon: CheckSquare,
      badge: pendingTasksCount > 0 ? `${pendingTasksCount}` : undefined,
      badgeColor: 'bg-[#8BC43F]/20 text-[#3E754B]'
    },
    {
      id: 'caregiver',
      label: 'Caregiver Sync',
      icon: Users
    },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    {
      id: 'emergency',
      label: 'Emergency',
      icon: AlertTriangle,
      badge: 'SOS',
      badgeColor: 'bg-red-500 text-white font-bold animate-pulse'
    },
  ];

  // Caregivers monitor the patient. They cannot send SOS or edit patient data.
  const caregiverMenuItems = [
    {
      id: 'caregiver',
      label: 'Family Hub',
      icon: Users,
      badge: 'Live',
      badgeColor: 'bg-emerald-100 text-[#3E754B] font-bold'
    },
    { id: 'overview', label: 'Patient Overview', icon: LayoutDashboard },
    { id: 'trends', label: 'Health Trends', icon: TrendingUp },
    {
      id: 'care-plan',
      label: 'Care Plan',
      icon: CheckSquare,
      badge: pendingTasksCount > 0 ? `${pendingTasksCount}` : undefined,
      badgeColor: 'bg-blue-50 text-blue-700'
    },
    { id: 'records', label: 'Lab Reports', icon: FileText },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
  ];

  const menuItems = userRole === 'caregiver' ? caregiverMenuItems : patientMenuItems;

  return (
    <aside className="hidden lg:flex w-64 bg-white border-r border-gray-200/80 min-h-[calc(100vh-5rem)] flex-col justify-between py-6 px-4">
      <div className="space-y-6">

        {/* Profile header based on role */}
        {userRole === 'caregiver' ? (
          <div className="px-3 py-3 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">
                Caregiver Session
              </span>
              <button
                onClick={onSwitchRole}
                className="text-[10px] text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                title="Switch to the patient account"
              >
                <ArrowRightLeft className="w-2.5 h-2.5" /> Switch
              </button>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#17324D] text-white flex items-center justify-center font-bold text-sm shrink-0">
                {initials(userName || 'Caregiver')}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#17324D] truncate">{userName || 'Caregiver'}</p>
                <p className="text-xs text-gray-500 truncate" title={profile.name ? `Monitoring: ${profile.name}` : 'No patient linked yet'}>
                  {profile.name && profile.name !== 'Guest' ? `Monitoring: ${profile.name}` : 'No patient linked yet'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div
            onClick={onOpenProfileModal}
            className="px-3 py-3 rounded-2xl bg-[#F7F9F4] border border-gray-100 flex items-center justify-between cursor-pointer hover:border-[#8BC43F] transition-all group"
            title="Click to edit health profile & allergies"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#17324D] text-white flex items-center justify-center font-bold text-sm shrink-0">
                {initials(profile.name)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-bold text-[#17324D] truncate">{profile.name}</p>
                  <Settings className="w-3 h-3 text-gray-400 group-hover:text-[#3E754B]" />
                </div>
                <p className="text-xs text-gray-500 truncate">
                  {profile.age > 0 ? `${profile.age} yrs • ` : ''}{profile.bloodGroup}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="text-[10px] font-bold text-[#3E754B] bg-[#8BC43F]/20 px-1.5 py-0.5 rounded">
                {profile.adherenceScore}
              </span>
            </div>
          </div>
        )}

        {/* Navigation list */}
        <nav className="space-y-1">
          <div className="px-3 flex items-center justify-between mb-2">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              {userRole === 'caregiver' ? 'Caregiver Views' : 'Navigation'}
            </p>
            <button
              onClick={onSwitchRole}
              className="text-[10px] font-semibold text-[#3E754B] hover:underline"
            >
              {userRole === 'caregiver' ? 'Patient login' : 'Caregiver login'}
            </button>
          </div>

          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            const isEmergency = item.id === 'emergency';
            const isCaregiver = item.id === 'caregiver';

            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all group border-l-4 ${
                  isActive
                    ? isEmergency
                      ? 'bg-red-50 text-red-700 font-semibold border-red-200 border-l-red-500'
                      : isCaregiver
                      ? 'bg-blue-50 text-blue-900 font-semibold border-blue-200 border-l-blue-600'
                      : 'bg-[#F7F9F4] text-[#3E754B] font-semibold border-transparent border-l-[#8BC43F] shadow-2xs'
                    : 'border-transparent text-[#343B38]/85 hover:bg-gray-50 hover:text-[#17324D]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive
                      ? isEmergency ? 'text-red-600' : isCaregiver ? 'text-blue-700' : 'text-[#3E754B]'
                      : 'text-gray-400 group-hover:text-[#17324D]'
                  }`} />
                  <span className="truncate">{item.label}</span>
                </span>

                {item.badge && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0 ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer info & sign out */}
      <div className="pt-6 border-t border-gray-100 space-y-3 px-1">
        <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-100/80">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#3E754B] mb-1">
            <Shield className="w-3.5 h-3.5 text-[#8BC43F]" />
            <span>OpenFDA & Telemetry Synced</span>
          </div>
          <p className="text-[11px] text-[#343B38]/70 leading-tight">
            {userRole === 'caregiver'
              ? `Viewing ${profile.name}'s shared care data.`
              : `Connected with ${profile.emergencyCaregiverName}.`}
          </p>
        </div>

        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-gray-500 hover:text-red-600 hover:bg-red-50/50 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Exit to Website</span>
        </button>
      </div>
    </aside>
  );
};
