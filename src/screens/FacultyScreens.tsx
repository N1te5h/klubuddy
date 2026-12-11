import { useMemo, useState } from 'react';
import { ChevronRight, GraduationCap, Search } from 'lucide-react';
import { DataUnavailableCard } from '../components/DataUnavailableCard';
import { PageHeader } from '../components/PageHeader';
import type { KluDatabase } from '../services/kluDatabase';
import type { FacultyDirectoryEntry, ScreenName } from '../types/klu';

interface FacultyScreensProps {
  kluDb: KluDatabase;
  screen: 'faculty-directory' | 'faculty-detail' | 'department-faculty';
  selectedFaculty: FacultyDirectoryEntry | null;
  onSelectFaculty: (entry: FacultyDirectoryEntry) => void;
  onNavigate: (screen: ScreenName) => void;
  onBack: () => void;
}

export function FacultyScreens({
  kluDb,
  screen,
  selectedFaculty,
  onSelectFaculty,
  onNavigate,
  onBack,
}: FacultyScreensProps) {
  const [searchText, setSearchText] = useState('');
  const [courseFilter, setCourseFilter] = useState('All');

  const shortCourseNames = useMemo(() => {
    const s = new Set<string>();
    for (const f of kluDb.facultyList) {
      for (const c of f.courses) s.add(c.shortName);
    }
    return ['All', ...Array.from(s)];
  }, [kluDb.facultyList]);

  const filteredFaculty = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return kluDb.facultyList.filter((f) => {
      if (courseFilter !== 'All' && !f.courses.some((c) => c.shortName === courseFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        (f.empId && f.empId.includes(q)) ||
        f.courses.some((c) => c.courseName.toLowerCase().includes(q) || (c.courseCode || '').toLowerCase().includes(q))
      );
    });
  }, [kluDb.facultyList, searchText, courseFilter]);

  const activeFaculty = selectedFaculty ?? kluDb.facultyList[0] ?? null;

  if (screen === 'faculty-detail') {
    return (
      <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
        <PageHeader
          title={activeFaculty ? activeFaculty.name : 'Faculty Profile'}
          subtitle={activeFaculty?.empId ? `Emp ID: ${activeFaculty.empId}` : 'Emp ID: Data Not Available'}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4 max-w-[780px]">
          {!activeFaculty ? (
            <DataUnavailableCard message="Select a faculty member from the directory." />
          ) : (
            <>
              <div className="bg-white rounded-3xl p-5 border border-black/[0.03] shadow-[0_2px_12px_rgba(0,0,0,0.04)] flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#EAF5FF] text-[#236CA9] flex items-center justify-center shrink-0">
                  <GraduationCap className="w-7 h-7" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-[17.5px] font-bold text-[#202A35]">
                    {activeFaculty.name}
                  </h2>
                  <p className="text-[12.5px] text-[#4B5563] tabular-nums">
                    Employee ID: {activeFaculty.empId ?? 'Data Not Available'}
                  </p>
                  {activeFaculty.languages.length > 0 && (
                    <p className="text-[12px] font-semibold text-[#236CA9] mt-0.5">
                      Language: {activeFaculty.languages.join(', ')}
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-3xl p-4 border border-black/[0.03]">
                <h3 className="font-display text-[15px] font-bold text-[#236CA9] mb-2.5">
                  Courses Taught ({activeFaculty.courses.length})
                </h3>
                <div className="space-y-2">
                  {activeFaculty.courses.map((c) => (
                    <div
                      key={`${c.courseCode}-${c.courseName}`}
                      className="rounded-xl bg-[#F5F7FA] px-3 py-2.5 flex items-center justify-between gap-2"
                    >
                      <span className="text-[13px] font-semibold text-[#202A35]">
                        {c.courseName}
                      </span>
                      <span className="text-[11.5px] font-bold text-[#236CA9] tabular-nums shrink-0">
                        {c.courseCode || c.shortName}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-3xl p-4 border border-black/[0.03]">
                <h3 className="font-display text-[15px] font-bold text-[#236CA9] mb-2.5">
                  Assigned Sections ({activeFaculty.sections.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeFaculty.sections.map((s) => (
                    <div
                      key={s.sectionId}
                      className="rounded-xl bg-[#F5F7FA] px-3 py-2.5 text-[12.5px]"
                    >
                      <p className="font-bold text-[#202A35]">
                        {s.section} · {s.program}
                      </p>
                      <p className="text-[11.5px] text-[#6B7280]">
                        {s.branchLabel} ({s.studentType})
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (screen === 'department-faculty') {
    const grouped = new Map<string, FacultyDirectoryEntry[]>();
    for (const f of kluDb.facultyList) {
      for (const c of f.courses) {
        const list = grouped.get(c.shortName) || [];
        if (!list.some((x) => x.key === f.key)) list.push(f);
        grouped.set(c.shortName, list);
      }
    }

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
        <PageHeader
          title="Course-wise Faculty Matrix"
          subtitle="Compare all faculty assigned per Trimester-02 subject"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          {Array.from(grouped.entries()).map(([shortName, facs]) => (
            <div key={shortName} className="bg-white rounded-3xl p-4 border border-black/[0.03]">
              <h2 className="font-display text-[15px] font-bold text-[#236CA9] mb-2.5">
                {shortName} ({facs.length} Faculty)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {facs.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => {
                      onSelectFaculty(f);
                      onNavigate('faculty-detail');
                    }}
                    className="rounded-xl bg-[#F5F7FA] hover:bg-[#EAF5FF] px-3 py-2 text-left flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold text-[#202A35] truncate">{f.name}</p>
                      <p className="text-[11px] text-[#6B7280] tabular-nums">
                        {f.empId ? `ID ${f.empId}` : 'ID N/A'} · {f.sections.map((s) => s.section).join(', ')}
                      </p>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-[#236CA9] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Default: 'faculty-directory'
  return (
    <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
      <PageHeader
        title="KL Faculty Directory"
        subtitle={`${kluDb.facultyList.length} verified faculty across Y26 Trimester-02`}
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={() => onNavigate('department-faculty')}
            className="px-3 py-1.5 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[12px] font-semibold"
          >
            By Course
          </button>
        }
      />
      <div className="px-4 lg:px-0 space-y-3.5">
        <div className="relative flex items-center max-w-[520px]">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 pointer-events-none" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search faculty by Name, Emp ID, or Course..."
            className="w-full h-11 rounded-xl bg-white border border-black/[0.06] pl-10 pr-3.5 text-[13.5px] outline-none focus:border-[#236CA9]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {shortCourseNames.map((sc) => (
            <button
              key={sc}
              type="button"
              onClick={() => setCourseFilter(sc)}
              className={`h-8 px-3.5 rounded-full text-[12px] font-semibold whitespace-nowrap ${
                courseFilter === sc
                  ? 'bg-[#236CA9] text-white'
                  : 'bg-white text-[#4B5563] border border-black/[0.06]'
              }`}
            >
              {sc}
            </button>
          ))}
        </div>

        {filteredFaculty.length === 0 ? (
          <DataUnavailableCard message="No faculty matched your search filter." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredFaculty.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  onSelectFaculty(f);
                  onNavigate('faculty-detail');
                }}
                className="bg-white rounded-2xl p-3.5 border border-black/[0.04] shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3 text-left hover:bg-[#F5FAFF]"
              >
                <div className="min-w-0">
                  <p className="font-display text-[13.5px] font-bold text-[#202A35] truncate">
                    {f.name}
                  </p>
                  <p className="text-[11.5px] text-[#236CA9] font-semibold tabular-nums mt-0.5">
                    Emp ID: {f.empId ?? 'Data Not Available'}
                  </p>
                  <p className="text-[11px] text-[#6B7280] truncate mt-0.5">
                    {f.courses.map((c) => c.shortName).join(', ')} ·{' '}
                    {f.sections.map((s) => s.section).join(', ')}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#236CA9] shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
