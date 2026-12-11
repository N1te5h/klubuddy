import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookMarked,
  BookOpen,
  ChevronRight,
  Download,
  FileSearch,
  FileText,
  Flag,
  FolderTree,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { DataUnavailableCard } from '../components/DataUnavailableCard';
import { PageHeader } from '../components/PageHeader';
import { PdfPyqViewer } from '../components/PdfPyqViewer';
import {
  fetchPublishedPyqPapers,
  fetchPublishedQuestions,
  fetchQuestionsForPaper,
  fetchStudyMaterials,
  fetchUserBookmarks,
  submitPyqReport,
  toggleBookmarkPaper,
} from '../services/pyqService';
import type {
  BookmarkRecord,
  ExamType,
  PyqPaper,
  PyqQuestion,
  PyqReport,
  ScreenName,
  StudyMaterial,
  UserProfile,
} from '../types/klu';

interface StudyHubScreensProps {
  screen:
    | 'study-hub'
    | 'pyq-categories'
    | 'pyq-subject'
    | 'pyq-exam'
    | 'pyq-viewer'
    | 'pyq-search'
    | 'pyq-bookmarks'
    | 'study-materials';
  profile: UserProfile;
  isAdmin: boolean;
  selectedPaper: PyqPaper | null;
  onSelectPaper: (paper: PyqPaper) => void;
  onNavigate: (screen: ScreenName) => void;
  onBack: () => void;
}

const EXAM_TYPES: ExamType[] = [
  'Mid-Semester',
  'End-Semester',
  'Supplementary',
  'Special Examination',
  'Other',
];

export function StudyHubScreens({
  screen,
  profile,
  isAdmin,
  selectedPaper,
  onSelectPaper,
  onNavigate,
  onBack,
}: StudyHubScreensProps) {
  const [papers, setPapers] = useState<PyqPaper[]>([]);
  const [questions, setQuestions] = useState<PyqQuestion[]>([]);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [viewerQuestions, setViewerQuestions] = useState<PyqQuestion[]>([]);
  const [viewerLoading, setViewerLoading] = useState(false);

  // Filters
  const [searchText, setSearchText] = useState('');
  const [searchMode, setSearchMode] = useState<'papers' | 'questions'>('papers');
  const [branchFilter, setBranchFilter] = useState('All');
  const [semesterFilter, setSemesterFilter] = useState('All');
  const [examTypeFilter, setExamTypeFilter] = useState<string>('All');
  const [examYearFilter, setExamYearFilter] = useState('All');
  const [selectedSubjectKey, setSelectedSubjectKey] = useState<string>('All');
  const [catYear, setCatYear] = useState('All');
  const [catProgram, setCatProgram] = useState('All');
  const [catBranch, setCatBranch] = useState('All');
  const [catSem, setCatSem] = useState('All');

  // Materials viewer
  const [activeMaterial, setActiveMaterial] = useState<StudyMaterial | null>(null);

  // Report Modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<PyqReport['reason']>('wrong_subject');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportNotice, setReportNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    Promise.all([
      fetchPublishedPyqPapers(160),
      fetchPublishedQuestions(250),
      fetchStudyMaterials(false, 120),
      fetchUserBookmarks(profile.regNo, profile.uid),
    ])
      .then(([pList, qList, mList, bList]) => {
        if (!active) return;
        setPapers(pList);
        setQuestions(qList);
        setMaterials(mList);
        setBookmarks(bList);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load KLEF Study Hub catalog.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [profile.regNo, profile.uid]);

  useEffect(() => {
    if (screen !== 'pyq-viewer' || !selectedPaper) return;
    let active = true;
    setViewerLoading(true);
    fetchQuestionsForPaper(selectedPaper.id, isAdmin)
      .then((qs) => {
        if (active) setViewerQuestions(qs);
      })
      .catch(() => {
        if (active) setViewerQuestions([]);
      })
      .finally(() => {
        if (active) setViewerLoading(false);
      });
    return () => {
      active = false;
    };
  }, [screen, selectedPaper, isAdmin]);

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((b) => b.paperId)),
    [bookmarks],
  );

  const handleToggleBookmark = async (paper: PyqPaper) => {
    const next = await toggleBookmarkPaper(
      profile.regNo,
      paper,
      bookmarkedIds.has(paper.id),
    );
    setBookmarks(next);
  };

  const openPaper = (paper: PyqPaper) => {
    onSelectPaper(paper);
    onNavigate('pyq-viewer');
  };

  const branchesAvailable = useMemo(() => {
    const set = new Set<string>();
    papers.forEach((p) => {
      if (p.branch) set.add(p.branch);
      p.applicableBranches.forEach((b) => b && set.add(b));
    });
    return ['All', ...Array.from(set).sort()];
  }, [papers]);

  const semestersAvailable = useMemo(() => {
    const set = new Set<string>();
    papers.forEach((p) => p.semester && set.add(p.semester));
    return ['All', ...Array.from(set).sort()];
  }, [papers]);

  const examYearsAvailable = useMemo(() => {
    const set = new Set<string>();
    papers.forEach((p) => p.examYear && set.add(p.examYear));
    return ['All', ...Array.from(set).sort((a, b) => b.localeCompare(a))];
  }, [papers]);

  const academicYearsAvailable = useMemo(() => {
    const set = new Set<string>();
    papers.forEach((p) => p.academicYear && set.add(p.academicYear));
    return ['All', ...Array.from(set).sort((a, b) => b.localeCompare(a))];
  }, [papers]);

  const programsAvailable = useMemo(() => {
    const set = new Set<string>();
    papers.forEach((p) => p.program && set.add(p.program));
    return ['All', ...Array.from(set).sort()];
  }, [papers]);

  const recommendedPapers = useMemo(() => {
    const br = profile.branch.toUpperCase();
    const matched = papers.filter(
      (p) =>
        p.branch.toUpperCase().includes(br) ||
        p.applicableBranches.some((b) => b.toUpperCase().includes(br)),
    );
    return (matched.length > 0 ? matched : papers).slice(0, 6);
  }, [papers, profile.branch]);

  const subjectGroups = useMemo(() => {
    const map = new Map<
      string,
      { key: string; code: string; name: string; count: number; papers: PyqPaper[] }
    >();
    for (const p of papers) {
      const code = p.subjectCode.trim().toUpperCase();
      const name = p.subjectName.trim() || 'Uncategorized Subject';
      const key = code || name;
      const entry = map.get(key) ?? { key, code: code || 'N/A', name, count: 0, papers: [] };
      entry.count += 1;
      entry.papers.push(p);
      map.set(key, entry);
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [papers]);

  const filteredPapers = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return papers.filter((p) => {
      if (
        branchFilter !== 'All' &&
        p.branch !== branchFilter &&
        !p.applicableBranches.includes(branchFilter)
      ) {
        return false;
      }
      if (semesterFilter !== 'All' && p.semester !== semesterFilter) return false;
      if (examTypeFilter !== 'All' && p.examType !== examTypeFilter) return false;
      if (examYearFilter !== 'All' && p.examYear !== examYearFilter) return false;
      if (!q) return true;
      return (
        p.paperTitle.toLowerCase().includes(q) ||
        p.subjectName.toLowerCase().includes(q) ||
        p.subjectCode.toLowerCase().includes(q) ||
        p.extractedText.toLowerCase().includes(q) ||
        p.examYear.toLowerCase().includes(q)
      );
    });
  }, [papers, searchText, branchFilter, semesterFilter, examTypeFilter, examYearFilter]);

  const filteredQuestions = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return questions.filter((item) => {
      if (branchFilter !== 'All' && item.branch !== branchFilter) return false;
      if (semesterFilter !== 'All' && item.semester !== semesterFilter) return false;
      if (examTypeFilter !== 'All' && item.examType !== examTypeFilter) return false;
      if (examYearFilter !== 'All' && item.examYear !== examYearFilter) return false;
      if (!q) return true;
      return (
        item.questionText.toLowerCase().includes(q) ||
        item.subjectName.toLowerCase().includes(q) ||
        item.subjectCode.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q) ||
        item.options.some((o) => o.toLowerCase().includes(q))
      );
    });
  }, [questions, searchText, branchFilter, semesterFilter, examTypeFilter, examYearFilter]);

  const renderPaperCard = (paper: PyqPaper) => {
    const saved = bookmarkedIds.has(paper.id);
    return (
      <div
        key={paper.id}
        className="bg-white rounded-2xl p-4 border border-[#236CA9]/10 shadow-[0_3px_12px_rgba(35,108,169,0.05)] hover:border-[#4A9DE3] transition-all flex flex-col justify-between gap-3"
      >
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="px-2.5 py-0.5 rounded-lg bg-[#EAF5FF] text-[#236CA9] text-[11px] font-bold tabular-nums">
                {paper.subjectCode || 'Code N/A'}
              </span>
              {paper.examType && (
                <span className="px-2 py-0.5 rounded-lg bg-[#F5F7FA] text-[#5E6D7E] text-[11px] font-semibold">
                  {paper.examType}
                </span>
              )}
              {paper.examYear && (
                <span className="px-2 py-0.5 rounded-lg bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold tabular-nums">
                  {paper.examYear}
                </span>
              )}
            </div>

            <button
              type="button"
              aria-label={saved ? 'Remove bookmark' : 'Bookmark paper'}
              onClick={() => void handleToggleBookmark(paper)}
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                saved ? 'bg-[#EAF5FF] text-[#236CA9]' : 'text-[#778391] hover:bg-[#F5F7FA]'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => openPaper(paper)}
            className="text-left w-full group"
          >
            <h3 className="font-display text-[14.5px] font-bold text-[#202A35] group-hover:text-[#236CA9] leading-snug line-clamp-2">
              {paper.paperTitle}
            </h3>
            <p className="text-[12px] font-semibold text-[#5E6D7E] truncate mt-0.5">
              {paper.subjectName || 'Subject Not Specified'}
            </p>
          </button>
        </div>

        <div className="pt-2 border-t border-black/[0.05] flex items-center justify-between gap-2 text-[11.5px] text-[#778391]">
          <span className="truncate">
            {[paper.program, paper.branch, paper.semester].filter(Boolean).join(' · ') || 'KLEF PYQ'}
          </span>
          <button
            type="button"
            onClick={() => openPaper(paper)}
            className="px-3 py-1 rounded-full bg-[#236CA9] hover:bg-[#1B5587] text-white text-[11.5px] font-bold inline-flex items-center gap-1 shrink-0"
          >
            <span>Open</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  // --- VIEW 5: INTEGRATED PDF.JS / IMAGE PYQ VIEWER ---
  if (screen === 'pyq-viewer') {
    if (!selectedPaper) {
      return (
        <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
          <PageHeader title="PYQ Viewer" onBack={onBack} />
          <div className="px-4 lg:px-0">
            <DataUnavailableCard
              title="No Paper Selected"
              message="Choose a published question paper from Study Hub to view its PDF, metadata, and extracted questions."
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('study-hub')}
                  className="px-4 py-2 rounded-full bg-[#236CA9] text-white text-[12.5px] font-bold"
                >
                  Open Study Hub
                </button>
              }
            />
          </div>
        </div>
      );
    }

    const isSaved = bookmarkedIds.has(selectedPaper.id);

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title={selectedPaper.subjectCode ? `${selectedPaper.subjectCode} Paper` : 'PYQ Viewer'}
          subtitle={selectedPaper.paperTitle}
          onBack={onBack}
          rightSlot={
            <button
              type="button"
              onClick={() => {
                setReportNotice(null);
                setReportOpen(true);
              }}
              className="h-9 px-3 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[11.5px] font-bold inline-flex items-center gap-1.5"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Report</span>
            </button>
          }
        />

        <div className="px-4 lg:px-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 space-y-4">
            <PdfPyqViewer
              fileUrl={selectedPaper.fileUrl}
              fileName={selectedPaper.fileName}
              fileType={selectedPaper.fileType}
              title={selectedPaper.paperTitle}
              isBookmarked={isSaved}
              onToggleBookmark={() => void handleToggleBookmark(selectedPaper)}
            />
          </div>

          <div className="lg:col-span-5 space-y-4">
            {/* Verified Paper Metadata */}
            <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[15px] font-extrabold text-[#236CA9]">
                  Verified Paper Details
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold">
                  {selectedPaper.universityName}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[12px]">
                {[
                  { label: 'Subject', value: selectedPaper.subjectName || 'Not Specified' },
                  { label: 'Code', value: selectedPaper.subjectCode || 'Not Specified' },
                  { label: 'Program', value: selectedPaper.program || 'Not Specified' },
                  { label: 'Branch', value: selectedPaper.branch || 'Not Specified' },
                  { label: 'Semester', value: selectedPaper.semester || 'Not Specified' },
                  { label: 'Academic Year', value: selectedPaper.academicYear || 'Not Specified' },
                  { label: 'Exam Type', value: selectedPaper.examType || 'Not Specified' },
                  { label: 'Exam Year', value: selectedPaper.examYear || 'Not Specified' },
                  { label: 'Exam Date', value: selectedPaper.examDate || 'Not Specified' },
                  {
                    label: 'Max Marks / Duration',
                    value:
                      [
                        selectedPaper.maximumMarks !== null ? `${selectedPaper.maximumMarks} Marks` : '',
                        selectedPaper.duration,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Not Specified',
                  },
                ].map((row) => (
                  <div key={row.label} className="rounded-xl bg-[#F5F7FA] px-3 py-2">
                    <p className="text-[10.5px] font-semibold text-[#778391]">{row.label}</p>
                    <p className="font-bold text-[#202A35] truncate mt-0.5">{row.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Extracted & Verified Questions */}
            <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[15px] font-extrabold text-[#236CA9]">
                  Extracted Questions ({viewerQuestions.length})
                </h2>
                {selectedPaper.ocrConfidence !== null && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[11px] font-bold tabular-nums">
                    OCR {Math.round(selectedPaper.ocrConfidence)}%
                  </span>
                )}
              </div>

              {viewerLoading ? (
                <p className="text-[12.5px] text-[#778391]">Loading verified questions...</p>
              ) : viewerQuestions.length === 0 ? (
                <p className="text-[12.5px] text-[#778391] leading-relaxed">
                  No structured questions have been published for this paper yet. View the original PDF/image on the left.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                  {viewerQuestions.map((qItem) => (
                    <div
                      key={qItem.id}
                      className="rounded-2xl bg-[#F5F7FA] border border-[#236CA9]/10 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {qItem.section && (
                            <span className="px-2 py-0.5 rounded-md bg-[#236CA9] text-white text-[10.5px] font-bold">
                              {qItem.section}
                            </span>
                          )}
                          <span className="font-display text-[12px] font-extrabold text-[#202A35]">
                            Q{qItem.questionNumber || '—'}
                          </span>
                        </div>
                        {qItem.marks !== null && (
                          <span className="px-2 py-0.5 rounded-full bg-white border border-[#236CA9]/20 text-[#236CA9] text-[10.5px] font-bold tabular-nums">
                            {qItem.marks} Marks
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] text-[#202A35] leading-relaxed whitespace-pre-wrap">
                        {qItem.questionText}
                      </p>
                      {qItem.options.length > 0 && (
                        <ul className="pl-2 space-y-1 pt-1">
                          {qItem.options.map((opt, idx) => (
                            <li key={`${qItem.id}-opt-${idx}`} className="text-[12px] text-[#5E6D7E]">
                              • {opt}
                            </li>
                          ))}
                        </ul>
                      )}
                      {qItem.equationsOrDiagramNotes && (
                        <p className="text-[11px] text-[#236CA9] bg-[#EAF5FF] rounded-lg px-2.5 py-1.5">
                          Diagram / Equation Note: {qItem.equationsOrDiagramNotes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Report Incorrect Paper Modal */}
        {reportOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4"
            onClick={() => setReportOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[420px] bg-white rounded-3xl p-5 shadow-xl space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[16px] font-extrabold text-[#202A35]">
                  Report Paper Issue
                </h3>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#778391] hover:bg-black/5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {reportNotice && (
                <div className="rounded-xl bg-[#EAF5FF] text-[#236CA9] p-3 text-[12px] font-semibold">
                  {reportNotice}
                </div>
              )}

              <div>
                <label className="block text-[11.5px] font-bold text-[#5E6D7E] mb-1">
                  Reason
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as PyqReport['reason'])}
                  className="w-full h-10 rounded-xl bg-[#F5F7FA] border border-black/[0.08] px-3 text-[13px] text-[#202A35]"
                >
                  <option value="wrong_subject">Wrong Subject / Code</option>
                  <option value="unreadable_scan">Unreadable / Blurry Scan</option>
                  <option value="wrong_exam_year">Wrong Exam Year or Type</option>
                  <option value="duplicate">Duplicate Paper</option>
                  <option value="other">Other Issue</option>
                </select>
              </div>

              <div>
                <label className="block text-[11.5px] font-bold text-[#5E6D7E] mb-1">
                  Details
                </label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe what needs correction..."
                  className="w-full rounded-xl bg-[#F5F7FA] border border-black/[0.08] p-3 text-[13px] text-[#202A35] outline-none focus:border-[#4A9DE3]"
                />
              </div>

              <button
                type="button"
                disabled={reportBusy}
                onClick={async () => {
                  setReportBusy(true);
                  setReportNotice(null);
                  try {
                    await submitPyqReport({
                      paperId: selectedPaper.id,
                      paperTitle: selectedPaper.paperTitle,
                      reporterRegNo: profile.regNo,
                      reason: reportReason,
                      details: reportDetails || 'Reported via PYQ Viewer',
                    });
                    setReportDetails('');
                    setReportNotice('Thank you! Your report has been sent to KLEF Admins.');
                  } catch (err) {
                    setReportNotice(
                      err instanceof Error ? err.message : 'Unable to submit report.',
                    );
                  } finally {
                    setReportBusy(false);
                  }
                }}
                className="w-full h-11 rounded-full bg-[#236CA9] text-white font-display font-bold text-[13.5px]"
              >
                {reportBusy ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- VIEW 6: SEARCH & QUESTION BANK ---
  if (screen === 'pyq-search') {
    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="Search & Question Bank"
          subtitle="Search published KLEF PYQ papers and verified exam questions"
          onBack={onBack}
        />

        <div className="px-4 lg:px-0 space-y-4">
          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-[#236CA9] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search by keyword, topic, subject name, or code (e.g. 26CS...)"
                  className="w-full h-11 rounded-2xl bg-[#F5F7FA] border border-black/[0.06] pl-10 pr-4 text-[13.5px] text-[#202A35] outline-none focus:border-[#4A9DE3] focus:bg-white"
                />
              </div>

              <div className="inline-flex rounded-full bg-[#EAF5FF] p-1">
                <button
                  type="button"
                  onClick={() => setSearchMode('papers')}
                  className={`h-9 px-4 rounded-full text-[12px] font-bold transition-colors ${
                    searchMode === 'papers' ? 'bg-[#236CA9] text-white' : 'text-[#236CA9]'
                  }`}
                >
                  Papers ({filteredPapers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSearchMode('questions')}
                  className={`h-9 px-4 rounded-full text-[12px] font-bold transition-colors ${
                    searchMode === 'questions' ? 'bg-[#236CA9] text-white' : 'text-[#236CA9]'
                  }`}
                >
                  Question Bank ({filteredQuestions.length})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="h-9 rounded-xl bg-[#F5F7FA] px-3 text-[12px] font-semibold text-[#202A35]"
              >
                {branchesAvailable.map((b) => (
                  <option key={b} value={b}>
                    {b === 'All' ? 'All Branches' : b}
                  </option>
                ))}
              </select>
              <select
                value={semesterFilter}
                onChange={(e) => setSemesterFilter(e.target.value)}
                className="h-9 rounded-xl bg-[#F5F7FA] px-3 text-[12px] font-semibold text-[#202A35]"
              >
                {semestersAvailable.map((s) => (
                  <option key={s} value={s}>
                    {s === 'All' ? 'All Semesters' : s}
                  </option>
                ))}
              </select>
              <select
                value={examTypeFilter}
                onChange={(e) => setExamTypeFilter(e.target.value)}
                className="h-9 rounded-xl bg-[#F5F7FA] px-3 text-[12px] font-semibold text-[#202A35]"
              >
                <option value="All">All Exam Types</option>
                {EXAM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                value={examYearFilter}
                onChange={(e) => setExamYearFilter(e.target.value)}
                className="h-9 rounded-xl bg-[#F5F7FA] px-3 text-[12px] font-semibold text-[#202A35]"
              >
                {examYearsAvailable.map((y) => (
                  <option key={y} value={y}>
                    {y === 'All' ? 'All Exam Years' : y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {searchMode === 'papers' ? (
            filteredPapers.length === 0 ? (
              <DataUnavailableCard
                title="No Published Papers Match"
                message="No verified PYQ papers match your filters yet. Papers appear here once uploaded, reviewed, and published by KLEF Study Hub Admins."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredPapers.map(renderPaperCard)}
              </div>
            )
          ) : filteredQuestions.length === 0 ? (
            <DataUnavailableCard
              title="No Verified Questions Found"
              message="No verified questions match your query yet. Admins can verify and publish extracted OCR questions from the Admin Console."
            />
          ) : (
            <div className="space-y-2.5">
              {filteredQuestions.map((qItem) => (
                <div
                  key={qItem.id}
                  className="bg-white rounded-2xl p-4 border border-[#236CA9]/12 shadow-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-[#EAF5FF] text-[#236CA9] text-[11px] font-bold tabular-nums">
                        {qItem.subjectCode || qItem.subjectName || 'KLEF'}
                      </span>
                      {qItem.section && (
                        <span className="px-2 py-0.5 rounded-md bg-[#236CA9] text-white text-[10.5px] font-bold">
                          {qItem.section}
                        </span>
                      )}
                      <span className="font-display text-[12px] font-extrabold text-[#202A35]">
                        Q{qItem.questionNumber || '—'}
                      </span>
                      {qItem.examYear && (
                        <span className="text-[11px] text-[#778391] font-semibold">
                          · {qItem.examType} {qItem.examYear}
                        </span>
                      )}
                    </div>
                    {qItem.marks !== null && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold tabular-nums">
                        {qItem.marks} Marks
                      </span>
                    )}
                  </div>
                  <p className="text-[13.5px] text-[#202A35] leading-relaxed whitespace-pre-wrap">
                    {qItem.questionText}
                  </p>
                  {qItem.options.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                      {qItem.options.map((opt, idx) => (
                        <div
                          key={`${qItem.id}-opt-${idx}`}
                          className="rounded-xl bg-[#F5F7FA] px-3 py-1.5 text-[12px] text-[#202A35]"
                        >
                          {opt}
                        </div>
                      ))}
                    </div>
                  )}
                  {qItem.paperTitle && (
                    <p className="text-[11px] text-[#778391] font-medium">
                      Source Paper: {qItem.paperTitle}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- VIEW 2: PYQ CATEGORIES HIERARCHY ---
  if (screen === 'pyq-categories') {
    const catPapers = papers.filter((p) => {
      if (catYear !== 'All' && p.academicYear !== catYear) return false;
      if (catProgram !== 'All' && p.program !== catProgram) return false;
      if (catBranch !== 'All' && p.branch !== catBranch && !p.applicableBranches.includes(catBranch)) return false;
      if (catSem !== 'All' && p.semester !== catSem) return false;
      return true;
    });

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="PYQ Categories"
          subtitle="KLEF → Academic Year → Program → Branch → Semester → Subject → Exam"
          onBack={onBack}
        />

        <div className="px-4 lg:px-0 space-y-4">
          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div>
              <p className="text-[11px] font-bold text-[#236CA9] mb-1">1. Academic Year</p>
              <select
                value={catYear}
                onChange={(e) => setCatYear(e.target.value)}
                className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3 text-[12.5px] font-semibold"
              >
                {academicYearsAvailable.map((y) => (
                  <option key={y} value={y}>
                    {y === 'All' ? 'All Academic Years' : y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <p className="text-[11px] font-bold text-[#236CA9] mb-1">2. Program</p>
              <select
                value={catProgram}
                onChange={(e) => setCatProgram(e.target.value)}
                className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3 text-[12.5px] font-semibold"
              >
                {programsAvailable.map((pr) => (
                  <option key={pr} value={pr}>
                    {pr === 'All' ? 'All Programs' : pr}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <p className="text-[11px] font-bold text-[#236CA9] mb-1">3. Branch</p>
              <select
                value={catBranch}
                onChange={(e) => setCatBranch(e.target.value)}
                className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3 text-[12.5px] font-semibold"
              >
                {branchesAvailable.map((b) => (
                  <option key={b} value={b}>
                    {b === 'All' ? 'All Branches' : b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <p className="text-[11px] font-bold text-[#236CA9] mb-1">4. Semester</p>
              <select
                value={catSem}
                onChange={(e) => setCatSem(e.target.value)}
                className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3 text-[12.5px] font-semibold"
              >
                {semestersAvailable.map((s) => (
                  <option key={s} value={s}>
                    {s === 'All' ? 'All Semesters' : s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {catPapers.length === 0 ? (
            <DataUnavailableCard
              title="No Papers in Selected Category"
              message="Try clearing filters or wait for an admin to publish papers for this Academic Year / Branch / Semester."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {catPapers.map(renderPaperCard)}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- VIEW 3: SUBJECT-WISE PYQ LIST ---
  if (screen === 'pyq-subject') {
    const visible =
      selectedSubjectKey === 'All'
        ? papers
        : subjectGroups.find((g) => g.key === selectedSubjectKey)?.papers ?? [];

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="Subject-wise PYQs"
          subtitle={`${subjectGroups.length} subjects with published question papers`}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedSubjectKey('All')}
              className={`h-9 px-4 rounded-full text-[12px] font-bold shrink-0 ${
                selectedSubjectKey === 'All'
                  ? 'bg-[#236CA9] text-white'
                  : 'bg-white text-[#202A35] border border-black/[0.06]'
              }`}
            >
              All ({papers.length})
            </button>
            {subjectGroups.map((g) => (
              <button
                key={g.key}
                type="button"
                onClick={() => setSelectedSubjectKey(g.key)}
                className={`h-9 px-3.5 rounded-full text-[12px] font-bold shrink-0 ${
                  selectedSubjectKey === g.key
                    ? 'bg-[#236CA9] text-white'
                    : 'bg-white text-[#202A35] border border-black/[0.06]'
                }`}
              >
                {g.code !== 'N/A' ? `${g.code} (${g.count})` : `${g.name} (${g.count})`}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <DataUnavailableCard
              title="No Subject PYQs Published"
              message="Published papers grouped by subject code and name will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {visible.map(renderPaperCard)}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- VIEW 4: EXAM-WISE PYQ LIST ---
  if (screen === 'pyq-exam') {
    const examList =
      examTypeFilter === 'All'
        ? papers
        : papers.filter((p) => p.examType === examTypeFilter);

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="Exam-wise PYQs"
          subtitle="Mid-Semester, End-Semester, Supplementary & Special Examinations"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['All', ...EXAM_TYPES] as const).map((et) => (
              <button
                key={et}
                type="button"
                onClick={() => setExamTypeFilter(et)}
                className={`h-9 px-4 rounded-full text-[12px] font-bold transition-colors ${
                  examTypeFilter === et
                    ? 'bg-[#236CA9] text-white'
                    : 'bg-white text-[#202A35] border border-black/[0.06]'
                }`}
              >
                {et}
              </button>
            ))}
          </div>

          {examList.length === 0 ? (
            <DataUnavailableCard
              title={`No ${examTypeFilter === 'All' ? '' : examTypeFilter} Papers Published`}
              message="Admins can tag exam types during upload and OCR review."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {examList.map(renderPaperCard)}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- VIEW 7: SAVED / BOOKMARKS ---
  if (screen === 'pyq-bookmarks') {
    const savedPapers = bookmarks
      .map((b) => papers.find((p) => p.id === b.paperId))
      .filter((p): p is PyqPaper => Boolean(p));

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="Saved PYQs"
          subtitle={`${bookmarks.length} bookmarked question paper${bookmarks.length === 1 ? '' : 's'}`}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-3">
          {savedPapers.length === 0 ? (
            <DataUnavailableCard
              title="No Bookmarked Papers Yet"
              message="Tap the bookmark icon on any Study Hub paper to save it for quick exam revision."
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('study-hub')}
                  className="px-4 py-2 rounded-full bg-[#236CA9] text-white text-[12.5px] font-bold"
                >
                  Browse Study Hub
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedPapers.map(renderPaperCard)}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- VIEW 8: NOTES & STUDY MATERIALS ---
  if (screen === 'study-materials') {
    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="Notes & Study Materials"
          subtitle="Unit-wise notes, formula sheets, important questions, and model papers"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          {activeMaterial && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-display text-[14px] font-bold text-[#236CA9]">
                  Previewing: {activeMaterial.title}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveMaterial(null)}
                  className="text-[12px] font-bold text-[#778391] hover:text-[#202A35]"
                >
                  Close Viewer
                </button>
              </div>
              <PdfPyqViewer
                fileUrl={activeMaterial.fileUrl}
                fileName={activeMaterial.fileName}
                fileType={activeMaterial.fileType}
                title={activeMaterial.title}
              />
            </div>
          )}

          {materials.length === 0 ? (
            <DataUnavailableCard
              title="No Study Materials Published Yet"
              message="Unit-wise notes, model papers, and formula sheets uploaded by KLEF Study Hub Admins will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {materials.map((mat) => (
                <div
                  key={mat.id}
                  className="bg-white rounded-2xl p-4 border border-[#236CA9]/12 shadow-xs flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#EAF5FF] text-[#236CA9] text-[11px] font-bold">
                        {mat.materialType}
                      </span>
                      {mat.unitLabel && (
                        <span className="text-[11px] font-bold text-[#778391]">
                          {mat.unitLabel}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-[14.5px] font-bold text-[#202A35] leading-snug">
                      {mat.title}
                    </h3>
                    <p className="text-[12px] text-[#5E6D7E] mt-0.5">
                      {[mat.subjectCode, mat.subjectName, mat.branch, mat.semester]
                        .filter(Boolean)
                        .join(' · ') || 'KLEF Material'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-black/[0.05]">
                    <button
                      type="button"
                      onClick={() => setActiveMaterial(mat)}
                      className="flex-1 h-9 rounded-xl bg-[#236CA9] text-white text-[12px] font-bold"
                    >
                      Open Viewer
                    </button>
                    {mat.fileUrl && (
                      <a
                        href={mat.fileUrl}
                        download={mat.fileName}
                        target="_blank"
                        rel="noreferrer"
                        className="h-9 px-3 rounded-xl bg-[#EAF5FF] text-[#236CA9] flex items-center justify-center"
                        aria-label="Download material"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- VIEW 1: STUDY HUB HOME ---
  return (
    <div className="flex-1 bg-[#F5F7FA] pb-8">
      <PageHeader
        variant="wave-brand"
        brandIcon={<BookMarked className="w-6 h-6 text-[#236CA9] shrink-0" />}
        title="KLEF Study Hub"
        subtitle="Previous Year Question Papers, Question Bank & Unit Notes"
        onBack={onBack}
        rightSlot={
          isAdmin ? (
            <button
              type="button"
              onClick={() => onNavigate('admin-dashboard')}
              className="h-9 px-3 rounded-full bg-[#236CA9] text-white text-[11.5px] font-bold inline-flex items-center gap-1"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          ) : undefined
        }
      />

      <div className="px-4 lg:px-0 space-y-5">
        {loadError && (
          <div className="rounded-2xl bg-[#FEF2F2] border border-[#DC3545]/20 p-3.5 flex items-start gap-2.5 text-[12.5px] text-[#DC3545]">
            <AlertCircle className="w-4.5 h-4.5 shrink-0 mt-0.5" />
            <span>{loadError}</span>
          </div>
        )}

        {/* Search Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-[#236CA9] to-[#4A9DE3] p-5 text-white shadow-[0_10px_28px_rgba(35,108,169,0.22)] space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                Koneru Lakshmaiah Education Foundation
              </p>
              <h2 className="font-display text-[20px] sm:text-[22px] font-extrabold mt-0.5">
                Search KLEF PYQs &amp; Question Bank
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/20 text-[11.5px] font-bold tabular-nums shrink-0">
              {papers.length} Published Papers
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4.5 h-4.5 text-[#236CA9] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onNavigate('pyq-search');
                }}
                placeholder="Search Subject Name, Subject Code, or Question Keyword..."
                className="w-full h-11 rounded-2xl bg-white text-[#202A35] pl-10 pr-4 text-[13.5px] font-medium outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pyq-search')}
              className="h-11 px-5 rounded-2xl bg-[#202A35] hover:bg-[#111827] text-white font-display font-bold text-[13px] shrink-0"
            >
              Search Now
            </button>
          </div>
        </div>

        {/* 6 Quick Study Hub Navigation Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { id: 'pyq-categories' as ScreenName, label: 'Categories', sub: 'Year / Branch / Sem', icon: FolderTree },
            { id: 'pyq-subject' as ScreenName, label: 'By Subject', sub: `${subjectGroups.length} subjects`, icon: BookOpen },
            { id: 'pyq-exam' as ScreenName, label: 'By Exam Type', sub: 'Mid / End / Supp', icon: Layers },
            { id: 'pyq-search' as ScreenName, label: 'Question Bank', sub: `${questions.length} questions`, icon: FileSearch },
            { id: 'study-materials' as ScreenName, label: 'Unit Notes', sub: `${materials.length} files`, icon: FileText },
            { id: 'pyq-bookmarks' as ScreenName, label: 'Saved PYQs', sub: `${bookmarks.length} bookmarked`, icon: Bookmark },
          ].map(({ id, label, sub, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className="bg-white rounded-2xl p-3.5 border border-[#236CA9]/10 shadow-xs hover:border-[#4A9DE3] text-left transition-all flex flex-col gap-2"
            >
              <span className="w-9 h-9 rounded-xl bg-[#EAF5FF] text-[#236CA9] flex items-center justify-center">
                <Icon className="w-4.5 h-4.5" />
              </span>
              <div>
                <p className="font-display text-[13.5px] font-bold text-[#202A35]">{label}</p>
                <p className="text-[11px] text-[#778391] truncate">{sub}</p>
              </div>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-[#236CA9]/10">
            <p className="text-[13px] font-semibold text-[#236CA9]">
              Loading KLEF Study Hub resources...
            </p>
          </div>
        ) : papers.length === 0 ? (
          <DataUnavailableCard
            title="No Question Papers Published Yet"
            message="KLEF Study Hub only displays genuine uploaded and admin-verified question papers. Sign in as an Admin to upload PDFs/images or run OCR extraction."
            action={
              <button
                type="button"
                onClick={() => onNavigate('admin-dashboard')}
                className="px-4 py-2 rounded-full bg-[#236CA9] text-white text-[12.5px] font-bold"
              >
                Open Admin Console
              </button>
            }
          />
        ) : (
          <>
            {/* Recommended Papers */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4.5 h-4.5 text-[#236CA9]" />
                  <h2 className="font-display text-[16px] font-extrabold text-[#202A35]">
                    Recommended for {profile.branch} ({profile.program})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('pyq-categories')}
                  className="text-[12px] font-bold text-[#236CA9]"
                >
                  Browse All →
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {recommendedPapers.map(renderPaperCard)}
              </div>
            </section>

            {/* Popular Subjects */}
            {subjectGroups.length > 0 && (
              <section className="space-y-2.5">
                <h2 className="font-display text-[16px] font-extrabold text-[#202A35]">
                  Popular Subjects
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {subjectGroups.slice(0, 8).map((grp) => (
                    <button
                      key={grp.key}
                      type="button"
                      onClick={() => {
                        setSelectedSubjectKey(grp.key);
                        onNavigate('pyq-subject');
                      }}
                      className="bg-white rounded-2xl p-3 border border-[#236CA9]/10 hover:border-[#4A9DE3] text-left"
                    >
                      <p className="text-[11px] font-bold text-[#236CA9] tabular-nums">
                        {grp.code}
                      </p>
                      <p className="font-display text-[13px] font-bold text-[#202A35] truncate mt-0.5">
                        {grp.name}
                      </p>
                      <p className="text-[11px] text-[#778391] mt-1 tabular-nums">
                        {grp.count} paper{grp.count === 1 ? '' : 's'}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
