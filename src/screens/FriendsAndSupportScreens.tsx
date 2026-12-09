import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronRight,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { AttendanceRing, StudentAvatar } from '../components/BrandMark';
import { DataUnavailableCard } from '../components/DataUnavailableCard';
import { PageHeader } from '../components/PageHeader';
import {
  getStudentTimetableRecord,
  searchStudents,
  type KluDatabase,
} from '../services/kluDatabase';
import {
  fetchRemoteSharedClassmate,
  getClassmatePermissionSnapshot,
  type ClassmatePermissionSnapshot,
} from '../services/kluStore';
import type {
  FriendRecord,
  ProgramType,
  ScreenName,
  StudentDirectoryRecord,
  UserProfile,
} from '../types/klu';

interface FriendsAndSupportProps {
  kluDb: KluDatabase;
  screen: 'friends' | 'classmate-profile' | 'help-support';
  profile: UserProfile;
  friends: FriendRecord[];
  selectedClassmate: StudentDirectoryRecord | null;
  onSelectClassmate: (student: StudentDirectoryRecord) => void;
  onAddFriend: (student: StudentDirectoryRecord) => void;
  onUpdateProfile: (next: UserProfile) => void;
  onNavigate: (screen: ScreenName) => void;
  onBack: () => void;
}

export function FriendsAndSupportScreens({
  kluDb,
  screen,
  profile,
  friends,
  selectedClassmate,
  onSelectClassmate,
  onAddFriend,
  onUpdateProfile,
  onNavigate,
  onBack,
}: FriendsAndSupportProps) {
  const [queryText, setQueryText] = useState('');
  const [programFilter, setProgramFilter] = useState<ProgramType | 'All'>('All');
  const [branchFilter, setBranchFilter] = useState<string>(profile.branch);
  const [showFilters, setShowFilters] = useState(false);
  const [remoteSnap, setRemoteSnap] = useState<ClassmatePermissionSnapshot | null>(null);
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
          <PageHeader title="Classmate Profile" onBack={onBack} />
          <div className="px-4 lg:px-0">
            <DataUnavailableCard message="Select a student from the Friends directory." />
          </div>
        </div>
      );
    }

    const localSnap = getClassmatePermissionSnapshot(target.regNo);
    const snap = remoteSnap ?? localSnap;
    const perms = snap.permissions;
    const isAdded = friends.some((f) => f.friendRegNo === target.regNo);
    const classmateTimetable = getStudentTimetableRecord(kluDb, target);
    const resolvedSection = snap.section || classmateTimetable?.primarySection || null;

    return (
      <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
        <PageHeader
          title="Classmate Profile"
          subtitle={`${target.regNo} · B.Tech ${target.branch}`}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4 max-w-[760px]">
          {!perms.allowProfileView ? (
            <DataUnavailableCard
              title="Profile Hidden by Student Permission"
              message={`${target.name} has restricted classmate profile visibility in Privacy Permissions.`}
            />
          ) : (
            <>
              <div className="bg-white rounded-[24px] p-5 border border-black/[0.04] shadow-[0_4px_16px_rgba(0,0,0,0.04)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <StudentAvatar name={target.name} sizeClass="w-14 h-14" bordered />
                  <div className="min-w-0">
                    <h2 className="font-display text-[17px] font-bold text-[#1A1A1E] truncate">
                      {target.name}
                    </h2>
                    <p className="text-[12.5px] text-[#4B5563] tabular-nums">
                      {target.regNo} · B.Tech {target.branch} ({target.program})
                    </p>
                    <p className="text-[11.5px] text-[#C40D1B] font-semibold tabular-nums mt-0.5">
                      Token #{target.tokenNumber ?? 'N/A'}
                    </p>
                  </div>
                </div>
                {!isAdded ? (
                  <button
                    type="button"
                    onClick={() => onAddFriend(target)}
                    className="px-3.5 py-2 rounded-full bg-[#C40D1B] text-white text-[12px] font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                ) : (
                  <span className="px-3 py-1.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[12px] font-bold inline-flex items-center gap-1 shrink-0">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Added</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-white rounded-2xl p-4 border border-black/[0.04] shadow-xs">
                  <p className="text-[11.5px] font-semibold text-[#6B7280]">Section</p>
                  {!perms.allowSectionView ? (
                    <p className="mt-1 text-[12.5px] text-[#6B7280] inline-flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Hidden by Permission
                    </p>
                  ) : (
                    <p className="mt-1 font-display text-[15px] font-bold text-[#1A1A1E]">
                      {resolvedSection || 'Data Not Available'}
                    </p>
                  )}
                </div>

                <div className="bg-white rounded-2xl p-4 border border-black/[0.04] shadow-xs">
                  <p className="text-[11.5px] font-semibold text-[#6B7280]">Timetable</p>
                  {!perms.allowTimetableView ? (
                    <p className="mt-1 text-[12.5px] text-[#6B7280] inline-flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Hidden by Permission
                    </p>
                  ) : classmateTimetable ? (
                    <p className="mt-1 font-display text-[14px] font-bold text-[#C40D1B] tabular-nums">
                      {classmateTimetable.slots.length} weekly classes
                    </p>
                  ) : (
                    <p className="mt-1 font-display text-[14px] font-bold text-[#1A1A1E]">
                      Data Not Available
                    </p>
                  )}
                </div>

                <div className="bg-white rounded-2xl p-4 border border-black/[0.04] shadow-xs flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11.5px] font-semibold text-[#6B7280]">Attendance</p>
                    {!perms.allowAttendanceView ? (
                      <p className="mt-1 text-[12.5px] text-[#6B7280] inline-flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" /> Hidden by Permission
                      </p>
                    ) : (
                      <p className="mt-1 font-display text-[15px] font-bold text-[#1A1A1E] tabular-nums">
                        {snap.overallAttendance !== null
                          ? `${snap.overallAttendance}%`
                          : 'Data Not Available'}
                      </p>
                    )}
                  </div>
                  {perms.allowAttendanceView && snap.overallAttendance !== null && (
                    <AttendanceRing
                      percentage={snap.overallAttendance}
                      size={52}
                      strokeWidth={5}
                      textClassName="text-[12px]"
                    />
                  )}
                </div>
              </div>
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
                  Reg.No. {profile.regNo} · Token #{profile.tokenNumber ?? 'N/A'}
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
                const attAllowed = snap.permissions.allowProfileView && snap.permissions.allowAttendanceView;
                const attVal = attAllowed ? snap.overallAttendance ?? f.overallAttendance : null;
                const secVal = snap.permissions.allowSectionView ? snap.section || f.section : null;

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
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div
                        className={`min-w-[82px] px-3 py-1.5 rounded-full text-center leading-tight ${pillColors}`}
                      >
                        <p className="text-[13.5px] font-extrabold tabular-nums">
                          {!attAllowed ? 'Private' : attVal !== null ? `${attVal}%` : 'Data N/A'}
                        </p>
                        <p className="text-[9.5px] font-medium opacity-85">Attendance</p>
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
