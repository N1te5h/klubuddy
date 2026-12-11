import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type DragEvent } from 'react';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  Archive,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  FileUp,
  FolderArchive,
  History,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { DataUnavailableCard } from '../components/DataUnavailableCard';
import { PageHeader } from '../components/PageHeader';
import { auth } from '../lib/firebase';
import type { KluDatabase } from '../services/kluDatabase';
import {
  computeFileSha256,
  createCampusDatasetBatch,
  createPyqPaperRecord,
  createStudyMaterial,
  createUploadJob,
  deletePyqPaperWithQuestions,
  deleteStudyMaterial,
  fetchAdminAuditLogs,
  fetchAdminDashboardCounts,
  fetchAdminPyqPapers,
  fetchAdminReports,
  fetchAdminUploadJobs,
  fetchQuestionsForPaper,
  fetchStudyMaterials,
  findDuplicatePaperByHash,
  recordAuditLog,
  rollbackImportJobRecords,
  runServerOcrExtraction,
  savePaperQuestions,
  SUPER_ADMIN_EMAIL,
  syncPaperQuestionsPublication,
  updatePyqPaperRecord,
  updatePyqReportStatus,
  updateUploadJob,
  uploadStudyFileToStorage,
} from '../services/pyqService';
import type {
  AuditLogEntry,
  CampusDatasetRecord,
  ExamType,
  PyqPaper,
  PyqQuestion,
  PyqReport,
  ScreenName,
  StudyMaterial,
  UploadJob,
} from '../types/klu';

interface AdminDashboardScreensProps {
  kluDb: KluDatabase;
  screen:
    | 'admin-dashboard'
    | 'admin-upload'
    | 'admin-ocr-review'
    | 'admin-question-review'
    | 'admin-pyq-manage'
    | 'admin-subjects'
    | 'admin-data-import';
  isAdmin: boolean;
  onGoogleLogin: () => Promise<void>;
  onNavigate: (screen: ScreenName) => void;
  onBack: () => void;
}

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const EXAM_TYPE_OPTIONS: ExamType[] = [
  '',
  'Mid-Semester',
  'End-Semester',
  'Supplementary',
  'Special Examination',
  'Other',
];

interface QueuedUploadItem {
  id: string;
  file: File;
  fileType: 'pdf' | 'image';
  hash: string;
  duplicatePaper: PyqPaper | null;
  status: 'ready' | 'uploading' | 'ocr' | 'done' | 'error';
  progress: number;
  message?: string;
}

export function AdminDashboardScreens({
  kluDb,
  screen,
  isAdmin,
  onGoogleLogin,
  onNavigate,
  onBack,
}: AdminDashboardScreensProps) {
  const [counts, setCounts] = useState({
    registeredUsers: 0,
    pyqPapers: 0,
    pyqQuestions: 0,
    studyMaterials: 0,
    pendingPapers: 0,
    openReports: 0,
  });
  const [papers, setPapers] = useState<PyqPaper[]>([]);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [reports, setReports] = useState<PyqReport[]>([]);
  const [jobs, setJobs] = useState<UploadJob[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  // Upload queue
  const [uploadQueue, setUploadQueue] = useState<QueuedUploadItem[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [batchDefaults, setBatchDefaults] = useState({
    academicYear: '2026-2027',
    program: 'B.Tech',
    branch: '',
    semester: '',
  });

  // OCR & Metadata Review selection
  const [reviewPaperId, setReviewPaperId] = useState<string>('');
  const [metaDraft, setMetaDraft] = useState<Partial<PyqPaper>>({});
  const [applicableBranchesText, setApplicableBranchesText] = useState('');
  const [reprocessFile, setReprocessFile] = useState<File | null>(null);

  // Question Review state
  const [questionPaperId, setQuestionPaperId] = useState<string>('');
  const [questionDrafts, setQuestionDrafts] = useState<PyqQuestion[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);

  // Manage Papers filter
  const [manageQuery, setManageQuery] = useState('');
  const [manageStatusFilter, setManageStatusFilter] = useState<string>('All');

  // Study Materials Upload state
  const [matTitle, setMatTitle] = useState('');
  const [matUnit, setMatUnit] = useState('');
  const [matCode, setMatCode] = useState('');
  const [matSubject, setMatSubject] = useState('');
  const [matBranch, setMatBranch] = useState('');
  const [matSem, setMatSem] = useState('');
  const [matType, setMatType] = useState<StudyMaterial['materialType']>('Notes');
  const [matFile, setMatFile] = useState<File | null>(null);
  const [matBusy, setMatBusy] = useState(false);

  // Data Import Center state
  const [importDatasetType, setImportDatasetType] =
    useState<CampusDatasetRecord['datasetType']>('exams');
  const [importFileName, setImportFileName] = useState('');
  const [importHeaders, setImportHeaders] = useState<string[]>([]);
  const [importRows, setImportRows] = useState<Record<string, string>[]>([]);
  const [colMap, setColMap] = useState<Record<string, string>>({
    title: '',
    regNo: '',
    code: '',
    branch: '',
    program: '',
    semester: '',
    category: '',
    dateLabel: '',
    roomOrVenue: '',
    amountLabel: '',
    statusLabel: '',
    details: '',
  });
  const [importBusy, setImportBusy] = useState(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setBannerError(null);
    try {
      const [c, pList, mList, rList, jList, aList] = await Promise.all([
        fetchAdminDashboardCounts(),
        fetchAdminPyqPapers(250),
        fetchStudyMaterials(true, 150),
        fetchAdminReports(),
        fetchAdminUploadJobs(),
        fetchAdminAuditLogs(),
      ]);
      setCounts(c);
      setPapers(pList);
      setMaterials(mList);
      setReports(rList);
      setJobs(jList);
      setAuditLogs(aList);
      if (!reviewPaperId && pList.length > 0) {
        const firstPending =
          pList.find((p) => p.workflowStatus !== 'published') ?? pList[0];
        setReviewPaperId(firstPending.id);
      }
      if (!questionPaperId && pList.length > 0) {
        setQuestionPaperId(pList[0].id);
      }
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'Unable to fetch Admin Console records.',
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin, reviewPaperId, questionPaperId]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  // Sync metaDraft when reviewPaperId changes
  const activeReviewPaper = useMemo(
    () => papers.find((p) => p.id === reviewPaperId) ?? null,
    [papers, reviewPaperId],
  );

  useEffect(() => {
    if (!activeReviewPaper) return;
    setMetaDraft({ ...activeReviewPaper });
    setApplicableBranchesText(activeReviewPaper.applicableBranches.join(', '));
  }, [activeReviewPaper]);

  // Sync questions when questionPaperId changes
  const activeQuestionPaper = useMemo(
    () => papers.find((p) => p.id === questionPaperId) ?? null,
    [papers, questionPaperId],
  );

  useEffect(() => {
    if (!isAdmin || !questionPaperId) return;
    let active = true;
    setQuestionsLoading(true);
    fetchQuestionsForPaper(questionPaperId, true)
      .then((qs) => {
        if (active) setQuestionDrafts(qs);
      })
      .finally(() => {
        if (active) setQuestionsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, questionPaperId]);

  // STRICT ADMIN PROTECTION SCREEN
  if (!isAdmin) {
    const signedEmail = auth.currentUser?.email;
    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="Admin Console Access"
          subtitle="Verified KLEF Administrator authentication required"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 max-w-[540px] mx-auto mt-4">
          <div className="bg-white rounded-3xl p-6 border border-[#236CA9]/15 shadow-sm text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EAF5FF] text-[#236CA9] flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div>
              <h2 className="font-display text-[19px] font-extrabold text-[#202A35]">
                Protected Admin Route
              </h2>
              <p className="text-[13px] text-[#5E6D7E] mt-1.5 leading-relaxed">
                Only verified KLEF Administrators can upload question papers, edit OCR extractions, approve/publish Study Hub documents, or import CSV/XLSX campus records.
              </p>
            </div>

            {signedEmail ? (
              <div className="rounded-2xl bg-[#FEF3C7] border border-[#E9A23B]/30 p-3 text-[12px] text-[#92400E]">
                Currently signed in as <strong>{signedEmail}</strong>, which is not listed in <code>/admins</code> or equal to the Super Admin account (<code>{SUPER_ADMIN_EMAIL}</code>).
              </div>
            ) : (
              <div className="rounded-2xl bg-[#F5F7FA] p-3 text-[12px] text-[#5E6D7E]">
                Sign in with your verified Google Admin account to continue.
              </div>
            )}

            <button
              type="button"
              onClick={() => void onGoogleLogin()}
              className="w-full h-11 rounded-full bg-[#236CA9] hover:bg-[#1B5587] text-white font-display font-bold text-[13.5px] flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4.5 h-4.5" />
              <span>Sign In with Google Admin Account</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Enqueue files (Single PDF, Multi PDF, JPG/PNG, or Bulk ZIP)
  const enqueueFiles = async (fileList: FileList | File[]) => {
    setBannerError(null);
    const items: QueuedUploadItem[] = [];
    const rawFiles = Array.from(fileList);

    const pushSingleFile = async (f: File) => {
      const lower = f.name.toLowerCase();
      const isPdf = f.type === 'application/pdf' || lower.endsWith('.pdf');
      const isImage =
        f.type === 'image/jpeg' ||
        f.type === 'image/png' ||
        lower.endsWith('.jpg') ||
        lower.endsWith('.jpeg') ||
        lower.endsWith('.png');
      if (!isPdf && !isImage) return;

      if (f.size > MAX_FILE_BYTES) {
        items.push({
          id: `${f.name}-${Date.now()}-${Math.random()}`,
          file: f,
          fileType: isPdf ? 'pdf' : 'image',
          hash: '',
          duplicatePaper: null,
          status: 'error',
          progress: 0,
          message: `Exceeds 20 MB limit (${(f.size / (1024 * 1024)).toFixed(1)} MB).`,
        });
        return;
      }

      const hash = await computeFileSha256(f);
      const duplicatePaper = await findDuplicatePaperByHash(hash);
      items.push({
        id: `${f.name}-${Date.now()}-${Math.random()}`,
        file: f,
        fileType: isPdf ? 'pdf' : 'image',
        hash,
        duplicatePaper,
        status: 'ready',
        progress: 0,
      });
    };

    for (const file of rawFiles) {
      if (file.name.toLowerCase().endsWith('.zip')) {
        try {
          const zip = await JSZip.loadAsync(file);
          for (const [entryName, entry] of Object.entries(zip.files)) {
            if (entry.dir) continue;
            const low = entryName.toLowerCase();
            if (!low.endsWith('.pdf') && !low.endsWith('.png') && !low.endsWith('.jpg') && !low.endsWith('.jpeg')) {
              continue;
            }
            const blob = await entry.async('blob');
            const mime = low.endsWith('.pdf')
              ? 'application/pdf'
              : low.endsWith('.png')
              ? 'image/png'
              : 'image/jpeg';
            const cleanName = entryName.split('/').pop() || entryName;
            await pushSingleFile(new File([blob], cleanName, { type: mime }));
          }
        } catch (err) {
          setBannerError(
            `ZIP extraction failed for ${file.name}: ${err instanceof Error ? err.message : 'Invalid archive'}`,
          );
        }
      } else {
        await pushSingleFile(file);
      }
    }

    setUploadQueue((prev) => [...prev, ...items]);
  };

  const handleProcessUploadQueue = async () => {
    const readyItems = uploadQueue.filter((q) => q.status === 'ready');
    if (readyItems.length === 0) return;

    setUploadBusy(true);
    setBannerError(null);
    setBannerSuccess(null);

    const jobId = await createUploadJob({
      jobType: readyItems.length > 1 ? 'pyq_batch' : 'pyq_single',
      datasetType: 'pyq',
      fileName: readyItems.map((i) => i.file.name).join(', ').slice(0, 180),
      totalItems: readyItems.length,
      processedItems: 0,
      errorCount: 0,
      status: 'processing',
      summary: 'Uploading files and running server-side Gemini OCR...',
    });

    let processed = 0;
    let errors = 0;
    let lastCreatedPaperId = '';

    for (const item of readyItems) {
      try {
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'uploading', progress: 10 } : q,
          ),
        );

        let fileUrl = '';
        let storagePath = '';
        try {
          const uploaded = await uploadStudyFileToStorage('pyqs', item.file, (pct) => {
            setUploadQueue((prev) =>
              prev.map((q) => (q.id === item.id ? { ...q, progress: pct } : q)),
            );
          });
          fileUrl = uploaded.fileUrl;
          storagePath = uploaded.storagePath;
        } catch (storageErr) {
          const msg = storageErr instanceof Error ? storageErr.message : String(storageErr);
          throw new Error(
            `Firebase Storage upload failed (${msg}). Deploy storage.rules to your Firebase bucket before uploading binary files.`,
          );
        }

        setUploadQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'ocr', progress: 100 } : q,
          ),
        );

        let extraction = null;
        let ocrErrorMsg = '';
        try {
          extraction = await runServerOcrExtraction(item.file);
        } catch (err) {
          ocrErrorMsg = err instanceof Error ? err.message : 'OCR failed';
        }

        const baseTitle =
          extraction?.paperTitle?.trim() ||
          item.file.name.replace(/\.[^/.]+$/, '');

        const paperId = await createPyqPaperRecord({
          universityName: 'KLEF',
          academicYear: extraction?.academicYear || batchDefaults.academicYear,
          program: extraction?.program || batchDefaults.program,
          branch: extraction?.branch || batchDefaults.branch,
          applicableBranches: extraction?.branch ? [extraction.branch] : [],
          semester: extraction?.semester || batchDefaults.semester,
          subjectName: extraction?.subjectName || '',
          subjectCode: extraction?.subjectCode || '',
          examType: extraction?.examType || '',
          examYear: extraction?.examYear || '',
          examDate: extraction?.examDate || '',
          maximumMarks: extraction?.maximumMarks ?? null,
          duration: extraction?.duration || '',
          paperTitle: baseTitle,
          fileUrl,
          storagePath,
          fileName: item.file.name,
          fileType: item.fileType,
          fileSizeBytes: item.file.size,
          fileHash: item.hash,
          extractedText: extraction?.extractedText || '',
          ocrConfidence: extraction?.overallConfidence ?? null,
          uncertainSpans: extraction?.uncertainSpans || [],
          ocrStatus: extraction ? 'completed' : 'failed',
          workflowStatus: extraction ? 'metadata_review' : 'uploaded',
          approvalStatus: 'pending',
          publicationStatus: 'draft',
          uploadedByUid: auth.currentUser?.uid || '',
          uploadedByEmail: auth.currentUser?.email || '',
        });

        lastCreatedPaperId = paperId;

        if (extraction && extraction.questions.length > 0) {
          const dummyPaper: PyqPaper = {
            id: paperId,
            universityName: 'KLEF',
            academicYear: extraction.academicYear || batchDefaults.academicYear,
            program: extraction.program || batchDefaults.program,
            branch: extraction.branch || batchDefaults.branch,
            applicableBranches: [],
            semester: extraction.semester || batchDefaults.semester,
            subjectName: extraction.subjectName,
            subjectCode: extraction.subjectCode,
            examType: extraction.examType,
            examYear: extraction.examYear,
            examDate: extraction.examDate,
            maximumMarks: extraction.maximumMarks,
            duration: extraction.duration,
            paperTitle: baseTitle,
            fileUrl,
            storagePath,
            fileName: item.file.name,
            fileType: item.fileType,
            fileSizeBytes: item.file.size,
            fileHash: item.hash,
            extractedText: extraction.extractedText,
            ocrConfidence: extraction.overallConfidence,
            uncertainSpans: extraction.uncertainSpans,
            ocrStatus: 'completed',
            workflowStatus: 'metadata_review',
            approvalStatus: 'pending',
            publicationStatus: 'draft',
            uploadedByUid: auth.currentUser?.uid || '',
            uploadedByEmail: auth.currentUser?.email || '',
          };

          await savePaperQuestions(
            dummyPaper,
            extraction.questions.map((q, idx) => ({
              paperId,
              paperTitle: baseTitle,
              universityName: 'KLEF',
              subjectName: extraction.subjectName,
              subjectCode: extraction.subjectCode,
              program: extraction.program || batchDefaults.program,
              branch: extraction.branch || batchDefaults.branch,
              semester: extraction.semester || batchDefaults.semester,
              academicYear: extraction.academicYear || batchDefaults.academicYear,
              examType: extraction.examType,
              examYear: extraction.examYear,
              section: q.section,
              questionNumber: q.questionNumber,
              questionText: q.questionText,
              options: q.options,
              marks: q.marks,
              equationsOrDiagramNotes: q.equationsOrDiagramNotes,
              isUncertain: q.isUncertain,
              ocrConfidence: q.confidence,
              verificationStatus: 'pending',
              publicationStatus: 'draft',
              sortOrder: idx,
            })),
          );
        }

        await recordAuditLog({
          action: 'UPLOAD_PYQ',
          targetType: 'pyqPaper',
          targetId: paperId,
          details: `Uploaded ${item.file.name}${ocrErrorMsg ? ` (OCR warning: ${ocrErrorMsg})` : ''}`,
        });

        processed += 1;
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? {
                  ...q,
                  status: 'done',
                  progress: 100,
                  message: ocrErrorMsg
                    ? `Saved, OCR failed: ${ocrErrorMsg}`
                    : `OCR complete (${extraction?.questions.length ?? 0} questions extracted)`,
                }
              : q,
          ),
        );
      } catch (err) {
        errors += 1;
        const msg = err instanceof Error ? err.message : 'Upload failed';
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'error', message: msg } : q,
          ),
        );
      }
    }

    await updateUploadJob(jobId, {
      processedItems: processed,
      errorCount: errors,
      status: errors === readyItems.length ? 'failed' : 'completed',
      summary: `Processed ${processed}/${readyItems.length} files (${errors} errors).`,
    });

    await loadAdminData();
    setUploadBusy(false);

    if (lastCreatedPaperId) {
      setReviewPaperId(lastCreatedPaperId);
      setBannerSuccess(
        `Processed ${processed} file(s). Open OCR Review to verify extracted fields before publishing.`,
      );
    }
  };

  // Top Admin Sub-Navigation Strip
  const renderAdminTabs = () => (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 mb-4">
      {(
        [
          { id: 'admin-dashboard', label: 'Overview' },
          { id: 'admin-upload', label: 'Upload PYQs' },
          { id: 'admin-ocr-review', label: 'OCR Review' },
          { id: 'admin-question-review', label: 'Question Review' },
          { id: 'admin-pyq-manage', label: 'Manage PYQs' },
          { id: 'admin-subjects', label: 'Materials & Subjects' },
          { id: 'admin-data-import', label: 'CSV/XLSX Import' },
        ] as const
      ).map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onNavigate(t.id)}
          className={`h-9 px-3.5 rounded-full text-[12px] font-bold whitespace-nowrap transition-colors ${
            screen === t.id
              ? 'bg-[#236CA9] text-white shadow-xs'
              : 'bg-white text-[#5E6D7E] border border-[#236CA9]/12 hover:border-[#4A9DE3]'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );

  // --- ADMIN UPLOAD SCREEN ---
  if (screen === 'admin-upload') {
    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="Upload PYQ Papers"
          subtitle="Single PDF, Multiple PDFs, JPG/PNG images, Drag & Drop, or Bulk ZIP"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          {renderAdminTabs()}

          {bannerError && (
            <div className="rounded-2xl bg-[#FEF2F2] border border-[#DC3545]/25 p-3.5 text-[12.5px] text-[#DC3545] font-medium">
              {bannerError}
            </div>
          )}
          {bannerSuccess && (
            <div className="rounded-2xl bg-[#DCFCE7] border border-[#16A34A]/25 p-3.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#15803D] font-semibold">
              <span>{bannerSuccess}</span>
              <button
                type="button"
                onClick={() => onNavigate('admin-ocr-review')}
                className="px-3 py-1 rounded-full bg-[#15803D] text-white text-[11.5px] font-bold"
              >
                Go to OCR Review →
              </button>
            </div>
          )}

          {/* Optional Batch Defaults */}
          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-[#778391] mb-1">
                Default Academic Year
              </label>
              <input
                type="text"
                value={batchDefaults.academicYear}
                onChange={(e) =>
                  setBatchDefaults((p) => ({ ...p, academicYear: e.target.value }))
                }
                placeholder="2026-2027"
                className="w-full h-9 rounded-xl bg-[#F5F7FA] px-3 text-[12.5px]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#778391] mb-1">
                Default Program
              </label>
              <input
                type="text"
                value={batchDefaults.program}
                onChange={(e) =>
                  setBatchDefaults((p) => ({ ...p, program: e.target.value }))
                }
                placeholder="B.Tech"
                className="w-full h-9 rounded-xl bg-[#F5F7FA] px-3 text-[12.5px]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#778391] mb-1">
                Default Branch (Optional)
              </label>
              <input
                type="text"
                value={batchDefaults.branch}
                onChange={(e) =>
                  setBatchDefaults((p) => ({ ...p, branch: e.target.value }))
                }
                placeholder="Leave blank if auto"
                className="w-full h-9 rounded-xl bg-[#F5F7FA] px-3 text-[12.5px]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#778391] mb-1">
                Default Semester (Optional)
              </label>
              <input
                type="text"
                value={batchDefaults.semester}
                onChange={(e) =>
                  setBatchDefaults((p) => ({ ...p, semester: e.target.value }))
                }
                placeholder="e.g. Sem II"
                className="w-full h-9 rounded-xl bg-[#F5F7FA] px-3 text-[12.5px]"
              />
            </div>
          </div>

          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e: DragEvent<HTMLDivElement>) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e: DragEvent<HTMLDivElement>) => {
              e.preventDefault();
              setDragActive(false);
              if (e.dataTransfer.files.length > 0) {
                void enqueueFiles(e.dataTransfer.files);
              }
            }}
            className={`rounded-3xl border-2 border-dashed p-8 text-center transition-colors ${
              dragActive
                ? 'border-[#236CA9] bg-[#EAF5FF]'
                : 'border-[#4A9DE3]/50 bg-white hover:bg-[#EAF5FF]/40'
            }`}
          >
            <UploadCloud className="w-10 h-10 text-[#236CA9] mx-auto mb-2.5" />
            <h2 className="font-display text-[16px] font-extrabold text-[#202A35]">
              Drag &amp; Drop PDFs, Question Paper Images, or Bulk ZIP
            </h2>
            <p className="text-[12.5px] text-[#778391] mt-1">
              Supports Single/Multiple PDF, JPG, PNG (up to 20 MB/file), and `.zip` archives. Duplicate files are detected via SHA-256.
            </p>
            <label className="mt-4 inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#236CA9] hover:bg-[#1B5587] text-white text-[13px] font-bold cursor-pointer">
              <FileUp className="w-4 h-4" />
              <span>Choose Files or ZIP</span>
              <input
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.zip"
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  if (e.target.files) void enqueueFiles(e.target.files);
                }}
                className="sr-only"
              />
            </label>
          </div>

          {/* Queue Preview & Upload Progress */}
          {uploadQueue.length > 0 && (
            <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-[15px] font-extrabold text-[#202A35]">
                  Staged Files ({uploadQueue.length})
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadBusy}
                    onClick={() => setUploadQueue([])}
                    className="h-9 px-3 rounded-full bg-[#F5F7FA] text-[#5E6D7E] text-[12px] font-bold"
                  >
                    Clear Queue
                  </button>
                  <button
                    type="button"
                    disabled={uploadBusy || !uploadQueue.some((q) => q.status === 'ready')}
                    onClick={() => void handleProcessUploadQueue()}
                    className="h-9 px-4 rounded-full bg-[#236CA9] disabled:opacity-50 text-white text-[12px] font-bold inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{uploadBusy ? 'Processing OCR...' : 'Upload & Run AI OCR'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {uploadQueue.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#F5F7FA] p-3 border border-black/[0.04] space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-display text-[13px] font-bold text-[#202A35] truncate">
                          {item.file.name}
                        </p>
                        <p className="text-[11px] text-[#778391] tabular-nums">
                          {item.fileType.toUpperCase()} · {(item.file.size / 1024).toFixed(0)} KB
                          {item.hash ? ` · SHA256 ${item.hash.slice(0, 10)}…` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {item.duplicatePaper && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[10.5px] font-bold">
                            Duplicate of &ldquo;{item.duplicatePaper.paperTitle}&rdquo;
                          </span>
                        )}
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase ${
                            item.status === 'done'
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : item.status === 'error'
                              ? 'bg-[#FEE2E2] text-[#DC2626]'
                              : item.status === 'ocr' || item.status === 'uploading'
                              ? 'bg-[#EAF5FF] text-[#236CA9]'
                              : 'bg-white text-[#5E6D7E]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                    </div>

                    {(item.status === 'uploading' || item.status === 'ocr') && (
                      <div className="w-full h-1.5 rounded-full bg-[#D7ECFF] overflow-hidden">
                        <div
                          className="h-full bg-[#236CA9] transition-all"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}

                    {item.message && (
                      <p
                        className={`text-[11.5px] font-medium ${
                          item.status === 'error' ? 'text-[#DC2626]' : 'text-[#236CA9]'
                        }`}
                      >
                        {item.message}
                      </p>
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

  // --- ADMIN OCR & METADATA REVIEW ---
  if (screen === 'admin-ocr-review') {
    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="OCR & Metadata Review"
          subtitle="Verify AI-extracted fields, review uncertain spans, and edit missing metadata"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          {renderAdminTabs()}

          {bannerError && (
            <div className="rounded-2xl bg-[#FEF2F2] border border-[#DC3545]/25 p-3 text-[12.5px] text-[#DC3545]">
              {bannerError}
            </div>
          )}
          {bannerSuccess && (
            <div className="rounded-2xl bg-[#DCFCE7] border border-[#16A34A]/25 p-3 text-[12.5px] text-[#15803D] font-semibold">
              {bannerSuccess}
            </div>
          )}

          {papers.length === 0 ? (
            <DataUnavailableCard
              title="No Papers to Review"
              message="Upload a PDF or question paper image first."
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('admin-upload')}
                  className="px-4 py-2 rounded-full bg-[#236CA9] text-white text-[12.5px] font-bold"
                >
                  Upload Paper
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-4 bg-white rounded-3xl p-3.5 border border-[#236CA9]/12 space-y-2 max-h-[540px] overflow-y-auto">
                <p className="font-display text-[13px] font-extrabold text-[#236CA9] px-1">
                  Uploaded Papers ({papers.length})
                </p>
                {papers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setReviewPaperId(p.id)}
                    className={`w-full rounded-2xl p-3 text-left border transition-all ${
                      p.id === activeReviewPaper?.id
                        ? 'bg-[#EAF5FF] border-[#236CA9]'
                        : 'bg-[#F5F7FA] border-transparent hover:border-[#4A9DE3]/50'
                    }`}
                  >
                    <p className="font-display text-[13px] font-bold text-[#202A35] truncate">
                      {p.paperTitle}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-1 text-[11px]">
                      <span className="text-[#5E6D7E] truncate">
                        {p.subjectCode || 'No Code'} · {p.workflowStatus}
                      </span>
                      {p.ocrConfidence !== null && (
                        <span className="font-bold text-[#236CA9] tabular-nums">
                          {Math.round(p.ocrConfidence)}%
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>

              {activeReviewPaper && (
                <div className="lg:col-span-8 bg-white rounded-3xl p-5 border border-[#236CA9]/12 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-[16px] font-extrabold text-[#202A35]">
                        {activeReviewPaper.fileName}
                      </h2>
                      <p className="text-[11.5px] text-[#778391]">
                        OCR Status: <strong>{activeReviewPaper.ocrStatus}</strong>
                        {activeReviewPaper.ocrConfidence !== null
                          ? ` · Confidence: ${Math.round(activeReviewPaper.ocrConfidence)}%`
                          : ''}
                      </p>
                    </div>
                    {activeReviewPaper.fileUrl && (
                      <a
                        href={activeReviewPaper.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="h-8 px-3 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[11.5px] font-bold inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Original File</span>
                      </a>
                    )}
                  </div>

                  {activeReviewPaper.uncertainSpans.length > 0 && (
                    <div className="rounded-2xl bg-[#FEF3C7] border border-[#E9A23B]/35 p-3 space-y-1">
                      <p className="text-[11.5px] font-extrabold text-[#92400E] flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        Uncertain / Unreadable OCR Spans Flagged
                      </p>
                      <ul className="text-[11.5px] text-[#78350F] list-disc pl-5 space-y-0.5">
                        {activeReviewPaper.uncertainSpans.map((span, idx) => (
                          <li key={idx}>{span}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Reprocess OCR using local file */}
                  <div className="rounded-2xl bg-[#F5F7FA] p-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[12px] text-[#5E6D7E]">
                      <RefreshCw className="w-4 h-4 text-[#236CA9]" />
                      <span>Need to re-run Gemini OCR? Select file &amp; reprocess:</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg"
                        onChange={(e) => setReprocessFile(e.target.files?.[0] ?? null)}
                        className="text-[11px] max-w-[180px]"
                      />
                      <button
                        type="button"
                        disabled={!reprocessFile}
                        onClick={async () => {
                          if (!reprocessFile) return;
                          setBannerError(null);
                          try {
                            const res = await runServerOcrExtraction(reprocessFile);
                            await updatePyqPaperRecord(activeReviewPaper.id, {
                              subjectName: res.subjectName || metaDraft.subjectName || '',
                              subjectCode: res.subjectCode || metaDraft.subjectCode || '',
                              examType: res.examType || metaDraft.examType || '',
                              examYear: res.examYear || metaDraft.examYear || '',
                              extractedText: res.extractedText,
                              ocrConfidence: res.overallConfidence,
                              uncertainSpans: res.uncertainSpans,
                              ocrStatus: 'completed',
                              workflowStatus: 'metadata_review',
                            });
                            await loadAdminData();
                            setBannerSuccess('Reprocessed OCR successfully.');
                          } catch (err) {
                            setBannerError(err instanceof Error ? err.message : 'OCR failed.');
                          }
                        }}
                        className="h-8 px-3 rounded-full bg-[#236CA9] disabled:opacity-40 text-white text-[11.5px] font-bold"
                      >
                        Reprocess
                      </button>
                    </div>
                  </div>

                  {/* Metadata Form */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Paper Title
                      </label>
                      <input
                        type="text"
                        value={metaDraft.paperTitle ?? ''}
                        onChange={(e) => setMetaDraft((m) => ({ ...m, paperTitle: e.target.value }))}
                        className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3 font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Subject Name
                      </label>
                      <input
                        type="text"
                        value={metaDraft.subjectName ?? ''}
                        onChange={(e) => setMetaDraft((m) => ({ ...m, subjectName: e.target.value }))}
                        placeholder="Leave blank if unknown"
                        className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Subject Code
                      </label>
                      <input
                        type="text"
                        value={metaDraft.subjectCode ?? ''}
                        onChange={(e) => setMetaDraft((m) => ({ ...m, subjectCode: e.target.value }))}
                        placeholder="e.g. 26CS1203"
                        className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Academic Year
                      </label>
                      <input
                        type="text"
                        value={metaDraft.academicYear ?? ''}
                        onChange={(e) => setMetaDraft((m) => ({ ...m, academicYear: e.target.value }))}
                        className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Program
                      </label>
                      <input
                        type="text"
                        value={metaDraft.program ?? ''}
                        onChange={(e) => setMetaDraft((m) => ({ ...m, program: e.target.value }))}
                        className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Primary Branch
                      </label>
                      <input
                        type="text"
                        value={metaDraft.branch ?? ''}
                        onChange={(e) => setMetaDraft((m) => ({ ...m, branch: e.target.value }))}
                        className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Additional Mapped Branches (comma separated)
                      </label>
                      <input
                        type="text"
                        value={applicableBranchesText}
                        onChange={(e) => setApplicableBranchesText(e.target.value)}
                        placeholder="CSE, AI&DS, CS&IT"
                        className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Semester
                      </label>
                      <input
                        type="text"
                        value={metaDraft.semester ?? ''}
                        onChange={(e) => setMetaDraft((m) => ({ ...m, semester: e.target.value }))}
                        className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Exam Type
                      </label>
                      <select
                        value={metaDraft.examType ?? ''}
                        onChange={(e) =>
                          setMetaDraft((m) => ({ ...m, examType: e.target.value as ExamType }))
                        }
                        className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3"
                      >
                        {EXAM_TYPE_OPTIONS.map((t) => (
                          <option key={t || 'blank'} value={t}>
                            {t || 'Not Specified'}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Exam Year
                      </label>
                      <input
                        type="text"
                        value={metaDraft.examYear ?? ''}
                        onChange={(e) => setMetaDraft((m) => ({ ...m, examYear: e.target.value }))}
                        placeholder="e.g. 2025"
                        className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Exam Date
                      </label>
                      <input
                        type="text"
                        value={metaDraft.examDate ?? ''}
                        onChange={(e) => setMetaDraft((m) => ({ ...m, examDate: e.target.value }))}
                        className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Maximum Marks
                      </label>
                      <input
                        type="number"
                        value={metaDraft.maximumMarks ?? ''}
                        onChange={(e) =>
                          setMetaDraft((m) => ({
                            ...m,
                            maximumMarks: e.target.value ? Number(e.target.value) : null,
                          }))
                        }
                        className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Duration
                      </label>
                      <input
                        type="text"
                        value={metaDraft.duration ?? ''}
                        onChange={(e) => setMetaDraft((m) => ({ ...m, duration: e.target.value }))}
                        placeholder="e.g. 3 Hours"
                        className="w-full h-10 rounded-xl bg-[#F5F7FA] px-3"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-[#778391] mb-1">
                        Extracted Question Text (OCR Transcript)
                      </label>
                      <textarea
                        rows={5}
                        value={metaDraft.extractedText ?? ''}
                        onChange={(e) =>
                          setMetaDraft((m) => ({ ...m, extractedText: e.target.value }))
                        }
                        className="w-full rounded-xl bg-[#F5F7FA] p-3 text-[12px]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={async () => {
                        setBannerError(null);
                        setBannerSuccess(null);
                        try {
                          const branchesArr = applicableBranchesText
                            .split(',')
                            .map((b) => b.trim())
                            .filter(Boolean);
                          await updatePyqPaperRecord(activeReviewPaper.id, {
                            ...metaDraft,
                            applicableBranches: branchesArr,
                            workflowStatus: 'question_review',
                          });
                          await recordAuditLog({
                            action: 'UPDATE_PYQ_METADATA',
                            targetType: 'pyqPaper',
                            targetId: activeReviewPaper.id,
                            details: `Updated metadata for ${metaDraft.paperTitle || activeReviewPaper.paperTitle}`,
                          });
                          await loadAdminData();
                          setQuestionPaperId(activeReviewPaper.id);
                          setBannerSuccess('Metadata saved! Proceed to Question Review.');
                        } catch (err) {
                          setBannerError(err instanceof Error ? err.message : 'Save failed');
                        }
                      }}
                      className="h-10 px-5 rounded-full bg-[#236CA9] text-white text-[13px] font-bold"
                    >
                      Save Metadata &amp; Move to Question Review
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setQuestionPaperId(activeReviewPaper.id);
                        onNavigate('admin-question-review');
                      }}
                      className="h-10 px-4 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[13px] font-bold"
                    >
                      Open Question Review →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- ADMIN QUESTION REVIEW ---
  if (screen === 'admin-question-review') {
    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="Question Review & Approval"
          subtitle="Verify extracted questions, sections, marks, MCQ options, and approve for publishing"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          {renderAdminTabs()}

          {bannerError && (
            <div className="rounded-2xl bg-[#FEF2F2] border border-[#DC3545]/25 p-3 text-[12.5px] text-[#DC3545]">
              {bannerError}
            </div>
          )}
          {bannerSuccess && (
            <div className="rounded-2xl bg-[#DCFCE7] border border-[#16A34A]/25 p-3 text-[12.5px] text-[#15803D] font-semibold">
              {bannerSuccess}
            </div>
          )}

          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 flex flex-wrap items-center justify-between gap-3">
            <select
              value={questionPaperId}
              onChange={(e) => setQuestionPaperId(e.target.value)}
              className="flex-1 min-w-[240px] h-10 rounded-xl bg-[#F5F7FA] px-3 text-[13px] font-semibold"
            >
              {papers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.paperTitle} ({p.workflowStatus})
                </option>
              ))}
            </select>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!activeQuestionPaper}
                onClick={() => {
                  if (!activeQuestionPaper) return;
                  setQuestionDrafts((prev) => [
                    ...prev,
                    {
                      id: `new_${Date.now()}`,
                      paperId: activeQuestionPaper.id,
                      paperTitle: activeQuestionPaper.paperTitle,
                      universityName: 'KLEF',
                      subjectName: activeQuestionPaper.subjectName,
                      subjectCode: activeQuestionPaper.subjectCode,
                      program: activeQuestionPaper.program,
                      branch: activeQuestionPaper.branch,
                      semester: activeQuestionPaper.semester,
                      academicYear: activeQuestionPaper.academicYear,
                      examType: activeQuestionPaper.examType,
                      examYear: activeQuestionPaper.examYear,
                      section: 'Section A',
                      questionNumber: String(prev.length + 1),
                      questionText: '',
                      options: [],
                      marks: null,
                      equationsOrDiagramNotes: '',
                      isUncertain: false,
                      ocrConfidence: 100,
                      verificationStatus: 'verified',
                      publicationStatus: 'draft',
                      sortOrder: prev.length,
                    },
                  ]);
                }}
                className="h-9 px-3.5 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[12px] font-bold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Question</span>
              </button>

              <button
                type="button"
                disabled={!activeQuestionPaper}
                onClick={async () => {
                  if (!activeQuestionPaper) return;
                  setBannerError(null);
                  try {
                    await savePaperQuestions(
                      activeQuestionPaper,
                      questionDrafts.map((q, idx) => ({
                        ...q,
                        verificationStatus: 'verified',
                        publicationStatus: 'published',
                        sortOrder: idx,
                      })),
                    );
                    await updatePyqPaperRecord(activeQuestionPaper.id, {
                      workflowStatus: 'published',
                      approvalStatus: 'approved',
                      publicationStatus: 'published',
                    });
                    await recordAuditLog({
                      action: 'APPROVE_AND_PUBLISH_PYQ',
                      targetType: 'pyqPaper',
                      targetId: activeQuestionPaper.id,
                      details: `Verified ${questionDrafts.length} questions and published ${activeQuestionPaper.paperTitle}`,
                    });
                    await loadAdminData();
                    setBannerSuccess(
                      `Published "${activeQuestionPaper.paperTitle}" and ${questionDrafts.length} verified questions to KLEF Study Hub!`,
                    );
                  } catch (err) {
                    setBannerError(err instanceof Error ? err.message : 'Publish failed');
                  }
                }}
                className="h-9 px-4 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-[12px] font-bold inline-flex items-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Verify All &amp; Publish Paper</span>
              </button>
            </div>
          </div>

          {questionsLoading ? (
            <p className="text-[13px] text-[#778391]">Loading questions...</p>
          ) : questionDrafts.length === 0 ? (
            <DataUnavailableCard
              title="No Questions Extracted Yet"
              message="Click Add Question above to manually enter questions, or run OCR in Upload / OCR Review."
            />
          ) : (
            <div className="space-y-3">
              {questionDrafts.map((qItem, idx) => (
                <div
                  key={qItem.id}
                  className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={qItem.section}
                        onChange={(e) =>
                          setQuestionDrafts((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, section: e.target.value } : x,
                            ),
                          )
                        }
                        placeholder="Section A"
                        className="h-8 w-28 rounded-lg bg-[#F5F7FA] px-2.5 text-[12px] font-bold"
                      />
                      <input
                        type="text"
                        value={qItem.questionNumber}
                        onChange={(e) =>
                          setQuestionDrafts((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, questionNumber: e.target.value } : x,
                            ),
                          )
                        }
                        placeholder="Q.No"
                        className="h-8 w-20 rounded-lg bg-[#F5F7FA] px-2.5 text-[12px] font-bold"
                      />
                      <input
                        type="number"
                        value={qItem.marks ?? ''}
                        onChange={(e) =>
                          setQuestionDrafts((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    marks: e.target.value ? Number(e.target.value) : null,
                                  }
                                : x,
                            ),
                          )
                        }
                        placeholder="Marks"
                        className="h-8 w-20 rounded-lg bg-[#F5F7FA] px-2.5 text-[12px]"
                      />
                      {qItem.isUncertain && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[10.5px] font-bold">
                          Uncertain OCR
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setQuestionDrafts((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="h-8 w-8 rounded-full text-[#DC2626] hover:bg-[#FEE2E2] flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <textarea
                    rows={3}
                    value={qItem.questionText}
                    onChange={(e) =>
                      setQuestionDrafts((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, questionText: e.target.value } : x,
                        ),
                      )
                    }
                    placeholder="Question text..."
                    className="w-full rounded-xl bg-[#F5F7FA] p-3 text-[13px]"
                  />

                  <input
                    type="text"
                    value={qItem.equationsOrDiagramNotes}
                    onChange={(e) =>
                      setQuestionDrafts((prev) =>
                        prev.map((x, i) =>
                          i === idx
                            ? { ...x, equationsOrDiagramNotes: e.target.value }
                            : x,
                        ),
                      )
                    }
                    placeholder="Equation / Diagram notes (optional)"
                    className="w-full h-9 rounded-xl bg-[#F5F7FA] px-3 text-[12px]"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- ADMIN PYQ MANAGEMENT ---
  if (screen === 'admin-pyq-manage') {
    const filteredManage = papers.filter((p) => {
      if (manageStatusFilter !== 'All' && p.workflowStatus !== manageStatusFilter) {
        return false;
      }
      const q = manageQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        p.paperTitle.toLowerCase().includes(q) ||
        p.subjectCode.toLowerCase().includes(q) ||
        p.subjectName.toLowerCase().includes(q) ||
        p.branch.toLowerCase().includes(q)
      );
    });

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="PYQ Paper Management"
          subtitle="Workflow states, Publish / Unpublish, Archive, and Delete controls"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          {renderAdminTabs()}

          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#236CA9] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={manageQuery}
                onChange={(e) => setManageQuery(e.target.value)}
                placeholder="Filter by title, subject code, branch..."
                className="w-full h-10 rounded-xl bg-[#F5F7FA] pl-9 pr-3 text-[13px]"
              />
            </div>
            <select
              value={manageStatusFilter}
              onChange={(e) => setManageStatusFilter(e.target.value)}
              className="h-10 rounded-xl bg-[#F5F7FA] px-3 text-[12.5px] font-semibold"
            >
              <option value="All">All Statuses</option>
              <option value="uploaded">Uploaded</option>
              <option value="metadata_review">Metadata Review</option>
              <option value="question_review">Question Review</option>
              <option value="approved">Approved</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="space-y-2.5">
            {filteredManage.map((p) => {
              const isPub =
                p.publicationStatus === 'published' && p.approvalStatus === 'approved';
              return (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl p-4 border border-[#236CA9]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold uppercase ${
                          isPub
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#EAF5FF] text-[#236CA9]'
                        }`}
                      >
                        {p.workflowStatus}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#F5F7FA] text-[#202A35] text-[10.5px] font-bold">
                        {p.subjectCode || 'No Code'}
                      </span>
                      {p.examYear && (
                        <span className="text-[11px] text-[#778391] font-semibold">
                          {p.examType} {p.examYear}
                        </span>
                      )}
                    </div>
                    <p className="font-display text-[14.5px] font-bold text-[#202A35] truncate">
                      {p.paperTitle}
                    </p>
                    <p className="text-[12px] text-[#5E6D7E] truncate">
                      {p.subjectName || 'Subject blank'} · {p.branch || 'Branch blank'} · {p.fileName}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setReviewPaperId(p.id);
                        onNavigate('admin-ocr-review');
                      }}
                      className="h-8 px-3 rounded-lg bg-[#EAF5FF] text-[#236CA9] text-[11.5px] font-bold"
                    >
                      Edit Meta
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuestionPaperId(p.id);
                        onNavigate('admin-question-review');
                      }}
                      className="h-8 px-3 rounded-lg bg-[#EAF5FF] text-[#236CA9] text-[11.5px] font-bold"
                    >
                      Questions
                    </button>
                    {isPub ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await updatePyqPaperRecord(p.id, {
                            publicationStatus: 'unpublished',
                            workflowStatus: 'approved',
                          });
                          await syncPaperQuestionsPublication(p.id, 'verified', 'draft');
                          await recordAuditLog({
                            action: 'UNPUBLISH_PYQ',
                            targetType: 'pyqPaper',
                            targetId: p.id,
                            details: `Unpublished ${p.paperTitle}`,
                          });
                          await loadAdminData();
                        }}
                        className="h-8 px-3 rounded-lg bg-[#FEF3C7] text-[#92400E] text-[11.5px] font-bold inline-flex items-center gap-1"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Unpublish</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          await updatePyqPaperRecord(p.id, {
                            approvalStatus: 'approved',
                            publicationStatus: 'published',
                            workflowStatus: 'published',
                          });
                          await syncPaperQuestionsPublication(p.id, 'verified', 'published');
                          await recordAuditLog({
                            action: 'PUBLISH_PYQ',
                            targetType: 'pyqPaper',
                            targetId: p.id,
                            details: `Published ${p.paperTitle}`,
                          });
                          await loadAdminData();
                        }}
                        className="h-8 px-3 rounded-lg bg-[#16A34A] text-white text-[11.5px] font-bold inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Publish</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await updatePyqPaperRecord(p.id, {
                          publicationStatus: 'archived',
                          workflowStatus: 'archived',
                        });
                        await loadAdminData();
                      }}
                      className="h-8 px-2.5 rounded-lg bg-[#F5F7FA] text-[#5E6D7E] text-[11.5px] font-bold"
                      aria-label="Archive"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deletePyqPaperWithQuestions(p.id);
                        await recordAuditLog({
                          action: 'DELETE_PYQ',
                          targetType: 'pyqPaper',
                          targetId: p.id,
                          details: `Deleted ${p.paperTitle}`,
                        });
                        await loadAdminData();
                      }}
                      className="h-8 px-2.5 rounded-lg bg-[#FEE2E2] text-[#DC2626] text-[11.5px] font-bold"
                      aria-label="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // --- ADMIN SUBJECTS & STUDY MATERIALS ---
  if (screen === 'admin-subjects') {
    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="Subjects & Study Materials"
          subtitle="Upload unit-wise notes, formula sheets, and view KLEF course catalog"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          {renderAdminTabs()}

          {bannerError && (
            <div className="rounded-2xl bg-[#FEF2F2] border border-[#DC3545]/25 p-3 text-[12.5px] text-[#DC3545]">
              {bannerError}
            </div>
          )}
          {bannerSuccess && (
            <div className="rounded-2xl bg-[#DCFCE7] border border-[#16A34A]/25 p-3 text-[12.5px] text-[#15803D] font-semibold">
              {bannerSuccess}
            </div>
          )}

          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 space-y-3">
            <h2 className="font-display text-[15px] font-extrabold text-[#236CA9]">
              Publish Unit Notes / Study Material
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[12.5px]">
              <input
                type="text"
                value={matTitle}
                onChange={(e) => setMatTitle(e.target.value)}
                placeholder="Material Title *"
                className="h-10 rounded-xl bg-[#F5F7FA] px-3"
              />
              <input
                type="text"
                value={matUnit}
                onChange={(e) => setMatUnit(e.target.value)}
                placeholder="Unit Label (e.g. Unit 1)"
                className="h-10 rounded-xl bg-[#F5F7FA] px-3"
              />
              <select
                value={matType}
                onChange={(e) =>
                  setMatType(e.target.value as StudyMaterial['materialType'])
                }
                className="h-10 rounded-xl bg-[#F5F7FA] px-3"
              >
                <option value="Notes">Notes</option>
                <option value="Important Questions">Important Questions</option>
                <option value="Model Paper">Model Paper</option>
                <option value="Formula Sheet">Formula Sheet</option>
                <option value="Syllabus">Syllabus</option>
              </select>
              <input
                type="text"
                value={matCode}
                onChange={(e) => setMatCode(e.target.value)}
                placeholder="Subject Code"
                className="h-10 rounded-xl bg-[#F5F7FA] px-3"
              />
              <input
                type="text"
                value={matSubject}
                onChange={(e) => setMatSubject(e.target.value)}
                placeholder="Subject Name"
                className="h-10 rounded-xl bg-[#F5F7FA] px-3"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={matBranch}
                  onChange={(e) => setMatBranch(e.target.value)}
                  placeholder="Branch"
                  className="h-10 rounded-xl bg-[#F5F7FA] px-3"
                />
                <input
                  type="text"
                  value={matSem}
                  onChange={(e) => setMatSem(e.target.value)}
                  placeholder="Semester"
                  className="h-10 rounded-xl bg-[#F5F7FA] px-3"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => setMatFile(e.target.files?.[0] ?? null)}
                className="text-[12px]"
              />
              <button
                type="button"
                disabled={matBusy || !matFile || !matTitle.trim()}
                onClick={async () => {
                  if (!matFile || !matTitle.trim()) return;
                  setMatBusy(true);
                  setBannerError(null);
                  try {
                    const uploaded = await uploadStudyFileToStorage(
                      'study-materials',
                      matFile,
                    );
                    await createStudyMaterial({
                      universityName: 'KLEF',
                      title: matTitle.trim(),
                      unitLabel: matUnit.trim(),
                      subjectCode: matCode.trim(),
                      subjectName: matSubject.trim(),
                      program: 'B.Tech',
                      branch: matBranch.trim(),
                      semester: matSem.trim(),
                      academicYear: '2026-2027',
                      materialType: matType,
                      fileUrl: uploaded.fileUrl,
                      storagePath: uploaded.storagePath,
                      fileName: matFile.name,
                      fileType: matFile.name.toLowerCase().endsWith('.pdf')
                        ? 'pdf'
                        : 'image',
                      fileSizeBytes: matFile.size,
                      publicationStatus: 'published',
                      uploadedByUid: auth.currentUser?.uid || '',
                    });
                    setMatTitle('');
                    setMatFile(null);
                    setBannerSuccess('Study material published!');
                    await loadAdminData();
                  } catch (err) {
                    setBannerError(err instanceof Error ? err.message : 'Upload failed');
                  } finally {
                    setMatBusy(false);
                  }
                }}
                className="h-10 px-5 rounded-full bg-[#236CA9] disabled:opacity-50 text-white text-[12.5px] font-bold"
              >
                {matBusy ? 'Uploading...' : 'Publish Material'}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 space-y-2.5">
            <h3 className="font-display text-[14.5px] font-extrabold text-[#202A35]">
              Published Study Materials ({materials.length})
            </h3>
            {materials.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl bg-[#F5F7FA] p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-display text-[13.5px] font-bold text-[#202A35] truncate">
                    {m.title}
                  </p>
                  <p className="text-[11.5px] text-[#5E6D7E] truncate">
                    {m.materialType} · {m.subjectCode} · {m.unitLabel || m.branch}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteStudyMaterial(m.id);
                    await loadAdminData();
                  }}
                  className="h-8 w-8 rounded-full text-[#DC2626] hover:bg-[#FEE2E2] flex items-center justify-center shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- ADMIN CSV / XLSX DATA IMPORT CENTER ---
  if (screen === 'admin-data-import') {
    const handleSpreadsheetPick = async (file: File) => {
      setBannerError(null);
      setImportErrors([]);
      setImportFileName(file.name);
      try {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array' });
        const firstSheet = wb.SheetNames[0];
        if (!firstSheet) throw new Error('No worksheets found inside file.');
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
          wb.Sheets[firstSheet],
          { defval: '' },
        );
        if (rows.length === 0) throw new Error('Worksheet is empty.');
        const headers = Object.keys(rows[0]);
        setImportHeaders(headers);
        setImportRows(
          rows.map((r) => {
            const out: Record<string, string> = {};
            headers.forEach((h) => {
              out[h] = String(r[h] ?? '').trim();
            });
            return out;
          }),
        );

        const autoFind = (patterns: string[]) =>
          headers.find((h) => patterns.some((p) => h.toLowerCase().includes(p))) ?? '';
        setColMap({
          title: autoFind(['title', 'subject', 'exam', 'fee', 'name', 'circular']),
          regNo: autoFind(['reg', 'id', 'roll', 'student']),
          code: autoFind(['code', 'course_code']),
          branch: autoFind(['branch', 'dept']),
          program: autoFind(['program', 'degree']),
          semester: autoFind(['sem', 'trimester']),
          category: autoFind(['type', 'category']),
          dateLabel: autoFind(['date', 'due', 'time']),
          roomOrVenue: autoFind(['room', 'hall', 'venue', 'seat']),
          amountLabel: autoFind(['amount', 'fee', 'balance', 'due']),
          statusLabel: autoFind(['status', 'state']),
          details: autoFind(['detail', 'note', 'remark', 'desc']),
        });
      } catch (err) {
        setBannerError(
          err instanceof Error ? err.message : 'Unable to parse Excel/CSV file.',
        );
      }
    };

    const handleExecuteImport = async () => {
      if (importRows.length === 0) return;
      setImportBusy(true);
      setBannerError(null);
      setBannerSuccess(null);
      const rowErrs: string[] = [];

      const seenKeys = new Set<string>();
      const jobId = await createUploadJob({
        jobType: 'data_import',
        datasetType: importDatasetType,
        fileName: importFileName || 'dataset.xlsx',
        totalItems: importRows.length,
        processedItems: 0,
        errorCount: 0,
        status: 'processing',
        summary: `Importing ${importRows.length} rows into ${importDatasetType}`,
      });

      const prepared: Omit<CampusDatasetRecord, 'id' | 'createdAt' | 'uploadedByUid'>[] =
        [];

      importRows.forEach((row, idx) => {
        const title = colMap.title ? row[colMap.title] : '';
        if (!title) {
          rowErrs.push(`Row ${idx + 2}: Missing mapped Title field.`);
          return;
        }
        const dedupeKey = `${title}|${colMap.regNo ? row[colMap.regNo] : ''}|${colMap.code ? row[colMap.code] : ''}`;
        if (seenKeys.has(dedupeKey)) {
          rowErrs.push(`Row ${idx + 2}: Duplicate record (${dedupeKey}).`);
          return;
        }
        seenKeys.add(dedupeKey);
        prepared.push({
          datasetType: importDatasetType,
          title,
          regNo: colMap.regNo ? row[colMap.regNo] : '',
          code: colMap.code ? row[colMap.code] : '',
          branch: colMap.branch ? row[colMap.branch] : '',
          program: colMap.program ? row[colMap.program] : '',
          semester: colMap.semester ? row[colMap.semester] : '',
          category: colMap.category ? row[colMap.category] : '',
          dateLabel: colMap.dateLabel ? row[colMap.dateLabel] : '',
          roomOrVenue: colMap.roomOrVenue ? row[colMap.roomOrVenue] : '',
          amountLabel: colMap.amountLabel ? row[colMap.amountLabel] : '',
          statusLabel: colMap.statusLabel ? row[colMap.statusLabel] : '',
          details: colMap.details ? row[colMap.details] : '',
          importJobId: jobId,
          publicationStatus: 'published',
        });
      });

      try {
        const inserted = await createCampusDatasetBatch(prepared);
        await updateUploadJob(jobId, {
          processedItems: inserted,
          errorCount: rowErrs.length,
          status: 'completed',
          summary: `Imported ${inserted} ${importDatasetType} rows (${rowErrs.length} skipped).`,
        });
        await recordAuditLog({
          action: 'DATA_IMPORT',
          targetType: 'uploadJob',
          targetId: jobId,
          details: `Imported ${inserted} ${importDatasetType} records from ${importFileName}`,
        });
        setImportErrors(rowErrs);
        setBannerSuccess(
          `Successfully imported ${inserted} verified ${importDatasetType} records! (${rowErrs.length} skipped)`,
        );
        await loadAdminData();
      } catch (err) {
        setBannerError(err instanceof Error ? err.message : 'Batch import failed');
      } finally {
        setImportBusy(false);
      }
    };

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="CSV / Excel Data Import Center"
          subtitle="Import verified KLEF Fees, Exams, Seating Plans, Subjects & Circulars with rollback"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          {renderAdminTabs()}

          {bannerError && (
            <div className="rounded-2xl bg-[#FEF2F2] border border-[#DC3545]/25 p-3 text-[12.5px] text-[#DC3545]">
              {bannerError}
            </div>
          )}
          {bannerSuccess && (
            <div className="rounded-2xl bg-[#DCFCE7] border border-[#16A34A]/25 p-3 text-[12.5px] text-[#15803D] font-semibold">
              {bannerSuccess}
            </div>
          )}

          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12px] font-bold text-[#236CA9]">Target Dataset:</span>
                {(['exams', 'seating', 'fees', 'subjects', 'circulars'] as const).map(
                  (dt) => (
                    <button
                      key={dt}
                      type="button"
                      onClick={() => setImportDatasetType(dt)}
                      className={`h-8 px-3 rounded-full text-[11.5px] font-bold capitalize ${
                        importDatasetType === dt
                          ? 'bg-[#236CA9] text-white'
                          : 'bg-[#F5F7FA] text-[#5E6D7E]'
                      }`}
                    >
                      {dt}
                    </button>
                  ),
                )}
              </div>

              <label className="h-9 px-4 rounded-full bg-[#236CA9] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <FileSpreadsheet className="w-4 h-4" />
                <span>Select .xlsx / .csv</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleSpreadsheetPick(f);
                  }}
                  className="sr-only"
                />
              </label>
            </div>

            {importHeaders.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-black/[0.06]">
                <p className="font-display text-[13.5px] font-extrabold text-[#202A35]">
                  Column Mapping ({importRows.length} rows detected in {importFileName})
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px]">
                  {Object.keys(colMap).map((field) => (
                    <div key={field}>
                      <label className="block text-[10.5px] font-bold text-[#778391] mb-0.5">
                        {field}
                        {field === 'title' ? ' *' : ''}
                      </label>
                      <select
                        value={colMap[field]}
                        onChange={(e) =>
                          setColMap((prev) => ({ ...prev, [field]: e.target.value }))
                        }
                        className="w-full h-9 rounded-xl bg-[#F5F7FA] px-2.5"
                      >
                        <option value="">-- Skip --</option>
                        {importHeaders.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={importBusy || !colMap.title}
                  onClick={() => void handleExecuteImport()}
                  className="h-10 px-5 rounded-full bg-[#16A34A] disabled:opacity-50 text-white text-[12.5px] font-bold"
                >
                  {importBusy ? 'Importing Batch...' : `Commit ${importRows.length} Rows to Firestore`}
                </button>
              </div>
            )}

            {importErrors.length > 0 && (
              <div className="rounded-2xl bg-[#FEF3C7] p-3 space-y-1.5 text-[11.5px] text-[#92400E]">
                <div className="flex items-center justify-between">
                  <strong>Validation Report ({importErrors.length} skipped rows)</strong>
                  <button
                    type="button"
                    onClick={() => {
                      const blob = new Blob([importErrors.join('\n')], {
                        type: 'text/plain',
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'import_errors.txt';
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex items-center gap-1 font-bold underline"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Error Log
                  </button>
                </div>
                <ul className="max-h-28 overflow-y-auto list-disc pl-4">
                  {importErrors.slice(0, 15).map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Import Jobs & Rollback */}
          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 space-y-2.5">
            <h3 className="font-display text-[14.5px] font-extrabold text-[#202A35]">
              Upload &amp; Import Job History ({jobs.length})
            </h3>
            {jobs.map((job) => (
              <div
                key={job.id}
                className="rounded-2xl bg-[#F5F7FA] p-3 flex flex-wrap items-center justify-between gap-2 text-[12px]"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#202A35] truncate">
                    {job.fileName} · <span className="uppercase text-[#236CA9]">{job.jobType}</span>
                  </p>
                  <p className="text-[11px] text-[#5E6D7E]">{job.summary}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-white text-[#236CA9] font-bold text-[10.5px] uppercase">
                    {job.status}
                  </span>
                  {job.jobType === 'data_import' && job.status === 'completed' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const removed = await rollbackImportJobRecords(job.id);
                        setBannerSuccess(`Rolled back ${removed} records from job ${job.id}.`);
                        await loadAdminData();
                      }}
                      className="h-7 px-3 rounded-full bg-[#FEE2E2] text-[#DC2626] text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Rollback</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- ADMIN OVERVIEW DASHBOARD ---
  return (
    <div className="flex-1 bg-[#F5F7FA] pb-8">
      <PageHeader
        variant="wave-brand"
        brandIcon={<ShieldCheck className="w-6 h-6 text-[#236CA9] shrink-0" />}
        title="Admin Console"
        subtitle={`Signed in as ${auth.currentUser?.email || 'Verified Admin'}`}
        onBack={onBack}
      />

      <div className="px-4 lg:px-0 space-y-4">
        {renderAdminTabs()}

        {loading && (
          <p className="text-[12.5px] font-semibold text-[#236CA9]">
            Refreshing live Firestore metrics...
          </p>
        )}

        {/* Real DB KPI Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { label: 'Y26 Students', value: kluDb.students.length.toLocaleString(), icon: Database },
            { label: 'Sections', value: String(kluDb.sections.length), icon: BookOpen },
            { label: 'PYQ Papers', value: String(counts.pyqPapers), icon: FileText },
            { label: 'Questions', value: String(counts.pyqQuestions), icon: ClipboardCheck },
            { label: 'Pending Review', value: String(counts.pendingPapers), icon: Sparkles },
            { label: 'Open Reports', value: String(counts.openReports), icon: AlertTriangle },
          ].map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="bg-white rounded-2xl p-3.5 border border-[#236CA9]/12 shadow-xs"
            >
              <div className="flex items-center justify-between text-[#236CA9] mb-1">
                <Icon className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase text-[#778391]">Live</span>
              </div>
              <p className="font-display text-[22px] font-extrabold text-[#202A35] tabular-nums">
                {value}
              </p>
              <p className="text-[11px] font-semibold text-[#778391]">{label}</p>
            </div>
          ))}
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              id: 'admin-upload' as ScreenName,
              title: 'Upload PYQ Papers',
              desc: 'PDF, PNG/JPG, Drag & Drop, ZIP + AI OCR',
              icon: UploadCloud,
            },
            {
              id: 'admin-ocr-review' as ScreenName,
              title: 'Review OCR & Metadata',
              desc: 'Check confidence & fix missing metadata',
              icon: Sparkles,
            },
            {
              id: 'admin-question-review' as ScreenName,
              title: 'Verify & Publish Questions',
              desc: 'Approve sections, marks & MCQ options',
              icon: ClipboardCheck,
            },
            {
              id: 'admin-data-import' as ScreenName,
              title: 'CSV / Excel Data Import',
              desc: 'Fees, Exams, Seating & Circulars',
              icon: FolderArchive,
            },
          ].map(({ id, title, desc, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className="bg-white rounded-2xl p-4 border border-[#236CA9]/12 hover:border-[#4A9DE3] text-left shadow-xs space-y-2"
            >
              <span className="w-10 h-10 rounded-xl bg-[#EAF5FF] text-[#236CA9] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </span>
              <div>
                <p className="font-display text-[14.5px] font-bold text-[#202A35]">{title}</p>
                <p className="text-[11.5px] text-[#778391] mt-0.5">{desc}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Student Reports */}
          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 space-y-2.5">
            <h3 className="font-display text-[15px] font-extrabold text-[#236CA9]">
              Student Paper Reports ({reports.length})
            </h3>
            {reports.length === 0 ? (
              <p className="text-[12.5px] text-[#778391]">No reports submitted.</p>
            ) : (
              reports.slice(0, 6).map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-2xl bg-[#F5F7FA] p-3 flex items-start justify-between gap-2 text-[12px]"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#202A35] truncate">{rep.paperTitle}</p>
                    <p className="text-[11px] text-[#5E6D7E] mt-0.5">
                      [{rep.reason}] {rep.details}
                    </p>
                  </div>
                  {rep.status === 'open' ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await updatePyqReportStatus(rep.id, 'resolved');
                        await loadAdminData();
                      }}
                      className="px-2.5 py-1 rounded-full bg-[#16A34A] text-white text-[10.5px] font-bold shrink-0"
                    >
                      Resolve
                    </button>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-white text-[#778391] text-[10.5px] font-bold shrink-0">
                      {rep.status}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Audit Logs */}
          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/12 space-y-2.5">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#236CA9]" />
              <h3 className="font-display text-[15px] font-extrabold text-[#236CA9]">
                Recent Admin Audit Logs
              </h3>
            </div>
            {auditLogs.length === 0 ? (
              <p className="text-[12.5px] text-[#778391]">No audit events recorded yet.</p>
            ) : (
              auditLogs.slice(0, 8).map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl bg-[#F5F7FA] px-3 py-2 flex items-center justify-between gap-2 text-[11.5px]"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#202A35] truncate">{log.action}</p>
                    <p className="text-[#5E6D7E] truncate">{log.details}</p>
                  </div>
                  <span className="text-[10.5px] text-[#778391] shrink-0">
                    {log.actorEmail.split('@')[0]}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
