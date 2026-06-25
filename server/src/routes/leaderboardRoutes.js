const express = require('express');
const { getLeaderboard } = require('../controllers/leaderboardController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/:quizId', requireAuth, getLeaderboard);

module.exports = router;
