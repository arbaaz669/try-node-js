const jwt = require('jsonwebtoken');

const generateTokens = (user) => {
  const access = jwt.sign(
    { id: user.id },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );

  const refresh = jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );

  return { access, refresh };
};

module.exports = { generateTokens };