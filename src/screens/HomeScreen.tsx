import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  CalendarDays,
  Clock,
  GraduationCap,
  IdCard,
  LayoutGrid,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  AttendanceRing,
  CardWaveAccent,
  KluCapIcon,
  KluWordmark,
  StudentAvatar,
} from '../components/BrandMark';
import { PWAInstallButton } from '../components/PWAInstallBanner';
import { parseTimeLabelToMinutes, type KluDatabase } from '../services/kluDatabase';
import { computeOverallAttendance } from '../services/kluStore';
import type {
  FriendRecord,
  ScreenName,
  Subject,
  TimetableSlot,
  UserProfile,
} from '../types/klu';

interface HomeScreenProps {
  kluDb: KluDatabase;
  profile: UserProfile;
  subjects: Subject[];
  todayClasses: TimetableSlot[];
  friends: FriendRecord[];
  unreadCount: number;
  onNavigate: (screen: ScreenName) => void;
  onSelectSubject: (subject: Subject) => void;
}

function BarsIcon({ className = 'w-6 h-6 text-[#E51926]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <rect x="4" y="13" width="3.8" height="7" rx="1.6" />
      <rect x="10.1" y="9" width="3.8" height="11" rx="1.6" />
      <rect x="16.2" y="4.5" width="3.8" height="15.5" rx="1.6" />
    </svg>
  );
}

export function HomeScreen({
  kluDb,
  profile,
  subjects,
  todayClasses,
  friends,
  unreadCount,
  onNavigate,
  onSelectSubject,
}: HomeScreenProps) {
  const totalPresent = subjects.reduce((acc, s) => acc + s.presentCount, 0);
  const totalAbsent = subjects.reduce((acc, s) => acc + s.absentCount, 0);
  const totalHeld = totalPresent + totalAbsent;
  const overallPct = computeOverallAttendance(subjects);

  const firstName = profile.name.split(/\s+/)[0] || 'Student';
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  const nowMins = new Date().getHours() * 60 + new Date().getMinutes();
  const upcomingSlot = todayClasses.find(
    (s) => parseTimeLabelToMinutes(s.startTime) > nowMins,
  );

  const hubShortcuts: { id: ScreenName; label: string; icon: typeof CalendarDays }[] = [
    { id: 'academic-calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'faculty-directory', label: 'Faculty', icon: GraduationCap },
    { id: 'token-verify', label: 'Token ID', icon: IdCard },
    { id: 'all-pages', label: 'All 36 Pages', icon: LayoutGrid },
  ];

  const t2Term = kluDb.calendar.terms.find((t) => t.id === 'trimester-2') ?? kluDb.calendar.terms[0];

  const sectionBadgeLabel = profile.section || 'Section N/A';

  return (
    <div className="flex-1 bg-[#FAF9FA] pb-5 lg:pb-8">
      {/* Top Mobile Brand Bar — matching reference image */}
      <header className="px-4 pt-3.5 pb-2 flex items-center justify-between lg:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#E51926] to-[#B40A17] flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(196,13,27,0.28)]">
            <KluCapIcon className="w-6 h-6 text-white" />
          </div>
          <div className="min-w-0">
            <div className="leading-none">
              <KluWordmark size="md" />
            </div>
            <p className="text-[12px] text-[#4B5563] font-medium leading-tight mt-0.5 truncate">
              KL University
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton variant="pill" />
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => onNavigate('notifications')}
            className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-black/[0.04] active:scale-95 transition-all"
          >
            <Bell className="w-6 h-6 text-[#1A1A1E]" strokeWidth={2} />
            {unreadCount > 0 && (
              <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#E51926] ring-2 ring-[#FAF9FA]" />
            )}
          </button>
        </div>
      </header>

      {/* Greeting + Red-Ringed Avatar — matching reference image */}
      <section className="px-4 pt-1 pb-3.5 lg:px-0 lg:pt-2 lg:pb-5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[21px] sm:text-[23px] lg:text-[28px] font-extrabold text-[#1A1A1E] leading-tight truncate">
            {greeting}, <span className="text-[#C40D1B]">{firstName}</span>
          </h1>
          <p className="text-[12.5px] lg:text-[14px] font-medium text-[#4B5563] mt-1 tabular-nums truncate">
            B.Tech {profile.branch} • {profile.yearBatch} • {sectionBadgeLabel}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('notifications')}
            className="hidden lg:flex relative h-11 px-4 rounded-full bg-white border border-black/[0.06] shadow-xs items-center gap-2 text-[13px] font-semibold text-[#1A1A1E] hover:bg-[#FFF9FA]"
          >
            <Bell className="w-4 h-4 text-[#C40D1B]" />
            <span>Alerts</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#E51926] text-white text-[10.5px] font-bold tabular-nums">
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
              sizeClass="w-[54px] h-[54px]"
              bordered
            />
          </button>
        </div>
      </section>

      {/* Optional compact prompt only if user hasn't picked section yet */}
      {!profile.section && (
        <div className="px-4 lg:px-0 mb-3">
          <button
            type="button"
            onClick={() => onNavigate('section-picker')}
            className="w-full rounded-2xl bg-[#FDECEF] border border-[#C40D1B]/15 px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FADCE1]/70 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Sparkles className="w-4 h-4 text-[#C40D1B] shrink-0" />
              <p className="text-[12px] font-bold text-[#6E0D14] truncate">
                Select your Trimester-02 Section to view assigned faculty
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-[#C40D1B] shrink-0" />
          </button>
        </div>
      )}

      {/* 4 Primary Action Cards Row — matching reference image */}
      <section className="px-4 lg:px-0 grid grid-cols-4 gap-2.5 lg:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('timetable')}
          className="bg-white rounded-[18px] py-3.5 px-1 lg:p-4 shadow-[0_4px_16px_rgba(0,0,0,0.05)] border border-black/[0.03] flex flex-col lg:flex-row items-center justify-center lg:justify-start gap-1.5 lg:gap-3.5 hover:bg-[#FFF9FA] active:scale-[0.97] transition-all text-center lg:text-left"
        >
          <div className="lg:w-11 lg:h-11 lg:rounded-2xl lg:bg-[#FDECEF] flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6 text-[#E51926]" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <span className="block text-[11.5px] lg:text-[14.5px] font-semibold lg:font-bold text-[#1A1A1E] whitespace-nowrap">
              Timetable
            </span>
            <span className="hidden lg:block text-[11.5px] text-[#6B7280] truncate">
              {todayClasses.length > 0 ? `${todayClasses.length} slots today` : 'View Grid'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="bg-white rounded-[18px] py-3.5 px-1 lg:p-4 shadow-[0_4px_16px_rgba(0,0,0,0.05)] border border-black/[0.03] flex flex-col lg:flex-row items-center justify-center lg:justify-start gap-1.5 lg:gap-3.5 hover:bg-[#FFF9FA] active:scale-[0.97] transition-all text-center lg:text-left"
        >
          <div className="lg:w-11 lg:h-11 lg:rounded-2xl lg:bg-[#FDECEF] flex items-center justify-center shrink-0">
            <BarsIcon className="w-6 h-6 text-[#E51926]" />
          </div>
          <div className="min-w-0">
            <span className="block text-[11.5px] lg:text-[14.5px] font-semibold lg:font-bold text-[#1A1A1E] whitespace-nowrap">
              Attendance
            </span>
            <span className="hidden lg:block text-[11.5px] text-[#6B7280] truncate">
              {overallPct !== null ? `${overallPct}% overall` : 'Data N/A'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('subjects')}
          className="bg-white rounded-[18px] py-3.5 px-1 lg:p-4 shadow-[0_4px_16px_rgba(0,0,0,0.05)] border border-black/[0.03] flex flex-col lg:flex-row items-center justify-center lg:justify-start gap-1.5 lg:gap-3.5 hover:bg-[#FFF9FA] active:scale-[0.97] transition-all text-center lg:text-left"
        >
          <div className="lg:w-11 lg:h-11 lg:rounded-2xl lg:bg-[#FDECEF] flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6 text-[#E51926]" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <span className="block text-[11.5px] lg:text-[14.5px] font-semibold lg:font-bold text-[#1A1A1E] whitespace-nowrap">
              Subjects
            </span>
            <span className="hidden lg:block text-[11.5px] text-[#6B7280] truncate">
              {subjects.length > 0 ? `${subjects.length} courses` : 'Data N/A'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('friends')}
          className="bg-white rounded-[18px] py-3.5 px-1 lg:p-4 shadow-[0_4px_16px_rgba(0,0,0,0.05)] border border-black/[0.03] flex flex-col lg:flex-row items-center justify-center lg:justify-start gap-1.5 lg:gap-3.5 hover:bg-[#FFF9FA] active:scale-[0.97] transition-all text-center lg:text-left"
        >
          <div className="lg:w-11 lg:h-11 lg:rounded-2xl lg:bg-[#FDECEF] flex items-center justify-center shrink-0">
            <Users className="w-6 h-6 text-[#E51926]" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <span className="block text-[11.5px] lg:text-[14.5px] font-semibold lg:font-bold text-[#1A1A1E] whitespace-nowrap">
              Friends
            </span>
            <span className="hidden lg:block text-[11.5px] text-[#6B7280] truncate">
              {friends.length} added
            </span>
          </div>
        </button>
      </section>

      {/* Main Content Grid */}
      <div className="px-4 lg:px-0 mt-3.5 lg:mt-5 grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-6 items-start">
        {/* Left Column: My Attendance Card — matching reference image */}
        <div className="lg:col-span-5 space-y-3.5">
          <div
            role="button"
            tabIndex={0}
            onClick={() => onNavigate('attendance')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onNavigate('attendance');
            }}
            className="relative overflow-hidden bg-white rounded-[24px] p-4 lg:p-5 shadow-[0_6px_22px_rgba(0,0,0,0.055)] border border-black/[0.03] cursor-pointer active:scale-[0.99] transition-transform"
          >
            <CardWaveAccent
              tone="soft"
              className="absolute right-0 bottom-0 w-[180px] h-[68px] opacity-95"
            />

            <div className="flex items-center justify-between gap-2 mb-3 relative z-10">
              <h2 className="font-display text-[18px] lg:text-[19px] font-extrabold text-[#C40D1B]">
                My Attendance
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11.5px] font-bold ${
                  overallPct !== null && overallPct >= profile.attendanceGoal
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : 'bg-[#FDECEF] text-[#C40D1B]'
                }`}
              >
                {overallPct !== null ? `Goal: ${profile.attendanceGoal}%` : 'Data N/A'}
              </span>
            </div>

            <div className="flex items-center gap-4 relative z-10">
              <AttendanceRing
                percentage={overallPct ?? 0}
                hasData={overallPct !== null}
                size={108}
                strokeWidth={10.5}
                textClassName={
                  overallPct !== null ? 'text-[25px] text-[#8B0A14]' : 'text-[15px] text-[#6B7280]'
                }
                subLabel={overallPct !== null ? 'Overall\nAttendance' : 'No Logs'}
              />

              <div className="w-px h-[96px] bg-black/[0.07] shrink-0" />

              <div className="flex-1 min-w-0">
                <div className="divide-y divide-black/[0.06] text-[13px] tabular-nums">
                  <div className="pb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-[#1A1A1E] font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] shrink-0" />
                      Present
                    </span>
                    <strong className="text-[#1A1A1E] font-extrabold">
                      {totalHeld > 0 ? totalPresent : 'N/A'}
                    </strong>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-[#1A1A1E] font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#E51926] shrink-0" />
                      Absent
                    </span>
                    <strong className="text-[#1A1A1E] font-extrabold">
                      {totalHeld > 0 ? totalAbsent : 'N/A'}
                    </strong>
                  </div>
                  <div className="pt-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[#1A1A1E] font-medium">
                      <Calendar className="w-3.5 h-3.5 text-[#E51926] shrink-0" />
                      Total
                    </span>
                    <strong className="text-[#1A1A1E] font-extrabold">
                      {totalHeld > 0 ? totalHeld : 'N/A'}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Desktop Academic Calendar Key Dates */}
          {t2Term && (
            <div className="hidden lg:block bg-white rounded-[24px] p-5 shadow-[0_6px_22px_rgba(0,0,0,0.04)] border border-black/[0.03]">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="font-display text-[17px] font-extrabold text-[#C40D1B]">
                  {t2Term.name} Key Dates
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('academic-calendar')}
                  className="text-[12px] font-bold text-[#C40D1B] inline-flex items-center gap-1"
                >
                  <span>Full Calendar</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-2">
                {t2Term.keyDates.slice(0, 3).map((kd) => (
                  <div
                    key={kd.date + kd.description}
                    className="rounded-xl bg-[#FAF9FA] px-3 py-2 flex items-center justify-between gap-2 text-[12px]"
                  >
                    <span className="font-medium text-[#1A1A1E] truncate">{kd.description}</span>
                    <span className="font-bold text-[#C40D1B] tabular-nums shrink-0">
                      {kd.dateLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Today's Classes Card — matching reference image */}
        <div className="lg:col-span-7 space-y-3.5">
          <div className="bg-white rounded-[24px] p-4 lg:p-5 shadow-[0_6px_22px_rgba(0,0,0,0.055)] border border-black/[0.03]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Calendar className="w-5 h-5 text-[#C40D1B] shrink-0" strokeWidth={2.2} />
                <h2 className="font-display text-[18px] font-extrabold text-[#C40D1B] leading-tight">
                  Today&apos;s Classes
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('timetable')}
                className="text-[13px] font-bold text-[#C40D1B] inline-flex items-center gap-1 shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {todayClasses.length === 0 ? (
              <div className="rounded-2xl bg-[#FAF9FA] border border-black/[0.04] p-4 text-center">
                <p className="font-display text-[13.5px] font-bold text-[#1A1A1E]">
                  {new Date().getDay() === 0
                    ? 'Sunday — No Classes Scheduled'
                    : 'Timetable Confirmation Needed'}
                </p>
                <p className="text-[12px] text-[#6B7280] mt-0.5">
                  {new Date().getDay() === 0
                    ? 'Tap View All to browse Monday–Saturday periods.'
                    : 'No individual hourly timetable is mapped for your Registration Number yet.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {todayClasses.slice(0, 3).map((slot) => {
                  const st = parseTimeLabelToMinutes(slot.startTime);
                  const en = parseTimeLabelToMinutes(slot.endTime);
                  const isNow = st >= 0 && en >= 0 && nowMins >= st && nowMins < en;
                  const isNext = !isNow && upcomingSlot?.id === slot.id;

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => onNavigate('timetable')}
                      className={`w-full text-left rounded-[18px] border px-3.5 py-3 flex items-center justify-between gap-2.5 transition-colors ${
                        isNow
                          ? 'bg-[#FFF3F5] border-[#F8D0D8]'
                          : 'bg-white border-black/[0.04] shadow-[0_2px_10px_rgba(0,0,0,0.035)] hover:bg-[#FFF9FA]'
                      }`}
                    >
                      <div className="flex items-stretch gap-3 min-w-0 flex-1">
                        <span className="w-1.5 rounded-full shrink-0 bg-[#C40D1B] my-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-[14.5px] font-extrabold text-[#1A1A1E] truncate">
                            {slot.subjectName}
                            {slot.componentType ? ` (${slot.componentType})` : ''}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[12px] text-[#374151] tabular-nums mt-1">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-[#E51926]" />
                              {slot.startTime} – {slot.endTime}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#E51926]" />
                              {slot.room || 'Room N/A'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {isNow ? (
                        <span className="px-3.5 py-1 rounded-full bg-[#E51926] text-white text-[11.5px] font-bold shrink-0">
                          Now
                        </span>
                      ) : isNext ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FDECEF] text-[#C40D1B] text-[10.5px] font-bold shrink-0">
                          Next
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Explore Bar & Enrolled Courses below main cards */}
          <div className="grid grid-cols-4 gap-2">
            {hubShortcuts.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className="h-10 rounded-2xl bg-white border border-black/[0.04] shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-center gap-1.5 text-[11px] lg:text-[12.5px] font-semibold text-[#374151] hover:text-[#C40D1B] transition-colors px-1"
              >
                <Icon className="w-3.5 h-3.5 text-[#C40D1B] shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          <div className="hidden lg:block bg-white rounded-[24px] p-5 shadow-[0_6px_22px_rgba(0,0,0,0.04)] border border-black/[0.03]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display text-[17px] font-extrabold text-[#C40D1B]">
                  My Courses ({subjects.length})
                </h2>
                <p className="text-[11.5px] text-[#6B7280]">
                  B.Tech {profile.branch} ({profile.program}) ·{' '}
                  {profile.section ? `Section ${profile.section}` : 'Select section for faculty'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('subjects')}
                className="text-[12px] font-bold text-[#C40D1B] inline-flex items-center gap-1 shrink-0"
              >
                <span>All Courses</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {subjects.length === 0 ? (
              <div className="rounded-2xl bg-[#FAF9FA] p-4 text-center">
                <p className="font-display text-[13.5px] font-bold text-[#1A1A1E]">
                  Data Not Available
                </p>
                <p className="text-[12px] text-[#6B7280] mt-0.5">
                  No Registration Option Form PDF was uploaded for B.Tech {profile.branch} ({profile.program}).
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {subjects.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      onSelectSubject(sub);
                      onNavigate('subject-detail');
                    }}
                    className="rounded-2xl bg-[#FAF9FA] hover:bg-[#FFF5F6] border border-black/[0.04] p-3 text-left transition-colors"
                  >
                    <p className="text-[11px] font-bold text-[#C40D1B] tabular-nums">
                      {sub.code}
                    </p>
                    <p className="font-display text-[13.5px] font-bold text-[#1A1A1E] truncate mt-0.5">
                      {sub.name}
                    </p>
                    <p className="text-[11.5px] text-[#4B5563] truncate mt-0.5">
                      {sub.faculty}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
