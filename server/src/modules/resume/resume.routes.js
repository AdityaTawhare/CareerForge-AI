import { Router }     from 'express';
import multer         from 'multer';
import { authenticate }          from '../../middleware/auth.js';
import { asyncHandler }          from '../../utils/asyncHandler.js';
import { ApiResponse }           from '../../utils/ApiResponse.js';
import { ApiError }              from '../../utils/ApiError.js';
import * as resumeService        from './resume.service.js';

const router = Router();

// ─── Multer config (memory storage — we send buffer to Python service) ────────
const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 5 * 1024 * 1024 },   // 5 MB guard at Express layer too
  fileFilter: (_req, file, cb) => {
    const allowed = ['application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword'];
    if (allowed.includes(file.mimetype) ||
        file.originalname.match(/\.(pdf|docx)$/i)) {
      cb(null, true);
    } else {
      cb(ApiError.badRequest('Only PDF and DOCX files are supported'), false);
    }
  },
});

// ─── Routes ───────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/resumes/upload:
 *   post:
 *     summary: Upload and parse a resume (PDF or DOCX, max 5 MB)
 *     tags: [Resumes]
 *     security: [{ cookieAuth: [] }]
 */
router.post('/upload', authenticate, upload.single('resume'), asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No file uploaded. Please attach a PDF or DOCX resume.');

  const label = req.body.label || 'My Resume';
  const { resume, parseResult } = await resumeService.uploadResume(req.user.id, req.file, label);

  const message = parseResult.is_scanned
    ? 'Resume uploaded. Note: this looks like a scanned PDF — some fields may need manual correction.'
    : 'Resume uploaded and parsed successfully.';

  res.status(201).json(ApiResponse.success({ resume, parseResult }, message));
}));

/**
 * @swagger
 * /api/resumes:
 *   get:
 *     summary: List all resumes for the logged-in user
 *     tags: [Resumes]
 */
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const resumes = await resumeService.listResumes(req.user.id);
  res.json(ApiResponse.success({ resumes, count: resumes.length }));
}));

/**
 * @swagger
 * /api/resumes:
 *   post:
 *     summary: Create a new blank/builder resume
 *     tags: [Resumes]
 */
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const resume = await resumeService.createResume(req.user.id, req.body);
  res.status(201).json(ApiResponse.success({ resume }, 'Resume created successfully'));
}));

/**
 * @swagger
 * /api/resumes/{id}:
 *   get:
 *     summary: Get a single resume by ID
 *     tags: [Resumes]
 */
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const resume = await resumeService.getResume(req.user.id, req.params.id);
  res.json(ApiResponse.success({ resume }));
}));

/**
 * @swagger
 * /api/resumes/{id}:
 *   put:
 *     summary: Update a resume (human corrections to parsed data)
 *     tags: [Resumes]
 */
router.put('/:id', authenticate, asyncHandler(async (req, res) => {
  const resume = await resumeService.updateResume(req.user.id, req.params.id, req.body);
  res.json(ApiResponse.success({ resume }, 'Resume updated successfully'));
}));

/**
 * @swagger
 * /api/resumes/{id}:
 *   delete:
 *     summary: Delete a resume
 *     tags: [Resumes]
 */
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  await resumeService.deleteResume(req.user.id, req.params.id);
  res.json(ApiResponse.success(null, 'Resume deleted'));
}));

/**
 * @swagger
 * /api/resumes/{id}/analyze:
 *   post:
 *     summary: Trigger ATS scoring and analysis for a resume
 *     tags: [Resumes]
 */
router.post('/:id/analyze', authenticate, asyncHandler(async (req, res) => {
  const result = await resumeService.analyzeResume(req.user.id, req.params.id);
  res.json(ApiResponse.success(result, 'Resume analysis completed'));
}));

/**
 * @swagger
 * /api/resumes/{id}/analysis:
 *   get:
 *     summary: Get ATS score and section breakdown for a resume
 *     tags: [Resumes]
 */
router.get('/:id/analysis', authenticate, asyncHandler(async (req, res) => {
  const result = await resumeService.getResumeAnalysis(req.user.id, req.params.id);
  res.json(ApiResponse.success(result));
}));

export default router;
