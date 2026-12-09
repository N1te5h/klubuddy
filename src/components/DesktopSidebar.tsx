import {
  BarChart2,
  Bell,
  BookOpen,
  Calendar,
  CalendarDays,
  GraduationCap,
  Home,
  LayoutGrid,
  LogOut,
  User,
  Users,
} from 'lucide-react';
import { KluCapIcon, KluWordmark, StudentAvatar } from './BrandMark';
import { PWAInstallButton } from './PWAInstallBanner';
import type { ScreenName, UserProfile } from '../types/klu';

interface DesktopSidebarProps {
  activeScreen: ScreenName;
  profile: UserProfile;
  unreadCount: number;
  onNavigate: (screen: ScreenName) => void;
  onLogout: () => void;
}

const SIDEBAR_ITEMS: {
  id: ScreenName;
  match: ScreenName[];
  label: string;
  icon: typeof Home;
}[] = [
  { id: 'home', match: ['home'], label: 'Home', icon: Home },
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
    icon: BarChart2,
  },
  {
    id: 'subjects',
    match: [
      'subjects',
      'subject-detail',
      'course-materials',
      'syllabus-view',
      'reg-option-forms',
      'foreign-languages',
      'branch-curriculum',
    ],
    label: 'Subjects & Courses',
    icon: BookOpen,
  },
  {
    id: 'faculty-directory',
    match: ['faculty-directory', 'faculty-detail', 'department-faculty'],
    label: 'Faculty Directory',
    icon: GraduationCap,
  },
  {
    id: 'academic-calendar',
    match: ['academic-calendar', 'term-schedule', 'exam-schedule', 'holidays-calendar'],
    label: 'Academic Calendar',
    icon: CalendarDays,
  },
  {
    id: 'friends',
    match: ['friends', 'classmate-profile', 'token-verify'],
    label: 'Classmates & Tokens',
    icon: Users,
  },
  { id: 'notifications', match: ['notifications'], label: 'Notifications', icon: Bell },
  { id: 'all-pages', match: ['all-pages'], label: 'All 36 Pages', icon: LayoutGrid },
  {
    id: 'profile',
    match: ['profile', 'my-details', 'section-picker', 'privacy-permissions', 'help-support'],
    label: 'Profile & Settings',
    icon: User,
  },
];

export function DesktopSidebar({
  activeScreen,
  profile,
  unreadCount,
  onNavigate,
  onLogout,
}: DesktopSidebarProps) {
  return (
    <aside className="hidden lg:flex lg:w-[264px] lg:shrink-0 lg:flex-col lg:justify-between bg-white border-r border-black/[0.06] px-4 py-5 sticky top-0 h-dvh overflow-y-auto">
      <div>
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="w-full flex items-center gap-3 px-2 pb-4 border-b border-black/[0.06] text-left"
        >
          <div className="w-10 h-10 rounded-full bg-[#C40D1B] flex items-center justify-center shrink-0 shadow-[0_3px_10px_rgba(196,13,27,0.28)]">
            <KluCapIcon className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <KluWordmark size="sm" />
            <p className="text-[11px] text-[#6B7280] font-medium truncate">
              KL University • Y26 Hub
            </p>
          </div>
        </button>

        <nav aria-label="Desktop Navigation" className="mt-3.5 space-y-1">
          {SIDEBAR_ITEMS.map(({ id, match, label, icon: Icon }) => {
            const isActive = match.includes(activeScreen);
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className={`w-full h-10 px-3 rounded-xl flex items-center justify-between text-[13.5px] transition-colors ${
                  isActive
                    ? 'bg-[#FDECEF] text-[#C40D1B] font-bold'
                    : 'text-[#4B5563] font-medium hover:bg-[#FAF9FA] hover:text-[#1A1A1E]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-[17px] h-[17px] shrink-0" strokeWidth={isActive ? 2.4 : 2} />
                  <span className="truncate">{label}</span>
                </span>
                {id === 'notifications' && unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#E51926] text-white text-[10.5px] font-bold tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-3.5 mt-3 border-t border-black/[0.06] space-y-2">
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="w-full p-2.5 rounded-2xl bg-[#FAF9FA] hover:bg-[#FDECEF]/50 flex items-center gap-2.5 text-left transition-colors"
        >
          <StudentAvatar
            photoUrl={profile.photoUrl}
            name={profile.name}
            sizeClass="w-10 h-10"
          />
          <div className="min-w-0 flex-1">
            <p className="font-display text-[13px] font-bold text-[#1A1A1E] truncate">
              {profile.name}
            </p>
            <p className="text-[11px] text-[#6B7280] truncate tabular-nums">
              {profile.branch} ({profile.program}) · {profile.section || 'No Sec'}
            </p>
          </div>
        </button>

        <PWAInstallButton variant="sidebar" />

        <button
          type="button"
          onClick={onLogout}
          className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-[13px] font-semibold text-[#C40D1B] hover:bg-[#FDECEF] transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
