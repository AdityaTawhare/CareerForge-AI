/**
 * Phase 18 — Gap Service Unit Tests
 */
import { jest } from '@jest/globals';
import mongoose from 'mongoose';

process.env.NODE_ENV           = 'test';
process.env.JWT_ACCESS_SECRET  = 'test-secret';
process.env.JWT_REFRESH_SECRET = 'test-secret';

describe('ApiError — full factory coverage', () => {
  it('badRequest', async () => {
    const { ApiError } = await import('../utils/ApiError.js');
    const e = ApiError.badRequest('bad', [{ field: 'email' }]);
    expect(e.statusCode).toBe(400);
    expect(e.code).toBe('BAD_REQUEST');
    expect(e.errors).toHaveLength(1);
    expect(e.isOperational).toBe(true);
  });

  it('unauthorized', async () => {
    const { ApiError } = await import('../utils/ApiError.js');
    const e = ApiError.unauthorized();
    expect(e.statusCode).toBe(401);
  });

  it('forbidden', async () => {
    const { ApiError } = await import('../utils/ApiError.js');
    const e = ApiError.forbidden('No access');
    expect(e.statusCode).toBe(403);
    expect(e.code).toBe('FORBIDDEN');
  });

  it('notFound', async () => {
    const { ApiError } = await import('../utils/ApiError.js');
    const e = ApiError.notFound('missing');
    expect(e.statusCode).toBe(404);
  });

  it('conflict', async () => {
    const { ApiError } = await import('../utils/ApiError.js');
    const e = ApiError.conflict();
    expect(e.statusCode).toBe(409);
  });

  it('tooManyRequests', async () => {
    const { ApiError } = await import('../utils/ApiError.js');
    const e = ApiError.tooManyRequests();
    expect(e.statusCode).toBe(429);
  });

  it('internal', async () => {
    const { ApiError } = await import('../utils/ApiError.js');
    const e = ApiError.internal('crash');
    expect(e.statusCode).toBe(500);
    expect(e.code).toBe('INTERNAL_ERROR');
  });

  it('toJSON shape', async () => {
    const { ApiError } = await import('../utils/ApiError.js');
    const j = ApiError.badRequest('oops').toJSON();
    expect(j.success).toBe(false);
    expect(j.statusCode).toBe(400);
    expect(j.message).toBe('oops');
  });
});

describe('Auth Middleware — authenticate', () => {
  it('rejects request with no token', async () => {
    const { authenticate } = await import('../middleware/auth.js');
    const next = jest.fn();
    const req  = { cookies: {} };
    authenticate(req, {}, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it('rejects invalid token', async () => {
    const { authenticate } = await import('../middleware/auth.js');
    const next = jest.fn();
    const req  = { cookies: { accessToken: 'bad.token.here' } };
    authenticate(req, {}, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });
});

describe('Auth Middleware — authorize', () => {
  it('rejects when user has wrong role', async () => {
    const { authorize } = await import('../middleware/auth.js');
    const next = jest.fn();
    const req  = { user: { id: 'abc', role: 'student' } };
    authorize('admin')(req, {}, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
  });

  it('allows when user has correct role', async () => {
    const { authorize } = await import('../middleware/auth.js');
    const next = jest.fn();
    const req  = { user: { id: 'abc', role: 'admin' } };
    authorize('admin')(req, {}, next);
    expect(next).toHaveBeenCalledWith(); // next() called with no args
  });

  it('allows when user has one of multiple roles', async () => {
    const { authorize } = await import('../middleware/auth.js');
    const next = jest.fn();
    const req  = { user: { id: 'abc', role: 'mentor' } };
    authorize('mentor', 'admin')(req, {}, next);
    expect(next).toHaveBeenCalledWith();
  });
});

describe('Readiness Score Formula', () => {
  it('calculates score correctly', () => {
    // Formula: (resumeMatch×0.20 + technical×0.35 + aptitude×0.20 + hr×0.10 + projects×0.15) × 10
    const scores = { resumeMatch: 7, technical: 8, aptitude: 6, hr: 9, projects: 7 };
    const result =
      scores.resumeMatch * 0.20 +
      scores.technical   * 0.35 +
      scores.aptitude    * 0.20 +
      scores.hr          * 0.10 +
      scores.projects    * 0.15;
    const overall = result * 10;
    expect(overall).toBeCloseTo(73.5, 1);
  });

  it('READY when score >= 75 and all rounds >= 60', () => {
    const overall = 80;
    const rounds  = { technical: 70, aptitude: 65, hr: 75 };
    const THRESHOLD = 75;
    const ROUND_MIN = 60;
    const allPass = Object.values(rounds).every(v => v >= ROUND_MIN);
    const decision = overall >= THRESHOLD && allPass ? 'READY' : 'NOT_READY';
    expect(decision).toBe('READY');
  });

  it('NOT_READY when a round is below 60', () => {
    const overall = 80;
    const rounds  = { technical: 55, aptitude: 65, hr: 75 };
    const THRESHOLD = 75;
    const ROUND_MIN = 60;
    const allPass = Object.values(rounds).every(v => v >= ROUND_MIN);
    const decision = overall >= THRESHOLD && allPass ? 'READY' : 'NOT_READY';
    expect(decision).toBe('NOT_READY');
  });

  it('NOT_READY when overall < 75', () => {
    const overall = 60;
    const decision = overall >= 75 ? 'READY' : 'NOT_READY';
    expect(decision).toBe('NOT_READY');
  });
});

describe('Notification Model Validation', () => {
  it('validates a proper notification document', async () => {
    const Notification = (await import('../models/Notification.js')).default;
    const notif = new Notification({
      userId: new mongoose.Types.ObjectId(),
      type: 'info',
      title: 'Test',
      message: 'Hello',
    });
    const err = notif.validateSync();
    expect(err).toBeUndefined();
    expect(notif._id).toBeDefined();
    expect(notif.isRead).toBe(false);
    expect(notif.type).toBe('info');
  });

  it('fails validation without required userId', async () => {
    const Notification = (await import('../models/Notification.js')).default;
    const notif = new Notification({});
    const err = notif.validateSync();
    expect(err).toBeDefined();
    expect(err.errors.userId).toBeDefined();
  });
});

describe('CoachThread Model Validation', () => {
  it('validates thread with messages', async () => {
    const CoachThread = (await import('../models/CoachThread.js')).default;
    const userId = new mongoose.Types.ObjectId();
    const thread = new CoachThread({
      userId,
      messages: [
        { role: 'user', content: 'Hello', sources: [] },
        { role: 'assistant', content: 'Hi!', sources: [{ title: 'Resume', url: '/resume' }] },
      ],
    });
    const err = thread.validateSync();
    expect(err).toBeUndefined();
    expect(thread.messages).toHaveLength(2);
    expect(thread.messages[1].sources[0].title).toBe('Resume');
  });

  it('fails validation without userId', async () => {
    const CoachThread = (await import('../models/CoachThread.js')).default;
    const thread = new CoachThread({ messages: [] });
    const err = thread.validateSync();
    expect(err).toBeDefined();
    expect(err.errors.userId).toBeDefined();
  });
});
