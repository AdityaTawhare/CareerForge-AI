/**
 * Phase 4 — Auth endpoint tests
 * Tests signup, login, and protected route behaviour.
 * Requires a running MongoDB instance or uses the in-memory stub.
 */
import { jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';

// ── Lightweight app stub (no DB needed) ──────────────────────────────────────
// We import the real modules but mock User/Profile/Journey to avoid MongoDB.

// Mock mongoose models before importing the service
jest.unstable_mockModule('../models/User.js', () => ({
  default: {
    findOne: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn(),
    create: jest.fn(),
  },
}));
jest.unstable_mockModule('../models/Profile.js', () => ({
  default: { create: jest.fn(), findOneAndUpdate: jest.fn(), findOneAndDelete: jest.fn() },
}));
jest.unstable_mockModule('../models/Journey.js', () => ({
  default: { create: jest.fn(), deleteMany: jest.fn() },
}));

const { default: authRouter } = await import('../modules/auth/auth.routes.js');
const { default: errorHandler } = await import('../middleware/errorHandler.js');

const buildApp = () => {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/auth', authRouter);
  app.use('/api', authRouter);
  app.use(errorHandler);
  return app;
};

// ── Helpers ──────────────────────────────────────────────────────────────────
const makeUser = (overrides = {}) => ({
  _id: { toString: () => 'user123' },
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User',
  role: 'student',
  isEmailVerified: false,
  isOnboarded: false,
  preferences: { theme: 'system', language: 'en', reduceMotion: false },
  consent: {},
  passwordHash: '$2a$12$hashedpassword',
  lastLogin: null,
  save: jest.fn().mockResolvedValue(true),
  toJSON: function () { return { ...this }; },
  ...overrides,
});

describe('POST /api/auth/signup', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 201 and sets cookies on valid signup', async () => {
    const { default: User }    = await import('../models/User.js');
    const { default: Profile } = await import('../models/Profile.js');
    const { default: Journey } = await import('../models/Journey.js');

    User.findOne.mockResolvedValue(null); // no existing user
    const user = makeUser();
    User.create.mockResolvedValue(user);
    Profile.create.mockResolvedValue({});
    Journey.create.mockResolvedValue({});

    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ firstName: 'Test', lastName: 'User', email: 'test@example.com', password: 'Password1' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('returns 409 when email already exists', async () => {
    const { default: User } = await import('../models/User.js');
    User.findOne.mockResolvedValue(makeUser());

    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ firstName: 'Test', lastName: 'User', email: 'test@example.com', password: 'Password1' });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 on invalid payload (short password)', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ firstName: 'T', lastName: 'U', email: 'bad@example.com', password: 'short' });

    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  it('returns 401 without a token', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
