/**
 * Job Tracker Service — Phase 16
 * CRUD for job applications Kanban board
 */
import Application from '../../models/Application.js';
import { ApiError } from '../../utils/ApiError.js';

const VALID_STATUSES = ['wishlist','applied','screening','interview','offer','rejected','accepted'];

export const getApplications = async (userId, { status } = {}) => {
  const filter = { userId };
  if (status) filter.status = status;

  const apps = await Application
    .find(filter)
    .sort({ updatedAt: -1 })
    .lean();

  // Group into Kanban columns
  const columns = {};
  for (const s of VALID_STATUSES) columns[s] = [];
  for (const app of apps) {
    if (columns[app.status]) columns[app.status].push(app);
  }

  return { applications: apps, columns, total: apps.length };
};

export const createApplication = async (userId, {
  companyName, role, status = 'wishlist',
  notes = '', appliedDate, nextActionDate, source = 'manual',
}) => {
  if (!companyName || !role) throw ApiError.badRequest('companyName and role are required');
  if (!VALID_STATUSES.includes(status)) throw ApiError.badRequest('Invalid status');

  // Application model requires companyId — store companyName in notes if no companyId
  const app = await Application.create({
    userId,
    companyId:     '000000000000000000000000',   // placeholder ObjectId
    role,
    status,
    notes:         notes || `Company: ${companyName}`,
    appliedDate:   appliedDate ? new Date(appliedDate) : null,
    nextActionDate: nextActionDate ? new Date(nextActionDate) : null,
    source,
    // Store extra metadata in notes field
    coverLetter:   '',
  });

  // Return with companyName attached
  return { ...app.toObject(), companyName };
};

export const updateApplication = async (userId, id, updates) => {
  const app = await Application.findOne({ _id: id, userId });
  if (!app) throw ApiError.notFound('Application not found');

  const allowed = ['status','notes','appliedDate','nextActionDate','coverLetter','source','role'];
  for (const key of allowed) {
    if (updates[key] !== undefined) app[key] = updates[key];
  }
  await app.save();
  return app;
};

export const deleteApplication = async (userId, id) => {
  const app = await Application.findOneAndDelete({ _id: id, userId });
  if (!app) throw ApiError.notFound('Application not found');
};

export const moveApplication = async (userId, id, newStatus) => {
  if (!VALID_STATUSES.includes(newStatus)) throw ApiError.badRequest('Invalid status');
  const app = await Application.findOne({ _id: id, userId });
  if (!app) throw ApiError.notFound('Application not found');
  app.status = newStatus;
  await app.save();
  return app;
};

