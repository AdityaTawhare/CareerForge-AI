import * as svc from './mentorService.js';

export const getStudents = async (req, res, next) => {
  try {
    const students = await svc.getStudents(req.user.id);
    res.json({ success: true, data: students });
  } catch (err) { next(err); }
};

export const getStudentJourney = async (req, res, next) => {
  try {
    const data = await svc.getStudentJourney(req.user.id, req.params.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const addFeedback = async (req, res, next) => {
  try {
    const { note } = req.body;
    if (!note?.trim()) return res.status(400).json({ success: false, message: 'Note is required' });
    const notes = await svc.addFeedback(req.user.id, req.params.id, { note: note.trim() });
    res.json({ success: true, data: notes });
  } catch (err) { next(err); }
};

