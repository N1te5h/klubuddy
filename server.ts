import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB per file

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const validExt = ext === '.pdf' || ext === '.jpg' || ext === '.jpeg' || ext === '.png';
    if (ALLOWED_MIME_TYPES.has(file.mimetype) && validExt) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, JPG, and PNG question paper files are accepted.'));
    }
  },
});

const ocrResponseSchema = {
  type: Type.OBJECT,
  properties: {
    subjectName: { type: Type.STRING },
    subjectCode: { type: Type.STRING },
    program: { type: Type.STRING },
    branch: { type: Type.STRING },
    semester: { type: Type.STRING },
    academicYear: { type: Type.STRING },
    examType: {
      type: Type.STRING,
      enum: ['Mid-Semester', 'End-Semester', 'Supplementary', 'Special Examination', 'Other', ''],
    },
    examYear: { type: Type.STRING },
    examDate: { type: Type.STRING },
    maximumMarks: { type: Type.NUMBER, nullable: true },
    duration: { type: Type.STRING },
    paperTitle: { type: Type.STRING },
    extractedText: { type: Type.STRING },
    overallConfidence: { type: Type.NUMBER },
    uncertainSpans: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          section: { type: Type.STRING },
          questionNumber: { type: Type.STRING },
          questionText: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          marks: { type: Type.NUMBER, nullable: true },
          equationsOrDiagramNotes: { type: Type.STRING },
          isUncertain: { type: Type.BOOLEAN },
          confidence: { type: Type.NUMBER },
        },
        required: [
          'section',
          'questionNumber',
          'questionText',
          'options',
          'marks',
          'equationsOrDiagramNotes',
          'isUncertain',
          'confidence',
        ],
      },
    },
  },
  required: [
    'subjectName',
    'subjectCode',
    'program',
    'branch',
    'semester',
    'academicYear',
    'examType',
    'examYear',
    'examDate',
    'maximumMarks',
    'duration',
    'paperTitle',
    'extractedText',
    'overallConfidence',
    'uncertainSpans',
    'questions',
  ],
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function createServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'klef-study-hub',
      ocrConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  // Server-side Gemini OCR & Question Paper Structured Extraction
  app.post('/api/pyq/ocr', (req: Request, res: Response, next: NextFunction) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        const msg = err instanceof Error ? err.message : 'File upload rejected.';
        res.status(400).json({ error: msg });
        return;
      }
      next();
    });
  }, async (req: Request, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'No question paper PDF or image file provided.' });
        return;
      }

      const ai = getGeminiClient();
      const mimeType =
        file.mimetype === 'image/jpg' ? 'image/jpeg' : file.mimetype;
      const base64Data = file.buffer.toString('base64');

      const prompt = [
        'You are a strict academic OCR and metadata extraction engine for KLEF (Koneru Lakshmaiah Education Foundation) previous year question papers.',
        'Analyze the attached question paper document faithfully.',
        'STRICT ACCURACY RULES:',
        '1. NEVER invent, guess, or fabricate missing metadata (subjectName, subjectCode, examYear, examDate, duration, maximumMarks, semester, branch, program). If a field is not visibly printed on the paper, return an empty string "" (or null for maximumMarks / question marks).',
        '2. Extract all printed sections (e.g., Section A, Section B, Section C), question numbers, full question text, MCQ options (if present), and printed marks per question.',
        '3. Preserve mathematical equations cleanly using readable LaTeX or Unicode notation and describe any diagrams/figures in equationsOrDiagramNotes when present.',
        '4. Mark isUncertain=true and list unreadable/blurry fragments in uncertainSpans if handwriting, faded print, or cut-off margins make any text uncertain.',
        '5. Estimate honest overallConfidence (0 to 100) and per-question confidence (0 to 100).',
        '6. For examType, map only if clearly indicated on the paper to one of: Mid-Semester, End-Semester, Supplementary, Special Examination, Other, or "" if unknown.',
        '7. Return strictly valid JSON matching the provided schema.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: ocrResponseSchema,
        },
      });

      const rawText = response.text;
      if (!rawText) {
        res.status(502).json({ error: 'Empty OCR response returned from AI engine.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        ok: true,
        extraction: parsed,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to process OCR extraction.';
      console.error('[/api/pyq/ocr] error:', message);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KLEF Study Hub server listening on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
