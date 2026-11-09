import bcrypt       from 'bcryptjs';
import User         from '../../models/User.js';
import * as svc    from './privacyService.js';

export const exportData = async (req, res, next) => {
  try {
    const data = await svc.exportUserData(req.user.id);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="careerforge-data-${Date.now()}.json"`);
    res.send(JSON.stringify(data, null, 2));
  } catch (err) { next(err); }
};

export const deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body;
    if (!password) return res.status(400).json({ success: false, message: 'Password confirmation required' });

    const user = await User.findById(req.user.id).select('+passwordHash');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ success: false, message: 'Incorrect password' });

    await svc.deleteUserData(req.user.id);
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    res.json({ success: true, message: 'Account and all data permanently deleted' });
  } catch (err) { next(err); }
};

export const getConsentLog = async (req, res, next) => {
  try {
    const data = await svc.getConsentLog(req.user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};
