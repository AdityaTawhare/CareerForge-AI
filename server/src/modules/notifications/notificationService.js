import Notification from '../../models/Notification.js';

export async function getNotifications(userId) {
  const notifications = await Notification.find({ userId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  const unreadCount = notifications.filter(n => !n.isRead).length;
  return { notifications, unreadCount };
}

export async function markRead(userId, notifId) {
  const notif = await Notification.findOneAndUpdate(
    { _id: notifId, userId },
    { isRead: true },
    { new: true }
  );
  if (!notif) throw new Error('Notification not found');
  return notif;
}

export async function markAllRead(userId) {
  await Notification.updateMany({ userId, isRead: false }, { isRead: true });
}

export async function deleteNotification(userId, notifId) {
  await Notification.findOneAndDelete({ _id: notifId, userId });
}

/** Utility — create a notification (called by other services) */
export async function createNotification(userId, { type = 'info', title, message, link = '' }) {
  const notif = new Notification({ userId, type, title, message, link });
  await notif.save();
  return notif;
}

