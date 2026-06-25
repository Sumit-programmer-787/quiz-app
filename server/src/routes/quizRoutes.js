const express = require('express');
const { body } = require('express-validator');
const {
  createQuiz,
  listQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
} = require('../controllers/quizController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Shared between create and update since an admin always submits the whole quiz shape.
const quizValidationRules = [
  body('title').trim().isLength({ min: 1, max: 120 }).withMessage('Title is required (max 120 chars)'),
  body('category').trim().isLength({ min: 1, max: 60 }).withMessage('Category is required (max 60 chars)'),
  body('timeLimitSeconds')
    .isInt({ min: 10 })
    .withMessage('Time limit must be at least 10 seconds'),
  body('questions').isArray({ min: 1 }).withMessage('At least one question is required'),
  body('questions.*.prompt').trim().notEmpty().withMessage('Every question needs prompt text'),
  body('questions.*.choices')
    .isArray({ min: 4, max: 4 })
    .withMessage('Every question needs exactly 4 choices'),
  body('questions.*.correctChoiceIndex')
    .isInt({ min: 0, max: 3 })
    .withMessage('correctChoiceIndex must be between 0 and 3'),
];

// All quiz routes require a logged-in user; only mutations additionally require admin.
router.use(requireAuth);

router.get('/', listQuizzes);
router.get('/:id', getQuizById);
router.post('/', requireAdmin, quizValidationRules, createQuiz);
router.put('/:id', requireAdmin, quizValidationRules, updateQuiz);
router.delete('/:id', requireAdmin, deleteQuiz);

module.exports = router;
