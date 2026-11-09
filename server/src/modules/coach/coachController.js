import * as svc from './coachService.js';

export const sendMessage = async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message?.trim()) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }
    const result = await svc.chat(req.user.id, message.trim());
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
};

export const getHistory = async (req, res, next) => {
  try {
    const messages = await svc.getHistory(req.user.id);
    res.json({ success: true, data: messages });
  } catch (err) { next(err); }
};

export const clearHistory = async (req, res, next) => {
  try {
    await svc.clearHistory(req.user.id);
    res.json({ success: true, message: 'Chat history cleared' });
  } catch (err) { next(err); }
};

