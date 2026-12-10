import { Calendar, Home, User, Users } from 'lucide-react';
import type { ScreenName } from '../types/klu';

interface BottomNavProps {
  activeScreen: ScreenName;
  onNavigate: (screen: ScreenName) => void;
}

function NavBarsIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <rect x="4" y="13" width="3.6" height="7" rx="1.4" />
      <rect x="10.2" y="9" width="3.6" height="11" rx="1.4" />
      <rect x="16.4" y="4.5" width="3.6" height="15.5" rx="1.4" />
    </svg>
  );
}

const NAV_ITEMS: {
  id: ScreenName;
  match: ScreenName[];
  label: string;
  icon: typeof Home | typeof NavBarsIcon;
}[] = [
  { id: 'home', match: ['home', 'all-pages'], label: 'Home', icon: Home },
  {
    id: 'timetable',
    match: ['timetable', 'timetable-week', 'section-timetable', 'free-slots'],
    label: 'Timetable',
    icon: Calendar,
  },
  {
    id: 'attendance',
    match: ['attendance', 'attendance-subjects', 'attendance-weekly', 'attendance-calculator'],
    label: 'Attendance',
    icon: NavBarsIcon,
  },
  {
    id: 'friends',
    match: ['friends', 'classmate-profile', 'token-verify'],
    label: 'Friends',
    icon: Users,
  },
  {
    id: 'profile',
    match: ['profile', 'my-details', 'section-picker', 'privacy-permissions', 'help-support'],
    label: 'Profile',
    icon: User,
  },
];

export function BottomNav({ activeScreen, onNavigate }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 w-full bg-white/95 backdrop-blur-md border-t border-black/[0.08] shadow-[0_-6px_24px_rgba(0,0,0,0.07)] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 items-center gap-1 max-w-[640px] mx-auto">
        {NAV_ITEMS.map(({ id, match, label, icon: Icon }) => {
          const isActive = match.includes(activeScreen);
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={`min-h-[48px] flex flex-col items-center justify-center rounded-2xl py-1 px-1 transition-all duration-150 ${
                isActive
                  ? 'bg-[#FDECEF] text-[#E51926]'
                  : 'text-[#6B7280] hover:text-[#1A1A1E] active:bg-black/[0.03]'
              }`}
            >
              <Icon
                className="w-[20px] h-[20px] shrink-0"
                strokeWidth={isActive ? 2.4 : 1.9}
                fill={
                  id === 'attendance' || (isActive && (id === 'home' || id === 'friends' || id === 'profile'))
                    ? 'currentColor'
                    : 'none'
                }
              />
              <span
                className={`text-[10.5px] leading-tight mt-0.5 whitespace-nowrap ${
                  isActive ? 'font-bold text-[#C40D1B]' : 'font-medium text-[#4B5563]'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
