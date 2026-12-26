import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import dotenv from 'dotenv';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  getGeminiClient,
  GEMINI_TEXT_MODEL,
  GEMINI_FRAME_MODEL,
  mapGeminiError,
} from './server/gemini.ts';
import { detectPipelineCapabilities } from './server/pipeline.ts';
import {
  clearAllInvestigations,
  deleteInvestigationById,
  listInvestigations,
  saveInvestigation,
  type StoredInvestigation,
} from './server/store.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Safe upload confinement directory
const UPLOAD_DIR = path.resolve(process.cwd(), 'tmp_uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'video/x-msvideo',
  'video/x-matroska',
]);

const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.mov', '.webm', '.avi', '.mkv']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_VIDEO_EXTS.has(ext) ? ext : '.bin';
    const token = crypto.randomBytes(12).toString('hex');
    cb(null, `upload_${Date.now()}_${token}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 28 * 1024 * 1024, // Keep within typical cloud proxy body limits
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_VIDEO_MIMES.has(file.mimetype) || ALLOWED_VIDEO_EXTS.has(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported video format. Please upload MP4, MOV, WebM, AVI, or MKV.'));
    }
  },
});

app.use(express.json({ limit: '16mb' }));

// Health & pipeline capabilities endpoint
app.get('/api/system/capabilities', (_req, res) => {
  res.json(detectPipelineCapabilities());
});

// Persistent Investigations API
app.get('/api/investigations', (_req, res) => {
  try {
    const investigations = listInvestigations();
    return res.json({ ok: true, investigations });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load investigations.',
    });
  }
});

const saveInvestigationSchema = z.object({
  id: z.string().min(3).max(60),
  filename: z.string().min(1).max(200),
  fileSizeBytes: z.number().nonnegative().nullable(),
  durationSec: z.number().nonnegative().nullable(),
  resolution: z.string().max(40).nullable(),
  location: z.object({
    label: z.string().min(1).max(240),
    latitude: z.number().min(-90).max(90).nullable(),
    longitude: z.number().min(-180).max(180).nullable(),
    isUnspecified: z.boolean(),
    roadContext: z.string().max(400).optional(),
  }),
  investigationDate: z.string().min(4).max(40),
  createdAt: z.string().min(4).max(60),
  processingStatus: z.enum([
    'Completed',
    'Completed (Frame-Assist Fallback)',
    'Pending',
    'Failed',
  ]),
  analysisMode: z.enum(['demo', 'gemini_frame_assist', 'metadata_only']),
  isDemoData: z.boolean(),
  detectedRoadUsersTotal: z.number().int().nonnegative(),
  detectedByType: z.array(
    z.object({
      type: z.enum(['pedestrian', 'bicycle', 'motorcycle', 'car', 'bus', 'truck']),
      count: z.number().int().nonnegative(),
      notes: z.string().max(500).optional(),
    })
  ),
  conflictEvents: z.array(z.record(z.string(), z.unknown())),
  overallSeverity: z.enum(['High', 'Medium', 'Low']),
  riskSummary: z.string().max(2000),
  evidenceSummary: z.string().max(4000),
  uncertaintySummary: z.string().max(2000),
  additionalInfoNeeded: z.array(z.string().max(400)).max(20),
  pipelineStages: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      status: z.string(),
      detail: z.string(),
      engine: z.string().optional(),
    })
  ),
  thumbnailUrl: z.string().max(2_000_000).optional(),
  sampleFrameUrls: z.array(z.string().max(2_000_000)).max(3).optional(),
  analysisEngineNote: z.string().max(1000),
});

app.post('/api/investigations', (req, res) => {
  const parsed = saveInvestigationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid investigation record payload.',
      details: parsed.error.flatten().fieldErrors,
    });
  }
  try {
    const saved = saveInvestigation(parsed.data as StoredInvestigation);
    return res.status(201).json({ ok: true, investigation: saved });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to save investigation.',
    });
  }
});

app.delete('/api/investigations/:id', (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!id) {
    return res.status(400).json({ error: 'Missing investigation ID.' });
  }
  try {
    const deleted = deleteInvestigationById(id);
    if (!deleted) {
      return res.status(404).json({ error: `Investigation ${id} not found.` });
    }
    return res.json({ ok: true, id });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to delete investigation.',
    });
  }
});

app.delete('/api/investigations', (_req, res) => {
  try {
    clearAllInvestigations();
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to clear investigations.',
    });
  }
});

// Secure video upload validation endpoint (validates format & size, then removes temp file to avoid unbounded storage)
app.post('/api/video/upload', (req, res) => {
  upload.single('video')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          error:
            'Video exceeds direct upload validation limit (28 MB). Larger clips should be validated via metadata mode while frames are extracted locally.',
        });
      }
      return res.status(400).json({ error: `Upload error: ${err.message}` });
    }
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No video file received.' });
    }

    const resolvedPath = path.resolve(req.file.path);
    if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep)) {
      return res.status(400).json({ error: 'Invalid upload path.' });
    }

    const fileInfo = {
      uploadId: crypto.randomBytes(6).toString('hex').toUpperCase(),
      originalName: path.basename(req.file.originalname).slice(0, 120),
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      validatedAt: new Date().toISOString(),
    };

    // Clean up temporary file immediately after server-side validation
    fs.unlink(resolvedPath, () => {});

    return res.json({
      ok: true,
      file: fileInfo,
      capabilities: detectPipelineCapabilities(),
    });
  });
});

// Metadata-only validation endpoint for videos larger than cloud proxy direct upload limit (>25 MB)
const metadataValidationSchema = z.object({
  filename: z.string().min(1).max(200),
  mimeType: z.string().max(120).optional().default(''),
  sizeBytes: z.number().positive().max(500 * 1024 * 1024),
});

app.post('/api/video/validate-metadata', (req, res) => {
  const parsed = metadataValidationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid video metadata.' });
  }
  const { filename, mimeType, sizeBytes } = parsed.data;
  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_VIDEO_MIMES.has(mimeType) && !ALLOWED_VIDEO_EXTS.has(ext)) {
    return res.status(400).json({
      error: 'Unsupported video format. Please upload MP4, MOV, WebM, AVI, or MKV.',
    });
  }
  return res.json({
    ok: true,
    file: {
      uploadId: crypto.randomBytes(6).toString('hex').toUpperCase(),
      originalName: path.basename(filename).slice(0, 120),
      mimeType: mimeType || 'video/mp4',
      sizeBytes,
      validatedAt: new Date().toISOString(),
    },
    capabilities: detectPipelineCapabilities(),
  });
});

// Schema validation for frame-assisted analysis
const analyzeFramesSchema = z.object({
  filename: z.string().min(1).max(160),
  locationLabel: z.string().max(180).optional().default(''),
  investigationDate: z.string().min(4).max(40),
  durationSec: z.number().min(0).max(7200).nullable().optional(),
  resolution: z.string().max(40).nullable().optional(),
  frames: z
    .array(
      z.object({
        timestampSec: z.number().min(0),
        dataUrl: z
          .string()
          .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/),
      })
    )
    .min(1)
    .max(6),
});

const FRAME_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    detectedRoadUsers: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['pedestrian', 'bicycle', 'motorcycle', 'car', 'bus', 'truck'],
          },
          count: { type: 'integer' },
          notes: { type: 'string' },
        },
        required: ['type', 'count', 'notes'],
      },
    },
    conflictEvents: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          timestampSec: { type: 'number' },
          interactionCategory: { type: 'string' },
          involvedUsers: {
            type: 'array',
            items: {
              type: 'string',
              enum: ['pedestrian', 'bicycle', 'motorcycle', 'car', 'bus', 'truck'],
            },
          },
          severity: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          relativeDistanceNote: { type: 'string' },
          movementNote: { type: 'string' },
          abruptChangeObserved: { type: 'boolean' },
          observedEvidence: { type: 'string' },
          modelInterpretation: { type: 'string' },
          uncertaintyNote: { type: 'string' },
          frameIndex: { type: 'integer' },
        },
        required: [
          'timestampSec',
          'interactionCategory',
          'involvedUsers',
          'severity',
          'relativeDistanceNote',
          'movementNote',
          'abruptChangeObserved',
          'observedEvidence',
          'modelInterpretation',
          'uncertaintyNote',
          'frameIndex',
        ],
      },
    },
    overallSeverity: { type: 'string', enum: ['High', 'Medium', 'Low'] },
    riskSummary: { type: 'string' },
    evidenceSummary: { type: 'string' },
    uncertaintySummary: { type: 'string' },
    additionalInfoNeeded: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: [
    'detectedRoadUsers',
    'conflictEvents',
    'overallSeverity',
    'riskSummary',
    'evidenceSummary',
    'uncertaintySummary',
    'additionalInfoNeeded',
  ],
};

app.post('/api/video/analyze-frames', async (req, res) => {
  const parsed = analyzeFramesSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid frame analysis payload.',
      details: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const ai = getGeminiClient();
    const { filename, locationLabel, investigationDate, durationSec, resolution, frames } =
      parsed.data;

    const contentBlocks: Array<
      | { type: 'text'; text: string }
      | { type: 'image'; mime_type: string; data: string }
    > = [];

    frames.forEach((frame, idx) => {
      const match = frame.dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
      if (match) {
        contentBlocks.push({
          type: 'text',
          text: `Frame ${idx} at timestamp ${frame.timestampSec.toFixed(1)}s:`,
        });
        contentBlocks.push({
          type: 'image',
          mime_type: match[1],
          data: match[2],
        });
      }
    });

    contentBlocks.push({
      type: 'text',
      text: `Analyze these sampled traffic video frames for potential road-safety conflicts.
File: ${filename}
Location provided: ${locationLabel || 'Location unavailable'}
Date: ${investigationDate}
Duration: ${durationSec !== null && durationSec !== undefined ? `${durationSec.toFixed(1)}s` : 'Unknown'}
Resolution: ${resolution || 'Unknown'}

Strict rules:
- Only describe road users genuinely visible in the provided frames. Never fabricate objects, speeds, GPS coordinates, or exact TTC numbers from still frames.
- Do not label every close vehicle as a near-miss. Flag an interaction only when geometry, crosswalk entry, trajectory alignment, or lane encroachment suggests a plausible conflict risk.
- Clearly separate observedEvidence (what is directly visible in the image) from modelInterpretation (possible risk meaning).
- State explicit uncertainty in uncertaintyNote and uncertaintySummary because sampled frames lack continuous optical tracking.`,
    });

    const interaction = await ai.interactions.create({
      model: GEMINI_FRAME_MODEL,
      input: contentBlocks,
      system_instruction:
        'You are a careful road safety engineer assisting with sampled-frame inspection in NEVERMISS. Be conservative, evidence-based, and never claim confirmed collision prediction or fabricated computer vision tracking IDs.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: FRAME_ANALYSIS_SCHEMA,
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      return res.status(502).json({ error: 'Model returned an empty response.' });
    }

    let report: unknown;
    try {
      report = JSON.parse(raw);
    } catch {
      return res.status(502).json({
        error: 'The AI inspection service returned malformed structured data. Please retry.',
      });
    }

    return res.json({
      ok: true,
      mode: 'gemini_frame_assist',
      report,
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

// AI Investigator conversational endpoint
const chatSchema = z.object({
  question: z.string().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(12)
    .optional()
    .default([]),
  contextSummary: z.string().max(18000),
  currentPage: z.string().max(80).optional().default('ai-investigator'),
});

app.post('/api/investigator/chat', async (req, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please provide a valid question.' });
  }

  try {
    const ai = getGeminiClient();
    const { question, history, contextSummary, currentPage } = parsed.data;

    const historyText = history
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Investigator' : 'Assistant'}: ${m.content}`)
      .join('\n\n');

    const prompt = `Current page: ${currentPage}

Recorded investigation context (ground truth for this session — note any records marked DEMO DATA):
${contextSummary}

${historyText ? `Prior conversation:\n${historyText}\n\n` : ''}User question: ${question}`;

    const interaction = await ai.interactions.create({
      model: GEMINI_TEXT_MODEL,
      input: prompt,
      system_instruction: `You are the NEVERMISS Investigator, an authoritative road-safety analyst.
Rules:
1. Ground every factual claim strictly in the provided investigation context. Cite Investigation IDs when referencing records.
2. Clearly distinguish DEMO DATA records from user-uploaded analyses.
3. Separate observed evidence from analytical interpretation.
4. Never invent detections, TTC numbers, GPS coordinates, or accident statistics.
5. If evidence is insufficient, explicitly state the uncertainty and specify what additional footage or measurements are needed.
6. Keep responses structured, clear, concise, and professional in plain English (no code comments, no markdown fluff overload).`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });

    const answer = interaction.output_text?.trim();
    if (!answer) {
      return res.status(502).json({ error: 'Empty response from AI Investigator.' });
    }
    return res.json({ ok: true, answer });
  } catch (err) {
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

// AI-assisted Intervention Planner endpoint
const interventionGenSchema = z.object({
  investigationContext: z.string().min(10).max(12000),
  locationLabel: z.string().max(180).optional().default('Location unavailable'),
});

const INTERVENTION_SCHEMA = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      identifiedProblem: { type: 'string' },
      supportingEvidence: { type: 'string' },
      proposedIntervention: { type: 'string' },
      category: {
        type: 'string',
        enum: [
          'Street Lighting',
          'Pedestrian Crossing Visibility',
          'Speed Management',
          'Road Signage',
          'Intersection Redesign',
          'Visibility Improvements',
          'Traffic-Calming Measures',
        ],
      },
      expectedBenefit: { type: 'string' },
      priority: {
        type: 'string',
        enum: ['Immediate', 'High', 'Medium', 'Long-term'],
      },
    },
    required: [
      'identifiedProblem',
      'supportingEvidence',
      'proposedIntervention',
      'category',
      'expectedBenefit',
      'priority',
    ],
  },
};

app.post('/api/interventions/generate', async (req, res) => {
  const parsed = interventionGenSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid investigation context for planner.' });
  }

  try {
    const ai = getGeminiClient();
    const { investigationContext, locationLabel } = parsed.data;

    const interaction = await ai.interactions.create({
      model: GEMINI_TEXT_MODEL,
      input: `Location: ${locationLabel}\n\nRecorded evidence:\n${investigationContext}\n\nPropose 2 to 4 practical, civil-engineering-grade preventive road safety interventions grounded strictly in the evidence above. Do not fabricate metrics or guaranteed crash reduction percentages.`,
      system_instruction:
        'You are a transportation safety engineer producing AI-assisted intervention suggestions that require qualified human review before deployment.',
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: INTERVENTION_SCHEMA,
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      return res.status(502).json({ error: 'Empty response from intervention planner.' });
    }
    const items = JSON.parse(raw);
    return res.json({ ok: true, items });
  } catch (err) {
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

// Ensure unmatched /api/* requests ALWAYS return JSON instead of falling through to SPA HTML
app.use('/api', (req, res) => {
  res.status(404).json({
    error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// Express JSON error handler for body-parser errors (413, bad JSON) and unexpected runtime errors
app.use(
  (
    err: Error & { status?: number; statusCode?: number; type?: string },
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (res.headersSent) {
      return next(err);
    }
    if (req.originalUrl.startsWith('/api')) {
      if (err.type === 'entity.too.large' || err.status === 413) {
        return res.status(413).json({
          error:
            'Request payload is too large for the server. Try reducing the number of sampled frames (e.g., 3 frames).',
        });
      }
      if (err instanceof SyntaxError && 'body' in err) {
        return res.status(400).json({ error: 'Invalid JSON request body.' });
      }
      const status = err.status || err.statusCode || 500;
      return res.status(status).json({
        error: err.message || 'Internal server error.',
      });
    }
    return next(err);
  }
);

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEVERMISS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
