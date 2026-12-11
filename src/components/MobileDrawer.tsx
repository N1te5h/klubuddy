import {
  BarChart2,
  Bell,
  BookMarked,
  BookOpen,
  Calendar,
  CalendarDays,
  ChevronRight,
  CreditCard,
  FileCheck2,
  FileSpreadsheet,
  GraduationCap,
  HelpCircle,
  LogOut,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { StudentAvatar } from './BrandMark';
import type { ScreenName, UserProfile } from '../types/klu';

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  isAdmin: boolean;
  onNavigate: (screen: ScreenName) => void;
  onLogout: () => void;
}

export function MobileDrawer({
  open,
  onClose,
  profile,
  isAdmin,
  onNavigate,
  onLogout,
}: MobileDrawerProps) {
  if (!open) return null;

  const go = (screen: ScreenName) => {
    onClose();
    onNavigate(screen);
  };

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden flex"
      role="dialog"
      aria-modal="true"
      aria-label="KLEF Portal Menu"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-[84%] max-w-[330px] h-full bg-[#F5F7FA] shadow-2xl flex flex-col overflow-y-auto pb-8">
        {/* Top Blue Student Card matching attached drawer screenshot */}
        <div className="p-3 bg-white">
          <div className="rounded-2xl bg-gradient-to-r from-[#236CA9] to-[#4A9DE3] p-3.5 text-white relative overflow-hidden shadow-md">
            <button
              type="button"
              aria-label="Close drawer"
              onClick={onClose}
              className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white/15 flex items-center justify-center text-white hover:bg-white/25"
            >
              <X className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => go('my-details')}
              className="w-full flex items-center gap-3 text-left pr-6"
            >
              <StudentAvatar
                photoUrl={profile.photoUrl}
                name={profile.name}
                sizeClass="w-12 h-12"
              />
              <div className="min-w-0 flex-1">
                <p className="font-display text-[15px] font-extrabold truncate">
                  {profile.name}
                </p>
                <p className="text-[12px] text-white/90 tabular-nums mt-0.5">
                  {profile.regNo}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-white/85 shrink-0" />
            </button>
          </div>

          {/* 3 Quick Action Circles: My Account | Support | Sign Out */}
          <div className="mt-3 rounded-2xl border border-[#236CA9]/10 bg-white px-2 py-2.5 grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => go('profile')}
              className="flex flex-col items-center gap-1 py-1 rounded-xl hover:bg-[#EAF5FF] transition-colors"
            >
              <span className="w-9 h-9 rounded-full bg-[#EAF5FF] text-[#236CA9] flex items-center justify-center">
                <User className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-semibold text-[#202A35]">My Account</span>
            </button>
            <button
              type="button"
              onClick={() => go('help-support')}
              className="flex flex-col items-center gap-1 py-1 rounded-xl hover:bg-[#EAF5FF] transition-colors"
            >
              <span className="w-9 h-9 rounded-full bg-[#EAF5FF] text-[#236CA9] flex items-center justify-center">
                <HelpCircle className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-semibold text-[#202A35]">Support</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="flex flex-col items-center gap-1 py-1 rounded-xl hover:bg-[#EAF5FF] transition-colors"
            >
              <span className="w-9 h-9 rounded-full bg-[#EAF5FF] text-[#236CA9] flex items-center justify-center">
                <LogOut className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-semibold text-[#202A35]">Sign Out</span>
            </button>
          </div>
        </div>

        <div className="px-3 mt-2 space-y-3">
          {/* Study Hub & PYQs */}
          <div className="rounded-2xl bg-white border border-[#236CA9]/12 p-3 space-y-1">
            <p className="font-display text-[13px] font-extrabold text-[#202A35] px-1 pb-1">
              KLEF Study Hub (PYQs)
            </p>
            {[
              { id: 'study-hub' as ScreenName, label: 'Study Hub Home', icon: BookMarked },
              { id: 'pyq-search' as ScreenName, label: 'Search PYQs & Question Bank', icon: BookOpen },
              { id: 'study-materials' as ScreenName, label: 'Notes & Study Materials', icon: FileSpreadsheet },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                className="w-full px-1.5 py-2 rounded-xl flex items-center justify-between hover:bg-[#EAF5FF] transition-colors"
              >
                <span className="flex items-center gap-2.5 text-[13px] font-medium text-[#202A35]">
                  <span className="w-8 h-8 rounded-full bg-[#EAF5FF] text-[#4A9DE3] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  {label}
                </span>
                <ChevronRight className="w-4 h-4 text-[#778391]" />
              </button>
            ))}
          </div>

          {/* Daily Routine */}
          <div className="rounded-2xl bg-white border border-[#236CA9]/12 p-3 space-y-1">
            <p className="font-display text-[13px] font-extrabold text-[#202A35] px-1 pb-1">
              Daily Routine
            </p>
            {[
              { id: 'attendance' as ScreenName, label: 'Attendance', icon: BarChart2 },
              { id: 'timetable' as ScreenName, label: 'Timetable', icon: Calendar },
              { id: 'subjects' as ScreenName, label: 'Enrolled Courses', icon: BookOpen },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                className="w-full px-1.5 py-2 rounded-xl flex items-center justify-between hover:bg-[#EAF5FF] transition-colors"
              >
                <span className="flex items-center gap-2.5 text-[13px] font-medium text-[#202A35]">
                  <span className="w-8 h-8 rounded-full bg-[#EAF5FF] text-[#4A9DE3] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  {label}
                </span>
                <ChevronRight className="w-4 h-4 text-[#778391]" />
              </button>
            ))}
          </div>

          {/* Campus & Events */}
          <div className="rounded-2xl bg-white border border-[#236CA9]/12 p-3 space-y-1">
            <p className="font-display text-[13px] font-extrabold text-[#202A35] px-1 pb-1">
              Campus &amp; Events
            </p>
            {[
              { id: 'notifications' as ScreenName, label: 'Notifications', icon: Bell },
              { id: 'holidays-calendar' as ScreenName, label: 'Holidays & Breaks', icon: CalendarDays },
              { id: 'faculty-directory' as ScreenName, label: 'Faculty Directory', icon: GraduationCap },
              { id: 'friends' as ScreenName, label: 'Friends & Classmates', icon: Users },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                className="w-full px-1.5 py-2 rounded-xl flex items-center justify-between hover:bg-[#EAF5FF] transition-colors"
              >
                <span className="flex items-center gap-2.5 text-[13px] font-medium text-[#202A35]">
                  <span className="w-8 h-8 rounded-full bg-[#EAF5FF] text-[#4A9DE3] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  {label}
                </span>
                <ChevronRight className="w-4 h-4 text-[#778391]" />
              </button>
            ))}
          </div>

          {/* Assessment, Finance & Student Services */}
          <div className="rounded-2xl bg-white border border-[#236CA9]/12 p-3 space-y-1">
            <p className="font-display text-[13px] font-extrabold text-[#202A35] px-1 pb-1">
              Assessment, Finance &amp; Services
            </p>
            {[
              { id: 'assessment-hub' as ScreenName, label: 'Assessment Hub & Exams', icon: FileCheck2 },
              { id: 'fees-hub' as ScreenName, label: 'Fees & Receipts', icon: CreditCard },
              { id: 'student-services' as ScreenName, label: 'Student Request Services', icon: HelpCircle },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                className="w-full px-1.5 py-2 rounded-xl flex items-center justify-between hover:bg-[#EAF5FF] transition-colors"
              >
                <span className="flex items-center gap-2.5 text-[13px] font-medium text-[#202A35]">
                  <span className="w-8 h-8 rounded-full bg-[#EAF5FF] text-[#4A9DE3] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  {label}
                </span>
                <ChevronRight className="w-4 h-4 text-[#778391]" />
              </button>
            ))}
          </div>

          {/* Admin Console */}
          <div className="rounded-2xl bg-white border border-[#236CA9]/15 p-3">
            <button
              type="button"
              onClick={() => go('admin-dashboard')}
              className="w-full px-1.5 py-2 rounded-xl flex items-center justify-between hover:bg-[#EAF5FF] transition-colors"
            >
              <span className="flex items-center gap-2.5 text-[13px] font-bold text-[#236CA9]">
                <span className="w-8 h-8 rounded-full bg-[#236CA9] text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                {isAdmin ? 'Admin PYQ Console' : 'Admin Sign-In & Console'}
              </span>
              <ChevronRight className="w-4 h-4 text-[#236CA9]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
