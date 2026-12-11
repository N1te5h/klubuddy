import {
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  BookMarked,
  BookOpen,
  Calendar,
  CalendarDays,
  ChevronRight,
  CreditCard,
  FileCheck2,
  FileSearch,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  HelpCircle,
  IdCard,
  Menu,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { KluLogo, KluWordmark, StudentAvatar } from '../components/BrandMark';
import { PWAInstallButton } from '../components/PWAInstallBanner';
import { deriveClusterFromSection } from '../services/kluDatabase';
import { computeOverallAttendance } from '../services/kluStore';
import type {
  ScreenName,
  Subject,
  TimetableSlot,
  UserProfile,
} from '../types/klu';

interface HomeScreenProps {
  profile: UserProfile;
  subjects: Subject[];
  todayClasses: TimetableSlot[];
  unreadCount: number;
  onOpenDrawer: () => void;
  onNavigate: (screen: ScreenName) => void;
}

export function HomeScreen({
  profile,
  subjects,
  todayClasses,
  unreadCount,
  onOpenDrawer,
  onNavigate,
}: HomeScreenProps) {
  const overallPct = computeOverallAttendance(subjects);

  const firstName = profile.name.split(/\s+/)[0] || 'Student';
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  const activeCluster = profile.cluster || deriveClusterFromSection(profile.section);
  const sectionBadgeLabel = profile.section || 'Section Not Set';

  const serviceTiles: { id: ScreenName; label: string; icon: typeof BookOpen }[] = [
    { id: 'subjects', label: 'Courses', icon: BookOpen },
    { id: 'faculty-directory', label: 'Faculty', icon: GraduationCap },
    { id: 'pyq-search', label: 'PYQ Search', icon: FileSearch },
    { id: 'pyq-categories', label: 'PYQ Library', icon: BookMarked },
    { id: 'study-materials', label: 'Unit Notes', icon: FileText },
    { id: 'pyq-bookmarks', label: 'Saved PYQs', icon: Bookmark },
    { id: 'academic-calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'student-services', label: 'Requests', icon: HelpCircle },
  ];

  const assessmentTiles: { label: string; icon: typeof IdCard; tint: string }[] = [
    { label: 'Admit Card', icon: IdCard, tint: 'bg-[#FFEAEA] text-[#E11D48] border-[#FDA4AF]' },
    { label: 'Exam Form', icon: FileCheck2, tint: 'bg-[#F3E8FF] text-[#7C3AED] border-[#D8B4FE]' },
    { label: 'Report Card', icon: FileSpreadsheet, tint: 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]' },
    { label: 'Seating Plan', icon: Users, tint: 'bg-[#EAF5FF] text-[#236CA9] border-[#93C5FD]' },
  ];

  return (
    <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
      {/* Top Blue Rounded Mobile Header */}
      <header className="lg:hidden px-3 pt-2.5">
        <div className="rounded-[24px] bg-gradient-to-r from-[#236CA9] via-[#3A8AD1] to-[#4A9DE3] px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-[0_6px_20px_rgba(35,108,169,0.22)] text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open menu drawer"
              onClick={onOpenDrawer}
              className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center bg-white/10 hover:bg-white/20 active:scale-95 transition-all shrink-0"
            >
              <Menu className="w-5 h-5 text-white" strokeWidth={2.4} />
            </button>
            <KluLogo className="w-10 h-10" />
            <div className="min-w-0">
              <div className="leading-none">
                <KluWordmark size="sm" light />
              </div>
              <p className="text-[11px] text-white/85 font-medium leading-tight mt-0.5 truncate">
                KL University (KLEF)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton variant="pill" />
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => onNavigate('notifications')}
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition-all"
            >
              <Bell className="w-5 h-5 text-white" strokeWidth={2.2} />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#F59E0B] ring-2 ring-[#236CA9]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Greeting Banner + Quick Search Trigger */}
      <section className="px-3.5 pt-3 pb-3 lg:px-0 lg:pt-1 lg:pb-4">
        <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-white via-[#F5FAFF] to-[#E2F0FE] border border-[#236CA9]/10 shadow-[0_4px_18px_rgba(35,108,169,0.06)] px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-[#5E6D7E]">{greeting}</p>
            <h1 className="font-display text-[20px] lg:text-[26px] font-extrabold text-[#202A35] leading-tight truncate mt-0.5">
              {firstName} <span className="text-[#236CA9]">({profile.regNo})</span>
            </h1>
            <p className="text-[12px] lg:text-[13px] font-medium text-[#5E6D7E] mt-1 tabular-nums truncate">
              B.Tech {profile.branch} • {profile.yearBatch}
              {activeCluster ? ` • Cluster ${activeCluster}` : ''} • {sectionBadgeLabel}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              aria-label="Search PYQs and Question Bank"
              onClick={() => onNavigate('pyq-search')}
              className="w-10 h-10 rounded-full bg-white border border-[#236CA9]/15 shadow-xs flex items-center justify-center text-[#236CA9] hover:bg-[#EAF5FF] active:scale-95 transition-all"
              title="Search PYQs & Question Bank"
            >
              <Search className="w-4.5 h-4.5" strokeWidth={2.2} />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="hidden lg:flex relative h-10 px-4 rounded-full bg-white border border-[#236CA9]/15 shadow-xs items-center gap-2 text-[13px] font-semibold text-[#202A35] hover:bg-[#EAF5FF]"
            >
              <Bell className="w-4 h-4 text-[#236CA9]" />
              <span>Alerts</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#236CA9] text-white text-[10.5px] font-bold tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label="Open Profile"
              className="shrink-0 active:scale-95 transition-transform"
            >
              <StudentAvatar
                photoUrl={profile.photoUrl}
                name={profile.name}
                sizeClass="w-11 h-11 lg:w-[50px] lg:h-[50px]"
                bordered
              />
            </button>
          </div>
        </div>
      </section>

      {/* Section prompt if user hasn't picked a section */}
      {!profile.section && (
        <div className="px-3.5 lg:px-0 mb-3">
          <button
            type="button"
            onClick={() => onNavigate('section-picker')}
            className="w-full rounded-2xl bg-[#EAF5FF] border border-[#236CA9]/20 px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#DCEEFF] transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Sparkles className="w-4 h-4 text-[#236CA9] shrink-0" />
              <p className="text-[12px] font-bold text-[#1A5282] truncate">
                Select your Cluster &amp; Section to load your automated timetable
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-[#236CA9] shrink-0" />
          </button>
        </div>
      )}

      {/* Pastel Quick Action Cards */}
      <section className="px-3.5 lg:px-0 space-y-2.5">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="relative overflow-hidden rounded-[18px] bg-[#FCE7EA] border border-[#FDA4AF]/40 p-3.5 text-left flex items-center justify-between gap-2 shadow-xs hover:brightness-[0.98] active:scale-[0.98] transition-all"
          >
            <div className="min-w-0 relative z-10">
              <p className="font-display text-[15px] font-extrabold text-[#202A35]">
                Attendance
              </p>
              <p className="text-[11.5px] font-semibold text-[#9F1239] mt-0.5 truncate">
                {overallPct !== null ? `${overallPct}% overall` : 'Track logs'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-white/80 text-[#E11D48] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('timetable')}
            className="relative overflow-hidden rounded-[18px] bg-[#E8E7FF] border border-[#C4B5FD]/40 p-3.5 text-left flex items-center justify-between gap-2 shadow-xs hover:brightness-[0.98] active:scale-[0.98] transition-all"
          >
            <div className="min-w-0 relative z-10">
              <p className="font-display text-[15px] font-extrabold text-[#202A35]">
                Timetable
              </p>
              <p className="text-[11.5px] font-semibold text-[#4338CA] mt-0.5 truncate">
                {todayClasses.length > 0 ? `${todayClasses.length} classes today` : 'Mon–Sat Grid'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-white/80 text-[#4F46E5] flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('study-hub')}
            className="col-span-2 lg:col-span-1 relative overflow-hidden rounded-[18px] bg-[#DCEEFF] border border-[#4A9DE3]/35 p-3.5 text-left flex items-center justify-between gap-2 shadow-xs hover:brightness-[0.98] active:scale-[0.98] transition-all"
          >
            <div className="min-w-0 relative z-10">
              <div className="flex items-center gap-1.5">
                <p className="font-display text-[15px] font-extrabold text-[#202A35]">
                  KLEF Study Hub (PYQs)
                </p>
                <span className="px-2 py-0.5 rounded-full bg-[#236CA9] text-white text-[10px] font-bold">
                  NEW
                </span>
              </div>
              <p className="text-[11.5px] font-semibold text-[#236CA9] mt-0.5 truncate">
                Previous Question Papers, Question Bank &amp; Notes
              </p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-white/90 text-[#236CA9] flex items-center justify-center shrink-0">
              <BookMarked className="w-5 h-5" />
            </div>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('fees-hub')}
            className="rounded-[18px] bg-[#D5EFE4] border border-[#86EFAC]/50 p-3 text-left flex items-center justify-between gap-1.5 shadow-xs hover:brightness-[0.98] active:scale-[0.98] transition-all"
          >
            <div className="min-w-0">
              <p className="font-display text-[13.5px] font-extrabold text-[#202A35] truncate">
                Fees
              </p>
              <p className="text-[10.5px] font-semibold text-[#15803D] truncate">
                Student Ledger
              </p>
            </div>
            <CreditCard className="w-4.5 h-4.5 text-[#15803D] shrink-0 hidden sm:block" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('holidays-calendar')}
            className="rounded-[18px] bg-[#D5EEFE] border border-[#7DD3FC]/50 p-3 text-left flex items-center justify-between gap-1.5 shadow-xs hover:brightness-[0.98] active:scale-[0.98] transition-all"
          >
            <div className="min-w-0">
              <p className="font-display text-[13.5px] font-extrabold text-[#202A35] truncate">
                Holidays
              </p>
              <p className="text-[10.5px] font-semibold text-[#0369A1] truncate">
                Breaks &amp; Dates
              </p>
            </div>
            <CalendarDays className="w-4.5 h-4.5 text-[#0284C7] shrink-0 hidden sm:block" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('notifications')}
            className="rounded-[18px] bg-[#FDECC8] border border-[#FCD34D]/50 p-3 text-left flex items-center justify-between gap-1.5 shadow-xs hover:brightness-[0.98] active:scale-[0.98] transition-all"
          >
            <div className="min-w-0">
              <p className="font-display text-[13.5px] font-extrabold text-[#202A35] truncate">
                Alerts
              </p>
              <p className="text-[10.5px] font-semibold text-[#B45309] truncate">
                {unreadCount > 0 ? `${unreadCount} unread` : 'Circulars'}
              </p>
            </div>
            <Bell className="w-4.5 h-4.5 text-[#D97706] shrink-0 hidden sm:block" />
          </button>
        </div>
      </section>

      {/* 8-Tile Portal Services Grid */}
      <section className="px-3.5 lg:px-0 mt-3.5">
        <div className="bg-white rounded-[24px] p-3.5 border border-[#236CA9]/10 shadow-[0_4px_18px_rgba(35,108,169,0.05)]">
          <div className="grid grid-cols-4 gap-2.5">
            {serviceTiles.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className="rounded-2xl border border-[#236CA9]/10 bg-[#FAFBFD] hover:bg-[#EAF5FF] py-3 px-1 flex flex-col items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
              >
                <span className="w-9 h-9 rounded-xl bg-[#EAF5FF] text-[#3485CD] flex items-center justify-center">
                  <Icon className="w-4.5 h-4.5" strokeWidth={2.2} />
                </span>
                <span className="text-[11px] font-semibold text-[#202A35] text-center leading-tight truncate w-full px-0.5">
                  {label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Assessment Hub Strip */}
      <section className="px-3.5 lg:px-0 mt-3.5">
        <div className="flex items-center justify-between px-1 mb-2">
          <h2 className="font-display text-[15px] font-extrabold text-[#202A35]">
            Assessment Hub
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('assessment-hub')}
            className="text-[12px] font-bold text-[#236CA9] inline-flex items-center gap-0.5"
          >
            <span>Open Hub</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-white rounded-[22px] p-3 border border-[#236CA9]/10 shadow-xs grid grid-cols-4 gap-2">
          {assessmentTiles.map(({ label, icon: Icon, tint }) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate('assessment-hub')}
              className="rounded-2xl py-2 px-1 flex flex-col items-center gap-1.5 hover:bg-[#F5F7FA] active:scale-[0.97] transition-all"
            >
              <span
                className={`w-11 h-11 rounded-full border-2 flex items-center justify-center ${tint}`}
              >
                <Icon className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold text-[#202A35] text-center leading-tight">
                {label}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
