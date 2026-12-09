import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart2,
  BookOpen,
  Calendar,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  FlaskConical,
  Layers,
  MapPin,
  Radio,
  User,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import { AttendanceRing } from '../components/BrandMark';
import { DataUnavailableCard } from '../components/DataUnavailableCard';
import { PageHeader } from '../components/PageHeader';
import {
  classifyDaySlots,
  getCurrentDayOfWeek,
  getEligibleSectionsForStudent,
  getStudentTimetableRecord,
  getTimetablePeriods,
  parseTimeLabelToMinutes,
  type KluDatabase,
} from '../services/kluDatabase';
import { computeOverallAttendance } from '../services/kluStore';
import type {
  DayOfWeek,
  PeriodCode,
  ScreenName,
  Subject,
  TimetableSlot,
  UserProfile,
} from '../types/klu';

interface TimetableScreensProps {
  kluDb: KluDatabase;
  screen: 'timetable' | 'timetable-week' | 'section-timetable' | 'free-slots';
  profile: UserProfile;
  subjects: Subject[];
  timetable: TimetableSlot[];
  onNavigate: (screen: ScreenName) => void;
  onBack: () => void;
}

const DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_FULL: Record<DayOfWeek, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
};

const COMPONENT_LABEL: Record<'L' | 'T' | 'P' | 'S', string> = {
  L: 'Lecture',
  T: 'Tutorial',
  P: 'Practical',
  S: 'Skill',
};

const COMPONENT_BAR: Record<'L' | 'T' | 'P' | 'S', string> = {
  L: 'bg-[#E51926]',
  T: 'bg-[#F59E0B]',
  P: 'bg-[#2563EB]',
  S: 'bg-[#C40D1B]',
};

// Pastel cell color mapping inspired by the Weekly Timetable screenshot
function getPastelSubjectStyle(code: string): string {
  const c = code.toUpperCase();
  if (c.includes('EC1202')) return 'bg-[#FFF1F3] border-[#F9C6CE] hover:border-[#E51926]';
  if (c.includes('MT1202')) return 'bg-[#EFF6FF] border-[#BFDBFE] hover:border-[#3B82F6]';
  if (c.includes('SC1203')) return 'bg-[#F5F3FF] border-[#DDD6FE] hover:border-[#8B5CF6]';
  if (c.includes('UC1204')) return 'bg-[#ECFDF5] border-[#A7F3D0] hover:border-[#10B981]';
  if (c.includes('FL1002')) return 'bg-[#FEFCE8] border-[#FDE68A] hover:border-[#D97706]';
  return 'bg-[#F8FAFC] border-[#E2E8F0] hover:border-[#C40D1B]';
}

function getFormattedDateForWeekday(refDate: Date, day: DayOfWeek): string {
  const targetIsoDay = DAYS.indexOf(day) + 1; // Mon=1 .. Sat=6
  const currentIsoDay = refDate.getDay() === 0 ? 7 : refDate.getDay();
  const targetDate = new Date(refDate);
  targetDate.setDate(refDate.getDate() + (targetIsoDay - currentIsoDay));
  const datePart = targetDate.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  });
  return `${day}, ${datePart}`;
}

export function TimetableScreens({
  kluDb,
  screen,
  profile,
  subjects,
  timetable,
  onNavigate,
  onBack,
}: TimetableScreensProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const todayDay = useMemo(() => getCurrentDayOfWeek(now), [now]);

  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() => getCurrentDayOfWeek() ?? 'Mon');
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodCode>('S1');
  const [viewMode, setViewMode] = useState<'day' | 'period' | 'week'>(() =>
    screen === 'timetable-week' ? 'week' : 'day',
  );
  const [lookupSectionId, setLookupSectionId] = useState<string>(profile.selectedSectionId || '');
  const [inspectedSlot, setInspectedSlot] = useState<TimetableSlot | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (screen === 'timetable-week') setViewMode('week');
    else if (screen === 'timetable' && viewMode === 'week') setViewMode('day');
  }, [screen]); // eslint-disable-line react-hooks/exhaustive-deps

  const periods = useMemo(() => getTimetablePeriods(kluDb), [kluDb]);
  const mappedRecord = useMemo(
    () => getStudentTimetableRecord(kluDb, profile),
    [kluDb, profile],
  );
  const overallPct = computeOverallAttendance(subjects);

  // Sync current/next period automatically on mount
  useEffect(() => {
    if (!todayDay || periods.length === 0) return;
    const mins = now.getHours() * 60 + now.getMinutes();
    const ongoing = periods.find((p) => mins >= p.startMinutes && mins < p.endMinutes);
    const upcoming = periods.find((p) => p.startMinutes > mins);
    if (ongoing) setSelectedPeriod(ongoing.period);
    else if (upcoming) setSelectedPeriod(upcoming.period);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const eligibleSections = useMemo(
    () => getEligibleSectionsForStudent(kluDb, profile.branch, profile.program),
    [kluDb, profile.branch, profile.program],
  );

  const inspectedSection = useMemo(() => {
    if (lookupSectionId && kluDb.sectionById.has(lookupSectionId)) {
      return kluDb.sectionById.get(lookupSectionId) ?? null;
    }
    return eligibleSections[0] ?? null;
  }, [kluDb, lookupSectionId, eligibleSections]);

  // Live classification for TODAY
  const todaySlots = useMemo(
    () =>
      todayDay
        ? timetable
            .filter((s) => s.dayOfWeek === todayDay)
            .sort((a, b) => a.sortOrder - b.sortOrder)
        : [],
    [timetable, todayDay],
  );
  const todaySummary = useMemo(
    () => classifyDaySlots(todaySlots, Boolean(todayDay), now),
    [todaySlots, todayDay, now],
  );

  // Selected day classification
  const selectedDaySlots = useMemo(
    () =>
      timetable
        .filter((s) => s.dayOfWeek === selectedDay)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [timetable, selectedDay],
  );
  const selectedDaySummary = useMemo(
    () => classifyDaySlots(selectedDaySlots, selectedDay === todayDay, now),
    [selectedDaySlots, selectedDay, todayDay, now],
  );

  // Live current period indicator
  const livePeriodCode = useMemo(() => {
    if (!todayDay) return null;
    const mins = now.getHours() * 60 + now.getMinutes();
    const active = periods.find((p) => mins >= p.startMinutes && mins < p.endMinutes);
    if (active) return { code: active.period, state: 'now' as const };
    const next = periods.find((p) => p.startMinutes > mins);
    if (next) return { code: next.period, state: 'next' as const };
    return null;
  }, [todayDay, periods, now]);

  // Lookup helper for Grid cell (Day + Period)
  const slotLookupMap = useMemo(() => {
    const map = new Map<string, TimetableSlot>();
    for (const s of timetable) {
      const p = s.period || (`S${s.sortOrder}` as PeriodCode);
      map.set(`${s.dayOfWeek}|${p}`, s);
    }
    return map;
  }, [timetable]);

  if (screen === 'section-timetable') {
    return (
      <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
        <PageHeader
          title="Section Schedule Lookup"
          subtitle={`B.Tech ${profile.branch} (${profile.program})`}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-3.5">
          {eligibleSections.length === 0 ? (
            <DataUnavailableCard
              message={`No section forms available in uploaded PDFs for B.Tech ${profile.branch} (${profile.program}).`}
            />
          ) : (
            <>
              <div className="bg-white rounded-2xl p-3.5 border border-black/[0.04] flex flex-wrap items-center gap-3">
                <label className="text-[12.5px] font-semibold text-[#374151]">
                  Inspect Section:
                </label>
                <select
                  value={inspectedSection?.id || ''}
                  onChange={(e) => setLookupSectionId(e.target.value)}
                  className="h-9 px-3 rounded-xl bg-[#FAF9FA] border border-black/[0.08] text-[13px] font-semibold text-[#1A1A1E]"
                >
                  {eligibleSections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.section} ({s.studentType})
                    </option>
                  ))}
                </select>
              </div>

              <DataUnavailableCard
                title="Section-Wide Hourly Timetable: Data Not Available"
                message={`Only student-specific mapped timetables have hourly period grids. Below are the verified Registration Option Form courses and faculty for ${inspectedSection?.section || 'this section'}.`}
              />

              {inspectedSection && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {inspectedSection.courses.map((c) => (
                    <div
                      key={`${inspectedSection.id}-${c.courseName}`}
                      className="bg-white rounded-2xl p-3.5 border border-black/[0.04]"
                    >
                      <p className="text-[11px] font-bold text-[#C40D1B] tabular-nums">
                        {c.courseCode || 'FLP'}
                      </p>
                      <p className="font-display text-[14px] font-bold text-[#1A1A1E] mt-0.5">
                        {c.courseName}
                      </p>
                      <p className="text-[12px] text-[#4B5563] mt-1">
                        Faculty:{' '}
                        {c.faculty
                          ? `${c.faculty.name}${c.faculty.empId ? ` (${c.faculty.empId})` : ''}`
                          : 'Data Not Available'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  // FREE TIME / BREAKS matching image_a5f3b662.png
  if (screen === 'free-slots') {
    const activeDay: DayOfWeek = todayDay ?? selectedDay;
    const freeTodayPeriods = periods.filter((p) => !slotLookupMap.has(`${activeDay}|${p.period}`));
    const freeSlotsByDay = DAYS.map((day) => {
      const freePeriods = periods.filter((p) => !slotLookupMap.has(`${day}|${p.period}`));
      return { day, freePeriods };
    });

    const totalFreeMinutes = freeTodayPeriods.reduce(
      (acc, p) => acc + Math.max(0, p.endMinutes - p.startMinutes),
      30, // 8:50–9:20 AM transition break
    );
    const hours = Math.floor(totalFreeMinutes / 60);
    const minsRem = totalFreeMinutes % 60;

    const nowMins = now.getHours() * 60 + now.getMinutes();
    const nextFreePeriod =
      freeTodayPeriods.find((p) => p.startMinutes > nowMins) ?? freeTodayPeriods[0] ?? null;

    return (
      <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
        <PageHeader
          variant="wave-brand"
          brandIcon={<Clock className="w-6 h-6 text-[#C40D1B] shrink-0" />}
          title="Free Time / Breaks"
          subtitle="Your free periods and break schedule"
          onBack={onBack}
        />

        <div className="px-4 lg:px-0 space-y-4">
          {timetable.length === 0 ? (
            <DataUnavailableCard
              title="Student Timetable Mapping Missing"
              message={`No hourly timetable is mapped for Student ID ${profile.regNo} yet. Confirm your section before checking free periods.`}
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('section-picker')}
                  className="px-4 py-2 rounded-full bg-[#C40D1B] text-white text-[12.5px] font-semibold"
                >
                  Confirm My Section
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-6 space-y-4">
                {/* Today's Free Slots Card with pink title header like screenshot */}
                <div className="bg-white rounded-[24px] shadow-[0_6px_22px_rgba(0,0,0,0.05)] border border-black/[0.03] overflow-hidden">
                  <div className="bg-[#FFF2F4] px-4 py-3 flex items-center gap-2 border-b border-[#C40D1B]/10">
                    <Calendar className="w-4.5 h-4.5 text-[#E51926]" />
                    <h2 className="font-display text-[15.5px] font-extrabold text-[#C40D1B]">
                      {DAY_FULL[activeDay]} Free Slots &amp; Breaks
                    </h2>
                  </div>

                  <div className="p-3.5 space-y-2">
                    {/* Morning transition break between S2 and S3 */}
                    <div className="rounded-2xl bg-[#FFF6F7] border border-[#FDE4E7] px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="font-display text-[13.5px] font-bold text-[#1A1A1E] tabular-nums">
                        8:50 AM – 9:20 AM
                      </span>
                      <span className="px-3.5 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11.5px] font-bold">
                        Break
                      </span>
                    </div>

                    {freeTodayPeriods.map((fp) => (
                      <div
                        key={fp.period}
                        className="rounded-2xl bg-[#FAF9FA] border border-black/[0.04] px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <span className="font-display text-[13.5px] font-bold text-[#1A1A1E] tabular-nums">
                            {fp.startTime} – {fp.endTime}
                          </span>
                          <span className="ml-2 text-[11.5px] font-semibold text-[#6B7280]">
                            ({fp.period})
                          </span>
                        </div>
                        <span className="px-4 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11.5px] font-bold">
                          Free
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Total Free Time + Next Free Slot 2-Column Card */}
                <div className="bg-white rounded-[24px] shadow-[0_6px_22px_rgba(0,0,0,0.05)] border border-black/[0.03] p-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#FFF7F8] p-3">
                    <div className="flex items-center gap-1.5 text-[#C40D1B]">
                      <Clock className="w-4 h-4" />
                      <span className="text-[12px] font-bold">Total Free Time</span>
                    </div>
                    <p className="font-display text-[18px] font-extrabold text-[#1A1A1E] mt-1.5 tabular-nums">
                      {hours} hr {minsRem.toString().padStart(2, '0')} min
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#FAF9FA] p-3 border border-black/[0.04]">
                    <div className="flex items-center gap-1.5 text-[#C40D1B]">
                      <Coffee className="w-4 h-4" />
                      <span className="text-[12px] font-bold">Next Free Slot</span>
                    </div>
                    {nextFreePeriod ? (
                      <>
                        <p className="font-display text-[17px] font-extrabold text-[#1A1A1E] mt-1 tabular-nums">
                          {nextFreePeriod.startTime}
                        </p>
                        <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[#FDECEF] text-[#C40D1B] text-[10.5px] font-bold">
                          {nextFreePeriod.period} Free
                        </span>
                      </>
                    ) : (
                      <p className="text-[12px] text-[#6B7280] mt-1.5">Data Not Available</p>
                    )}
                  </div>
                </div>

                {/* Quick Actions Card like screenshot */}
                <div className="bg-white rounded-[24px] shadow-[0_6px_22px_rgba(0,0,0,0.05)] border border-black/[0.03] overflow-hidden">
                  <div className="bg-[#FFF2F4] px-4 py-2.5 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[#C40D1B]" />
                    <h3 className="font-display text-[14.5px] font-extrabold text-[#C40D1B]">
                      Quick Actions
                    </h3>
                  </div>
                  <div className="divide-y divide-black/[0.05]">
                    {[
                      { label: 'View Daily Timetable', target: 'timetable' as ScreenName, icon: Calendar },
                      { label: 'Open Weekly Timetable Grid', target: 'timetable-week' as ScreenName, icon: CalendarDays },
                      { label: 'Detention & Target Calculator', target: 'attendance-calculator' as ScreenName, icon: BarChart2 },
                    ].map(({ label, target, icon: Icon }) => (
                      <button
                        key={target}
                        type="button"
                        onClick={() => onNavigate(target)}
                        className="w-full px-4 py-3 flex items-center justify-between hover:bg-[#FFF9FA] text-left"
                      >
                        <span className="flex items-center gap-2.5 text-[13.5px] font-semibold text-[#1A1A1E]">
                          <Icon className="w-4 h-4 text-[#E51926]" />
                          {label}
                        </span>
                        <ChevronRight className="w-4 h-4 text-[#6B7280]" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Monday-Saturday Full Free Breakdown */}
              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {freeSlotsByDay.map(({ day, freePeriods }) => (
                  <div
                    key={day}
                    className={`rounded-[20px] p-4 border shadow-[0_3px_12px_rgba(0,0,0,0.03)] ${
                      day === todayDay
                        ? 'bg-[#FFF7F8] border-[#C40D1B]/30'
                        : 'bg-white border-black/[0.04]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-display text-[14.5px] font-extrabold text-[#C40D1B]">
                        {DAY_FULL[day]}
                      </p>
                      {day === todayDay && (
                        <span className="px-2 py-0.5 rounded-full bg-[#C40D1B] text-white text-[10px] font-bold">
                          TODAY
                        </span>
                      )}
                    </div>
                    {freePeriods.length === 0 ? (
                      <p className="text-[12px] text-[#6B7280]">No free S1–S7 periods</p>
                    ) : (
                      <div className="space-y-1.5">
                        {freePeriods.map((fp) => (
                          <div
                            key={fp.period}
                            className="rounded-xl bg-[#FAF9FA] px-3 py-2 flex items-center justify-between text-[12px]"
                          >
                            <span className="font-bold text-[#1A1A1E]">{fp.period} Free</span>
                            <span className="text-[#4B5563] tabular-nums">
                              {fp.startTime} – {fp.endTime}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Primary Timetable & Weekly Timetable Screens
  const dayIdx = DAYS.indexOf(selectedDay);
  const periodDef = periods.find((p) => p.period === selectedPeriod) ?? periods[0];

  const handleSwitchMode = (mode: 'day' | 'period' | 'week') => {
    setViewMode(mode);
    if (mode === 'week' && screen !== 'timetable-week') {
      onNavigate('timetable-week');
    } else if (mode !== 'week' && screen === 'timetable-week') {
      onNavigate('timetable');
    }
  };

  // Summary counts for Weekly Summary card (image_5090e3b7.png)
  const uniqueWeekSubjects = new Set(timetable.map((t) => t.subjectCode)).size;
  const practicalAndSkillCount = timetable.filter(
    (t) => t.componentType === 'P' || t.componentType === 'S',
  ).length;
  const selectedDayDateLabel = useMemo(
    () => getFormattedDateForWeekday(now, selectedDay),
    [now, selectedDay],
  );

  return (
    <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
      <PageHeader
        variant={viewMode === 'week' ? 'wave-brand' : 'standard'}
        brandIcon={
          viewMode === 'week' ? (
            <Calendar className="w-6 h-6 text-[#C40D1B] shrink-0" />
          ) : undefined
        }
        title={viewMode === 'week' ? 'Weekly Timetable' : 'Timetable'}
        subtitle={
          viewMode === 'week'
            ? mappedRecord
              ? `${profile.regNo} · ${mappedRecord.primarySection} · Your class schedule`
              : `${profile.section ? `Section ${profile.section}` : 'Section Mapping Missing'} · ${profile.trimester}`
            : undefined
        }
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            aria-label="Free Time & Breaks"
            onClick={() => onNavigate('free-slots')}
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#C40D1B] hover:bg-[#FDECEF] active:scale-95 transition-all"
          >
            <Calendar className="w-6 h-6" strokeWidth={2.1} />
          </button>
        }
      />

      <div className="px-4 lg:px-0 space-y-3.5">
        {timetable.length === 0 ? (
          <div className="space-y-3.5">
            <div className="bg-white rounded-3xl p-5 border border-[#C40D1B]/20 shadow-[0_3px_14px_rgba(0,0,0,0.04)] space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FDECEF] text-[#C40D1B] flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-[16px] font-bold text-[#1A1A1E]">
                    Student-Section Timetable Confirmation Needed
                  </h2>
                  <p className="text-[12.5px] text-[#4B5563] mt-1 leading-relaxed">
                    No individual hourly timetable is mapped yet for Student ID{' '}
                    <strong className="text-[#1A1A1E] tabular-nums">{profile.regNo}</strong>. To avoid assigning an incorrect schedule, KLU Buddy does not guess or load another student&apos;s timetable.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('section-picker')}
                  className="h-10 px-4 rounded-full bg-[#C40D1B] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{profile.section ? `Confirmed: ${profile.section} (Change)` : 'Confirm My Section'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('section-timetable')}
                  className="h-10 px-4 rounded-full bg-[#FDECEF] text-[#C40D1B] text-[12.5px] font-semibold"
                >
                  Inspect Section Courses
                </button>
              </div>
            </div>

            {subjects.length > 0 && (
              <div className="bg-white rounded-3xl p-4 border border-black/[0.04] space-y-2.5">
                <div className="flex items-center gap-2 text-[#C40D1B]">
                  <Calendar className="w-4 h-4" />
                  <h3 className="font-display text-[14.5px] font-bold">
                    Enrolled Trimester-02 Courses ({subjects.length})
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {subjects.map((sub) => (
                    <div key={sub.id} className="rounded-xl bg-[#FAF9FA] p-3 text-[12px]">
                      <p className="font-bold text-[#1A1A1E] truncate">
                        {sub.code} · {sub.name}
                      </p>
                      <p className="text-[#6B7280] truncate mt-0.5">{sub.faculty}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Segmented Mode Switcher matching image_fc8db1c8.png */}
            <div className="bg-[#FFF0F2] p-1 rounded-full grid grid-cols-3 gap-1 max-w-[460px] mx-auto lg:mx-0">
              {(
                [
                  { id: 'day', label: 'Day View' },
                  { id: 'period', label: 'Period View' },
                  { id: 'week', label: 'Week View' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSwitchMode(tab.id)}
                  className={`h-10 rounded-full text-[12.5px] font-bold whitespace-nowrap transition-all ${
                    viewMode === tab.id
                      ? 'bg-[#C40D1B] text-white shadow-[0_2px_8px_rgba(196,13,27,0.22)]'
                      : 'text-[#C40D1B] hover:bg-white/50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Live Current & Upcoming Banner (shown in Period View only so Day View stays ultra-clean like image_fc8db1c8.png) */}
            {viewMode === 'period' && (
              <div className="bg-white rounded-[22px] p-3.5 lg:p-4 border border-black/[0.04] shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#C40D1B] text-white text-[11px] font-bold">
                      <Radio className="w-3 h-3" />
                      {todayDay ? `TODAY · ${DAY_FULL[todayDay]}` : 'SUNDAY · HOLIDAY'}
                    </span>
                    <span className="text-[11.5px] text-[#6B7280] font-medium tabular-nums">
                      {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('free-slots')}
                    className="text-[11.5px] font-bold text-[#C40D1B] hover:underline"
                  >
                    Free Periods ({periods.length * 6 - timetable.length})
                  </button>
                </div>

                {!todayDay ? (
                  <p className="text-[12.5px] text-[#4B5563]">
                    No regular classes scheduled on Sunday. Browse Monday–Saturday below.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div
                      className={`rounded-2xl p-3 border ${
                        todaySummary.ongoingSlot
                          ? 'bg-[#FFF3F4] border-[#C40D1B]/30'
                          : 'bg-[#FAF9FA] border-black/[0.04]'
                      }`}
                    >
                      <p className="text-[10.5px] font-bold uppercase tracking-wide text-[#C40D1B]">
                        Current Class
                      </p>
                      {todaySummary.ongoingSlot ? (
                        <div className="mt-1">
                          <p className="font-display text-[13.5px] font-bold text-[#1A1A1E] truncate">
                            {todaySummary.ongoingSlot.subjectName}
                            {todaySummary.ongoingSlot.componentType
                              ? ` (${todaySummary.ongoingSlot.componentType})`
                              : ''}
                          </p>
                          <p className="text-[11.5px] text-[#4B5563] tabular-nums mt-0.5">
                            {todaySummary.ongoingSlot.period} · {todaySummary.ongoingSlot.startTime} –{' '}
                            {todaySummary.ongoingSlot.endTime} · {todaySummary.ongoingSlot.section} · Room{' '}
                            <strong>{todaySummary.ongoingSlot.room}</strong>
                          </p>
                        </div>
                      ) : (
                        <p className="text-[12px] text-[#6B7280] mt-1">
                          No class running at this exact minute.
                        </p>
                      )}
                    </div>

                    <div className="rounded-2xl p-3 bg-[#FAF9FA] border border-black/[0.04]">
                      <p className="text-[10.5px] font-bold uppercase tracking-wide text-[#6B7280]">
                        Upcoming Today
                      </p>
                      {todaySummary.nextSlot ? (
                        <div className="mt-1">
                          <p className="font-display text-[13.5px] font-bold text-[#1A1A1E] truncate">
                            {todaySummary.nextSlot.subjectName}
                            {todaySummary.nextSlot.componentType
                              ? ` (${todaySummary.nextSlot.componentType})`
                              : ''}
                          </p>
                          <p className="text-[11.5px] text-[#4B5563] tabular-nums mt-0.5">
                            {todaySummary.nextSlot.period} · {todaySummary.nextSlot.startTime} –{' '}
                            {todaySummary.nextSlot.endTime} · {todaySummary.nextSlot.section} · Room{' '}
                            <strong>{todaySummary.nextSlot.room}</strong>
                          </p>
                        </div>
                      ) : (
                        <p className="text-[12px] text-[#6B7280] mt-1">
                          No more upcoming classes remaining today.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODE 1: DAY-WISE VIEW matching image_fc8db1c8.png */}
            {viewMode === 'day' && (
              <div className="space-y-3">
                {/* Open < [Calendar] Mon, 09 Dec > Navigation Row matching image_fc8db1c8.png */}
                <div className="flex items-center justify-between max-w-[460px] mx-auto lg:mx-0 py-0.5">
                  <button
                    type="button"
                    aria-label="Previous day"
                    onClick={() =>
                      setSelectedDay(DAYS[(dayIdx - 1 + DAYS.length) % DAYS.length])
                    }
                    className="min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center hover:bg-[#FDECEF] text-[#C40D1B] active:scale-95 transition-all"
                  >
                    <ChevronLeft className="w-5 h-5" strokeWidth={2.4} />
                  </button>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[#E51926] shrink-0" />
                    <span className="font-display text-[16px] font-extrabold text-[#1A1A1E] tabular-nums">
                      {selectedDayDateLabel}
                    </span>
                    {selectedDay === todayDay && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFE2E6] text-[#C40D1B] text-[10px] font-bold">
                        Today
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Next day"
                    onClick={() => setSelectedDay(DAYS[(dayIdx + 1) % DAYS.length])}
                    className="min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center hover:bg-[#FDECEF] text-[#C40D1B] active:scale-95 transition-all"
                  >
                    <ChevronRight className="w-5 h-5" strokeWidth={2.4} />
                  </button>
                </div>

                {/* Quick Mon-Sat Pills */}
                <div className="grid grid-cols-6 gap-1.5 max-w-[460px] mx-auto lg:mx-0">
                  {DAYS.map((d) => {
                    const active = d === selectedDay;
                    const isToday = d === todayDay;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedDay(d)}
                        className={`h-8 rounded-full text-[12px] font-bold flex items-center justify-center transition-all border ${
                          active
                            ? 'bg-[#C40D1B] text-white border-[#C40D1B] shadow-xs'
                            : isToday
                            ? 'bg-[#FFF5F6] text-[#C40D1B] border-[#C40D1B]/35'
                            : 'bg-white text-[#374151] border-black/[0.05]'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>

                {/* S1-S7 Day Timeline Cards + Transition Break Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                  {periods.map((p, pIndex) => {
                    const slot = slotLookupMap.get(`${selectedDay}|${p.period}`);
                    const breakCard =
                      pIndex === 2 ? (
                        <div
                          key={`${selectedDay}-transition-break`}
                          className="lg:col-span-2 rounded-[18px] bg-[#FAF8F9] border border-black/[0.05] px-4 py-3 flex items-center gap-3.5 shadow-[0_2px_8px_rgba(0,0,0,0.03)]"
                        >
                          <Coffee className="w-6 h-6 text-[#1A1A1E] shrink-0" strokeWidth={2.1} />
                          <div className="min-w-0">
                            <p className="font-display text-[14.5px] font-extrabold text-[#1A1A1E] leading-snug">
                              Break
                            </p>
                            <p className="text-[12px] text-[#374151] tabular-nums mt-0.5">
                              8:50 AM – 9:20 AM
                            </p>
                          </div>
                        </div>
                      ) : null;

                    if (!slot) {
                      return (
                        <Fragment key={`${selectedDay}-${p.period}-wrap`}>
                          {breakCard}
                          <div className="rounded-[18px] bg-white/85 border border-dashed border-black/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12px] text-[#6B7280]">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="px-2 py-0.5 rounded-lg bg-[#F3F4F6] text-[#374151] font-bold text-[11px] tabular-nums shrink-0">
                                {p.period}
                              </span>
                              <span className="font-semibold text-[#374151] truncate">
                                Free Period
                              </span>
                            </div>
                            <span className="tabular-nums text-[11.5px] shrink-0">
                              {p.startTime} – {p.endTime}
                            </span>
                          </div>
                        </Fragment>
                      );
                    }

                    const status = selectedDaySummary.statusById[slot.id] ?? 'scheduled';
                    const isNow = status === 'ongoing';
                    const isNext =
                      selectedDay === todayDay && todaySummary.nextSlot?.id === slot.id;
                    const barColor =
                      slot.componentType && COMPONENT_BAR[slot.componentType]
                        ? COMPONENT_BAR[slot.componentType]
                        : 'bg-[#E51926]';

                    return (
                      <Fragment key={`${slot.id}-wrap`}>
                        {breakCard}
                        <button
                          type="button"
                          onClick={() => setInspectedSlot(slot)}
                          className={`text-left rounded-[18px] px-3.5 py-3 border transition-all flex items-stretch gap-3 shadow-[0_3px_12px_rgba(0,0,0,0.04)] ${
                            isNow
                              ? 'bg-[#FFF3F5] border-[#F8D0D8]'
                              : 'bg-white border-black/[0.04] hover:border-[#C40D1B]/25'
                          }`}
                        >
                          <span className={`w-1.5 rounded-full shrink-0 ${barColor}`} />

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-display text-[14.5px] font-extrabold text-[#1A1A1E] leading-snug">
                                {slot.subjectName}
                                {slot.componentType ? ` (${slot.componentType})` : ''}
                              </p>

                              {isNow ? (
                                <span className="px-3 py-0.5 rounded-full bg-[#FFE2E6] text-[#E51926] text-[11px] font-bold shrink-0">
                                  Now
                                </span>
                              ) : isNext ? (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#FDECEF] text-[#C40D1B] text-[10.5px] font-bold shrink-0">
                                  Up Next
                                </span>
                              ) : (
                                <span className="text-[10.5px] font-bold text-[#9CA3AF] tabular-nums shrink-0 mt-0.5">
                                  {slot.period}
                                </span>
                              )}
                            </div>

                            <div className="mt-1.5 flex items-center gap-2.5 text-[12px] text-[#1A1A1E] flex-wrap">
                              <span className="inline-flex items-center gap-1.5 tabular-nums">
                                <Clock className="w-3.5 h-3.5 text-[#E51926] shrink-0" />
                                <span>
                                  {slot.startTime} – {slot.endTime}
                                </span>
                              </span>
                              <span className="h-3.5 w-px bg-black/[0.14] shrink-0" />
                              <span className="inline-flex items-center gap-1.5 font-medium">
                                <MapPin className="w-3.5 h-3.5 text-[#E51926] shrink-0" />
                                <span>
                                  {slot.room}
                                  {slot.section ? ` · ${slot.section}` : ''}
                                </span>
                              </span>
                            </div>

                            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#6B7280] truncate">
                              <User className="w-3 h-3 text-[#C40D1B]/70 shrink-0" />
                              <span className="truncate">
                                {slot.subjectCode} · {slot.faculty || 'Data Not Available'}
                              </span>
                            </div>
                          </div>
                        </button>
                      </Fragment>
                    );
                  })}
                </div>

                {/* Day Summary Footer Card matching image_fc8db1c8.png */}
                <div className="rounded-[20px] bg-[#FFF2F4] border border-[#FDE4E7] px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CalendarCheck className="w-5 h-5 text-[#E51926] shrink-0" />
                    <span className="font-display text-[14px] font-extrabold text-[#C40D1B] tabular-nums truncate">
                      {selectedDay === todayDay ? 'Today' : selectedDay}: {selectedDaySlots.length} Classes
                    </span>
                  </div>

                  <span className="h-10 w-px bg-black/[0.08] shrink-0" />

                  <div className="flex items-center gap-2.5 shrink-0">
                    <AttendanceRing
                      percentage={overallPct ?? 0}
                      hasData={overallPct !== null}
                      size={50}
                      strokeWidth={5}
                      textClassName="text-[12px] font-extrabold text-[#1A1A1E]"
                    />
                    <div className="leading-tight">
                      <p className="font-display text-[13px] font-extrabold text-[#1A1A1E]">
                        Attendance
                      </p>
                      <p className="text-[11.5px] text-[#4B5563]">
                        ({selectedDay === todayDay ? 'Today' : DAY_FULL[selectedDay]})
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* MODE 2: PERIOD-WISE VIEW */}
            {viewMode === 'period' && (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  {periods.map((p) => {
                    const active = p.period === selectedPeriod;
                    const live = livePeriodCode?.code === p.period ? livePeriodCode.state : null;
                    return (
                      <button
                        key={p.period}
                        type="button"
                        onClick={() => setSelectedPeriod(p.period)}
                        className={`px-3.5 py-2 rounded-2xl text-left border shrink-0 transition-all ${
                          active
                            ? 'bg-[#C40D1B] text-white border-[#C40D1B]'
                            : 'bg-white text-[#1A1A1E] border-black/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="font-display text-[13px] font-extrabold tabular-nums">
                            {p.period}
                          </span>
                          {live && (
                            <span
                              className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                                active
                                  ? 'bg-white text-[#C40D1B]'
                                  : 'bg-[#FDECEF] text-[#C40D1B]'
                              }`}
                            >
                              {live}
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-[10.5px] tabular-nums whitespace-nowrap mt-0.5 ${
                            active ? 'text-white/85' : 'text-[#6B7280]'
                          }`}
                        >
                          {p.startTime} – {p.endTime}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {periodDef && (
                  <p className="text-[12px] font-semibold text-[#4B5563] px-1 tabular-nums">
                    Showing {periodDef.period} ({periodDef.startTime} – {periodDef.endTime}) across Monday–Saturday
                  </p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {DAYS.map((day) => {
                    const slot = slotLookupMap.get(`${day}|${selectedPeriod}`);
                    const isToday = day === todayDay;
                    return (
                      <div
                        key={`${day}-${selectedPeriod}`}
                        className={`rounded-2xl p-3.5 border ${
                          isToday
                            ? 'bg-[#FFF5F6] border-[#C40D1B]/35'
                            : 'bg-white border-black/[0.04]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-display text-[14px] font-bold text-[#C40D1B]">
                            {DAY_FULL[day]}
                          </span>
                          {isToday && (
                            <span className="px-2 py-0.5 rounded-full bg-[#C40D1B] text-white text-[10px] font-bold">
                              TODAY
                            </span>
                          )}
                        </div>
                        {!slot ? (
                          <p className="text-[12px] text-[#6B7280]">No Class Scheduled</p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setInspectedSlot(slot)}
                            className="w-full text-left space-y-1"
                          >
                            <p className="font-display text-[13.5px] font-bold text-[#1A1A1E]">
                              {slot.subjectName}
                              {slot.componentType ? ` (${slot.componentType})` : ''}
                            </p>
                            <p className="text-[11.5px] font-semibold text-[#C40D1B] tabular-nums">
                              {slot.subjectCode} · {slot.section} · Room {slot.room}
                            </p>
                            <p className="text-[11px] text-[#4B5563] truncate">
                              Faculty: {slot.faculty || 'Data Not Available'}
                            </p>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* MODE 3: COLOR-CODED WEEKLY TIMETABLE GRID matching image_5090e3b7.png */}
            {viewMode === 'week' && (
              <div className="space-y-3.5">
                {/* Mon-Sat Highlight Selector Strip matching image_5090e3b7.png */}
                <div className="grid grid-cols-6 gap-1.5 max-w-[540px] mx-auto lg:mx-0">
                  {DAYS.map((d) => {
                    const active = d === selectedDay;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedDay(d)}
                        className={`h-9 rounded-full text-[12px] font-bold transition-all ${
                          active
                            ? 'bg-[#C40D1B] text-white shadow-xs'
                            : 'bg-[#FFF5F6] text-[#1A1A1E] border border-black/[0.04]'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>

                {/* Crimson-framed S1-S7 × Mon-Sat Grid */}
                <div className="bg-white rounded-[24px] border border-black/[0.05] shadow-[0_6px_22px_rgba(0,0,0,0.05)] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[780px] border-collapse text-left">
                      <thead>
                        <tr className="bg-[#FFF9FA] border-b border-black/[0.06]">
                          <th className="sticky left-0 z-10 bg-white p-2 w-[108px] border-r border-black/[0.05]">
                            <div className="bg-[#C40D1B] text-white rounded-xl py-2 px-2 text-center font-display text-[12px] font-extrabold">
                              Time
                            </div>
                          </th>
                          {DAYS.map((day) => {
                            const isToday = day === todayDay;
                            const isSel = day === selectedDay;
                            return (
                              <th
                                key={day}
                                className={`p-2 text-center min-w-[112px] ${
                                  isToday ? 'bg-[#FFF3F5]' : isSel ? 'bg-[#FAF9FA]' : ''
                                }`}
                              >
                                <span
                                  className={`font-display text-[13px] font-extrabold ${
                                    isToday ? 'text-[#C40D1B]' : 'text-[#9E0B16]'
                                  }`}
                                >
                                  {day}
                                </span>
                                {isToday && (
                                  <span className="ml-1 inline-block px-1.5 py-0.2 rounded bg-[#C40D1B] text-white text-[8.5px] font-bold uppercase align-middle">
                                    Today
                                  </span>
                                )}
                              </th>
                            );
                          })}
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-black/[0.05]">
                        {periods.map((p, idx) => {
                          const isLiveRow = livePeriodCode?.code === p.period;
                          const nowMins = now.getHours() * 60 + now.getMinutes();

                          return (
                            <Fragment key={p.period}>
                              {/* Transition Break row right between S2 and S3 matching image_5090e3b7.png */}
                              {idx === 2 && (
                                <tr className="bg-[#FFF8F9]">
                                  <td className="sticky left-0 z-10 bg-[#FFF8F9] px-2.5 py-2.5 text-center border-r border-black/[0.05]">
                                    <p className="text-[10px] font-bold text-[#4B5563] tabular-nums leading-tight">
                                      8:50 – 9:20 AM
                                    </p>
                                  </td>
                                  <td colSpan={6} className="p-1.5">
                                    <div className="rounded-xl bg-[#FFF0F2] py-2 px-3 flex items-center justify-center gap-2 text-[#C40D1B] font-display text-[12.5px] font-extrabold">
                                      <Utensils className="w-4 h-4 shrink-0" />
                                      <span>Break (8:50 AM – 9:20 AM)</span>
                                    </div>
                                  </td>
                                </tr>
                              )}

                              <tr className={isLiveRow ? 'bg-[#FFFDFD]' : 'bg-white'}>
                                <td
                                  className={`sticky left-0 z-10 px-2 py-2.5 text-center border-r border-black/[0.05] ${
                                    isLiveRow ? 'bg-[#FFF3F5]' : 'bg-white'
                                  }`}
                                >
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-lg text-[11px] font-extrabold tabular-nums ${
                                      isLiveRow
                                        ? 'bg-[#C40D1B] text-white'
                                        : 'bg-[#FDECEF] text-[#C40D1B]'
                                    }`}
                                  >
                                    {p.period}
                                  </span>
                                  <p className="text-[9.5px] font-semibold text-[#4B5563] mt-1 tabular-nums leading-tight">
                                    {p.startTime}
                                    <br />
                                    {p.endTime}
                                  </p>
                                </td>

                                {DAYS.map((day) => {
                                  const slot = slotLookupMap.get(`${day}|${p.period}`);
                                  if (!slot) {
                                    return (
                                      <td
                                        key={`${day}-${p.period}`}
                                        className="p-1.5 align-middle text-center"
                                      >
                                        <span className="text-[13px] font-bold text-[#9CA3AF]">—</span>
                                      </td>
                                    );
                                  }

                                  const isToday = day === todayDay;
                                  const startMins = parseTimeLabelToMinutes(slot.startTime);
                                  const endMins = parseTimeLabelToMinutes(slot.endTime);
                                  const isCellNow =
                                    isToday && nowMins >= startMins && nowMins < endMins;

                                  return (
                                    <td key={slot.id} className="p-1.5 align-top">
                                      <button
                                        type="button"
                                        onClick={() => setInspectedSlot(slot)}
                                        className={`w-full min-h-[72px] rounded-xl p-2 text-center border transition-all flex flex-col items-center justify-center gap-0.5 ${
                                          isCellNow
                                            ? 'bg-[#C40D1B] text-white border-[#C40D1B] shadow-sm'
                                            : getPastelSubjectStyle(slot.subjectCode)
                                        }`}
                                      >
                                        <p
                                          className={`text-[10.5px] font-extrabold leading-tight line-clamp-2 ${
                                            isCellNow ? 'text-white' : 'text-[#1A1A1E]'
                                          }`}
                                        >
                                          {slot.subjectName}
                                          {slot.componentType ? ` (${slot.componentType})` : ''}
                                        </p>
                                        <p
                                          className={`text-[9.5px] font-semibold tabular-nums ${
                                            isCellNow ? 'text-white/90' : 'text-[#4B5563]'
                                          }`}
                                        >
                                          {slot.subjectCode}
                                        </p>
                                        <p
                                          className={`text-[9.5px] font-bold tabular-nums ${
                                            isCellNow ? 'text-white' : 'text-[#C40D1B]'
                                          }`}
                                        >
                                          {slot.section} · {slot.room}
                                        </p>
                                      </button>
                                    </td>
                                  );
                                })}
                              </tr>
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Weekly Summary 4-Column Card matching image_5090e3b7.png */}
                <div className="bg-white rounded-[24px] border border-black/[0.04] shadow-[0_6px_22px_rgba(0,0,0,0.05)] overflow-hidden">
                  <div className="bg-[#FFF2F4] px-4 py-2.5 flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-[#C40D1B]" />
                    <h3 className="font-display text-[15px] font-extrabold text-[#C40D1B]">
                      Weekly Summary
                    </h3>
                  </div>
                  <div className="p-4 grid grid-cols-4 gap-2 divide-x divide-black/[0.06] text-center">
                    <div className="px-1">
                      <Layers className="w-5 h-5 text-[#E51926] mx-auto" />
                      <p className="font-display text-[18px] font-extrabold text-[#1A1A1E] tabular-nums mt-1">
                        {uniqueWeekSubjects}
                      </p>
                      <p className="text-[10.5px] text-[#6B7280] font-medium">Subjects</p>
                    </div>
                    <div className="px-1">
                      <BookOpen className="w-5 h-5 text-[#E51926] mx-auto" />
                      <p className="font-display text-[18px] font-extrabold text-[#1A1A1E] tabular-nums mt-1">
                        {timetable.length}
                      </p>
                      <p className="text-[10.5px] text-[#6B7280] font-medium">Classes</p>
                    </div>
                    <div className="px-1">
                      <FlaskConical className="w-5 h-5 text-[#E51926] mx-auto" />
                      <p className="font-display text-[18px] font-extrabold text-[#1A1A1E] tabular-nums mt-1">
                        {practicalAndSkillCount}
                      </p>
                      <p className="text-[10.5px] text-[#6B7280] font-medium">Lab &amp; Skill</p>
                    </div>
                    <div className="px-1">
                      <Calendar className="w-5 h-5 text-[#E51926] mx-auto" />
                      <p className="font-display text-[18px] font-extrabold text-[#1A1A1E] tabular-nums mt-1">
                        1
                      </p>
                      <p className="text-[10.5px] text-[#6B7280] font-medium">Break / Day</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Period Slot Detail Bottom Sheet / Modal */}
      {inspectedSlot && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
          onClick={() => setInspectedSlot(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-xl space-y-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#FDECEF] text-[#C40D1B] text-[11px] font-bold tabular-nums">
                  {DAY_FULL[inspectedSlot.dayOfWeek]} · {inspectedSlot.period || `Period ${inspectedSlot.sortOrder}`}
                </span>
                <h3 className="font-display text-[17px] font-bold text-[#1A1A1E] mt-1.5">
                  {inspectedSlot.subjectName}
                  {inspectedSlot.componentType
                    ? ` (${COMPONENT_LABEL[inspectedSlot.componentType]})`
                    : ''}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setInspectedSlot(null)}
                className="min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center text-[#6B7280] hover:bg-black/5 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#FAF9FA] divide-y divide-black/[0.05] text-[13px]">
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[#6B7280]">Course Code</span>
                <span className="font-bold text-[#C40D1B] tabular-nums">
                  {inspectedSlot.subjectCode}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[#6B7280]">Time</span>
                <span className="font-bold text-[#1A1A1E] tabular-nums">
                  {inspectedSlot.startTime} – {inspectedSlot.endTime}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[#6B7280]">Section</span>
                <span className="font-bold text-[#1A1A1E]">
                  {inspectedSlot.section || 'Data Not Available'}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[#6B7280]">Classroom</span>
                <span className="font-bold text-[#1A1A1E]">
                  {inspectedSlot.room || 'Data Not Available'}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-4">
                <span className="text-[#6B7280] shrink-0">Faculty</span>
                <span className="font-bold text-[#1A1A1E] text-right">
                  {inspectedSlot.faculty || 'Data Not Available'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
