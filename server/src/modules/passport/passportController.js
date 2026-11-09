import * as svc from './passportService.js';

export const generate = async (req, res, next) => {
  try {
    const data = await svc.generateShareLink(req.user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const getPublic = async (req, res, next) => {
  try {
    const data = await svc.getPublicPassport(req.params.token);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const revoke = async (req, res, next) => {
  try {
    await svc.revokeShareLink(req.user.id);
    res.json({ success: true, message: 'Shareable link revoked' });
  } catch (err) { next(err); }
};

