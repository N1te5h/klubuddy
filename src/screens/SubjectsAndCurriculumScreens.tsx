import { useMemo, useState } from 'react';
import {
  BarChart2,
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  FileText,
  FolderOpen,
  Globe,
  GraduationCap,
  Info,
  Layers,
  MapPin,
  Minus,
  Plus,
  Target,
  User,
} from 'lucide-react';
import { AttendanceRing, StudentAvatar } from '../components/BrandMark';
import { DataUnavailableCard } from '../components/DataUnavailableCard';
import { PageHeader } from '../components/PageHeader';
import { computeOverallAttendance } from '../services/kluStore';
import type { KluDatabase } from '../services/kluDatabase';
import type { ProgramType, ScreenName, Subject, UserProfile } from '../types/klu';

interface SubjectsCurriculumProps {
  kluDb: KluDatabase;
  screen:
    | 'subjects'
    | 'subject-detail'
    | 'course-materials'
    | 'syllabus-view'
    | 'reg-option-forms'
    | 'foreign-languages'
    | 'branch-curriculum';
  profile: UserProfile;
  subjects: Subject[];
  selectedSubject: Subject | null;
  onSelectSubject: (subject: Subject) => void;
  onUpdateSubjectCounts: (subjectId: string, presentCount: number, absentCount: number) => void;
  onNavigate: (screen: ScreenName) => void;
  onBack: () => void;
}

export function SubjectsAndCurriculumScreens({
  kluDb,
  screen,
  profile,
  subjects,
  selectedSubject,
  onSelectSubject,
  onUpdateSubjectCounts,
  onNavigate,
  onBack,
}: SubjectsCurriculumProps) {
  const [formProgram, setFormProgram] = useState<ProgramType | 'All'>(profile.program);
  const [formBranchGroup, setFormBranchGroup] = useState<string>('All');
  const [langFilter, setLangFilter] = useState<string>('All');

  const activeSubject = selectedSubject ?? subjects[0] ?? null;

  const branchGroups = useMemo(() => {
    const set = new Set<string>();
    for (const s of kluDb.sections) set.add(s.branchLabel);
    return ['All', ...Array.from(set)];
  }, [kluDb.sections]);

  const filteredSections = useMemo(
    () =>
      kluDb.sections.filter((s) => {
        if (formProgram !== 'All' && s.program !== formProgram) return false;
        if (formBranchGroup !== 'All' && s.branchLabel !== formBranchGroup) return false;
        return true;
      }),
    [kluDb.sections, formProgram, formBranchGroup],
  );

  const foreignLanguageAllocations = useMemo(() => {
    const list: {
      section: string;
      program: ProgramType;
      branchLabel: string;
      studentType: string;
      facultyName: string;
      empId: string | null;
      language: string;
    }[] = [];
    for (const sec of kluDb.sections) {
      for (const c of sec.courses) {
        if (c.shortName === 'FLP' && c.faculty) {
          list.push({
            section: sec.section,
            program: sec.program,
            branchLabel: sec.branchLabel,
            studentType: sec.studentType,
            facultyName: c.faculty.name,
            empId: c.faculty.empId,
            language: c.faculty.language || 'Data Not Available',
          });
        }
      }
    }
    return list;
  }, [kluDb.sections]);

  // CLASS / SUBJECT DETAIL matching image_6ce6d8c0.png
  if (screen === 'subject-detail') {
    const totalSub = activeSubject ? activeSubject.presentCount + activeSubject.absentCount : 0;
    const subPct =
      activeSubject && totalSub > 0
        ? Math.round((activeSubject.presentCount / totalSub) * 100)
        : null;

    return (
      <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
        <PageHeader
          variant="wave-brand"
          brandIcon={<BookOpen className="w-6 h-6 text-[#C40D1B] shrink-0" />}
          title="Class Details"
          subtitle="Complete information about this course"
          onBack={onBack}
        />

        <div className="px-4 lg:px-0 space-y-4 max-w-[820px]">
          {!activeSubject ? (
            <DataUnavailableCard
              message={`No courses found in uploaded PDFs for B.Tech ${profile.branch} (${profile.program}).`}
            />
          ) : (
            <>
              {/* Hero Summary Card matching image_6ce6d8c0.png */}
              <div className="bg-white rounded-[24px] p-4.5 shadow-[0_6px_22px_rgba(0,0,0,0.05)] border border-black/[0.03] space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-1.5 h-12 rounded-full bg-[#F59E0B] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <h2 className="font-display text-[18.5px] font-extrabold text-[#1A1A1E] leading-snug">
                        {activeSubject.name}
                      </h2>
                      <p className="text-[12.5px] font-medium text-[#4B5563] mt-0.5 tabular-nums">
                        {activeSubject.code} | Trimester-02 (Y26)
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
                    Enrolled
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-black/[0.05] text-[12px]">
                  <div className="min-w-0">
                    <p className="text-[#6B7280] flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-[#E51926] shrink-0" />
                      <span>Faculty</span>
                    </p>
                    <p className="font-bold text-[#1A1A1E] truncate mt-0.5">
                      {activeSubject.faculty}
                    </p>
                  </div>
                  <div className="min-w-0 border-l border-black/[0.06] pl-2.5">
                    <p className="text-[#6B7280] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#E51926] shrink-0" />
                      <span>Room</span>
                    </p>
                    <p className="font-bold text-[#1A1A1E] truncate mt-0.5">
                      {activeSubject.room || 'Data N/A'}
                    </p>
                  </div>
                  <div className="min-w-0 border-l border-black/[0.06] pl-2.5">
                    <p className="text-[#6B7280] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#E51926] shrink-0" />
                      <span>Section</span>
                    </p>
                    <p className="font-bold text-[#1A1A1E] truncate mt-0.5">
                      {profile.section || 'Not Set'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Course Information Card with pink header strip matching image_6ce6d8c0.png */}
              <div className="bg-white rounded-[24px] shadow-[0_6px_22px_rgba(0,0,0,0.04)] border border-black/[0.03] overflow-hidden">
                <div className="bg-[#FFF2F4] px-4 py-2.5 flex items-center gap-2">
                  <FileText className="w-4.5 h-4.5 text-[#C40D1B]" />
                  <h3 className="font-display text-[15px] font-extrabold text-[#C40D1B]">
                    Course Information
                  </h3>
                </div>
                <div className="divide-y divide-black/[0.05] text-[13px]">
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <span className="inline-flex items-center gap-2.5 text-[#4B5563]">
                      <GraduationCap className="w-4 h-4 text-[#E51926]" />
                      Credits
                    </span>
                    <span className="font-bold text-[#1A1A1E]">
                      {activeSubject.credits !== null
                        ? activeSubject.credits
                        : 'Data Not Available'}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <span className="inline-flex items-center gap-2.5 text-[#4B5563]">
                      <Target className="w-4 h-4 text-[#E51926]" />
                      Course Code
                    </span>
                    <span className="font-bold text-[#C40D1B] tabular-nums">
                      {activeSubject.code}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <span className="inline-flex items-center gap-2.5 text-[#4B5563]">
                      <Layers className="w-4 h-4 text-[#E51926]" />
                      Department
                    </span>
                    <span className="font-bold text-[#1A1A1E] text-right">
                      B.Tech {profile.branch} ({profile.program})
                    </span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <span className="inline-flex items-center gap-2.5 text-[#4B5563]">
                      <Calendar className="w-4 h-4 text-[#E51926]" />
                      Semester
                    </span>
                    <span className="font-bold text-[#1A1A1E]">{profile.trimester} (Y26)</span>
                  </div>
                </div>
              </div>

              {/* 5 Pink Square Quick Action Tiles matching image_6ce6d8c0.png */}
              <div className="grid grid-cols-5 gap-2">
                {[
                  { label: 'View Timetable', screen: 'timetable' as ScreenName, icon: Calendar },
                  { label: 'Attendance', screen: 'attendance' as ScreenName, icon: BarChart2 },
                  { label: 'Course Materials', screen: 'course-materials' as ScreenName, icon: BookOpen },
                  { label: 'Syllabus & Forms', screen: 'syllabus-view' as ScreenName, icon: FileText },
                  { label: 'Faculty List', screen: 'faculty-directory' as ScreenName, icon: User },
                ].map(({ label, screen: target, icon: Icon }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onNavigate(target)}
                    className="rounded-2xl bg-[#FFF4F6] hover:bg-[#FDECEF] border border-[#FDE4E7] py-3 px-1 flex flex-col items-center justify-center text-center gap-1.5 transition-colors"
                  >
                    <Icon className="w-5 h-5 text-[#E51926]" />
                    <span className="text-[10.5px] font-bold text-[#1A1A1E] leading-tight">
                      {label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Assigned Faculty Card matching image_6ce6d8c0.png */}
              <div className="bg-white rounded-[24px] p-4 shadow-[0_6px_22px_rgba(0,0,0,0.04)] border border-black/[0.03] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <StudentAvatar name={activeSubject.faculty} sizeClass="w-13 h-13" />
                  <div className="min-w-0">
                    <p className="font-display text-[15px] font-extrabold text-[#1A1A1E] truncate">
                      {activeSubject.faculty}
                    </p>
                    <p className="text-[12px] text-[#6B7280] mt-0.5 tabular-nums">
                      Emp ID:{' '}
                      <strong className="text-[#1A1A1E]">
                        {activeSubject.facultyEmpId || 'Data Not Available'}
                      </strong>
                    </p>
                    <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                      Email / Phone: Data Not Available in PDFs
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('faculty-directory')}
                  className="px-3.5 py-2 rounded-full border border-[#C40D1B]/35 text-[#C40D1B] text-[12px] font-bold hover:bg-[#FFF4F6] shrink-0"
                >
                  Faculty Directory
                </button>
              </div>

              {/* Optional Personal Attendance Self-Tracker */}
              <div className="bg-white rounded-[24px] p-4 shadow-[0_6px_22px_rgba(0,0,0,0.04)] border border-black/[0.03] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[15px] font-extrabold text-[#C40D1B]">
                    Course Attendance Log
                  </h3>
                  <span className="text-[12px] font-bold text-[#1A1A1E] tabular-nums">
                    {subPct !== null ? `${subPct}% (${activeSubject.presentCount}/${totalSub})` : 'Data Not Available'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#FAF9FA] p-3 flex items-center justify-between">
                    <span className="text-[12.5px] font-semibold text-[#374151]">Present</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease present"
                        onClick={() =>
                          onUpdateSubjectCounts(
                            activeSubject.id,
                            Math.max(0, activeSubject.presentCount - 1),
                            activeSubject.absentCount,
                          )
                        }
                        className="w-7 h-7 rounded-full bg-white border border-black/10 flex items-center justify-center"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-bold tabular-nums">{activeSubject.presentCount}</span>
                      <button
                        type="button"
                        aria-label="Increase present"
                        onClick={() =>
                          onUpdateSubjectCounts(
                            activeSubject.id,
                            activeSubject.presentCount + 1,
                            activeSubject.absentCount,
                          )
                        }
                        className="w-7 h-7 rounded-full bg-[#16A34A] text-white flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#FAF9FA] p-3 flex items-center justify-between">
                    <span className="text-[12.5px] font-semibold text-[#374151]">Absent</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease absent"
                        onClick={() =>
                          onUpdateSubjectCounts(
                            activeSubject.id,
                            activeSubject.presentCount,
                            Math.max(0, activeSubject.absentCount - 1),
                          )
                        }
                        className="w-7 h-7 rounded-full bg-white border border-black/10 flex items-center justify-center"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-bold tabular-nums">{activeSubject.absentCount}</span>
                      <button
                        type="button"
                        aria-label="Increase absent"
                        onClick={() =>
                          onUpdateSubjectCounts(
                            activeSubject.id,
                            activeSubject.presentCount,
                            activeSubject.absentCount + 1,
                          )
                        }
                        className="w-7 h-7 rounded-full bg-[#C40D1B] text-white flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Links Card matching image_6ce6d8c0.png */}
              <div className="bg-white rounded-[24px] shadow-[0_6px_22px_rgba(0,0,0,0.04)] border border-black/[0.03] overflow-hidden">
                <div className="bg-[#FFF2F4] px-4 py-2.5 flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-[#C40D1B]" />
                  <h3 className="font-display text-[15px] font-extrabold text-[#C40D1B]">
                    Quick Links
                  </h3>
                </div>
                <div className="divide-y divide-black/[0.05]">
                  {[
                    { label: 'Syllabus & Credits Status', target: 'syllabus-view' as ScreenName },
                    { label: 'Course Materials & Handouts', target: 'course-materials' as ScreenName },
                    { label: 'Registration Option Forms', target: 'reg-option-forms' as ScreenName },
                    { label: 'Branch & Program Overview', target: 'branch-curriculum' as ScreenName },
                  ].map((item) => (
                    <button
                      key={item.target}
                      type="button"
                      onClick={() => onNavigate(item.target)}
                      className="w-full px-4 py-3 flex items-center justify-between hover:bg-[#FFF9FA] text-left"
                    >
                      <span className="text-[13.5px] font-semibold text-[#1A1A1E]">
                        {item.label}
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#6B7280]" />
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (screen === 'course-materials') {
    return (
      <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
        <PageHeader
          title="Course Materials"
          subtitle={`B.Tech ${profile.branch} (${profile.program})`}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-3.5">
          <DataUnavailableCard
            title="Course Materials: Data Not Available"
            message="No lecture notes, slides, handouts, or assignment PDFs were provided in the uploaded university files."
            sourceNote="Below are your verified Trimester-02 course codes from the Registration Option Forms."
          />
          {subjects.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {subjects.map((sub) => (
                <div
                  key={sub.id}
                  className="bg-white rounded-2xl p-3.5 border border-black/[0.04] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#C40D1B] tabular-nums">{sub.code}</p>
                    <p className="font-display text-[13.5px] font-bold text-[#1A1A1E] truncate">
                      {sub.name}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#F3F4F6] text-[#6B7280] text-[11px] font-semibold shrink-0">
                    Data Not Available
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (screen === 'syllabus-view') {
    return (
      <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
        <PageHeader
          title="Syllabus & Credits"
          subtitle={`Y26 Trimester-02 · ${profile.branch} (${profile.program})`}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-3.5">
          <div className="rounded-2xl bg-[#FDECEF]/70 px-4 py-3 text-[12px] text-[#6E0D14]">
            Course codes and titles come directly from the official Registration Option Forms. Detailed unit-wise syllabus text and credit weights are <strong>Data Not Available</strong> in the uploaded PDFs.
          </div>
          {subjects.length === 0 ? (
            <DataUnavailableCard
              message={`No course list available for B.Tech ${profile.branch} (${profile.program}).`}
            />
          ) : (
            <div className="space-y-2.5">
              {subjects.map((sub) => (
                <div
                  key={sub.id}
                  className="bg-white rounded-2xl p-3.5 border border-black/[0.04] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-bold text-[#C40D1B] tabular-nums">{sub.code}</p>
                    <p className="font-display text-[14px] font-bold text-[#1A1A1E]">{sub.name}</p>
                    <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                      Syllabus Units: Data Not Available · Credits: Data Not Available
                    </p>
                  </div>
                  <FileText className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (screen === 'reg-option-forms') {
    return (
      <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
        <PageHeader
          title="Registration Option Forms"
          subtitle={`${kluDb.sections.length} section offerings across 9 uploaded PDFs`}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {(['All', 'Regular', 'Honors'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setFormProgram(p)}
                className={`h-8 px-3.5 rounded-full text-[12px] font-semibold ${
                  formProgram === p
                    ? 'bg-[#C40D1B] text-white'
                    : 'bg-white text-[#4B5563] border border-black/[0.06]'
                }`}
              >
                {p}
              </button>
            ))}
            <select
              aria-label="Filter branch group"
              value={formBranchGroup}
              onChange={(e) => setFormBranchGroup(e.target.value)}
              className="h-8 px-3 rounded-full bg-white border border-black/[0.06] text-[12px] font-semibold text-[#1A1A1E]"
            >
              {branchGroups.map((bg) => (
                <option key={bg} value={bg}>
                  {bg === 'All' ? 'All Branch Groups' : bg}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredSections.map((sec) => (
              <div
                key={sec.id}
                className="bg-white rounded-2xl p-3.5 border border-black/[0.04] shadow-[0_2px_8px_rgba(0,0,0,0.03)]"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-black/[0.05]">
                  <div>
                    <span className="font-display text-[15px] font-extrabold text-[#C40D1B]">
                      {sec.section}
                    </span>
                    <span className="ml-2 text-[11px] font-semibold text-[#4B5563]">
                      {sec.program} · {sec.studentType}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-[#1A1A1E]">{sec.branchLabel}</span>
                </div>
                <div className="mt-2 space-y-1.5">
                  {sec.courses.map((c) => (
                    <div key={`${sec.id}-${c.courseName}`} className="text-[11.5px]">
                      <p className="font-semibold text-[#1A1A1E] truncate">
                        {c.courseCode ? `${c.courseCode} · ` : ''}
                        {c.shortName}
                      </p>
                      <p className="text-[#4B5563] truncate">
                        {c.faculty
                          ? `${c.faculty.name}${c.faculty.empId ? ` (${c.faculty.empId})` : ''}${c.faculty.language ? ` [${c.faculty.language}]` : ''}`
                          : 'Data Not Available'}
                        {c.secondaryFaculty ? ` & ${c.secondaryFaculty.name}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'foreign-languages') {
    const langs = ['All', 'German', 'Korean', 'Japanese (PDF: JAPANEES)'];
    const filtered = foreignLanguageAllocations.filter((item) =>
      langFilter === 'All' ? true : item.language.toLowerCase() === langFilter.toLowerCase(),
    );

    return (
      <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
        <PageHeader
          title="Foreign Language Proficiency"
          subtitle={`${filtered.length} section language allocations from PDFs`}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-3.5">
          <div className="flex flex-wrap gap-2">
            {langs.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLangFilter(l)}
                className={`h-8 px-3.5 rounded-full text-[12px] font-semibold ${
                  langFilter === l
                    ? 'bg-[#C40D1B] text-white'
                    : 'bg-white text-[#4B5563] border border-black/[0.06]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filtered.map((item, idx) => (
              <div
                key={`${item.section}-${item.branchLabel}-${idx}`}
                className="bg-white rounded-2xl p-3.5 border border-black/[0.04] flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#FDECEF] text-[#C40D1B] flex items-center justify-center shrink-0">
                  <Globe className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-[13.5px] font-bold text-[#1A1A1E] truncate">
                    {item.facultyName} {item.empId ? `(${item.empId})` : ''}
                  </p>
                  <p className="text-[12px] font-semibold text-[#C40D1B]">{item.language}</p>
                  <p className="text-[11px] text-[#6B7280] truncate">
                    {item.section} · {item.branchLabel} · {item.studentType}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'branch-curriculum') {
    return (
      <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
        <PageHeader
          title="Branch & Program Overview"
          subtitle={`${kluDb.students.length.toLocaleString()} Y26 Trimester-02 students`}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {kluDb.branchStats.map((st) => (
              <div
                key={`${st.program}-${st.branch}`}
                className={`bg-white rounded-2xl p-3.5 border ${
                  st.program === profile.program && st.branch === profile.branch
                    ? 'border-[#C40D1B] bg-[#FFF9FA]'
                    : 'border-black/[0.04]'
                }`}
              >
                <p className="text-[11px] font-bold text-[#C40D1B]">{st.program}</p>
                <p className="font-display text-[15px] font-bold text-[#1A1A1E] mt-0.5">
                  B.Tech {st.branch}
                </p>
                <p className="text-[12.5px] text-[#4B5563] tabular-nums mt-1">
                  <strong>{st.count.toLocaleString()}</strong> students
                </p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-3xl p-4 border border-black/[0.04] space-y-2 text-[12.5px] text-[#4B5563]">
            <h3 className="font-display text-[15px] font-bold text-[#C40D1B]">
              Trimester-02 Course Structure Summary
            </h3>
            <p>
              <strong>Regular (CSE, AI&amp;DS, CS&amp;IT, ECE, EEE, IoT):</strong> 26SC1203 (DSA-1), 26MT1202 (MTAI), 26UC1204 (CSFE), 26EC1202 (DDCA), plus 26UC1137 (DTIE) or Foreign Language Proficiency.
            </p>
            <p>
              <strong>Honors (CSE, AI&amp;DS, CS&amp;IT):</strong> 26SC1203E (DSA-1), 26EC1101E (FOIS), 26MT1202E (MTAI), 26UC1204E (CSFE), 26SC1204E (FSFE).
            </p>
            <p>
              <strong>Honors (ECE):</strong> 26SC1203E (DSA-1), 26EC1101E (FOIS), 26MT1202E (MTAI), 26UC1204E (CSFE), 26EC1203E (AECA / AECD).
            </p>
            <p>
              <strong>Regular (BT / CE):</strong> BT includes 26BT1101 (CBMF); CE includes 26ME1202 (ENME) and 26ME1101 (CEWS). ME section PDF: <strong>Data Not Available</strong>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Default: 'subjects' matching image_3510ff14.png
  const overallPct = computeOverallAttendance(subjects);
  const totalHeld = subjects.reduce((a, s) => a + s.presentCount + s.absentCount, 0);

  return (
    <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
      <PageHeader
        title="Subjects"
        subtitle={`B.Tech ${profile.branch} (${profile.program})`}
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={() => onNavigate('reg-option-forms')}
            className="px-3 py-1.5 rounded-full bg-[#FDECEF] text-[#C40D1B] text-[12px] font-bold"
          >
            All Forms
          </button>
        }
      />

      <div className="px-4 lg:px-0 space-y-3.5">
        {/* Soft-pink Top Banner Card matching image_3510ff14.png */}
        <div className="rounded-[22px] bg-[#FFF2F4] border border-[#FDE4E7] p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-[#C40D1B] text-white flex items-center justify-center shrink-0 shadow-xs">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-[17px] font-extrabold text-[#C40D1B] leading-tight">
                My Subjects ({subjects.length})
              </h2>
              <p className="text-[12px] text-[#4B5563] font-medium truncate">
                B.Tech {profile.branch} · {profile.yearBatch} ·{' '}
                {profile.section || 'Section Not Set'}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Branch & Program Details"
            onClick={() => onNavigate('branch-curriculum')}
            className="w-8 h-8 rounded-full border border-[#C40D1B]/30 text-[#C40D1B] flex items-center justify-center shrink-0 hover:bg-white"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>

        {!profile.section && (
          <div className="rounded-2xl bg-white border border-[#C40D1B]/20 px-4 py-3 flex items-center justify-between gap-2 text-[12px] text-[#6E0D14]">
            <span>Pick your section to populate assigned faculty names.</span>
            <button
              type="button"
              onClick={() => onNavigate('section-picker')}
              className="px-3 py-1 rounded-full bg-[#C40D1B] text-white font-semibold shrink-0"
            >
              Pick Section
            </button>
          </div>
        )}

        {subjects.length === 0 ? (
          <DataUnavailableCard
            message={`No Registration Option Form PDF was uploaded for B.Tech ${profile.branch} (${profile.program}).`}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {subjects.map((subject) => {
              const total = subject.presentCount + subject.absentCount;
              const pct = total > 0 ? Math.round((subject.presentCount / total) * 100) : null;
              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => {
                    onSelectSubject(subject);
                    onNavigate('subject-detail');
                  }}
                  className="w-full text-left bg-white rounded-[20px] p-3.5 shadow-[0_4px_14px_rgba(0,0,0,0.04)] border border-black/[0.03] flex items-center gap-3.5 hover:bg-[#FFF9FA] active:scale-[0.99] transition-all"
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#FDECEF] text-[#E51926] flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" strokeWidth={2.1} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display text-[14.5px] font-extrabold text-[#1A1A1E] truncate">
                      {subject.name}
                    </p>
                    <p className="text-[11.5px] font-semibold text-[#6B7280] tabular-nums truncate mt-0.5">
                      {subject.code} · {subject.faculty}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[11.5px] font-bold tabular-nums shrink-0 ${
                      pct !== null
                        ? pct >= profile.attendanceGoal
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#FEF3C7] text-[#B45309]'
                        : 'bg-[#F3F4F6] text-[#6B7280]'
                    }`}
                  >
                    {pct !== null ? `${pct}%` : 'Data N/A'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#C40D1B] shrink-0" />
                </button>
              );
            })}
          </div>
        )}

        {/* Bottom 3-Column Summary Card matching image_3510ff14.png */}
        <div className="rounded-[22px] bg-[#FFF4F6] border border-[#FDE4E7] p-4 grid grid-cols-3 gap-2 items-center divide-x divide-[#C40D1B]/10 text-center">
          <div className="px-1">
            <Layers className="w-5 h-5 text-[#E51926] mx-auto" />
            <p className="font-display text-[19px] font-extrabold text-[#1A1A1E] tabular-nums mt-1">
              {subjects.length}
            </p>
            <p className="text-[11px] text-[#4B5563]">Total Subjects</p>
          </div>
          <div className="px-1 flex flex-col items-center">
            <AttendanceRing
              percentage={overallPct ?? 0}
              hasData={overallPct !== null}
              size={64}
              strokeWidth={6}
              textClassName="text-[14px] text-[#1A1A1E]"
            />
            <p className="text-[11px] text-[#4B5563] mt-1">Avg. Attendance</p>
          </div>
          <div className="px-1">
            <Calendar className="w-5 h-5 text-[#E51926] mx-auto" />
            <p className="font-display text-[19px] font-extrabold text-[#1A1A1E] tabular-nums mt-1">
              {totalHeld > 0 ? totalHeld : 'N/A'}
            </p>
            <p className="text-[11px] text-[#4B5563]">Logged Classes</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onNavigate('foreign-languages')}
            className="h-10 rounded-xl bg-white border border-black/[0.06] text-[11.5px] font-semibold text-[#1A1A1E] hover:text-[#C40D1B]"
          >
            Foreign Languages
          </button>
          <button
            type="button"
            onClick={() => onNavigate('syllabus-view')}
            className="h-10 rounded-xl bg-white border border-black/[0.06] text-[11.5px] font-semibold text-[#1A1A1E] hover:text-[#C40D1B]"
          >
            Syllabus Info
          </button>
          <button
            type="button"
            onClick={() => onNavigate('faculty-directory')}
            className="h-10 rounded-xl bg-white border border-black/[0.06] text-[11.5px] font-semibold text-[#1A1A1E] hover:text-[#C40D1B]"
          >
            Faculty List
          </button>
        </div>
      </div>
    </div>
  );
}
