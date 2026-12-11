import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Calendar,
  Check,
  Lock,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import { AttendanceRing, CardWaveAccent, StudentAvatar } from '../components/BrandMark';
import { DataUnavailableCard } from '../components/DataUnavailableCard';
import { PageHeader } from '../components/PageHeader';
import { computeOverallAttendance, getClassmatePermissionSnapshot } from '../services/kluStore';
import { getStudentTimetableRecord, type KluDatabase } from '../services/kluDatabase';
import type {
  FriendRecord,
  ScreenName,
  StudentDirectoryRecord,
  Subject,
  UserProfile,
} from '../types/klu';

interface AttendanceScreensProps {
  kluDb: KluDatabase;
  screen: 'attendance' | 'attendance-subjects' | 'attendance-weekly' | 'attendance-calculator';
  profile: UserProfile;
  subjects: Subject[];
  friends: FriendRecord[];
  onUpdateSubjectCounts: (subjectId: string, presentCount: number, absentCount: number) => void;
  onOpenClassmate?: (student: StudentDirectoryRecord) => void;
  onNavigate: (screen: ScreenName) => void;
  onBack: () => void;
}

export function AttendanceScreens({
  kluDb,
  screen,
  profile,
  subjects,
  friends,
  onUpdateSubjectCounts,
  onOpenClassmate,
  onNavigate,
  onBack,
}: AttendanceScreensProps) {
  const [topTab, setTopTab] = useState<'mine' | 'friends'>('mine');
  const [subTab, setSubTab] = useState<'subject' | 'week'>('subject');
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [simPresent, setSimPresent] = useState('');
  const [simTotal, setSimTotal] = useState('');

  const totalPresent = subjects.reduce((acc, s) => acc + s.presentCount, 0);
  const totalAbsent = subjects.reduce((acc, s) => acc + s.absentCount, 0);
  const totalHeld = totalPresent + totalAbsent;
  const overallPct = computeOverallAttendance(subjects);

  const detentionDates = kluDb.calendar.terms
    .flatMap((t) =>
      t.keyDates
        .filter((k) => k.description.toLowerCase().includes('detention'))
        .map((k) => ({ term: t.shortName, ...k })),
    );

  if (screen === 'attendance-weekly') {
    return (
      <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
        <PageHeader
          title="Weekly Attendance Trend"
          subtitle="Week-by-week attendance records"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0">
          <DataUnavailableCard
            title="Weekly Trend: Data Not Available"
            message="Week-by-week attendance history was not present in the uploaded PDFs."
            action={
              <button
                type="button"
                onClick={() => onNavigate('attendance-subjects')}
                className="px-4 py-2 rounded-full bg-[#236CA9] text-white text-[12.5px] font-semibold"
              >
                Open Subject Attendance
              </button>
            }
          />
        </div>
      </div>
    );
  }

  if (screen === 'attendance-calculator') {
    const pVal = Number(simPresent) || 0;
    const tVal = Number(simTotal) || 0;
    const goal = profile.attendanceGoal / 100;
    const pct = tVal > 0 ? Math.round((pVal / tVal) * 100) : null;
    const advice =
      tVal === 0
        ? 'Enter attended and total classes above to calculate eligibility.'
        : pVal / tVal >= goal
        ? `Above ${profile.attendanceGoal}% — you can miss ${Math.max(0, Math.floor(pVal / goal - tVal))} upcoming classes.`
        : `Below ${profile.attendanceGoal}% — attend the next ${Math.max(1, Math.ceil((goal * tVal - pVal) / (1 - goal)))} classes continuously.`;

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
        <PageHeader
          title="Eligibility & Detention Planner"
          subtitle={`Minimum goal: ${profile.attendanceGoal}%`}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4 max-w-[760px]">
          <div className="bg-white rounded-3xl p-4 lg:p-5 border border-black/[0.04] space-y-3.5 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
            <div className="flex items-center gap-2 text-[#236CA9]">
              <Calculator className="w-4.5 h-4.5" />
              <h2 className="font-display text-[15.5px] font-bold">
                Target Attendance Calculator
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-semibold text-[#4B5563] mb-1">
                  Classes Attended
                </label>
                <input
                  type="number"
                  min={0}
                  value={simPresent}
                  onChange={(e) => setSimPresent(e.target.value)}
                  placeholder={totalHeld > 0 ? String(totalPresent) : '0'}
                  className="w-full h-10 rounded-xl bg-[#EFF4F9] px-3 text-[14px] tabular-nums outline-none focus:ring-2 focus:ring-[#236CA9]/20"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#4B5563] mb-1">
                  Total Held Classes
                </label>
                <input
                  type="number"
                  min={0}
                  value={simTotal}
                  onChange={(e) => setSimTotal(e.target.value)}
                  placeholder={totalHeld > 0 ? String(totalHeld) : '0'}
                  className="w-full h-10 rounded-xl bg-[#EFF4F9] px-3 text-[14px] tabular-nums outline-none focus:ring-2 focus:ring-[#236CA9]/20"
                />
              </div>
            </div>
            <div className="rounded-2xl bg-[#EAF5FF]/70 p-3.5">
              <p className="font-display text-[15px] font-bold text-[#236CA9] tabular-nums">
                {pct !== null ? `Calculated Attendance: ${pct}%` : 'Calculated Attendance: Data Not Entered'}
              </p>
              <p className="text-[12.5px] text-[#184F80] mt-0.5">{advice}</p>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-4 lg:p-5 border border-black/[0.04] space-y-2.5 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
            <h3 className="font-display text-[15px] font-bold text-[#236CA9]">
              Official Detention List Declaration Dates
            </h3>
            {detentionDates.map((d) => (
              <div
                key={d.date}
                className="rounded-xl bg-[#F5F7FA] px-3.5 py-2.5 flex items-center justify-between text-[13px]"
              >
                <span className="font-medium text-[#202A35]">
                  {d.term}: {d.description}
                </span>
                <span className="font-bold text-[#236CA9] tabular-nums">{d.dateLabel}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 'attendance' and 'attendance-subjects' matching image_51d6e1bf.png
  return (
    <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
      <PageHeader
        title={screen === 'attendance-subjects' ? 'Subject Attendance' : 'Attendance'}
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            aria-label="Detention & Target Calculator"
            onClick={() => onNavigate('attendance-calculator')}
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#236CA9] hover:bg-[#EAF5FF] active:scale-95 transition-all"
          >
            <Calculator className="w-5 h-5" strokeWidth={2.1} />
          </button>
        }
      />

      <div className="px-4 lg:px-0 space-y-3.5 lg:space-y-5">
        {screen === 'attendance' && (
          <div className="bg-[#EAF5FF] p-0.5 rounded-full grid grid-cols-2 max-w-[460px] mx-auto lg:mx-0">
            <button
              type="button"
              onClick={() => setTopTab('mine')}
              className={`h-10.5 rounded-full text-[13.5px] font-bold transition-all ${
                topTab === 'mine'
                  ? 'bg-[#236CA9] text-white shadow-[0_3px_10px_rgba(35,108,169,0.22)]'
                  : 'text-[#236CA9] hover:bg-white/40'
              }`}
            >
              My Attendance
            </button>
            <button
              type="button"
              onClick={() => setTopTab('friends')}
              className={`h-10.5 rounded-full text-[13.5px] font-bold transition-all tabular-nums ${
                topTab === 'friends'
                  ? 'bg-[#236CA9] text-white shadow-[0_3px_10px_rgba(35,108,169,0.22)]'
                  : 'text-[#236CA9] hover:bg-white/40'
              }`}
            >
              Friends ({friends.length})
            </button>
          </div>
        )}

        {topTab === 'mine' || screen === 'attendance-subjects' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5">
              {/* Overall Attendance Card with Pink Wave Accent & Divider matching image_51d6e1bf.png */}
              <div className="relative overflow-hidden bg-white rounded-[26px] px-4 py-4.5 sm:px-5 sm:py-5 shadow-[0_6px_24px_rgba(0,0,0,0.05)] border border-black/[0.03]">
                <CardWaveAccent
                  tone="soft"
                  className="absolute right-0 bottom-0 w-[180px] h-[58px] opacity-90"
                />

                <div className="relative z-10 grid grid-cols-[auto_1px_1fr] gap-3.5 sm:gap-4 items-center">
                  <AttendanceRing
                    percentage={overallPct ?? 0}
                    hasData={overallPct !== null}
                    size={124}
                    strokeWidth={11}
                    textClassName={
                      overallPct !== null
                        ? 'text-[27px] text-[#184F80] leading-none'
                        : 'text-[16px] text-[#6B7280]'
                    }
                    subLabel={overallPct !== null ? 'Overall\nAttendance' : 'Data N/A'}
                    subLabelClassName="text-[11px] font-semibold text-[#202A35] max-w-[82px]"
                  />

                  <div className="w-px h-24 bg-black/[0.08]" />

                  <div className="space-y-2.5 text-[13px] tabular-nums">
                    <div className="flex justify-end">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
                          overallPct !== null && overallPct >= profile.attendanceGoal
                            ? 'bg-[#E5F7E8] text-[#15803D]'
                            : 'bg-[#EAF5FF] text-[#236CA9]'
                        }`}
                      >
                        {overallPct !== null
                          ? overallPct >= profile.attendanceGoal
                            ? `Goal ${profile.attendanceGoal}%+`
                            : `Target ${profile.attendanceGoal}%`
                          : `Target ${profile.attendanceGoal}%`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-medium text-[#202A35]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
                        Present
                      </span>
                      <span className="font-extrabold text-[#202A35] text-[14px]">
                        {totalHeld > 0 ? totalPresent : 'N/A'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-medium text-[#202A35]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#4A9DE3]" />
                        Absent
                      </span>
                      <span className="font-extrabold text-[#202A35] text-[14px]">
                        {totalHeld > 0 ? totalAbsent : 'N/A'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#202A35]">
                        <Calendar className="w-3.5 h-3.5 text-[#4A9DE3]" />
                        Total
                      </span>
                      <span className="font-extrabold text-[#202A35] text-[14px]">
                        {totalHeld > 0 ? totalHeld : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right / Bottom Section: By Subject | By Week toggle + Progress Rows */}
            <div className="lg:col-span-7 space-y-3">
              <div className="bg-[#EAF5FF] p-0.5 rounded-full grid grid-cols-2 max-w-[460px] mx-auto lg:mx-0">
                <button
                  type="button"
                  onClick={() => setSubTab('subject')}
                  className={`h-10 rounded-full text-[13.5px] font-bold transition-all ${
                    subTab === 'subject'
                      ? 'bg-[#236CA9] text-white shadow-[0_3px_10px_rgba(35,108,169,0.22)]'
                      : 'text-[#236CA9] hover:bg-white/40'
                  }`}
                >
                  By Subject
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('week')}
                  className={`h-10 rounded-full text-[13.5px] font-bold transition-all ${
                    subTab === 'week'
                      ? 'bg-[#236CA9] text-white shadow-[0_3px_10px_rgba(35,108,169,0.22)]'
                      : 'text-[#236CA9] hover:bg-white/40'
                  }`}
                >
                  By Week
                </button>
              </div>

              {subTab === 'week' ? (
                <DataUnavailableCard
                  title="Weekly Breakdown: Data Not Available"
                  message="Week-by-week attendance records were not included in the uploaded official PDFs. Switch back to By Subject to log your sessions."
                  action={
                    <button
                      type="button"
                      onClick={() => onNavigate('attendance-calculator')}
                      className="px-4 py-2 rounded-full bg-[#236CA9] text-white text-[12.5px] font-semibold"
                    >
                      Open Detention Planner
                    </button>
                  }
                />
              ) : (
                <>
                  {subjects.length === 0 ? (
                    <DataUnavailableCard
                      message={`No subjects listed for B.Tech ${profile.branch} (${profile.program}).`}
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {subjects.map((subject) => {
                        const total = subject.presentCount + subject.absentCount;
                        const pct =
                          total > 0 ? Math.round((subject.presentCount / total) * 100) : null;
                        return (
                          <button
                            key={subject.id}
                            type="button"
                            onClick={() => setEditingSubject(subject)}
                            className="w-full text-left bg-white rounded-[20px] px-3.5 py-3 shadow-[0_3px_14px_rgba(0,0,0,0.04)] border border-black/[0.03] flex items-center gap-3.5 hover:bg-[#F5FAFF] transition-colors"
                          >
                            <div className="w-11 h-11 rounded-[14px] bg-[#EAF5FF] text-[#4A9DE3] flex items-center justify-center shrink-0">
                              <BookOpen className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-display text-[14.5px] font-bold text-[#202A35] truncate leading-snug">
                                {subject.name}
                              </p>
                              <div className="mt-2 h-2.5 w-full rounded-full bg-[#D7ECFF] overflow-hidden">
                                {pct !== null && (
                                  <div
                                    className="h-full rounded-full bg-[#4A9DE3] transition-[width] duration-300"
                                    style={{ width: `${pct}%` }}
                                  />
                                )}
                              </div>
                            </div>
                            <span
                              className={`font-display font-extrabold tabular-nums shrink-0 min-w-[44px] text-right ${
                                pct !== null
                                  ? 'text-[14.5px] text-[#202A35]'
                                  : 'text-[11.5px] text-[#6B7280]'
                              }`}
                            >
                              {pct !== null ? `${pct}%` : 'Data N/A'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {overallPct === null && subjects.length > 0 && (
                    <p className="text-center text-[11.5px] text-[#6B7280] pt-1">
                      Official registers are unavailable in PDFs. Tap any subject card above to log your classes.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {friends.length === 0 ? (
              <DataUnavailableCard
                title="No Classmates Added Yet"
                message="Search and add classmates from the 5,207 Y26 directory to check their permission-enabled attendance."
                action={
                  <button
                    type="button"
                    onClick={() => onNavigate('friends')}
                    className="px-4 py-2 rounded-full bg-[#236CA9] text-white text-[12.5px] font-semibold inline-flex items-center gap-1"
                  >
                    <span>Browse Classmates</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {friends.map((f) => {
                  const snap = getClassmatePermissionSnapshot(f.friendRegNo);
                  const realRecord = kluDb.studentByRegNo.get(f.friendRegNo.toUpperCase());
                  const tt = realRecord ? getStudentTimetableRecord(kluDb, realRecord) : null;
                  const allowed = snap.permissions.allowProfileView && snap.permissions.allowAttendanceView;
                  const att = allowed ? snap.overallAttendance ?? f.overallAttendance : null;
                  const secLabel = snap.permissions.allowSectionView
                    ? snap.section || f.section || tt?.primarySection
                    : null;
                  return (
                    <div
                      key={f.id}
                      onClick={() => {
                        if (realRecord && onOpenClassmate) {
                          onOpenClassmate(realRecord);
                        } else {
                          onNavigate('friends');
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          if (realRecord && onOpenClassmate) {
                            onOpenClassmate(realRecord);
                          } else {
                            onNavigate('friends');
                          }
                        }
                      }}
                      className="bg-white rounded-2xl p-3.5 border border-black/[0.04] shadow-[0_3px_12px_rgba(0,0,0,0.03)] flex items-center gap-3 cursor-pointer hover:bg-[#F5FAFF] transition-colors"
                    >
                      <StudentAvatar name={f.name} sizeClass="w-11 h-11" />
                      <div className="flex-1 min-w-0">
                        <p className="font-display text-[13.5px] font-bold text-[#202A35] truncate">
                          {f.name}
                        </p>
                        <p className="text-[11px] text-[#6B7280] truncate">
                          B.Tech {f.branch}
                          {secLabel ? ` · ${secLabel}` : ''}
                        </p>
                        {!allowed ? (
                          <p className="text-[11.5px] text-[#6B7280] inline-flex items-center gap-1 mt-0.5">
                            <Lock className="w-3 h-3" />
                            Hidden by Student Permission
                          </p>
                        ) : (
                          <p className="text-[12px] font-semibold text-[#236CA9] tabular-nums mt-0.5">
                            {att !== null ? `${att}% Overall` : tt ? `${tt.slots.length} weekly classes` : 'View Profile'}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {editingSubject && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
          onClick={() => setEditingSubject(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-xl"
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-[11.5px] font-semibold text-[#236CA9] tabular-nums">
                  {editingSubject.code}
                </p>
                <h3 className="font-display text-[17px] font-bold text-[#202A35]">
                  {editingSubject.name}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditingSubject(null)}
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#6B7280] hover:bg-black/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="rounded-2xl bg-[#F5F7FA] p-3 text-center">
                <p className="text-[12px] text-[#4B5563] mb-1">Present</p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease present"
                    onClick={() => {
                      const next = Math.max(0, editingSubject.presentCount - 1);
                      setEditingSubject({ ...editingSubject, presentCount: next });
                      onUpdateSubjectCounts(editingSubject.id, next, editingSubject.absentCount);
                    }}
                    className="w-8 h-8 rounded-full bg-white border border-black/10 flex items-center justify-center"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-display text-[18px] font-bold tabular-nums">
                    {editingSubject.presentCount}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase present"
                    onClick={() => {
                      const next = editingSubject.presentCount + 1;
                      setEditingSubject({ ...editingSubject, presentCount: next });
                      onUpdateSubjectCounts(editingSubject.id, next, editingSubject.absentCount);
                    }}
                    className="w-8 h-8 rounded-full bg-[#16A34A] text-white flex items-center justify-center"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="rounded-2xl bg-[#F5F7FA] p-3 text-center">
                <p className="text-[12px] text-[#4B5563] mb-1">Absent</p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease absent"
                    onClick={() => {
                      const next = Math.max(0, editingSubject.absentCount - 1);
                      setEditingSubject({ ...editingSubject, absentCount: next });
                      onUpdateSubjectCounts(editingSubject.id, editingSubject.presentCount, next);
                    }}
                    className="w-8 h-8 rounded-full bg-white border border-black/10 flex items-center justify-center"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-display text-[18px] font-bold tabular-nums">
                    {editingSubject.absentCount}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase absent"
                    onClick={() => {
                      const next = editingSubject.absentCount + 1;
                      setEditingSubject({ ...editingSubject, absentCount: next });
                      onUpdateSubjectCounts(editingSubject.id, editingSubject.presentCount, next);
                    }}
                    className="w-8 h-8 rounded-full bg-[#236CA9] text-white flex items-center justify-center"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEditingSubject(null)}
              className="w-full h-11 rounded-full bg-[#236CA9] text-white font-semibold text-[14px] flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Done</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
