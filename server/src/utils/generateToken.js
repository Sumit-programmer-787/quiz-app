const jwt = require('jsonwebtoken');

/**
 * Signs an access token carrying just enough to authorize requests:
 * the user's id and role. We deliberately leave email/name out of the
 * payload — anything in a JWT payload is base64-readable by anyone who
 * has the token, so it shouldn't carry more than route guards need.
 */
function signAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );
}

module.exports = signAccessToken;
