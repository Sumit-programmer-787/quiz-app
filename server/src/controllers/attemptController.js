const { validationResult } = require('express-validator');
const Attempt = require('../models/Attempt');
const Quiz = require('../models/Quiz');
const AppError = require('../utils/AppError');
const gradeQuiz = require('../utils/gradeQuiz');
const { toTakerView } = require('../utils/quizSerializers');

// Brief tolerance for network latency between the client's auto-submit firing
// and the request actually landing — not flagged as "late" if within this window.
const SUBMISSION_GRACE_SECONDS = 5;

// If a user abandons a tab mid-quiz and comes back well after the time limit
// has passed, we treat the old session as dead rather than "resumable with
// 0 seconds left" — it gets auto-finalized and a fresh attempt starts instead.
const ABANDONED_ATTEMPT_GRACE_SECONDS = 120;

function buildResultPayload(attempt) {
  const percentage =
    attempt.totalQuestions > 0 ? Math.round((attempt.correctCount / attempt.totalQuestions) * 100) : 0;

  return {
    attemptId: attempt._id,
    quizId: attempt.quiz,
    correctCount: attempt.correctCount,
    totalQuestions: attempt.totalQuestions,
    percentage,
    timeTakenSeconds: attempt.timeTakenSeconds,
    wasLateSubmission: attempt.wasLateSubmission,
    feedback: buildFeedbackMessage(percentage),
  };
}

function buildFeedbackMessage(percentage) {
  if (percentage === 100) return 'Perfect score — flawless run.';
  if (percentage >= 80) return 'Great work, that\'s a strong result.';
  if (percentage >= 50) return 'Solid effort — a little more practice and you\'ll nail it.';
  return 'Worth a second attempt once you\'ve reviewed the topic.';
}

function buildInProgressPayload(attempt, quiz) {
  const elapsedSeconds = Math.floor((Date.now() - attempt.startedAt.getTime()) / 1000);
  const remainingSeconds = Math.max(quiz.timeLimitSeconds - elapsedSeconds, 0);

  return {
    status: 'in-progress',
    attemptId: attempt._id,
    startedAt: attempt.startedAt,
    remainingSeconds,
    quiz: toTakerView(quiz),
  };
}

// Shared by submitAttempt and the stale-session cleanup in startAttempt.
async function finalizeAttempt(attempt, quiz, submittedAnswers, finishTimeMs) {
  const { correctCount, totalQuestions } = gradeQuiz(quiz, submittedAnswers);
  const elapsedSeconds = Math.max(Math.round((finishTimeMs - attempt.startedAt.getTime()) / 1000), 0);

  attempt.answers = submittedAnswers;
  attempt.correctCount = correctCount;
  attempt.totalQuestions = totalQuestions;
  attempt.timeTakenSeconds = elapsedSeconds;
  attempt.wasLateSubmission = elapsedSeconds > quiz.timeLimitSeconds + SUBMISSION_GRACE_SECONDS;
  attempt.status = 'completed';
  attempt.submittedAt = new Date(finishTimeMs);

  await attempt.save();
  return attempt;
}

/**
 * Starting a quiz is idempotent per user+quiz: if there's already an
 * in-progress attempt within the grace window, we hand back that same
 * attempt (and its real remaining time) instead of creating a new one.
 * Otherwise a page refresh — or just clicking "Start" twice — would reset
 * the countdown, which defeats the point of a timed quiz.
 */
async function startAttempt(req, res, next) {
  try {
    const { quizId } = req.body;
    if (!quizId) {
      return next(new AppError('quizId is required', 400));
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return next(new AppError('Quiz not found', 404));
    }

    let attempt = await Attempt.findOne({
      user: req.currentUser._id,
      quiz: quiz._id,
      status: 'in-progress',
    });

    if (attempt) {
      const elapsedSeconds = (Date.now() - attempt.startedAt.getTime()) / 1000;
      const overtimeSeconds = elapsedSeconds - quiz.timeLimitSeconds;

      if (overtimeSeconds > ABANDONED_ATTEMPT_GRACE_SECONDS) {
        const deadlineMs = attempt.startedAt.getTime() + quiz.timeLimitSeconds * 1000;
        await finalizeAttempt(attempt, quiz, attempt.answers, deadlineMs);
        attempt = null; // fall through to create a fresh attempt below
      }
    }

    if (!attempt) {
      attempt = await Attempt.create({ user: req.currentUser._id, quiz: quiz._id });
    }

    res.status(200).json(buildInProgressPayload(attempt, quiz));
  } catch (err) {
    next(err);
  }
}

/**
 * Lets the client recover after a refresh or a re-login following an
 * expired JWT: re-derive remaining time from the server-held startedAt,
 * or, if the attempt already finished, hand back the same result instead
 * of erroring (covers a refresh on the results page too).
 */
async function getAttempt(req, res, next) {
  try {
    const attempt = await Attempt.findById(req.params.attemptId);
    if (!attempt) {
      return next(new AppError('Attempt not found', 404));
    }
    if (attempt.user.toString() !== req.currentUser._id.toString()) {
      return next(new AppError('This attempt does not belong to you', 403));
    }

    if (attempt.status === 'completed') {
      return res.status(200).json({ status: 'completed', result: buildResultPayload(attempt) });
    }

    const quiz = await Quiz.findById(attempt.quiz);
    if (!quiz) {
      return next(new AppError('This quiz is no longer available', 410));
    }

    res.status(200).json(buildInProgressPayload(attempt, quiz));
  } catch (err) {
    next(err);
  }
}

async function submitAttempt(req, res, next) {
  const validation = validationResult(req);
  if (!validation.isEmpty()) {
    return next(new AppError(validation.array()[0].msg, 400));
  }

  try {
    const attempt = await Attempt.findById(req.params.attemptId);
    if (!attempt) {
      return next(new AppError('Attempt not found', 404));
    }
    if (attempt.user.toString() !== req.currentUser._id.toString()) {
      return next(new AppError('This attempt does not belong to you', 403));
    }

    // A double-submit (flaky network retry, double click) isn't an error —
    // hand back the already-computed result instead of re-grading.
    if (attempt.status === 'completed') {
      return res.status(200).json(buildResultPayload(attempt));
    }

    const quiz = await Quiz.findById(attempt.quiz);
    if (!quiz) {
      return next(new AppError('This quiz has been removed and can no longer be scored', 410));
    }

    const submittedAnswers = (req.body.answers || []).map((entry) => ({
      questionId: entry.questionId,
      selectedChoiceIndex: entry.selectedChoiceIndex,
    }));

    await finalizeAttempt(attempt, quiz, submittedAnswers, Date.now());
    res.status(200).json(buildResultPayload(attempt));
  } catch (err) {
    next(err);
  }
}

module.exports = { startAttempt, getAttempt, submitAttempt };
