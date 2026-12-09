import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  GraduationCap,
  Lock,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { AttendanceRing, CardWaveAccent, StudentAvatar } from '../components/BrandMark';
import { DataUnavailableCard } from '../components/DataUnavailableCard';
import { PageHeader } from '../components/PageHeader';
import {
  classifyDaySlots,
  deriveSubjectsForStudent,
  getCurrentDayOfWeek,
  getStudentTimetableRecord,
  searchStudents,
  type KluDatabase,
} from '../services/kluDatabase';
import {
  computeOverallAttendance,
  fetchRemoteSharedClassmate,
  getClassmatePermissionSnapshot,
  loadStudentLocalData,
  type ClassmatePermissionSnapshot,
} from '../services/kluStore';
import type {
  DayOfWeek,
  FriendRecord,
  ProgramType,
  ScreenName,
  StudentDirectoryRecord,
  TimetableSlot,
  UserProfile,
} from '../types/klu';

interface FriendsAndSupportProps {
  kluDb: KluDatabase;
  screen: 'friends' | 'classmate-profile' | 'help-support';
  profile: UserProfile;
  userTimetable: TimetableSlot[];
  friends: FriendRecord[];
  selectedClassmate: StudentDirectoryRecord | null;
  onSelectClassmate: (student: StudentDirectoryRecord) => void;
  onAddFriend: (student: StudentDirectoryRecord) => void;
  onRemoveFriend: (friendRegNo: string) => void;
  onUpdateProfile: (next: UserProfile) => void;
  onNavigate: (screen: ScreenName) => void;
  onBack: () => void;
}

const WEEK_DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function FriendsAndSupportScreens({
  kluDb,
  screen,
  profile,
  userTimetable,
  friends,
  selectedClassmate,
  onSelectClassmate,
  onAddFriend,
  onRemoveFriend,
  onUpdateProfile,
  onNavigate,
  onBack,
}: FriendsAndSupportProps) {
  const [queryText, setQueryText] = useState('');
  const [programFilter, setProgramFilter] = useState<ProgramType | 'All'>('All');
  const [branchFilter, setBranchFilter] = useState<string>('All');
  const [showFilters, setShowFilters] = useState(false);
  const [remoteSnap, setRemoteSnap] = useState<ClassmatePermissionSnapshot | null>(null);
  const [friendTab, setFriendTab] = useState<'timetable' | 'courses' | 'attendance'>('timetable');
  const todayDow = getCurrentDayOfWeek() ?? 'Mon';
  const [selectedFriendDay, setSelectedFriendDay] = useState<DayOfWeek>(todayDow);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const hasActiveSearch = queryText.trim().length >= 2;
  const searchResults = useMemo(
    () =>
      hasActiveSearch
        ? searchStudents(kluDb, queryText, {
            program: programFilter,
            branch: branchFilter,
            limit: 20,
          }).filter((s) => s.regNo !== profile.regNo)
        : [],
    [kluDb, hasActiveSearch, queryText, programFilter, branchFilter, profile.regNo],
  );

  useEffect(() => {
    if (screen !== 'classmate-profile' || !selectedClassmate) return;
    let active = true;
    setRemoteSnap(null);
    setFriendTab('timetable');
    setSelectedFriendDay(getCurrentDayOfWeek() ?? 'Mon');
    void fetchRemoteSharedClassmate(selectedClassmate.regNo).then((snap) => {
      if (active && snap) setRemoteSnap(snap);
    });
    return () => {
      active = false;
    };
  }, [screen, selectedClassmate]);

  if (screen === 'classmate-profile') {
    const target = selectedClassmate;
    if (!target) {
      return (
        <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
          <PageHeader title="Friend Profile" onBack={onBack} />
          <div className="px-4 lg:px-0">
            <DataUnavailableCard message="Select a student from Friends or search results to view their full profile." />
          </div>
        </div>
      );
    }

    const localSnap = getClassmatePermissionSnapshot(target.regNo);
    const localFriendAppData = loadStudentLocalData(target.regNo, kluDb);
    const snap = remoteSnap ?? localSnap;
    const perms = snap.permissions;
    const isAdded = friends.some((f) => f.friendRegNo === target.regNo);

    const classmateTimetable = getStudentTimetableRecord(kluDb, target);
    const resolvedSection =
      snap.section ||
      localFriendAppData?.profile.section ||
      classmateTimetable?.primarySection ||
      null;
    const resolvedStudentType =
      localFriendAppData?.profile.studentType && localFriendAppData.profile.studentType !== 'Not Set'
        ? localFriendAppData.profile.studentType
        : classmateTimetable
        ? 'Day Scholars'
        : null;

    const friendSubjects = deriveSubjectsForStudent(
      kluDb,
      target.branch,
      target.program,
      localFriendAppData?.profile.selectedSectionId ?? null,
      localFriendAppData?.subjects,
      classmateTimetable,
    );

    const friendPresent = friendSubjects.reduce((acc, s) => acc + s.presentCount, 0);
    const friendAbsent = friendSubjects.reduce((acc, s) => acc + s.absentCount, 0);
    const friendTotalHeld = friendPresent + friendAbsent;
    const friendOverallAttendance =
      snap.overallAttendance ??
      (localFriendAppData ? computeOverallAttendance(localFriendAppData.subjects) : null);

    const daySlots = classmateTimetable
      ? classmateTimetable.slots
          .filter((s) => s.dayOfWeek === selectedFriendDay)
          .sort((a, b) => a.sortOrder - b.sortOrder)
      : [];
    const { statusById } = classifyDaySlots(
      daySlots,
      selectedFriendDay === getCurrentDayOfWeek(),
    );

    const occupiedPeriods = new Set(daySlots.map((s) => s.period).filter(Boolean));
    const allPeriods = kluDb.timetables.periods;
    const freePeriods = allPeriods.filter((p) => !occupiedPeriods.has(p.period));

    const userDaySlots = userTimetable.filter((s) => s.dayOfWeek === selectedFriendDay);
    const sharedSlotCount = daySlots.filter((fs) =>
      userDaySlots.some(
        (us) =>
          us.period &&
          fs.period &&
          us.period === fs.period &&
          us.subjectCode === fs.subjectCode,
      ),
    ).length;

    return (
      <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
        <PageHeader
          title={target.name}
          subtitle={`B.Tech ${target.branch} (${target.program}) · ${target.batch}`}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4 max-w-[920px]">
          {!perms.allowProfileView ? (
            <DataUnavailableCard
              title="Profile Hidden by Student Permission"
              message={`${target.name} has restricted classmate profile visibility in Privacy Permissions.`}
            />
          ) : (
            <>
              {/* Full Identity Hero Card */}
              <div className="relative overflow-hidden bg-white rounded-[26px] p-5 border border-black/[0.04] shadow-[0_6px_22px_rgba(0,0,0,0.05)]">
                <CardWaveAccent
                  tone="soft"
                  className="absolute right-0 bottom-0 w-[190px] h-[68px] opacity-85"
                />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <StudentAvatar
                      photoUrl={localFriendAppData?.profile.photoUrl}
                      name={target.name}
                      sizeClass="w-16 h-16"
                      bordered
                    />
                    <div className="min-w-0">
                      <h2 className="font-display text-[19px] font-extrabold text-[#1A1A1E] truncate">
                        {target.name}
                      </h2>
                      <p className="text-[12.5px] font-semibold text-[#4B5563] tabular-nums mt-0.5">
                        Reg.No: {target.regNo} · B.Tech {target.branch} ({target.program})
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FFF0F2] text-[#C40D1B] text-[11px] font-bold">
                          {target.batch} · {target.trimester}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FAF9FA] border border-black/[0.06] text-[#374151] text-[11px] font-semibold">
                          {target.academicYear}
                        </span>
                        {perms.allowSectionView && resolvedSection && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#E5F7E8] text-[#15803D] text-[11px] font-bold">
                            Section: {resolvedSection}
                          </span>
                        )}
                        {resolvedStudentType && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-bold">
                            {resolvedStudentType}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                    {!isAdded ? (
                      <button
                        type="button"
                        onClick={() => onAddFriend(target)}
                        className="h-9 px-4 rounded-full bg-[#C40D1B] hover:bg-[#AD0B17] text-white text-[12.5px] font-bold inline-flex items-center gap-1.5 shadow-[0_3px_10px_rgba(196,13,27,0.28)] active:scale-95 transition-all"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Add Friend</span>
                      </button>
                    ) : (
                      <>
                        <span className="h-9 px-3.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[12px] font-bold inline-flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Added</span>
                        </span>
                        <button
                          type="button"
                          aria-label="Remove Friend"
                          onClick={() => onRemoveFriend(target.regNo)}
                          className="h-9 px-3 rounded-full bg-[#FFF0F2] hover:bg-[#FADCE1] text-[#C40D1B] text-[12px] font-bold inline-flex items-center gap-1 transition-colors"
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Overview Metrics */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="bg-white rounded-2xl p-3.5 border border-black/[0.04] shadow-xs">
                  <p className="text-[11px] font-semibold text-[#6B7280]">Section</p>
                  {!perms.allowSectionView ? (
                    <p className="mt-1 text-[12px] text-[#6B7280] inline-flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Hidden
                    </p>
                  ) : (
                    <p className="mt-1 font-display text-[13.5px] sm:text-[15px] font-extrabold text-[#1A1A1E] truncate">
                      {resolvedSection || 'Not Selected'}
                    </p>
                  )}
                </div>

                <div className="bg-white rounded-2xl p-3.5 border border-black/[0.04] shadow-xs">
                  <p className="text-[11px] font-semibold text-[#6B7280]">Weekly Classes</p>
                  {!perms.allowTimetableView ? (
                    <p className="mt-1 text-[12px] text-[#6B7280] inline-flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Hidden
                    </p>
                  ) : (
                    <p className="mt-1 font-display text-[13.5px] sm:text-[15px] font-extrabold text-[#C40D1B] tabular-nums">
                      {classmateTimetable ? `${classmateTimetable.slots.length} classes` : 'Not Mapped'}
                    </p>
                  )}
                </div>

                <div className="bg-white rounded-2xl p-3.5 border border-black/[0.04] shadow-xs flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#6B7280]">Attendance</p>
                    {!perms.allowAttendanceView ? (
                      <p className="mt-1 text-[12px] text-[#6B7280] inline-flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" /> Hidden
                      </p>
                    ) : (
                      <p className="mt-1 font-display text-[13.5px] sm:text-[15px] font-extrabold text-[#1A1A1E] tabular-nums">
                        {friendOverallAttendance !== null ? `${friendOverallAttendance}%` : 'No Logs'}
                      </p>
                    )}
                  </div>
                  {perms.allowAttendanceView && friendOverallAttendance !== null && (
                    <AttendanceRing
                      percentage={friendOverallAttendance}
                      size={44}
                      strokeWidth={4.5}
                      textClassName="text-[10.5px]"
                    />
                  )}
                </div>
              </div>

              {/* Segmented Tabs for Friend Full Data */}
              <div className="bg-[#FFF0F2] p-0.5 rounded-full grid grid-cols-3 max-w-[520px]">
                {(
                  [
                    { id: 'timetable', label: 'Timetable' },
                    { id: 'courses', label: `Courses (${friendSubjects.length})` },
                    { id: 'attendance', label: 'Attendance' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFriendTab(t.id)}
                    className={`h-10 rounded-full text-[12.5px] sm:text-[13px] font-bold transition-all ${
                      friendTab === t.id
                        ? 'bg-[#C40D1B] text-white shadow-[0_3px_10px_rgba(196,13,27,0.22)]'
                        : 'text-[#C40D1B] hover:bg-white/40'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: FULL TIMETABLE VIEW */}
              {friendTab === 'timetable' && (
                <section className="space-y-3">
                  {!perms.allowTimetableView ? (
                    <DataUnavailableCard
                      title="Timetable Hidden by Student Permission"
                      message={`${target.name} has restricted timetable sharing in Privacy Permissions.`}
                    />
                  ) : !classmateTimetable ? (
                    <div className="bg-white rounded-[22px] p-5 border border-black/[0.04] shadow-xs space-y-2">
                      <p className="font-display text-[15px] font-extrabold text-[#1A1A1E]">
                        Hourly Timetable Not Mapped Yet
                      </p>
                      <p className="text-[12.5px] text-[#4B5563]">
                        An individual Mon–Sat timetable sheet has not been uploaded for {target.regNo} yet. Check the <strong>Courses ({friendSubjects.length})</strong> tab to view all {target.branch} ({target.program}) subjects{resolvedSection ? ` and ${resolvedSection} faculty` : ''}.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Day Selector Pills */}
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {WEEK_DAYS.map((day) => {
                          const count = classmateTimetable.slots.filter((s) => s.dayOfWeek === day).length;
                          const isSelected = selectedFriendDay === day;
                          return (
                            <button
                              key={day}
                              type="button"
                              onClick={() => setSelectedFriendDay(day)}
                              className={`h-9 px-3.5 rounded-full text-[12.5px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-all ${
                                isSelected
                                  ? 'bg-[#C40D1B] text-white shadow-[0_3px_10px_rgba(196,13,27,0.22)]'
                                  : 'bg-white text-[#4B5563] border border-black/[0.06] hover:bg-[#FFF9FA]'
                              }`}
                            >
                              <span>{day}</span>
                              <span
                                className={`text-[10.5px] px-1.5 py-0.2 rounded-full tabular-nums ${
                                  isSelected
                                    ? 'bg-white/20 text-white'
                                    : 'bg-[#FFF0F2] text-[#C40D1B]'
                                }`}
                              >
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Overlap / Free Period Info Strip */}
                      <div className="flex flex-wrap items-center gap-2">
                        {sharedSlotCount > 0 && (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11.5px] font-bold">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              {sharedSlotCount} matching class{sharedSlotCount > 1 ? 'es' : ''} with your {selectedFriendDay} schedule
                            </span>
                          </div>
                        )}
                        {freePeriods.length > 0 && (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF0F2] text-[#C40D1B] text-[11.5px] font-bold">
                            <Clock className="w-3.5 h-3.5" />
                            <span>
                              Free on {selectedFriendDay}: {freePeriods.map((p) => p.period).join(', ')}
                            </span>
                          </div>
                        )}
                      </div>

                      {daySlots.length === 0 ? (
                        <div className="bg-white rounded-[20px] p-5 border border-black/[0.04] text-center text-[13px] text-[#6B7280]">
                          No classes scheduled for {target.name} on {selectedFriendDay}.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {daySlots.map((slot) => {
                            const status = statusById[slot.id] ?? 'scheduled';
                            const isNow = status === 'ongoing';
                            const matchesMe = userDaySlots.some(
                              (us) =>
                                us.period &&
                                slot.period &&
                                us.period === slot.period &&
                                us.subjectCode === slot.subjectCode,
                            );

                            return (
                              <div
                                key={slot.id}
                                className={`rounded-[20px] border px-4 py-3.5 shadow-[0_3px_12px_rgba(0,0,0,0.035)] flex items-stretch gap-3 ${
                                  isNow
                                    ? 'bg-[#FFF3F5] border-[#F8D0D8]'
                                    : 'bg-white border-black/[0.04]'
                                }`}
                              >
                                <span className="w-1.5 rounded-full bg-[#C40D1B] shrink-0 my-0.5" />
                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        {slot.period && (
                                          <span className="px-2 py-0.5 rounded-md bg-[#FFF0F2] text-[#C40D1B] text-[10.5px] font-extrabold tabular-nums">
                                            {slot.period}
                                          </span>
                                        )}
                                        <span className="text-[11px] font-bold text-[#6B7280] tabular-nums">
                                          {slot.subjectCode}
                                        </span>
                                        {slot.section && (
                                          <span className="px-2 py-0.5 rounded-full bg-[#FAF9FA] border border-black/[0.06] text-[10.5px] font-bold text-[#374151]">
                                            {slot.section}
                                          </span>
                                        )}
                                      </div>
                                      <h3 className="font-display text-[15px] font-extrabold text-[#1A1A1E] mt-1">
                                        {slot.subjectName}
                                        {slot.componentType ? ` (${slot.componentType})` : ''}
                                      </h3>
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0">
                                      {matchesMe && (
                                        <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10.5px] font-bold">
                                          Same Class
                                        </span>
                                      )}
                                      {isNow && (
                                        <span className="px-3 py-0.5 rounded-full bg-[#E51926] text-white text-[11px] font-bold">
                                          Now
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#374151] tabular-nums mt-2">
                                    <span className="inline-flex items-center gap-1.5">
                                      <Clock className="w-3.5 h-3.5 text-[#E51926]" />
                                      {slot.startTime} – {slot.endTime}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                      <MapPin className="w-3.5 h-3.5 text-[#E51926]" />
                                      {slot.room || 'Room N/A'}
                                    </span>
                                    {slot.faculty && (
                                      <span className="inline-flex items-center gap-1.5 text-[#4B5563]">
                                        <GraduationCap className="w-3.5 h-3.5 text-[#E51926]" />
                                        {slot.faculty}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </section>
              )}

              {/* TAB 2: COURSES & FACULTY */}
              {friendTab === 'courses' && (
                <section className="space-y-2.5">
                  {friendSubjects.length === 0 ? (
                    <DataUnavailableCard
                      title="No Courses Found"
                      message={`No Registration Option Form courses are available for B.Tech ${target.branch} (${target.program}).`}
                    />
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {friendSubjects.map((sub) => {
                        const subTotal = sub.presentCount + sub.absentCount;
                        const subPct =
                          subTotal > 0 ? Math.round((sub.presentCount / subTotal) * 100) : null;
                        return (
                          <div
                            key={sub.id}
                            className="bg-white rounded-[20px] p-4 border border-black/[0.04] shadow-[0_3px_12px_rgba(0,0,0,0.035)] space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[11px] font-extrabold text-[#C40D1B] tabular-nums">
                                    {sub.code}
                                  </span>
                                  {sub.shortName && (
                                    <span className="px-2 py-0.5 rounded-full bg-[#FFF0F2] text-[#C40D1B] text-[10.5px] font-bold">
                                      {sub.shortName}
                                    </span>
                                  )}
                                </div>
                                <h3 className="font-display text-[14.5px] font-extrabold text-[#1A1A1E] mt-0.5">
                                  {sub.name}
                                </h3>
                              </div>
                              <div className="w-9 h-9 rounded-xl bg-[#FFF0F2] text-[#C40D1B] flex items-center justify-center shrink-0">
                                <BookOpen className="w-4.5 h-4.5" />
                              </div>
                            </div>

                            <div className="space-y-1 text-[12px] text-[#4B5563]">
                              <p className="flex items-center gap-1.5">
                                <GraduationCap className="w-3.5 h-3.5 text-[#E51926] shrink-0" />
                                <span className="truncate font-medium text-[#1A1A1E]">
                                  {sub.faculty}
                                </span>
                              </p>
                              {sub.room && (
                                <p className="flex items-center gap-1.5">
                                  <MapPin className="w-3.5 h-3.5 text-[#E51926] shrink-0" />
                                  <span className="tabular-nums">Rooms: {sub.room}</span>
                                </p>
                              )}
                            </div>

                            {perms.allowAttendanceView && subPct !== null && (
                              <div className="pt-1.5 border-t border-black/[0.05] flex items-center justify-between text-[11.5px] tabular-nums">
                                <span className="text-[#6B7280]">
                                  Attended {sub.presentCount}/{subTotal}
                                </span>
                                <span className="font-extrabold text-[#C40D1B]">{subPct}%</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* TAB 3: ATTENDANCE DETAILS */}
              {friendTab === 'attendance' && (
                <section className="space-y-3">
                  {!perms.allowAttendanceView ? (
                    <DataUnavailableCard
                      title="Attendance Hidden by Student Permission"
                      message={`${target.name} has disabled attendance sharing in Privacy Permissions.`}
                    />
                  ) : (
                    <>
                      <div className="relative overflow-hidden bg-white rounded-[24px] p-5 border border-black/[0.04] shadow-[0_4px_16px_rgba(0,0,0,0.04)] flex items-center gap-5">
                        <CardWaveAccent
                          tone="soft"
                          className="absolute right-0 bottom-0 w-[170px] h-[56px] opacity-85"
                        />
                        <AttendanceRing
                          percentage={friendOverallAttendance ?? 0}
                          hasData={friendOverallAttendance !== null}
                          size={104}
                          strokeWidth={10}
                          textClassName={
                            friendOverallAttendance !== null
                              ? 'text-[22px] text-[#8B0A14]'
                              : 'text-[14px] text-[#6B7280]'
                          }
                          subLabel={friendOverallAttendance !== null ? 'Overall' : 'No Logs'}
                        />
                        <div className="relative z-10 flex-1 min-w-0 space-y-1.5 text-[13px] tabular-nums">
                          <div className="flex items-center justify-between">
                            <span className="text-[#4B5563]">Present</span>
                            <strong className="text-[#1A1A1E]">
                              {friendTotalHeld > 0 ? friendPresent : 'N/A'}
                            </strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[#4B5563]">Absent</span>
                            <strong className="text-[#1A1A1E]">
                              {friendTotalHeld > 0 ? friendAbsent : 'N/A'}
                            </strong>
                          </div>
                          <div className="flex items-center justify-between border-t border-black/[0.06] pt-1.5">
                            <span className="text-[#4B5563]">Total Held</span>
                            <strong className="text-[#C40D1B]">
                              {friendTotalHeld > 0 ? friendTotalHeld : 'N/A'}
                            </strong>
                          </div>
                        </div>
                      </div>

                      {friendTotalHeld === 0 ? (
                        <div className="bg-white rounded-[20px] p-4 border border-black/[0.04] text-[12.5px] text-[#6B7280]">
                          {friendOverallAttendance !== null
                            ? `${target.name} synced ${friendOverallAttendance}% overall attendance. Subject-wise logs appear once updated on this device.`
                            : `${target.name} has not logged class-by-class attendance counts yet. Once logged or synced, full subject attendance appears here automatically.`}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {friendSubjects.map((sub) => {
                            const tot = sub.presentCount + sub.absentCount;
                            const pct = tot > 0 ? Math.round((sub.presentCount / tot) * 100) : null;
                            return (
                              <div
                                key={sub.id}
                                className="bg-white rounded-[18px] px-4 py-3 border border-black/[0.04] flex items-center gap-3"
                              >
                                <div className="flex-1 min-w-0">
                                  <p className="font-display text-[13.5px] font-bold text-[#1A1A1E] truncate">
                                    {sub.name}
                                  </p>
                                  <div className="mt-1.5 h-2 rounded-full bg-[#FBE3E6] overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-[#E51926]"
                                      style={{ width: `${pct ?? 0}%` }}
                                    />
                                  </div>
                                </div>
                                <span className="font-display text-[14px] font-extrabold text-[#1A1A1E] tabular-nums shrink-0">
                                  {pct !== null ? `${pct}%` : '0%'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  if (screen === 'help-support') {
    return (
      <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
        <PageHeader
          title="Settings & Data Transparency"
          subtitle="Centralized PDF integration audit"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4 max-w-[820px]">
          <div className="bg-white rounded-3xl p-4 lg:p-5 border border-black/[0.04] space-y-4 shadow-[0_3px_14px_rgba(0,0,0,0.04)]">
            <h2 className="font-display text-[15.5px] font-bold text-[#C40D1B]">
              App Preferences
            </h2>
            <div>
              <div className="flex items-center justify-between text-[13px] mb-2">
                <span className="font-semibold text-[#1A1A1E]">Minimum Attendance Goal</span>
                <span className="font-display font-bold text-[#C40D1B] tabular-nums">
                  {profile.attendanceGoal}%
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 max-w-[320px]">
                {[75, 80, 85].map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => onUpdateProfile({ ...profile, attendanceGoal: goal })}
                    className={`h-10 rounded-xl text-[13px] font-semibold tabular-nums border ${
                      profile.attendanceGoal === goal
                        ? 'bg-[#C40D1B] text-white border-[#C40D1B]'
                        : 'bg-[#FAF9FA] text-[#4B5563] border-black/[0.06]'
                    }`}
                  >
                    {goal}%
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-black/[0.05]">
              <div>
                <p className="text-[13.5px] font-semibold text-[#1A1A1E]">KLU ERP Integration Status</p>
                <p className="text-[12px] text-[#6B7280]">
                  Reg.No. {profile.regNo} · B.Tech {profile.branch} ({profile.program})
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateProfile({ ...profile, erpConnected: !profile.erpConnected })
                }
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold ${
                  profile.erpConnected ? 'bg-[#DCFCE7] text-[#15803D]' : 'bg-[#FDECEF] text-[#C40D1B]'
                }`}
              >
                {profile.erpConnected ? 'Connected' : 'Disconnected'}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-4 lg:p-5 border border-black/[0.04] space-y-2.5 text-[12.5px] text-[#4B5563] shadow-[0_3px_14px_rgba(0,0,0,0.04)]">
            <div className="flex items-center gap-2 text-[#C40D1B]">
              <ShieldCheck className="w-4.5 h-4.5" />
              <h2 className="font-display text-[15.5px] font-bold">
                Integrated Official Sources (13 PDFs + Mapped Timetable)
              </h2>
            </div>
            <p>
              • <strong>Student Tokens:</strong> {kluDb.students.length.toLocaleString()} unique Y26 students verified across Regular (CSE, AI&amp;DS, CS&amp;IT, ECE, BT, CE, ME, EEE, IoT) and Honors (CSE, AI&amp;DS, CS&amp;IT, ECE).
            </p>
            <p>
              • <strong>Registration Option Forms:</strong> {kluDb.sections.length} section offerings &amp; {kluDb.facultyList.length} faculty members across 9 PDFs.
            </p>
            <p>
              • <strong>Academic Calendar:</strong> Y26 I-B.Tech Trimester 1, 2, 3 &amp; Summer Term (2026–2027).
            </p>
            <p className="pt-1 border-t border-black/[0.05] text-[#1A1A1E]">
              <strong>Strict Zero-Dummy Policy:</strong> Fields absent from the uploaded sources are explicitly marked <strong>Data Not Available</strong>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Friends screen matching image_dea3962f.png
  const visibleAttendances = friends
    .map((f) => {
      const snap = getClassmatePermissionSnapshot(f.friendRegNo);
      const allowed = snap.permissions.allowProfileView && snap.permissions.allowAttendanceView;
      return allowed ? snap.overallAttendance ?? f.overallAttendance : null;
    })
    .filter((v): v is number => v !== null);
  const avgFriendAttendance =
    visibleAttendances.length > 0
      ? Math.round(visibleAttendances.reduce((a, b) => a + b, 0) / visibleAttendances.length)
      : null;

  return (
    <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
      <PageHeader
        title="Friends"
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={() => {
              setShowFilters(true);
              searchInputRef.current?.focus();
              searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            className="h-9 px-4 rounded-full bg-[#C40D1B] text-white text-[13px] font-bold inline-flex items-center gap-1.5 shadow-[0_3px_10px_rgba(196,13,27,0.28)] active:scale-95 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add</span>
          </button>
        }
      />

      <div className="px-4 lg:px-0 space-y-4">
        {/* Clean Pill Search Bar matching image_dea3962f.png (expandable filters on tap/search) */}
        <div className="space-y-2.5">
          <div className="relative flex items-center">
            <Search className="w-4.5 h-4.5 text-[#6B7280] absolute left-4 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search student by name / ID"
              className="w-full h-11 rounded-full bg-[#F1EFF2] pl-11 pr-11 text-[13.5px] text-[#1A1A1E] placeholder:text-[#6B7280] outline-none focus:ring-2 focus:ring-[#C40D1B]/20"
            />
            <button
              type="button"
              aria-label="Filter directory"
              onClick={() => setShowFilters((v) => !v)}
              className={`absolute right-1.5 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                showFilters
                  ? 'bg-[#C40D1B] text-white'
                  : 'text-[#6B7280] hover:bg-black/5'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>

          {(showFilters || queryText.trim().length > 0) && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {(['All', 'Regular', 'Honors'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProgramFilter(p)}
                  className={`h-8 px-3.5 rounded-full text-[11.5px] font-bold ${
                    programFilter === p
                      ? 'bg-[#C40D1B] text-white'
                      : 'bg-white text-[#4B5563] border border-black/[0.06]'
                  }`}
                >
                  {p}
                </button>
              ))}
              <select
                aria-label="Filter classmate branch"
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="h-8 px-3 rounded-full bg-white border border-black/[0.06] text-[11.5px] font-bold text-[#1A1A1E]"
              >
                {['All', 'CSE', 'ECE', 'AI&DS', 'CS&IT', 'BT', 'ME', 'CE', 'EEE', 'IoT'].map((b) => (
                  <option key={b} value={b}>
                    {b === 'All' ? 'All Branches' : b}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* My Friends (N) List matching image_dea3962f.png */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[18px] font-extrabold text-[#C40D1B]">
              My Friends ({friends.length})
            </h2>
            <span className="px-3.5 py-1 rounded-full bg-[#FFF0F2] text-[#C40D1B] text-[12px] font-bold tabular-nums">
              {friends.length} Added
            </span>
          </div>

          {friends.length === 0 ? (
            <div className="bg-white rounded-[20px] p-4 border border-black/[0.04] shadow-[0_3px_12px_rgba(0,0,0,0.03)] text-[12.5px] text-[#6B7280]">
              No classmates added yet. Use the search bar above to find Y26 classmates and tap + to add them.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {friends.map((f) => {
                const realRecord = kluDb.studentByRegNo.get(f.friendRegNo.toUpperCase());
                const snap = getClassmatePermissionSnapshot(f.friendRegNo);
                const localFriendData = loadStudentLocalData(f.friendRegNo, kluDb);
                const friendTt = realRecord ? getStudentTimetableRecord(kluDb, realRecord) : null;
                const attAllowed = snap.permissions.allowProfileView && snap.permissions.allowAttendanceView;
                const localAtt = localFriendData
                  ? computeOverallAttendance(localFriendData.subjects)
                  : null;
                const attVal = attAllowed ? snap.overallAttendance ?? localAtt ?? f.overallAttendance : null;
                const secVal = snap.permissions.allowSectionView
                  ? snap.section || localFriendData?.profile.section || f.section || friendTt?.primarySection
                  : null;

                const tone = !attAllowed
                  ? 'neutral'
                  : attVal !== null && attVal < 80
                  ? 'amber'
                  : attVal !== null
                  ? 'green'
                  : 'neutral';

                const pillColors = !attAllowed
                  ? 'bg-[#F3F4F6] text-[#6B7280]'
                  : attVal === null
                  ? 'bg-[#FFF0F2] text-[#C40D1B]'
                  : attVal >= 80
                  ? 'bg-[#E5F7E8] text-[#15803D]'
                  : 'bg-[#FEF3C7] text-[#92400E]';

                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      if (realRecord) {
                        onSelectClassmate(realRecord);
                        onNavigate('classmate-profile');
                      }
                    }}
                    className="bg-white rounded-[20px] px-3.5 py-3 border border-black/[0.03] shadow-[0_3px_14px_rgba(0,0,0,0.04)] flex items-center gap-3 text-left hover:bg-[#FFF9FA] transition-colors"
                  >
                    <StudentAvatar
                      photoUrl={localFriendData?.profile.photoUrl}
                      name={f.name}
                      sizeClass="w-12 h-12"
                      statusTone={tone}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-display text-[15px] font-extrabold text-[#1A1A1E] truncate">
                        {f.name}
                      </p>
                      <p className="text-[11.5px] text-[#4B5563] tabular-nums truncate mt-0.5">
                        B.Tech {f.branch} • {f.yearBatch}
                        {secVal ? ` • ${secVal}` : ''}
                      </p>
                      {friendTt && (
                        <p className="text-[10.5px] font-semibold text-[#C40D1B] tabular-nums mt-0.5">
                          {friendTt.slots.length} weekly classes • Tap for full data
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div
                        className={`min-w-[82px] px-3 py-1.5 rounded-full text-center leading-tight ${pillColors}`}
                      >
                        <p className="text-[13.5px] font-extrabold tabular-nums">
                          {!attAllowed ? 'Private' : attVal !== null ? `${attVal}%` : 'View'}
                        </p>
                        <p className="text-[9.5px] font-medium opacity-85">
                          {attVal !== null || !attAllowed ? 'Attendance' : 'Full Data'}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#C40D1B] shrink-0" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Soft-Pink 3-Column Summary Footer matching image_dea3962f.png */}
          <div className="rounded-[22px] bg-[#FFF2F4] border border-[#FDE4E7] px-3 py-4 grid grid-cols-3 gap-1 divide-x divide-black/[0.07] text-center">
            <div className="px-1">
              <Users className="w-5.5 h-5.5 text-[#E51926] mx-auto" />
              <p className="font-display text-[15px] font-extrabold text-[#C40D1B] mt-1 tabular-nums">
                {friends.length} Friends
              </p>
              <p className="text-[11px] text-[#4B5563]">Added</p>
            </div>
            <div className="px-1">
              <Calendar className="w-5.5 h-5.5 text-[#E51926] mx-auto" />
              <p className="font-display text-[15px] font-extrabold text-[#1A1A1E] mt-1 tabular-nums">
                {avgFriendAttendance !== null ? `${avgFriendAttendance}%` : 'Data N/A'}
              </p>
              <p className="text-[11px] text-[#4B5563]">Avg. Attendance</p>
            </div>
            <div className="px-1">
              <TrendingUp className="w-5.5 h-5.5 text-[#E51926] mx-auto" />
              <p className="font-display text-[15px] font-extrabold text-[#C40D1B] mt-1 tabular-nums">
                {kluDb.students.length.toLocaleString()}
              </p>
              <p className="text-[11px] text-[#4B5563]">Y26 Batch</p>
            </div>
          </div>
        </section>

        {/* Search Results shown ONLY when actively searching (Y26 Batchmates Directory hidden by default) */}
        {hasActiveSearch && (
          <section className="space-y-2.5">
            <h3 className="font-display text-[15px] font-extrabold text-[#1A1A1E]">
              Search Results ({searchResults.length})
            </h3>
            {searchResults.length === 0 ? (
              <div className="bg-white rounded-[18px] p-3.5 border border-black/[0.04] text-[12.5px] text-[#6B7280]">
                No matching student found for &ldquo;{queryText.trim()}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {searchResults.map((st) => {
                  const added = friends.some((f) => f.friendRegNo === st.regNo);
                  return (
                    <div
                      key={st.regNo}
                      className="bg-white rounded-[18px] p-3 border border-black/[0.04] shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex items-center justify-between gap-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectClassmate(st);
                          onNavigate('classmate-profile');
                        }}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                      >
                        <StudentAvatar name={st.name} sizeClass="w-10 h-10" />
                        <div className="min-w-0">
                          <p className="font-display text-[13px] font-bold text-[#1A1A1E] truncate">
                            {st.name}
                          </p>
                          <p className="text-[11px] text-[#6B7280] truncate">
                            B.Tech {st.branch} · {st.program}
                          </p>
                        </div>
                      </button>

                      {!added && (
                        <button
                          type="button"
                          aria-label={`Add ${st.name}`}
                          onClick={() => onAddFriend(st)}
                          className="w-8 h-8 rounded-full bg-[#FDECEF] text-[#C40D1B] flex items-center justify-center shrink-0 hover:bg-[#FAD6DC]"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
