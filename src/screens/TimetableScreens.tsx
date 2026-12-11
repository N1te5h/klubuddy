import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart2,
  BookOpen,
  Calendar,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Coffee,
  FlaskConical,
  Layers,
  MapPin,
  Radio,
  Sliders,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import { AttendanceRing } from '../components/BrandMark';
import { ClusterSectionPicker } from '../components/ClusterSectionPicker';
import { DataUnavailableCard } from '../components/DataUnavailableCard';
import { PageHeader } from '../components/PageHeader';
import {
  getSlotCategoryLabel,
  getSubjectColorTheme,
  isPracticalOrLabSlot,
  TimetableClassCard,
} from '../components/TimetableClassCard';
import {
  classifyDaySlots,
  deriveClusterFromSection,
  getCurrentDayOfWeek,
  getEligibleSectionsForStudent,
  getSectionTimetableSlots,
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
  SectionOffering,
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
  onSelectSection: (section: SectionOffering) => void;
  onResetPersonalTimetable?: () => void;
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

function getFormattedDateForWeekday(refDate: Date, day: DayOfWeek): string {
  const targetIsoDay = DAYS.indexOf(day) + 1;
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
  onSelectSection,
  onResetPersonalTimetable,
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
  const [weekDisplay, setWeekDisplay] = useState<'cards' | 'grid'>('cards');
  const [weekDayFilter, setWeekDayFilter] = useState<'all' | DayOfWeek>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'theory' | 'lab'>('all');
  const [showClusterPanel, setShowClusterPanel] = useState<boolean>(false);
  const [lookupSection, setLookupSection] = useState<SectionOffering | null>(() => {
    if (profile.selectedSectionId && kluDb.sectionById.has(profile.selectedSectionId)) {
      return kluDb.sectionById.get(profile.selectedSectionId) ?? null;
    }
    return null;
  });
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

  const inspectedSection = useMemo(
    () => lookupSection ?? eligibleSections[0] ?? kluDb.sections[0] ?? null,
    [lookupSection, eligibleSections, kluDb.sections],
  );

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

  const theoryDayCount = useMemo(
    () => selectedDaySlots.filter((s) => !isPracticalOrLabSlot(s)).length,
    [selectedDaySlots],
  );
  const labDayCount = useMemo(
    () => selectedDaySlots.filter((s) => isPracticalOrLabSlot(s)).length,
    [selectedDaySlots],
  );

  const livePeriodCode = useMemo(() => {
    if (!todayDay) return null;
    const mins = now.getHours() * 60 + now.getMinutes();
    const active = periods.find((p) => mins >= p.startMinutes && mins < p.endMinutes);
    if (active) return { code: active.period, state: 'now' as const };
    const next = periods.find((p) => p.startMinutes > mins);
    if (next) return { code: next.period, state: 'next' as const };
    return null;
  }, [todayDay, periods, now]);

  const slotLookupMap = useMemo(() => {
    const map = new Map<string, TimetableSlot>();
    for (const s of timetable) {
      const p = s.period || (`S${s.sortOrder}` as PeriodCode);
      map.set(`${s.dayOfWeek}|${p}`, s);
    }
    return map;
  }, [timetable]);

  const activeClusterLabel =
    profile.cluster || deriveClusterFromSection(profile.section) || 'Not Set';

  // SECTION TIMETABLE INSPECTOR (Hierarchical Cluster -> Section)
  if (screen === 'section-timetable') {
    const inspectedSlots = inspectedSection
      ? getSectionTimetableSlots(kluDb, inspectedSection, profile.branch)
      : [];

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
        <PageHeader
          title="Cluster & Section Timetable"
          subtitle={`B.Tech ${profile.branch} (${profile.program})`}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          <div className="bg-white rounded-[24px] p-4 border border-black/[0.04] shadow-[0_3px_14px_rgba(0,0,0,0.04)]">
            <ClusterSectionPicker
              kluDb={kluDb}
              profile={{
                ...profile,
                selectedSectionId: inspectedSection?.id ?? null,
              }}
              compact
              onSelectSection={(sec) => setLookupSection(sec)}
            />
          </div>

          {inspectedSection && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div>
                  <h2 className="font-display text-[16px] font-extrabold text-[#202A35]">
                    {inspectedSection.section} · {inspectedSection.studentType}
                  </h2>
                  <p className="text-[12px] text-[#6B7280]">
                    Cluster {deriveClusterFromSection(inspectedSection.section)} ·{' '}
                    {inspectedSection.branchLabel} ({inspectedSection.program})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSection(inspectedSection);
                    onNavigate('timetable');
                  }}
                  className="h-9 px-4 rounded-full bg-[#236CA9] text-white text-[12px] font-bold shadow-xs active:scale-95 transition-transform"
                >
                  Apply {inspectedSection.section} Timetable
                </button>
              </div>

              {inspectedSlots.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                  {inspectedSlots.map((slot) => (
                    <TimetableClassCard
                      key={slot.id}
                      slot={slot}
                      extraBadge={slot.dayOfWeek}
                      onClick={() => setInspectedSlot(slot)}
                    />
                  ))}
                </div>
              ) : (
                <>
                  <DataUnavailableCard
                    title={`Hourly Timetable for ${inspectedSection.section}: Not Available`}
                    message={`Room numbers and hourly timings for ${inspectedSection.section} have not been uploaded yet. Below are the verified subjects and faculty for ${inspectedSection.section}.`}
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {inspectedSection.courses.map((c) => (
                      <div
                        key={`${inspectedSection.id}-${c.courseName}`}
                        className="bg-white rounded-2xl p-3.5 border border-black/[0.04] shadow-xs"
                      >
                        <p className="text-[11px] font-bold text-[#236CA9] tabular-nums">
                          {c.courseCode || 'FLP'}
                        </p>
                        <p className="font-display text-[14px] font-bold text-[#202A35] mt-0.5">
                          {c.courseName}
                        </p>
                        <p className="text-[12px] text-[#4B5563] mt-1">
                          Faculty:{' '}
                          {c.faculty
                            ? `${c.faculty.name}${c.faculty.empId ? ` (${c.faculty.empId})` : ''}`
                            : 'Not Available'}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // FREE TIME / BREAKS
  if (screen === 'free-slots') {
    const activeDay: DayOfWeek = todayDay ?? selectedDay;
    const freeTodayPeriods = periods.filter((p) => !slotLookupMap.has(`${activeDay}|${p.period}`));
    const freeSlotsByDay = DAYS.map((day) => {
      const freePeriods = periods.filter((p) => !slotLookupMap.has(`${day}|${p.period}`));
      return { day, freePeriods };
    });

    const totalFreeMinutes = freeTodayPeriods.reduce(
      (acc, p) => acc + Math.max(0, p.endMinutes - p.startMinutes),
      30,
    );
    const hours = Math.floor(totalFreeMinutes / 60);
    const minsRem = totalFreeMinutes % 60;

    const nowMins = now.getHours() * 60 + now.getMinutes();
    const nextFreePeriod =
      freeTodayPeriods.find((p) => p.startMinutes > nowMins) ?? freeTodayPeriods[0] ?? null;

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
        <PageHeader
          variant="wave-brand"
          brandIcon={<Clock className="w-6 h-6 text-[#236CA9] shrink-0" />}
          title="Free Time / Breaks"
          subtitle="Your free periods and break schedule"
          onBack={onBack}
        />

        <div className="px-4 lg:px-0 space-y-4">
          {timetable.length === 0 ? (
            <DataUnavailableCard
              title="Student Timetable Mapping Missing"
              message={`No hourly timetable is available for your current selection (${profile.section || profile.regNo}). Select another section or confirm your Cluster & Section below.`}
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('section-picker')}
                  className="px-4 py-2 rounded-full bg-[#236CA9] text-white text-[12.5px] font-semibold"
                >
                  Select Cluster &amp; Section
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="bg-white rounded-[24px] shadow-[0_6px_22px_rgba(0,0,0,0.05)] border border-black/[0.03] overflow-hidden">
                  <div className="bg-[#EAF5FF] px-4 py-3 flex items-center gap-2 border-b border-[#236CA9]/10">
                    <Calendar className="w-4.5 h-4.5 text-[#4A9DE3]" />
                    <h2 className="font-display text-[15.5px] font-extrabold text-[#236CA9]">
                      {DAY_FULL[activeDay]} Free Slots &amp; Breaks
                    </h2>
                  </div>

                  <div className="p-3.5 space-y-2">
                    <div className="rounded-2xl bg-[#F2F8FF] border border-[#D7ECFF] px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="font-display text-[13.5px] font-bold text-[#202A35] tabular-nums">
                        8:50 AM – 9:20 AM
                      </span>
                      <span className="px-3.5 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11.5px] font-bold">
                        Break
                      </span>
                    </div>

                    {freeTodayPeriods.map((fp) => (
                      <div
                        key={fp.period}
                        className="rounded-2xl bg-[#F5F7FA] border border-black/[0.04] px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <span className="font-display text-[13.5px] font-bold text-[#202A35] tabular-nums">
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

                <div className="bg-white rounded-[24px] shadow-[0_6px_22px_rgba(0,0,0,0.05)] border border-black/[0.03] p-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#F2F8FF] p-3">
                    <div className="flex items-center gap-1.5 text-[#236CA9]">
                      <Clock className="w-4 h-4" />
                      <span className="text-[12px] font-bold">Total Free Time</span>
                    </div>
                    <p className="font-display text-[18px] font-extrabold text-[#202A35] mt-1.5 tabular-nums">
                      {hours} hr {minsRem.toString().padStart(2, '0')} min
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#F5F7FA] p-3 border border-black/[0.04]">
                    <div className="flex items-center gap-1.5 text-[#236CA9]">
                      <Coffee className="w-4 h-4" />
                      <span className="text-[12px] font-bold">Next Free Slot</span>
                    </div>
                    {nextFreePeriod ? (
                      <>
                        <p className="font-display text-[17px] font-extrabold text-[#202A35] mt-1 tabular-nums">
                          {nextFreePeriod.startTime}
                        </p>
                        <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[10.5px] font-bold">
                          {nextFreePeriod.period} Free
                        </span>
                      </>
                    ) : (
                      <p className="text-[12px] text-[#6B7280] mt-1.5">Not Available</p>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-[24px] shadow-[0_6px_22px_rgba(0,0,0,0.05)] border border-black/[0.03] overflow-hidden">
                  <div className="bg-[#EAF5FF] px-4 py-2.5 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[#236CA9]" />
                    <h3 className="font-display text-[14.5px] font-extrabold text-[#236CA9]">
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
                        className="w-full px-4 py-3 flex items-center justify-between hover:bg-[#F5FAFF] text-left"
                      >
                        <span className="flex items-center gap-2.5 text-[13.5px] font-semibold text-[#202A35]">
                          <Icon className="w-4 h-4 text-[#4A9DE3]" />
                          {label}
                        </span>
                        <ChevronRight className="w-4 h-4 text-[#6B7280]" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {freeSlotsByDay.map(({ day, freePeriods }) => (
                  <div
                    key={day}
                    className={`rounded-[20px] p-4 border shadow-[0_3px_12px_rgba(0,0,0,0.03)] ${
                      day === todayDay
                        ? 'bg-[#F2F8FF] border-[#236CA9]/30'
                        : 'bg-white border-black/[0.04]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-display text-[14.5px] font-extrabold text-[#236CA9]">
                        {DAY_FULL[day]}
                      </p>
                      {day === todayDay && (
                        <span className="px-2 py-0.5 rounded-full bg-[#236CA9] text-white text-[10px] font-bold">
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
                            className="rounded-xl bg-[#F5F7FA] px-3 py-2 flex items-center justify-between text-[12px]"
                          >
                            <span className="font-bold text-[#202A35]">{fp.period} Free</span>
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

  const uniqueWeekSubjects = new Set(timetable.map((t) => t.subjectCode)).size;
  const practicalAndSkillCount = timetable.filter((t) => isPracticalOrLabSlot(t)).length;
  const selectedDayDateLabel = useMemo(
    () => getFormattedDateForWeekday(now, selectedDay),
    [now, selectedDay],
  );

  return (
    <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
      <PageHeader
        variant={viewMode === 'week' ? 'wave-brand' : 'standard'}
        brandIcon={
          viewMode === 'week' ? (
            <Calendar className="w-6 h-6 text-[#236CA9] shrink-0" />
          ) : undefined
        }
        title={viewMode === 'week' ? 'Weekly Timetable' : 'Timetable'}
        subtitle={
          viewMode === 'week'
            ? `Cluster ${activeClusterLabel} · ${profile.section || 'Section Not Set'} · Mon–Sat Schedule`
            : undefined
        }
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            aria-label="Free Time & Breaks"
            onClick={() => onNavigate('free-slots')}
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#236CA9] hover:bg-[#EAF5FF] active:scale-95 transition-all"
          >
            <Calendar className="w-6 h-6" strokeWidth={2.1} />
          </button>
        }
      />

      <div className="px-4 lg:px-0 space-y-3.5">
        {/* Hierarchical Cluster -> Section Quick Switcher Bar */}
        <div className="bg-white rounded-[22px] border border-black/[0.05] shadow-[0_3px_14px_rgba(0,0,0,0.04)] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowClusterPanel((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F5FAFF] transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#EAF5FF] text-[#236CA9] flex items-center justify-center shrink-0">
                <Sliders className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#6B7280]">
                  Cluster &amp; Section
                </p>
                <p className="font-display text-[13.5px] sm:text-[14.5px] font-extrabold text-[#202A35] truncate">
                  Cluster: <span className="text-[#236CA9]">{activeClusterLabel}</span> · Section:{' '}
                  <span className="text-[#236CA9]">{profile.section || 'Not Selected'}</span>
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[11.5px] font-bold shrink-0">
              <span>{showClusterPanel ? 'Hide' : 'Change'}</span>
              {showClusterPanel ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          {showClusterPanel && (
            <div className="px-4 pb-4 pt-2 border-t border-black/[0.05]">
              <ClusterSectionPicker
                kluDb={kluDb}
                profile={profile}
                compact
                hasPersonalTimetable={Boolean(mappedRecord)}
                onSelectSection={(sec) => {
                  onSelectSection(sec);
                  setShowClusterPanel(false);
                }}
                onResetPersonalTimetable={
                  onResetPersonalTimetable
                    ? () => {
                        onResetPersonalTimetable();
                        setShowClusterPanel(false);
                      }
                    : undefined
                }
              />
            </div>
          )}
        </div>

        {timetable.length === 0 ? (
          <div className="space-y-3.5">
            <div className="bg-white rounded-3xl p-5 border border-[#236CA9]/20 shadow-[0_3px_14px_rgba(0,0,0,0.04)] space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#EAF5FF] text-[#236CA9] flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-[16px] font-bold text-[#202A35]">
                    {profile.section
                      ? `Timetable for ${profile.section}: Not Available`
                      : 'Select Your Cluster & Section'}
                  </h2>
                  <p className="text-[12.5px] text-[#4B5563] mt-1 leading-relaxed">
                    {profile.section
                      ? `Hourly timings and room numbers have not been uploaded for Section ${profile.section} yet. KLEF Buddy never invents missing rooms or timings — tap Change above to switch Cluster/Section or inspect verified faculty below.`
                      : `Choose your Cluster and Section above to automatically load your complete weekly timetable and faculty details.`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowClusterPanel(true)}
                  className="h-10 px-4 rounded-full bg-[#236CA9] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5"
                >
                  <Sliders className="w-4 h-4" />
                  <span>Select Cluster &amp; Section</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('section-timetable')}
                  className="h-10 px-4 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[12.5px] font-semibold"
                >
                  Browse All Section Schedules
                </button>
              </div>
            </div>

            {subjects.length > 0 && (
              <div className="bg-white rounded-3xl p-4 border border-black/[0.04] space-y-2.5">
                <div className="flex items-center gap-2 text-[#236CA9]">
                  <Calendar className="w-4 h-4" />
                  <h3 className="font-display text-[14.5px] font-bold">
                    {profile.section ? `${profile.section} Courses & Faculty` : 'Eligible Courses'} ({subjects.length})
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {subjects.map((sub) => (
                    <div key={sub.id} className="rounded-xl bg-[#F5F7FA] p-3 text-[12px]">
                      <p className="font-bold text-[#202A35] truncate">
                        {sub.code} · {sub.name}
                      </p>
                      <p className="text-[#6B7280] truncate mt-0.5">
                        Faculty: {sub.faculty || 'Not Available'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Segmented Mode Switcher */}
            <div className="bg-[#EAF5FF] p-1 rounded-full grid grid-cols-3 gap-1 max-w-[460px] mx-auto lg:mx-0">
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
                      ? 'bg-[#236CA9] text-white shadow-[0_2px_8px_rgba(35,108,169,0.22)]'
                      : 'text-[#236CA9] hover:bg-white/50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Live Current & Upcoming Banner */}
            {todayDay && viewMode !== 'week' && (
              <div className="bg-white rounded-[22px] p-3.5 lg:p-4 border border-black/[0.04] shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#236CA9] text-white text-[11px] font-bold">
                      <Radio className="w-3 h-3" />
                      TODAY · {DAY_FULL[todayDay]}
                    </span>
                    <span className="text-[11.5px] text-[#6B7280] font-medium tabular-nums">
                      {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('free-slots')}
                    className="text-[11.5px] font-bold text-[#236CA9] hover:underline"
                  >
                    Free Periods ({Math.max(0, periods.length * 6 - timetable.length)})
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    className={`rounded-2xl p-3.5 border ${
                      todaySummary.ongoingSlot
                        ? 'bg-[#EAF5FF] border-[#236CA9]/40'
                        : 'bg-[#F5F7FA] border-black/[0.04]'
                    }`}
                  >
                    <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#236CA9]">
                      Current Ongoing Class
                    </p>
                    {todaySummary.ongoingSlot ? (
                      <div className="mt-1.5 space-y-2">
                        <p className="font-display text-[15px] font-semibold text-[#202A35] leading-snug break-words">
                          {todaySummary.ongoingSlot.subjectName}
                        </p>
                        <p className="font-display text-[16px] font-bold text-[#202A35] tabular-nums flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-[#236CA9] shrink-0" strokeWidth={2.4} />
                          <span>
                            {todaySummary.ongoingSlot.startTime} – {todaySummary.ongoingSlot.endTime}
                          </span>
                        </p>
                        <div>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#236CA9] text-white font-display text-[16px] font-bold tracking-wide tabular-nums">
                            <MapPin className="w-4 h-4 text-white shrink-0" strokeWidth={2.5} />
                            <span>ROOM: {todaySummary.ongoingSlot.room || 'Not Available'}</span>
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[13px] text-[#6B7280] mt-1.5">
                        No class running right now.
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl p-3.5 bg-[#F5F7FA] border border-black/[0.06]">
                    <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#4B5563]">
                      Up Next Today
                    </p>
                    {todaySummary.nextSlot ? (
                      <div className="mt-1.5 space-y-2">
                        <p className="font-display text-[15px] font-semibold text-[#202A35] leading-snug break-words">
                          {todaySummary.nextSlot.subjectName}
                        </p>
                        <p className="font-display text-[16px] font-bold text-[#202A35] tabular-nums flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-[#236CA9] shrink-0" strokeWidth={2.4} />
                          <span>
                            {todaySummary.nextSlot.startTime} – {todaySummary.nextSlot.endTime}
                          </span>
                        </p>
                        <div>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF5FF] text-[#236CA9] border-2 border-[#236CA9]/30 font-display text-[16px] font-bold tracking-wide tabular-nums">
                            <MapPin className="w-4 h-4 text-[#236CA9] shrink-0" strokeWidth={2.5} />
                            <span>ROOM: {todaySummary.nextSlot.room || 'Not Available'}</span>
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[13px] text-[#6B7280] mt-1.5">
                        No more upcoming classes remaining today.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* MODE 1: DAY-WISE VIEW WITH HIGH-CONTRAST TIME & ROOM CARDS */}
            {viewMode === 'day' && (
              <div className="space-y-3">
                {/* < Mon, 09 Dec > Header Row */}
                <div className="flex items-center justify-between max-w-[460px] mx-auto lg:mx-0 py-0.5">
                  <button
                    type="button"
                    aria-label="Previous day"
                    onClick={() =>
                      setSelectedDay(DAYS[(dayIdx - 1 + DAYS.length) % DAYS.length])
                    }
                    className="min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center hover:bg-[#EAF5FF] text-[#236CA9] active:scale-95 transition-all"
                  >
                    <ChevronLeft className="w-5 h-5" strokeWidth={2.4} />
                  </button>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[#4A9DE3] shrink-0" />
                    <span className="font-display text-[16px] font-extrabold text-[#202A35] tabular-nums">
                      {selectedDayDateLabel}
                    </span>
                    {selectedDay === todayDay && (
                      <span className="px-2 py-0.5 rounded-full bg-[#D7ECFF] text-[#236CA9] text-[10px] font-bold">
                        Today
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Next day"
                    onClick={() => setSelectedDay(DAYS[(dayIdx + 1) % DAYS.length])}
                    className="min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center hover:bg-[#EAF5FF] text-[#236CA9] active:scale-95 transition-all"
                  >
                    <ChevronRight className="w-5 h-5" strokeWidth={2.4} />
                  </button>
                </div>

                {/* Mon–Sat Pills */}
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
                            ? 'bg-[#236CA9] text-white border-[#236CA9] shadow-xs'
                            : isToday
                            ? 'bg-[#EAF5FF] text-[#236CA9] border-[#236CA9]/35'
                            : 'bg-white text-[#374151] border-black/[0.05]'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>

                {/* Theory vs Practical/Lab Filter Row */}
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: `All (${selectedDaySlots.length})` },
                      { id: 'theory', label: `Theory (${theoryDayCount})` },
                      { id: 'lab', label: `Practical / Lab (${labDayCount})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setCategoryFilter(f.id)}
                      className={`h-8 px-3.5 rounded-full text-[11.5px] font-bold border transition-colors ${
                        categoryFilter === f.id
                          ? 'bg-[#202A35] text-white border-[#202A35]'
                          : 'bg-white text-[#4B5563] border-black/[0.07] hover:border-[#236CA9]/35'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {/* Day Slots + Break + Free Periods */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {periods.map((p, pIndex) => {
                    const slot = slotLookupMap.get(`${selectedDay}|${p.period}`);
                    const breakCard =
                      pIndex === 2 && categoryFilter === 'all' ? (
                        <div
                          key={`${selectedDay}-transition-break`}
                          className="lg:col-span-2 rounded-[18px] bg-[#F5F7FA] border border-black/[0.06] px-4 py-3 flex items-center justify-between gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.03)]"
                        >
                          <div className="flex items-center gap-3">
                            <Coffee className="w-6 h-6 text-[#236CA9] shrink-0" strokeWidth={2.1} />
                            <div>
                              <p className="font-display text-[14.5px] font-extrabold text-[#202A35] leading-snug">
                                Break Time
                              </p>
                              <p className="text-[12.5px] font-bold text-[#374151] tabular-nums mt-0.5">
                                8:50 AM – 9:20 AM
                              </p>
                            </div>
                          </div>
                          <span className="px-3 py-1 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[11px] font-bold">
                            Break
                          </span>
                        </div>
                      ) : null;

                    if (!slot) {
                      if (categoryFilter !== 'all') {
                        return <Fragment key={`${selectedDay}-${p.period}-empty`} />;
                      }
                      return (
                        <Fragment key={`${selectedDay}-${p.period}-wrap`}>
                          {breakCard}
                          <div className="rounded-[18px] bg-white/85 border border-dashed border-black/[0.1] px-4 py-3 flex items-center justify-between gap-2 text-[12.5px] text-[#6B7280]">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="px-2 py-0.5 rounded-lg bg-[#F3F4F6] text-[#202A35] font-bold text-[11px] tabular-nums shrink-0">
                                {p.period}
                              </span>
                              <span className="font-bold text-[#374151] truncate">
                                Free Period
                              </span>
                            </div>
                            <span className="font-bold text-[#202A35] tabular-nums text-[12px] shrink-0">
                              {p.startTime} – {p.endTime}
                            </span>
                          </div>
                        </Fragment>
                      );
                    }

                    const isLab = isPracticalOrLabSlot(slot);
                    if (categoryFilter === 'theory' && isLab) {
                      return <Fragment key={`${slot.id}-skip`} />;
                    }
                    if (categoryFilter === 'lab' && !isLab) {
                      return <Fragment key={`${slot.id}-skip`} />;
                    }

                    const status = selectedDaySummary.statusById[slot.id] ?? 'scheduled';
                    const isNext =
                      selectedDay === todayDay && todaySummary.nextSlot?.id === slot.id;

                    return (
                      <Fragment key={`${slot.id}-wrap`}>
                        {breakCard}
                        <TimetableClassCard
                          slot={slot}
                          status={status}
                          isNext={isNext}
                          onClick={() => setInspectedSlot(slot)}
                        />
                      </Fragment>
                    );
                  })}
                </div>

                {/* Day Summary Footer */}
                <div className="rounded-[20px] bg-[#EAF5FF] border border-[#D7ECFF] px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CalendarCheck className="w-5 h-5 text-[#4A9DE3] shrink-0" />
                    <span className="font-display text-[14px] font-extrabold text-[#236CA9] tabular-nums truncate">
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
                      textClassName="text-[12px] font-extrabold text-[#202A35]"
                    />
                    <div className="leading-tight">
                      <p className="font-display text-[13px] font-extrabold text-[#202A35]">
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
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {periods.map((p) => {
                    const active = p.period === selectedPeriod;
                    const live = livePeriodCode?.code === p.period ? livePeriodCode.state : null;
                    return (
                      <button
                        key={p.period}
                        type="button"
                        onClick={() => setSelectedPeriod(p.period)}
                        className={`px-3 py-2.5 rounded-2xl text-left border transition-all ${
                          active
                            ? 'bg-[#236CA9] text-white border-[#236CA9]'
                            : 'bg-white text-[#202A35] border-black/[0.06]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-display text-[13.5px] font-extrabold tabular-nums">
                            {p.period}
                          </span>
                          {live && (
                            <span
                              className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                                active
                                  ? 'bg-white text-[#236CA9]'
                                  : 'bg-[#EAF5FF] text-[#236CA9]'
                              }`}
                            >
                              {live}
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-[11.5px] font-bold tabular-nums mt-0.5 ${
                            active ? 'text-white/95' : 'text-[#374151]'
                          }`}
                        >
                          {p.startTime} – {p.endTime}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {periodDef && (
                  <p className="text-[12.5px] font-bold text-[#202A35] px-1 tabular-nums">
                    Showing {periodDef.period} ({periodDef.startTime} – {periodDef.endTime}) across Monday–Saturday
                  </p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {DAYS.map((day) => {
                    const slot = slotLookupMap.get(`${day}|${selectedPeriod}`);
                    const isToday = day === todayDay;
                    if (!slot) {
                      return (
                        <div
                          key={`${day}-${selectedPeriod}`}
                          className={`rounded-[20px] p-4 border ${
                            isToday
                              ? 'bg-[#EAF5FF] border-[#236CA9]/35'
                              : 'bg-white border-black/[0.04]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-display text-[14px] font-bold text-[#236CA9]">
                              {DAY_FULL[day]}
                            </span>
                            {isToday && (
                              <span className="px-2 py-0.5 rounded-full bg-[#236CA9] text-white text-[10px] font-bold">
                                TODAY
                              </span>
                            )}
                          </div>
                          <p className="text-[12.5px] text-[#6B7280]">Free Period — No Class</p>
                        </div>
                      );
                    }

                    return (
                      <TimetableClassCard
                        key={slot.id}
                        slot={slot}
                        extraBadge={isToday ? `TODAY · ${DAY_FULL[day]}` : DAY_FULL[day]}
                        compact
                        onClick={() => setInspectedSlot(slot)}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* MODE 3: RESPONSIVE WEEKLY TIMETABLE (NO HORIZONTAL SCROLL CARDS BY DEFAULT + OPTIONAL MATRIX) */}
            {viewMode === 'week' && (
              <div className="space-y-4">
                {/* Layout Toggle + Day Filter Pills */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWeekDayFilter('all')}
                      className={`h-9 px-3.5 rounded-full text-[12px] font-bold border transition-all ${
                        weekDayFilter === 'all'
                          ? 'bg-[#236CA9] text-white border-[#236CA9]'
                          : 'bg-white text-[#202A35] border-black/[0.07]'
                      }`}
                    >
                      All (Mon–Sat)
                    </button>
                    {DAYS.map((d) => {
                      const active = weekDayFilter === d;
                      const isToday = d === todayDay;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            setWeekDayFilter(d);
                            setSelectedDay(d);
                          }}
                          className={`h-9 px-3 rounded-full text-[12px] font-bold border transition-all ${
                            active
                              ? 'bg-[#236CA9] text-white border-[#236CA9]'
                              : isToday
                              ? 'bg-[#EAF5FF] text-[#236CA9] border-[#236CA9]/30'
                              : 'bg-white text-[#374151] border-black/[0.07]'
                          }`}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>

                  <div className="inline-flex items-center rounded-full bg-white border border-black/[0.07] p-1 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setWeekDisplay('cards')}
                      className={`h-8 px-3.5 rounded-full text-[11.5px] font-bold transition-colors ${
                        weekDisplay === 'cards'
                          ? 'bg-[#202A35] text-white'
                          : 'text-[#4B5563]'
                      }`}
                    >
                      Readable Cards
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeekDisplay('grid')}
                      className={`h-8 px-3.5 rounded-full text-[11.5px] font-bold transition-colors ${
                        weekDisplay === 'grid'
                          ? 'bg-[#202A35] text-white'
                          : 'text-[#4B5563]'
                      }`}
                    >
                      Table View
                    </button>
                  </div>
                </div>

                {weekDisplay === 'cards' ? (
                  <div className="space-y-4">
                    {(weekDayFilter === 'all' ? DAYS : [weekDayFilter]).map((day) => {
                      const daySlots = timetable
                        .filter((s) => s.dayOfWeek === day)
                        .sort((a, b) => a.sortOrder - b.sortOrder);
                      const isToday = day === todayDay;
                      const dayClassification = classifyDaySlots(daySlots, isToday, now);

                      return (
                        <section
                          key={day}
                          className={`rounded-[24px] border p-3.5 sm:p-4 space-y-3 ${
                            isToday
                              ? 'bg-[#F5FAFF] border-[#236CA9]/35 shadow-[0_4px_18px_rgba(35,108,169,0.06)]'
                              : 'bg-white border-black/[0.05] shadow-[0_4px_16px_rgba(0,0,0,0.04)]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-black/[0.05]">
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4.5 h-4.5 text-[#236CA9] shrink-0" />
                              <h3 className="font-display text-[16px] font-extrabold text-[#202A35]">
                                {DAY_FULL[day]}
                              </h3>
                              {isToday && (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#236CA9] text-white text-[10.5px] font-bold uppercase">
                                  Today
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[11.5px] font-bold text-[#4B5563] tabular-nums">
                                Break: 08:50 AM – 09:20 AM
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[11px] font-bold tabular-nums">
                                {daySlots.length} {daySlots.length === 1 ? 'Class' : 'Classes'}
                              </span>
                            </div>
                          </div>

                          {daySlots.length === 0 ? (
                            <p className="text-[13px] font-medium text-[#6B7280] py-2">
                              No classes scheduled on {DAY_FULL[day]}.
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                              {daySlots.map((slot) => (
                                <TimetableClassCard
                                  key={slot.id}
                                  slot={slot}
                                  status={dayClassification.statusById[slot.id] ?? 'scheduled'}
                                  isNext={isToday && dayClassification.nextSlot?.id === slot.id}
                                  onClick={() => setInspectedSlot(slot)}
                                />
                              ))}
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-white rounded-[24px] border border-black/[0.05] shadow-[0_6px_22px_rgba(0,0,0,0.05)] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[920px] border-collapse text-left">
                        <thead>
                          <tr className="bg-[#F5FAFF] border-b border-black/[0.06]">
                            <th className="sticky left-0 z-10 bg-white p-2.5 w-[150px] border-r border-black/[0.05]">
                              <div className="bg-[#236CA9] text-white rounded-xl py-2 px-2 text-center font-display text-[13px] font-extrabold">
                                Time
                              </div>
                            </th>
                            {DAYS.map((day) => {
                              const isToday = day === todayDay;
                              const isSel = day === selectedDay;
                              return (
                                <th
                                  key={day}
                                  className={`p-2.5 text-center min-w-[140px] ${
                                    isToday ? 'bg-[#EAF5FF]' : isSel ? 'bg-[#F5F7FA]' : ''
                                  }`}
                                >
                                  <span
                                    className={`font-display text-[14px] font-extrabold ${
                                      isToday ? 'text-[#236CA9]' : 'text-[#1B5587]'
                                    }`}
                                  >
                                    {day}
                                  </span>
                                  {isToday && (
                                    <span className="ml-1 inline-block px-1.5 py-0.2 rounded bg-[#236CA9] text-white text-[9px] font-bold uppercase align-middle">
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
                                {idx === 2 && (
                                  <tr className="bg-[#F5FAFF]">
                                    <td className="sticky left-0 z-10 bg-[#F5FAFF] px-2.5 py-2.5 text-center border-r border-black/[0.05]">
                                      <p className="text-[12.5px] font-extrabold text-[#202A35] tabular-nums leading-tight">
                                        08:50 AM – 09:20 AM
                                      </p>
                                    </td>
                                    <td colSpan={6} className="p-2">
                                      <div className="rounded-xl bg-[#EAF5FF] py-2 px-3 flex items-center justify-center gap-2 text-[#236CA9] font-display text-[13px] font-extrabold">
                                        <Utensils className="w-4 h-4 shrink-0" />
                                        <span>Break Time (08:50 AM – 09:20 AM)</span>
                                      </div>
                                    </td>
                                  </tr>
                                )}

                                <tr className={isLiveRow ? 'bg-[#FAFCFF]' : 'bg-white'}>
                                  <td
                                    className={`sticky left-0 z-10 px-2.5 py-3 text-center border-r border-black/[0.05] ${
                                      isLiveRow ? 'bg-[#EAF5FF]' : 'bg-white'
                                    }`}
                                  >
                                    <span
                                      className={`inline-block px-2 py-0.5 rounded-lg text-[11.5px] font-extrabold tabular-nums ${
                                        isLiveRow
                                          ? 'bg-[#236CA9] text-white'
                                          : 'bg-[#EAF5FF] text-[#236CA9]'
                                      }`}
                                    >
                                      {p.period}
                                    </span>
                                    <p className="font-display text-[13px] font-bold text-[#202A35] mt-1 tabular-nums leading-snug">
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
                                          className="p-2 align-middle text-center"
                                        >
                                          <span className="text-[12px] font-semibold text-[#9CA3AF]">
                                            Free
                                          </span>
                                        </td>
                                      );
                                    }

                                    const isToday = day === todayDay;
                                    const startMins = parseTimeLabelToMinutes(slot.startTime);
                                    const endMins = parseTimeLabelToMinutes(slot.endTime);
                                    const isCellNow =
                                      isToday && nowMins >= startMins && nowMins < endMins;
                                    const cellTheme = getSubjectColorTheme(slot.subjectCode);

                                    return (
                                      <td key={slot.id} className="p-1.5 align-top">
                                        <button
                                          type="button"
                                          onClick={() => setInspectedSlot(slot)}
                                          className={`w-full min-h-[104px] rounded-xl p-2.5 text-center border transition-all flex flex-col items-center justify-center gap-1.5 ${
                                            isCellNow
                                              ? 'bg-[#236CA9] text-white border-[#236CA9] shadow-sm'
                                              : cellTheme.cellSurface
                                          }`}
                                        >
                                          <p
                                            className={`text-[12px] font-semibold leading-snug ${
                                              isCellNow ? 'text-white' : 'text-[#202A35]'
                                            }`}
                                          >
                                            {slot.subjectName}
                                          </p>
                                          <p
                                            className={`text-[10.5px] font-bold tabular-nums ${
                                              isCellNow ? 'text-white/90' : 'text-[#4B5563]'
                                            }`}
                                          >
                                            {slot.subjectCode} · {slot.section}
                                          </p>
                                          <span
                                            className={`inline-block px-2.5 py-1 rounded-lg font-display text-[13.5px] font-bold tracking-wide tabular-nums ${
                                              isCellNow
                                                ? 'bg-white text-[#236CA9]'
                                                : 'bg-[#EAF5FF] text-[#236CA9] border border-[#236CA9]/30'
                                            }`}
                                          >
                                            ROOM: {slot.room || 'Not Available'}
                                          </span>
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
                )}

                {/* Weekly Summary */}
                <div className="bg-white rounded-[24px] border border-black/[0.04] shadow-[0_6px_22px_rgba(0,0,0,0.05)] overflow-hidden">
                  <div className="bg-[#EAF5FF] px-4 py-2.5 flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-[#236CA9]" />
                    <h3 className="font-display text-[15px] font-extrabold text-[#236CA9]">
                      Weekly Summary
                    </h3>
                  </div>
                  <div className="p-4 grid grid-cols-4 gap-2 divide-x divide-black/[0.06] text-center">
                    <div className="px-1">
                      <Layers className="w-5 h-5 text-[#4A9DE3] mx-auto" />
                      <p className="font-display text-[18px] font-extrabold text-[#202A35] tabular-nums mt-1">
                        {uniqueWeekSubjects}
                      </p>
                      <p className="text-[10.5px] text-[#6B7280] font-medium">Subjects</p>
                    </div>
                    <div className="px-1">
                      <BookOpen className="w-5 h-5 text-[#4A9DE3] mx-auto" />
                      <p className="font-display text-[18px] font-extrabold text-[#202A35] tabular-nums mt-1">
                        {timetable.length}
                      </p>
                      <p className="text-[10.5px] text-[#6B7280] font-medium">Classes</p>
                    </div>
                    <div className="px-1">
                      <FlaskConical className="w-5 h-5 text-[#4A9DE3] mx-auto" />
                      <p className="font-display text-[18px] font-extrabold text-[#202A35] tabular-nums mt-1">
                        {practicalAndSkillCount}
                      </p>
                      <p className="text-[10.5px] text-[#6B7280] font-medium">Lab &amp; Skill</p>
                    </div>
                    <div className="px-1">
                      <Calendar className="w-5 h-5 text-[#4A9DE3] mx-auto" />
                      <p className="font-display text-[18px] font-extrabold text-[#202A35] tabular-nums mt-1">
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
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[11px] font-bold tabular-nums">
                    {DAY_FULL[inspectedSlot.dayOfWeek]} · {inspectedSlot.period || `Period ${inspectedSlot.sortOrder}`}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#202A35] text-white text-[11px] font-bold">
                    {getSlotCategoryLabel(inspectedSlot)}
                  </span>
                </div>
                <h3 className="font-display text-[18px] font-extrabold text-[#202A35] mt-2">
                  {inspectedSlot.subjectName}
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

            {/* Highlighted Time + Room Banner in Modal */}
            <div className="space-y-2.5">
              <div className="rounded-2xl bg-[#F5F7FA] border border-black/[0.08] p-3.5">
                <p className="text-[11px] font-bold uppercase text-[#6B7280]">Class Timing</p>
                <p className="font-display text-[17px] sm:text-[18px] font-bold text-[#202A35] tabular-nums mt-0.5 flex items-center gap-2">
                  <Clock className="w-4.5 h-4.5 text-[#236CA9] shrink-0" strokeWidth={2.4} />
                  <span>
                    {inspectedSlot.startTime} – {inspectedSlot.endTime}
                  </span>
                </p>
              </div>
              <div className="rounded-2xl bg-[#EAF5FF] border-2 border-[#236CA9]/30 text-[#236CA9] p-3.5">
                <p className="text-[11px] font-bold uppercase text-[#236CA9]/80 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#236CA9]" /> Room Number
                </p>
                <p className="font-display text-[18px] font-bold tracking-wide tabular-nums mt-0.5">
                  ROOM: {inspectedSlot.room || 'Not Available'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F5F7FA] divide-y divide-black/[0.05] text-[13px]">
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[#6B7280]">Subject Code</span>
                <span className="font-bold text-[#236CA9] tabular-nums">
                  {inspectedSlot.subjectCode || 'Not Available'}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[#6B7280]">Section</span>
                <span className="font-bold text-[#202A35]">
                  {inspectedSlot.section || 'Not Available'}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-4">
                <span className="text-[#6B7280] shrink-0">Faculty</span>
                <span className="font-bold text-[#202A35] text-right">
                  {inspectedSlot.faculty || 'Not Available'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
