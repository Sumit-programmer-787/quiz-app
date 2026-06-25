const { validationResult } = require('express-validator');
const Quiz = require('../models/Quiz');
const AppError = require('../utils/AppError');
const { toBrowseSummary, toTakerView, toAdminDetail } = require('../utils/quizSerializers');

async function createQuiz(req, res, next) {
  const validation = validationResult(req);
  if (!validation.isEmpty()) {
    return next(new AppError(validation.array()[0].msg, 400));
  }

  try {
    const { title, category, timeLimitSeconds, questions } = req.body;

    const quiz = await Quiz.create({
      title,
      category,
      timeLimitSeconds,
      questions,
      createdBy: req.currentUser._id,
    });

    res.status(201).json({ quiz: toAdminDetail(quiz) });
  } catch (err) {
    next(err);
  }
}

/**
 * Open to any authenticated role — admins use it for the "all quizzes" table,
 * regular users use it to browse. Neither view needs the answer key, so a
 * single lightweight summary serves both without a role branch here.
 * Quizzes are small documents at this scale, so we don't bother projecting
 * the questions field out of the query — at a much larger scale we'd
 * denormalize a `questionCount` onto the quiz itself to avoid pulling
 * full question bodies just to count them.
 */
async function listQuizzes(req, res, next) {
  try {
    const filter = {};
    if (req.query.category) {
      filter.category = req.query.category;
    }

    const quizzes = await Quiz.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ quizzes: quizzes.map(toBrowseSummary) });
  } catch (err) {
    next(err);
  }
}

/**
 * Same resource, two projections: admins see the answer key (needed to
 * populate the edit form), everyone else gets the sanitized taker view.
 */
async function getQuizById(req, res, next) {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return next(new AppError('Quiz not found', 404));
    }

    const view = req.currentUser.role === 'admin' ? toAdminDetail(quiz) : toTakerView(quiz);
    res.status(200).json({ quiz: view });
  } catch (err) {
    next(err);
  }
}

async function updateQuiz(req, res, next) {
  const validation = validationResult(req);
  if (!validation.isEmpty()) {
    return next(new AppError(validation.array()[0].msg, 400));
  }

  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return next(new AppError('Quiz not found', 404));
    }

    const { title, category, timeLimitSeconds, questions } = req.body;
    quiz.title = title;
    quiz.category = category;
    quiz.timeLimitSeconds = timeLimitSeconds;
    quiz.questions = questions; // wholesale replace — the admin form submits the full question set

    await quiz.save();
    res.status(200).json({ quiz: toAdminDetail(quiz) });
  } catch (err) {
    next(err);
  }
}

async function deleteQuiz(req, res, next) {
  try {
    const quiz = await Quiz.findByIdAndDelete(req.params.id);
    if (!quiz) {
      return next(new AppError('Quiz not found', 404));
    }

    // Past attempts on this quiz are intentionally left intact — a user's
    // history shouldn't vanish just because the quiz was later removed.
    res.status(200).json({ message: 'Quiz deleted', id: quiz._id });
  } catch (err) {
    next(err);
  }
}

module.exports = { createQuiz, listQuizzes, getQuizById, updateQuiz, deleteQuiz };
