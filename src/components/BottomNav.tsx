import React from 'react';
import { LayoutDashboard, ClipboardCheck, BookHeart, Users, ShieldAlert, Calendar } from 'lucide-react';

interface BottomNavProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  userRole: 'patient' | 'caregiver';
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentTab, onSelectTab, userRole }) => {
  // Caregivers monitor only. The SOS tab is for patients only.
  const items =
    userRole === 'caregiver'
      ? [
          { id: 'caregiver', label: 'Hub', icon: Users },
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'care-plan', label: 'Care Plan', icon: ClipboardCheck },
          { id: 'appointments', label: 'Visits', icon: Calendar },
        ]
      : [
          { id: 'overview', label: 'Home', icon: LayoutDashboard },
          { id: 'care-plan', label: 'Plan', icon: ClipboardCheck },
          { id: 'journal', label: 'Journal', icon: BookHeart },
          { id: 'caregiver', label: 'Sync', icon: Users },
          { id: 'emergency', label: 'SOS', icon: ShieldAlert },
        ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200 px-2 py-1.5 flex items-center justify-around shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
      {items.map((item) => {
        const Icon = item.icon;
        const active = currentTab === item.id;
        const isSos = item.id === 'emergency';
        return (
          <button
            key={item.id}
            onClick={() => onSelectTab(item.id)}
            className={`flex-1 max-w-[96px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 rounded-2xl transition-all ${
              active
                ? isSos
                  ? 'text-red-600 bg-red-50 font-bold'
                  : 'text-[#3E754B] bg-[#F7F9F4] font-bold'
                : isSos
                ? 'text-red-500/80'
                : 'text-gray-500 hover:text-[#17324D]'
            }`}
          >
            <Icon className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] leading-tight">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
