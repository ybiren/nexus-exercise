const bearerAuth = (tokenEnvVar) => (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error_code: 'UNAUTHORIZED', message: 'Missing or invalid token' });
  }
  const token = header.slice(7);
  if (token !== process.env[tokenEnvVar]) {
    return res.status(401).json({ error_code: 'UNAUTHORIZED', message: 'Missing or invalid token' });
  }
  next();
};

module.exports = { bearerAuth };
