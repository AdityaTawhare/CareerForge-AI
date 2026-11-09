import * as svc from './notificationService.js';

export const getAll = async (req, res, next) => {
  try {
    const data = await svc.getNotifications(req.user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const markRead = async (req, res, next) => {
  try {
    const notif = await svc.markRead(req.user.id, req.params.id);
    res.json({ success: true, data: notif });
  } catch (err) { next(err); }
};

export const markAllRead = async (req, res, next) => {
  try {
    await svc.markAllRead(req.user.id);
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) { next(err); }
};

export const deleteOne = async (req, res, next) => {
  try {
    await svc.deleteNotification(req.user.id, req.params.id);
    res.json({ success: true, message: 'Notification deleted' });
  } catch (err) { next(err); }
};

