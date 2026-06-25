const mongoose = require('mongoose');
const Attempt = require('../models/Attempt');
const Quiz = require('../models/Quiz');
const AppError = require('../utils/AppError');

const TOP_ENTRIES_LIMIT = 10;

function toLeaderboardRow(entry, rank) {
  const percentage =
    entry.totalQuestions > 0 ? Math.round((entry.correctCount / entry.totalQuestions) * 100) : 0;

  return {
    rank,
    userId: entry.userId,
    displayName: entry.displayName,
    correctCount: entry.correctCount,
    totalQuestions: entry.totalQuestions,
    percentage,
    timeTakenSeconds: entry.timeTakenSeconds,
  };
}

/**
 * Ranks each user by their single BEST completed attempt on this quiz —
 * otherwise someone could flood the board with low-effort retakes. Ranking
 * is highest score first, then lowest time as the tiebreaker, then earliest
 * submission as a final tiebreaker so exact ties resolve consistently
 * instead of depending on whatever order Mongo happens to return docs in.
 *
 * We materialize the full ranked list (not just the top 10) because the
 * results page also needs to tell the viewer their own rank even when
 * they're #57. For a quiz with a genuinely huge number of distinct
 * participants this would be worth paginating; for this app's scale a
 * single aggregation covers both the leaderboard page and the post-submit
 * "where did I land" lookup with one query.
 */
async function getLeaderboard(req, res, next) {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return next(new AppError('Quiz not found', 404));
    }

    const rankingSort = { correctCount: -1, timeTakenSeconds: 1, submittedAt: 1 };

    const rankedAttempts = await Attempt.aggregate([
      { $match: { quiz: quiz._id, status: 'completed' } },
      { $sort: rankingSort },
      // Collapse to one row per user — $first after the sort above means
      // "the best attempt this user has", since ties are already broken.
      { $group: { _id: '$user', bestAttempt: { $first: '$$ROOT' } } },
      { $replaceRoot: { newRoot: '$bestAttempt' } },
      { $sort: rankingSort }, // $group does not guarantee output order, so re-sort post-collapse
      {
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          as: 'userDoc',
        },
      },
      { $unwind: '$userDoc' },
      {
        $project: {
          _id: 0,
          userId: '$user',
          displayName: '$userDoc.displayName',
          correctCount: 1,
          totalQuestions: 1,
          timeTakenSeconds: 1,
        },
      },
    ]);

    const topEntries = rankedAttempts
      .slice(0, TOP_ENTRIES_LIMIT)
      .map((entry, index) => toLeaderboardRow(entry, index + 1));

    const viewerIndex = rankedAttempts.findIndex(
      (entry) => entry.userId.toString() === req.currentUser._id.toString()
    );
    const viewerRank = viewerIndex === -1 ? null : toLeaderboardRow(rankedAttempts[viewerIndex], viewerIndex + 1);

    res.status(200).json({
      quiz: { id: quiz._id, title: quiz.title },
      topEntries,
      viewerRank,
      totalRankedUsers: rankedAttempts.length,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getLeaderboard };
