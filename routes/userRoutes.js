import express from 'express';
import passport from '../config/passport.js';
import User from '../models/User.js';
import { signToken } from '../utils/auth.js';

const router = express.Router();

// ---------- LOCAL AUTH ----------

// POST /api/users/register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: 'Email and password are required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res
        .status(400)
        .json({ message: 'That email is already registered.' });
    }

    const user = await User.create({ username, email, password });

    // Send the user back, but NEVER the password
    const safeUser = user.toObject();
    delete safeUser.password;
    res.status(201).json(safeUser);
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

// POST /api/users/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase() });

    if (!user || !user.password || !(await user.isCorrectPassword(password))) {
      return res.status(400).json({ message: 'Incorrect email or password.' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: { _id: user._id, username: user.username, email: user.email },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

// ---------- GITHUB OAUTH ----------

// GET /api/users/auth/github  -> sends the person to GitHub
router.get(
  '/auth/github',
  passport.authenticate('github', { scope: ['user:email'], session: false }),
);

// GET /api/users/auth/github/callback  -> GitHub sends them back here
router.get(
  '/auth/github/callback',
  passport.authenticate('github', {
    session: false,
    failureRedirect: '/api/users/auth/failure',
  }),
  (req, res) => {
    const token = signToken(req.user);
    const clientUrl =
      process.env.CLIENT_URL || 'http://localhost:3000/api/users/auth/success';
    res.redirect(`${clientUrl}?token=${token}`);
  },
);

router.get('/auth/success', (req, res) => {
  res.json({ message: 'GitHub login worked!', token: req.query.token });
});
router.get('/auth/failure', (req, res) => {
  res.status(401).json({ message: 'GitHub login failed.' });
});

export default router;
