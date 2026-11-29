import * as svc from './adminService.js';

export const getCohortAnalytics = async (req, res, next) => {
  try {
    const data = await svc.getCohortAnalytics();
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const getStudentList = async (req, res, next) => {
  try {
    const data = await svc.getStudentList(req.query);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const getWeakTopics = async (req, res, next) => {
  try {
    const data = await svc.getWeakTopics();
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const getEvaluationReport = async (req, res, next) => {
  try {
    const data = await svc.getEvaluationReport();
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

