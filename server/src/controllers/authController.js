const { validationResult } = require('express-validator');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const signAccessToken = require('../utils/generateToken');

// Shapes the user object we're willing to send to the client — never the hash.
function toPublicProfile(user) {
  return {
    id: user._id,
    displayName: user.displayName,
    email: user.email,
    role: user.role,
  };
}

/**
 * Registration always creates a 'user' role account. Admin accounts are
 * provisioned out-of-band (see server/scripts/seedAdmin.js) — letting the
 * signup form choose its own role would mean anyone could self-promote.
 */
async function register(req, res, next) {
  const validation = validationResult(req);
  if (!validation.isEmpty()) {
    return next(new AppError(validation.array()[0].msg, 400));
  }

  try {
    const { displayName, email, password } = req.body;

    const existingAccount = await User.findOne({ email });
    if (existingAccount) {
      return next(new AppError('An account with that email already exists', 409));
    }

    const passwordHash = await User.hashPassword(password);
    const newAccount = await User.create({ displayName, email, passwordHash });

    const accessToken = signAccessToken(newAccount);
    res.status(201).json({ accessToken, user: toPublicProfile(newAccount) });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  const validation = validationResult(req);
  if (!validation.isEmpty()) {
    return next(new AppError(validation.array()[0].msg, 400));
  }

  try {
    const { email, password } = req.body;

    // passwordHash has `select: false` in the schema, so it must be requested explicitly.
    const account = await User.findOne({ email }).select('+passwordHash');
    const passwordIsValid = account && (await account.verifyPassword(password));

    if (!passwordIsValid) {
      // Same message whether the email doesn't exist or the password is wrong —
      // distinguishing the two lets attackers enumerate registered emails.
      return next(new AppError('Invalid email or password', 401));
    }

    const accessToken = signAccessToken(account);
    res.status(200).json({ accessToken, user: toPublicProfile(account) });
  } catch (err) {
    next(err);
  }
}

async function getCurrentUser(req, res) {
  res.status(200).json({ user: toPublicProfile(req.currentUser) });
}

module.exports = { register, login, getCurrentUser };
