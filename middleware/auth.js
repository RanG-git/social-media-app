const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'mini-social-dev-secret-change-me';

function authRequired(req, res, next) {
  const header = req.headers['authorization'];
  const token = header && header.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });

  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.userId = payload.userId;
    req.username = payload.username;
    next();
  });
}

// Optional auth: attaches req.userId if a valid token is present, but doesn't block the request.
function authOptional(req, res, next) {
  const header = req.headers['authorization'];
  const token = header && header.split(' ')[1];
  if (!token) return next();
  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (!err) {
      req.userId = payload.userId;
      req.username = payload.username;
    }
    next();
  });
}

module.exports = { authRequired, authOptional, JWT_SECRET };
