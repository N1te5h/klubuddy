import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from '../lib/firebase';
import type {
  AuditLogEntry,
  BookmarkRecord,
  CampusDatasetRecord,
  ExamType,
  OcrExtractionResult,
  PyqPaper,
  PyqQuestion,
  PyqReport,
  StudyMaterial,
  UploadJob,
} from '../types/klu';

export const SUPER_ADMIN_EMAIL = 'localbuildhelp@gmail.com';

function sanitizeId(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

function clamp(value: string | undefined | null, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

function formatTs(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export async function checkIsVerifiedAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function computeFileSha256(file: Blob): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = Array.from(new Uint8Array(digest));
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function findDuplicatePaperByHash(fileHash: string): Promise<PyqPaper | null> {
  try {
    const q = query(
      collection(db, 'pyqPapers'),
      where('fileHash', '==', fileHash),
      limit(1),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return mapDocToPyqPaper(d.id, d.data());
  } catch {
    return null;
  }
}

export async function uploadStudyFileToStorage(
  folder: 'pyqs' | 'study-materials',
  file: File,
  onProgress?: (pct: number) => void,
): Promise<{ fileUrl: string; storagePath: string }> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  const storagePath = `${folder}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'application/octet-stream',
    });
    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (err) => {
        reject(err);
      },
      async () => {
        try {
          const fileUrl = await getDownloadURL(task.snapshot.ref);
          resolve({ fileUrl, storagePath });
        } catch (err) {
          reject(err);
        }
      },
    );
  });
}

export async function runServerOcrExtraction(file: File): Promise<OcrExtractionResult> {
  const form = new FormData();
  form.append('file', file);

  const response = await fetch('/api/pyq/ocr', {
    method: 'POST',
    body: form,
  });

  const data = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    extraction?: OcrExtractionResult;
  };

  if (!response.ok || !data.extraction) {
    throw new Error(data.error || `OCR extraction failed (${response.status}).`);
  }

  return data.extraction;
}

function mapDocToPyqPaper(id: string, d: Record<string, unknown>): PyqPaper {
  return {
    id,
    universityName: 'KLEF',
    academicYear: String(d.academicYear ?? ''),
    program: String(d.program ?? ''),
    branch: String(d.branch ?? ''),
    applicableBranches: Array.isArray(d.applicableBranches)
      ? d.applicableBranches.map(String)
      : [],
    semester: String(d.semester ?? ''),
    subjectName: String(d.subjectName ?? ''),
    subjectCode: String(d.subjectCode ?? ''),
    examType: (String(d.examType ?? '') as ExamType) || '',
    examYear: String(d.examYear ?? ''),
    examDate: String(d.examDate ?? ''),
    maximumMarks: typeof d.maximumMarks === 'number' ? d.maximumMarks : null,
    duration: String(d.duration ?? ''),
    paperTitle: String(d.paperTitle ?? d.fileName ?? 'Question Paper'),
    fileUrl: String(d.fileUrl ?? ''),
    storagePath: String(d.storagePath ?? ''),
    fileName: String(d.fileName ?? ''),
    fileType: d.fileType === 'image' ? 'image' : 'pdf',
    fileSizeBytes: typeof d.fileSizeBytes === 'number' ? d.fileSizeBytes : 0,
    fileHash: String(d.fileHash ?? ''),
    extractedText: String(d.extractedText ?? ''),
    ocrConfidence: typeof d.ocrConfidence === 'number' ? d.ocrConfidence : null,
    uncertainSpans: Array.isArray(d.uncertainSpans)
      ? d.uncertainSpans.map(String)
      : [],
    ocrStatus: (d.ocrStatus as PyqPaper['ocrStatus']) || 'pending',
    workflowStatus: (d.workflowStatus as PyqPaper['workflowStatus']) || 'uploaded',
    approvalStatus: (d.approvalStatus as PyqPaper['approvalStatus']) || 'pending',
    publicationStatus: (d.publicationStatus as PyqPaper['publicationStatus']) || 'draft',
    uploadedByUid: String(d.uploadedByUid ?? ''),
    uploadedByEmail: String(d.uploadedByEmail ?? ''),
    createdAt: formatTs(d.createdAt),
    updatedAt: formatTs(d.updatedAt),
  };
}

function mapDocToQuestion(id: string, d: Record<string, unknown>): PyqQuestion {
  return {
    id,
    paperId: String(d.paperId ?? ''),
    paperTitle: String(d.paperTitle ?? ''),
    universityName: 'KLEF',
    subjectName: String(d.subjectName ?? ''),
    subjectCode: String(d.subjectCode ?? ''),
    program: String(d.program ?? ''),
    branch: String(d.branch ?? ''),
    semester: String(d.semester ?? ''),
    academicYear: String(d.academicYear ?? ''),
    examType: String(d.examType ?? ''),
    examYear: String(d.examYear ?? ''),
    section: String(d.section ?? ''),
    questionNumber: String(d.questionNumber ?? ''),
    questionText: String(d.questionText ?? ''),
    options: Array.isArray(d.options) ? d.options.map(String) : [],
    marks: typeof d.marks === 'number' ? d.marks : null,
    equationsOrDiagramNotes: String(d.equationsOrDiagramNotes ?? ''),
    isUncertain: Boolean(d.isUncertain),
    ocrConfidence: typeof d.ocrConfidence === 'number' ? d.ocrConfidence : null,
    verificationStatus: (d.verificationStatus as PyqQuestion['verificationStatus']) || 'pending',
    publicationStatus: (d.publicationStatus as PyqQuestion['publicationStatus']) || 'draft',
    sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 0,
    createdAt: formatTs(d.createdAt),
    updatedAt: formatTs(d.updatedAt),
  };
}

function mapDocToStudyMaterial(id: string, d: Record<string, unknown>): StudyMaterial {
  return {
    id,
    universityName: 'KLEF',
    title: String(d.title ?? ''),
    unitLabel: String(d.unitLabel ?? ''),
    subjectCode: String(d.subjectCode ?? ''),
    subjectName: String(d.subjectName ?? ''),
    program: String(d.program ?? ''),
    branch: String(d.branch ?? ''),
    semester: String(d.semester ?? ''),
    academicYear: String(d.academicYear ?? ''),
    materialType: (d.materialType as StudyMaterial['materialType']) || 'Notes',
    fileUrl: String(d.fileUrl ?? ''),
    storagePath: String(d.storagePath ?? ''),
    fileName: String(d.fileName ?? ''),
    fileType: d.fileType === 'image' ? 'image' : 'pdf',
    fileSizeBytes: typeof d.fileSizeBytes === 'number' ? d.fileSizeBytes : 0,
    publicationStatus: (d.publicationStatus as StudyMaterial['publicationStatus']) || 'draft',
    uploadedByUid: String(d.uploadedByUid ?? ''),
    createdAt: formatTs(d.createdAt),
    updatedAt: formatTs(d.updatedAt),
  };
}

export async function fetchPublishedPyqPapers(maxItems = 150): Promise<PyqPaper[]> {
  try {
    const q = query(
      collection(db, 'pyqPapers'),
      where('approvalStatus', '==', 'approved'),
      where('publicationStatus', '==', 'published'),
      limit(maxItems),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToPyqPaper(d.id, d.data()))
      .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pyqPapers');
  }
}

export async function fetchAdminPyqPapers(maxItems = 250): Promise<PyqPaper[]> {
  try {
    const q = query(
      collection(db, 'pyqPapers'),
      orderBy('createdAt', 'desc'),
      limit(maxItems),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDocToPyqPaper(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pyqPapers');
  }
}

export async function createPyqPaperRecord(
  paper: Omit<PyqPaper, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Verified Google Admin login required.');
  const paperId = sanitizeId(`pyq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  try {
    await setDoc(doc(db, 'pyqPapers', paperId), {
      universityName: 'KLEF',
      academicYear: clamp(paper.academicYear, 32),
      program: clamp(paper.program, 64),
      branch: clamp(paper.branch, 64),
      applicableBranches: (paper.applicableBranches || []).slice(0, 20).map((b) => clamp(b, 48)),
      semester: clamp(paper.semester, 32),
      subjectName: clamp(paper.subjectName, 140),
      subjectCode: clamp(paper.subjectCode, 32),
      examType: paper.examType || '',
      examYear: clamp(paper.examYear, 16),
      examDate: clamp(paper.examDate, 32),
      maximumMarks: paper.maximumMarks,
      duration: clamp(paper.duration, 40),
      paperTitle: clamp(paper.paperTitle || paper.fileName, 180) || 'Question Paper',
      fileUrl: clamp(paper.fileUrl, 1200),
      storagePath: clamp(paper.storagePath, 512),
      fileName: clamp(paper.fileName, 200) || 'paper.pdf',
      fileType: paper.fileType,
      fileSizeBytes: paper.fileSizeBytes,
      fileHash: clamp(paper.fileHash, 128),
      extractedText: clamp(paper.extractedText, 120000),
      ocrConfidence: paper.ocrConfidence,
      uncertainSpans: (paper.uncertainSpans || []).slice(0, 100).map((s) => clamp(s, 300)),
      ocrStatus: paper.ocrStatus,
      workflowStatus: paper.workflowStatus,
      approvalStatus: paper.approvalStatus,
      publicationStatus: paper.publicationStatus,
      uploadedByUid: uid,
      uploadedByEmail: clamp(auth.currentUser?.email ?? paper.uploadedByEmail, 140),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return paperId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `pyqPapers/${paperId}`);
  }
}

export async function updatePyqPaperRecord(
  paperId: string,
  patch: Partial<PyqPaper>,
): Promise<void> {
  const cleanId = sanitizeId(paperId);
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.academicYear !== undefined) payload.academicYear = clamp(patch.academicYear, 32);
    if (patch.program !== undefined) payload.program = clamp(patch.program, 64);
    if (patch.branch !== undefined) payload.branch = clamp(patch.branch, 64);
    if (patch.applicableBranches !== undefined) {
      payload.applicableBranches = patch.applicableBranches.slice(0, 20).map((b) => clamp(b, 48));
    }
    if (patch.semester !== undefined) payload.semester = clamp(patch.semester, 32);
    if (patch.subjectName !== undefined) payload.subjectName = clamp(patch.subjectName, 140);
    if (patch.subjectCode !== undefined) payload.subjectCode = clamp(patch.subjectCode, 32);
    if (patch.examType !== undefined) payload.examType = patch.examType;
    if (patch.examYear !== undefined) payload.examYear = clamp(patch.examYear, 16);
    if (patch.examDate !== undefined) payload.examDate = clamp(patch.examDate, 32);
    if (patch.maximumMarks !== undefined) payload.maximumMarks = patch.maximumMarks;
    if (patch.duration !== undefined) payload.duration = clamp(patch.duration, 40);
    if (patch.paperTitle !== undefined) payload.paperTitle = clamp(patch.paperTitle, 180) || 'Question Paper';
    if (patch.fileUrl !== undefined) payload.fileUrl = clamp(patch.fileUrl, 1200);
    if (patch.storagePath !== undefined) payload.storagePath = clamp(patch.storagePath, 512);
    if (patch.extractedText !== undefined) payload.extractedText = clamp(patch.extractedText, 120000);
    if (patch.ocrConfidence !== undefined) payload.ocrConfidence = patch.ocrConfidence;
    if (patch.uncertainSpans !== undefined) {
      payload.uncertainSpans = patch.uncertainSpans.slice(0, 100).map((s) => clamp(s, 300));
    }
    if (patch.ocrStatus !== undefined) payload.ocrStatus = patch.ocrStatus;
    if (patch.workflowStatus !== undefined) payload.workflowStatus = patch.workflowStatus;
    if (patch.approvalStatus !== undefined) payload.approvalStatus = patch.approvalStatus;
    if (patch.publicationStatus !== undefined) payload.publicationStatus = patch.publicationStatus;

    await updateDoc(doc(db, 'pyqPapers', cleanId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pyqPapers/${cleanId}`);
  }
}

export async function deletePyqPaperWithQuestions(paperId: string): Promise<void> {
  const cleanId = sanitizeId(paperId);
  try {
    const qSnap = await getDocs(
      query(collection(db, 'pyqQuestions'), where('paperId', '==', cleanId), limit(450)),
    );
    const batch = writeBatch(db);
    for (const qDoc of qSnap.docs) {
      batch.delete(qDoc.ref);
    }
    batch.delete(doc(db, 'pyqPapers', cleanId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `pyqPapers/${cleanId}`);
  }
}

export async function fetchQuestionsForPaper(
  paperId: string,
  isAdmin: boolean,
): Promise<PyqQuestion[]> {
  const cleanId = sanitizeId(paperId);
  try {
    const q = isAdmin
      ? query(collection(db, 'pyqQuestions'), where('paperId', '==', cleanId), limit(300))
      : query(
          collection(db, 'pyqQuestions'),
          where('paperId', '==', cleanId),
          where('verificationStatus', '==', 'verified'),
          where('publicationStatus', '==', 'published'),
          limit(300),
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToQuestion(d.id, d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pyqQuestions');
  }
}

export async function fetchPublishedQuestions(maxItems = 250): Promise<PyqQuestion[]> {
  try {
    const q = query(
      collection(db, 'pyqQuestions'),
      where('verificationStatus', '==', 'verified'),
      where('publicationStatus', '==', 'published'),
      limit(maxItems),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDocToQuestion(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pyqQuestions');
  }
}

export async function savePaperQuestions(
  paper: PyqPaper,
  questions: Omit<PyqQuestion, 'id' | 'createdAt' | 'updatedAt'>[],
): Promise<void> {
  try {
    const existing = await getDocs(
      query(collection(db, 'pyqQuestions'), where('paperId', '==', paper.id), limit(450)),
    );
    const batch = writeBatch(db);
    for (const d of existing.docs) {
      batch.delete(d.ref);
    }
    questions.slice(0, 250).forEach((qItem, idx) => {
      const qId = sanitizeId(`${paper.id}_q_${idx + 1}_${Date.now()}`);
      batch.set(doc(db, 'pyqQuestions', qId), {
        paperId: paper.id,
        paperTitle: clamp(paper.paperTitle, 180),
        universityName: 'KLEF',
        subjectName: clamp(qItem.subjectName || paper.subjectName, 140),
        subjectCode: clamp(qItem.subjectCode || paper.subjectCode, 32),
        program: clamp(qItem.program || paper.program, 64),
        branch: clamp(qItem.branch || paper.branch, 64),
        semester: clamp(qItem.semester || paper.semester, 32),
        academicYear: clamp(qItem.academicYear || paper.academicYear, 32),
        examType: clamp(qItem.examType || paper.examType, 40),
        examYear: clamp(qItem.examYear || paper.examYear, 16),
        section: clamp(qItem.section, 40),
        questionNumber: clamp(qItem.questionNumber, 24),
        questionText: clamp(qItem.questionText, 6000) || '(Empty question)',
        options: (qItem.options || []).slice(0, 10).map((opt) => clamp(opt, 500)),
        marks: qItem.marks,
        equationsOrDiagramNotes: clamp(qItem.equationsOrDiagramNotes, 1000),
        isUncertain: Boolean(qItem.isUncertain),
        ocrConfidence: qItem.ocrConfidence,
        verificationStatus: qItem.verificationStatus,
        publicationStatus: qItem.publicationStatus,
        sortOrder: idx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'pyqQuestions');
  }
}

export async function syncPaperQuestionsPublication(
  paperId: string,
  verificationStatus: 'pending' | 'verified' | 'rejected',
  publicationStatus: 'draft' | 'published' | 'archived',
): Promise<void> {
  try {
    const snap = await getDocs(
      query(collection(db, 'pyqQuestions'), where('paperId', '==', paperId), limit(300)),
    );
    if (snap.empty) return;
    const batch = writeBatch(db);
    for (const d of snap.docs) {
      batch.update(d.ref, {
        verificationStatus,
        publicationStatus,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'pyqQuestions');
  }
}

export async function fetchStudyMaterials(
  isAdmin: boolean,
  maxItems = 150,
): Promise<StudyMaterial[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'studyMaterials'), orderBy('createdAt', 'desc'), limit(maxItems))
      : query(
          collection(db, 'studyMaterials'),
          where('publicationStatus', '==', 'published'),
          limit(maxItems),
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDocToStudyMaterial(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'studyMaterials');
  }
}

export async function createStudyMaterial(
  mat: Omit<StudyMaterial, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Verified Google Admin login required.');
  const matId = sanitizeId(`mat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  try {
    await setDoc(doc(db, 'studyMaterials', matId), {
      universityName: 'KLEF',
      title: clamp(mat.title, 180) || 'Study Material',
      unitLabel: clamp(mat.unitLabel, 64),
      subjectCode: clamp(mat.subjectCode, 32),
      subjectName: clamp(mat.subjectName, 140),
      program: clamp(mat.program, 64),
      branch: clamp(mat.branch, 64),
      semester: clamp(mat.semester, 32),
      academicYear: clamp(mat.academicYear, 32),
      materialType: mat.materialType,
      fileUrl: clamp(mat.fileUrl, 1200),
      storagePath: clamp(mat.storagePath, 512),
      fileName: clamp(mat.fileName, 200) || 'material.pdf',
      fileType: mat.fileType,
      fileSizeBytes: mat.fileSizeBytes,
      publicationStatus: mat.publicationStatus,
      uploadedByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return matId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `studyMaterials/${matId}`);
  }
}

export async function deleteStudyMaterial(materialId: string): Promise<void> {
  const cleanId = sanitizeId(materialId);
  try {
    await deleteDoc(doc(db, 'studyMaterials', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `studyMaterials/${cleanId}`);
  }
}

const LOCAL_BOOKMARK_PREFIX = 'klef_bookmarks_v1_';

export async function fetchUserBookmarks(
  regNo: string,
  uid?: string | null,
): Promise<BookmarkRecord[]> {
  let local: BookmarkRecord[] = [];
  try {
    const raw = localStorage.getItem(`${LOCAL_BOOKMARK_PREFIX}${regNo.toUpperCase()}`);
    if (raw) local = JSON.parse(raw) as BookmarkRecord[];
  } catch {
    local = [];
  }

  if (!uid || !auth.currentUser?.emailVerified) return local;
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'bookmarks'), limit(150)),
    );
    const remote: BookmarkRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        paperId: String(data.paperId ?? d.id),
        paperTitle: String(data.paperTitle ?? ''),
        subjectCode: String(data.subjectCode ?? ''),
        subjectName: String(data.subjectName ?? ''),
        examType: String(data.examType ?? ''),
        examYear: String(data.examYear ?? ''),
        createdAt: formatTs(data.createdAt),
      };
    });
    localStorage.setItem(`${LOCAL_BOOKMARK_PREFIX}${regNo.toUpperCase()}`, JSON.stringify(remote));
    return remote;
  } catch {
    return local;
  }
}

export async function toggleBookmarkPaper(
  regNo: string,
  paper: PyqPaper,
  currentlyBookmarked: boolean,
): Promise<BookmarkRecord[]> {
  const existing = await fetchUserBookmarks(regNo, auth.currentUser?.uid);
  const uid = auth.currentUser?.uid;
  const isVerifiedRemote = Boolean(uid && auth.currentUser?.emailVerified);

  let nextList: BookmarkRecord[];
  if (currentlyBookmarked) {
    nextList = existing.filter((b) => b.paperId !== paper.id);
    if (isVerifiedRemote && uid) {
      try {
        await deleteDoc(doc(db, 'users', uid, 'bookmarks', sanitizeId(paper.id)));
      } catch {
        // Local bookmark updated even if parent user doc hasn't been synced yet
      }
    }
  } else {
    const item: BookmarkRecord = {
      id: paper.id,
      ownerId: uid || `stu-${regNo}`,
      paperId: paper.id,
      paperTitle: paper.paperTitle,
      subjectCode: paper.subjectCode,
      subjectName: paper.subjectName,
      examType: paper.examType,
      examYear: paper.examYear,
      createdAt: new Date().toISOString(),
    };
    nextList = [item, ...existing.filter((b) => b.paperId !== paper.id)];
    if (isVerifiedRemote && uid) {
      try {
        await setDoc(doc(db, 'users', uid, 'bookmarks', sanitizeId(paper.id)), {
          ownerId: uid,
          paperId: sanitizeId(paper.id),
          paperTitle: clamp(paper.paperTitle, 180),
          subjectCode: clamp(paper.subjectCode, 32),
          subjectName: clamp(paper.subjectName, 140),
          examType: clamp(paper.examType, 40),
          examYear: clamp(paper.examYear, 16),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-fatal fallback
      }
    }
  }

  try {
    localStorage.setItem(`${LOCAL_BOOKMARK_PREFIX}${regNo.toUpperCase()}`, JSON.stringify(nextList));
  } catch {
    // Ignore quota errors
  }
  return nextList;
}

export async function submitPyqReport(params: {
  paperId: string;
  paperTitle: string;
  reporterRegNo: string;
  reason: PyqReport['reason'];
  details: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Please sign in with Google to submit a verified issue report.');
  }
  const reportId = sanitizeId(`rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  try {
    await setDoc(doc(db, 'pyqReports', reportId), {
      paperId: sanitizeId(params.paperId),
      paperTitle: clamp(params.paperTitle, 180),
      reporterUid: user.uid,
      reporterRegNo: clamp(params.reporterRegNo, 24),
      reason: params.reason,
      details: clamp(params.details, 1000) || 'Reported issue',
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `pyqReports/${reportId}`);
  }
}

export async function fetchAdminReports(): Promise<PyqReport[]> {
  try {
    const q = query(collection(db, 'pyqReports'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        paperId: String(data.paperId ?? ''),
        paperTitle: String(data.paperTitle ?? ''),
        reporterUid: String(data.reporterUid ?? ''),
        reporterRegNo: String(data.reporterRegNo ?? ''),
        reason: (data.reason as PyqReport['reason']) || 'other',
        details: String(data.details ?? ''),
        status: (data.status as PyqReport['status']) || 'open',
        createdAt: formatTs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pyqReports');
  }
}

export async function updatePyqReportStatus(
  reportId: string,
  status: PyqReport['status'],
): Promise<void> {
  const cleanId = sanitizeId(reportId);
  try {
    await updateDoc(doc(db, 'pyqReports', cleanId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pyqReports/${cleanId}`);
  }
}

export async function createUploadJob(
  job: Omit<UploadJob, 'id' | 'createdAt' | 'createdByUid'>,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Verified Admin session required.');
  const jobId = sanitizeId(`job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  try {
    await setDoc(doc(db, 'uploadJobs', jobId), {
      jobType: job.jobType,
      datasetType: clamp(job.datasetType, 40),
      fileName: clamp(job.fileName, 200) || 'import',
      totalItems: job.totalItems,
      processedItems: job.processedItems,
      errorCount: job.errorCount,
      status: job.status,
      summary: clamp(job.summary, 1000),
      createdByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return jobId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `uploadJobs/${jobId}`);
  }
}

export async function updateUploadJob(
  jobId: string,
  patch: Partial<Pick<UploadJob, 'processedItems' | 'errorCount' | 'status' | 'summary'>>,
): Promise<void> {
  const cleanId = sanitizeId(jobId);
  try {
    await updateDoc(doc(db, 'uploadJobs', cleanId), {
      ...patch,
      ...(patch.summary !== undefined ? { summary: clamp(patch.summary, 1000) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `uploadJobs/${cleanId}`);
  }
}

export async function fetchAdminUploadJobs(): Promise<UploadJob[]> {
  try {
    const q = query(collection(db, 'uploadJobs'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        jobType: (data.jobType as UploadJob['jobType']) || 'data_import',
        datasetType: String(data.datasetType ?? ''),
        fileName: String(data.fileName ?? ''),
        totalItems: Number(data.totalItems ?? 0),
        processedItems: Number(data.processedItems ?? 0),
        errorCount: Number(data.errorCount ?? 0),
        status: (data.status as UploadJob['status']) || 'pending',
        summary: String(data.summary ?? ''),
        createdByUid: String(data.createdByUid ?? ''),
        createdAt: formatTs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'uploadJobs');
  }
}

export async function recordAuditLog(params: {
  action: string;
  targetType: string;
  targetId?: string;
  details?: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const logId = sanitizeId(`log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  try {
    await setDoc(doc(db, 'auditLogs', logId), {
      actorUid: user.uid,
      actorEmail: clamp(user.email, 140),
      action: clamp(params.action, 80),
      targetType: clamp(params.targetType, 40),
      targetId: clamp(params.targetId, 128),
      details: clamp(params.details, 600),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Audit logging should not crash user flow
  }
}

export async function fetchAdminAuditLogs(): Promise<AuditLogEntry[]> {
  try {
    const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        actorUid: String(data.actorUid ?? ''),
        actorEmail: String(data.actorEmail ?? ''),
        action: String(data.action ?? ''),
        targetType: String(data.targetType ?? ''),
        targetId: String(data.targetId ?? ''),
        details: String(data.details ?? ''),
        createdAt: formatTs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'auditLogs');
  }
}

export async function fetchCampusDatasets(
  datasetType?: CampusDatasetRecord['datasetType'],
  isAdmin = false,
): Promise<CampusDatasetRecord[]> {
  try {
    const col = collection(db, 'campusDatasets');
    const q = datasetType
      ? isAdmin
        ? query(col, where('datasetType', '==', datasetType), limit(250))
        : query(
            col,
            where('datasetType', '==', datasetType),
            where('publicationStatus', '==', 'published'),
            limit(250),
          )
      : isAdmin
      ? query(col, limit(250))
      : query(col, where('publicationStatus', '==', 'published'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        datasetType: (data.datasetType as CampusDatasetRecord['datasetType']) || 'subjects',
        title: String(data.title ?? ''),
        regNo: String(data.regNo ?? ''),
        program: String(data.program ?? ''),
        branch: String(data.branch ?? ''),
        semester: String(data.semester ?? ''),
        code: String(data.code ?? ''),
        category: String(data.category ?? ''),
        dateLabel: String(data.dateLabel ?? ''),
        roomOrVenue: String(data.roomOrVenue ?? ''),
        amountLabel: String(data.amountLabel ?? ''),
        statusLabel: String(data.statusLabel ?? ''),
        details: String(data.details ?? ''),
        importJobId: String(data.importJobId ?? ''),
        publicationStatus: (data.publicationStatus as CampusDatasetRecord['publicationStatus']) || 'published',
        uploadedByUid: String(data.uploadedByUid ?? ''),
        createdAt: formatTs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'campusDatasets');
  }
}

export async function createCampusDatasetBatch(
  records: Omit<CampusDatasetRecord, 'id' | 'createdAt' | 'uploadedByUid'>[],
): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Verified Admin session required.');
  let count = 0;
  for (let i = 0; i < records.length; i += 400) {
    const chunk = records.slice(i, i + 400);
    const batch = writeBatch(db);
    chunk.forEach((rec, idx) => {
      const id = sanitizeId(`ds_${Date.now()}_${i + idx}_${Math.random().toString(36).slice(2, 6)}`);
      batch.set(doc(db, 'campusDatasets', id), {
        datasetType: rec.datasetType,
        title: clamp(rec.title, 180) || 'Record',
        regNo: clamp(rec.regNo, 24),
        program: clamp(rec.program, 64),
        branch: clamp(rec.branch, 64),
        semester: clamp(rec.semester, 32),
        code: clamp(rec.code, 32),
        category: clamp(rec.category, 64),
        dateLabel: clamp(rec.dateLabel, 48),
        roomOrVenue: clamp(rec.roomOrVenue, 64),
        amountLabel: clamp(rec.amountLabel, 48),
        statusLabel: clamp(rec.statusLabel, 48),
        details: clamp(rec.details, 2000),
        importJobId: clamp(rec.importJobId, 128),
        publicationStatus: rec.publicationStatus,
        uploadedByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    });
    await batch.commit();
  }
  return count;
}

export async function rollbackImportJobRecords(jobId: string): Promise<number> {
  const cleanId = sanitizeId(jobId);
  try {
    const snap = await getDocs(
      query(collection(db, 'campusDatasets'), where('importJobId', '==', cleanId), limit(450)),
    );
    const batch = writeBatch(db);
    for (const d of snap.docs) {
      batch.delete(d.ref);
    }
    await batch.commit();
    await updateUploadJob(cleanId, {
      status: 'rolled_back',
      summary: `Rolled back ${snap.size} imported records.`,
    });
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `uploadJobs/${cleanId}`);
  }
}

export async function fetchAdminDashboardCounts(): Promise<{
  registeredUsers: number;
  pyqPapers: number;
  pyqQuestions: number;
  studyMaterials: number;
  pendingPapers: number;
  openReports: number;
}> {
  const [usersSnap, papersSnap, questionsSnap, matsSnap, pendingSnap, reportsSnap] =
    await Promise.all([
      getCountFromServer(collection(db, 'users')).catch(() => null),
      getCountFromServer(collection(db, 'pyqPapers')).catch(() => null),
      getCountFromServer(collection(db, 'pyqQuestions')).catch(() => null),
      getCountFromServer(collection(db, 'studyMaterials')).catch(() => null),
      getCountFromServer(
        query(collection(db, 'pyqPapers'), where('approvalStatus', '==', 'pending')),
      ).catch(() => null),
      getCountFromServer(
        query(collection(db, 'pyqReports'), where('status', '==', 'open')),
      ).catch(() => null),
    ]);

  return {
    registeredUsers: usersSnap?.data().count ?? 0,
    pyqPapers: papersSnap?.data().count ?? 0,
    pyqQuestions: questionsSnap?.data().count ?? 0,
    studyMaterials: matsSnap?.data().count ?? 0,
    pendingPapers: pendingSnap?.data().count ?? 0,
    openReports: reportsSnap?.data().count ?? 0,
  };
}
