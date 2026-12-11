import {
  BarChart2,
  Bell,
  BookOpen,
  BookMarked,
  Calendar,
  CalendarDays,
  CreditCard,
  FileCheck2,
  GraduationCap,
  Home,
  LogOut,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { KluLogo, KluWordmark, StudentAvatar } from './BrandMark';
import { PWAInstallButton } from './PWAInstallBanner';
import type { ScreenName, UserProfile } from '../types/klu';

interface DesktopSidebarProps {
  activeScreen: ScreenName;
  profile: UserProfile;
  unreadCount: number;
  isAdmin: boolean;
  onNavigate: (screen: ScreenName) => void;
  onLogout: () => void;
}

const SIDEBAR_ITEMS: {
  id: ScreenName;
  match: ScreenName[];
  label: string;
  icon: typeof Home;
}[] = [
  { id: 'home', match: ['home'], label: 'Home Portal', icon: Home },
  {
    id: 'study-hub',
    match: [
      'study-hub',
      'pyq-categories',
      'pyq-subject',
      'pyq-exam',
      'pyq-viewer',
      'pyq-search',
      'pyq-bookmarks',
      'study-materials',
    ],
    label: 'Study Hub (PYQs)',
    icon: BookMarked,
  },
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
    id: 'assessment-hub',
    match: ['assessment-hub'],
    label: 'Assessment Hub',
    icon: FileCheck2,
  },
  {
    id: 'fees-hub',
    match: ['fees-hub', 'student-services'],
    label: 'Fees & Requests',
    icon: CreditCard,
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
    match: ['friends', 'classmate-profile'],
    label: 'Friends & Classmates',
    icon: Users,
  },
  { id: 'notifications', match: ['notifications'], label: 'Notifications', icon: Bell },
  {
    id: 'admin-dashboard',
    match: [
      'admin-dashboard',
      'admin-upload',
      'admin-ocr-review',
      'admin-question-review',
      'admin-pyq-manage',
      'admin-subjects',
      'admin-data-import',
    ],
    label: 'Admin Console',
    icon: ShieldCheck,
  },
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
  isAdmin,
  onNavigate,
  onLogout,
}: DesktopSidebarProps) {
  return (
    <aside className="hidden lg:flex lg:w-[272px] lg:shrink-0 lg:flex-col lg:justify-between bg-white border-r border-[#236CA9]/10 px-4 py-5 sticky top-0 h-dvh overflow-y-auto">
      <div>
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="w-full flex items-center gap-3 px-2 pb-4 border-b border-[#236CA9]/10 text-left"
        >
          <KluLogo className="w-10 h-10" />
          <div className="min-w-0">
            <KluWordmark size="sm" />
            <p className="text-[11px] text-[#778391] font-medium truncate">
              KL University • Study Hub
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
                    ? 'bg-[#EAF5FF] text-[#236CA9] font-bold'
                    : 'text-[#5E6D7E] font-medium hover:bg-[#F5F7FA] hover:text-[#202A35]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-[17px] h-[17px] shrink-0" strokeWidth={isActive ? 2.4 : 2} />
                  <span className="truncate">{label}</span>
                </span>
                {id === 'notifications' && unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#4A9DE3] text-white text-[10.5px] font-bold tabular-nums">
                    {unreadCount}
                  </span>
                )}
                {id === 'admin-dashboard' && isAdmin && (
                  <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                    Admin
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-3.5 mt-3 border-t border-[#236CA9]/10 space-y-2">
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="w-full p-2.5 rounded-2xl bg-[#F5F7FA] hover:bg-[#EAF5FF] flex items-center gap-2.5 text-left transition-colors"
        >
          <StudentAvatar
            photoUrl={profile.photoUrl}
            name={profile.name}
            sizeClass="w-10 h-10"
          />
          <div className="min-w-0 flex-1">
            <p className="font-display text-[13px] font-bold text-[#202A35] truncate">
              {profile.name}
            </p>
            <p className="text-[11px] text-[#778391] truncate tabular-nums">
              {profile.branch} ({profile.program}) · {profile.section || 'No Sec'}
            </p>
          </div>
        </button>

        <PWAInstallButton variant="sidebar" />

        <button
          type="button"
          onClick={onLogout}
          className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-[13px] font-semibold text-[#236CA9] hover:bg-[#EAF5FF] transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
