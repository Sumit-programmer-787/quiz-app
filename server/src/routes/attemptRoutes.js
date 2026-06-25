const express = require('express');
const { body } = require('express-validator');
const { startAttempt, getAttempt, submitAttempt } = require('../controllers/attemptController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.post('/start', body('quizId').notEmpty().withMessage('quizId is required'), startAttempt);
router.get('/:attemptId', getAttempt);
router.post(
  '/:attemptId/submit',
  [
    body('answers').isArray().withMessage('answers must be an array (it may be empty)'),
    body('answers.*.questionId').notEmpty().withMessage('Each answer needs a questionId'),
    body('answers.*.selectedChoiceIndex')
      .isInt({ min: 0, max: 3 })
      .withMessage('selectedChoiceIndex must be between 0 and 3'),
  ],
  submitAttempt
);

module.exports = router;
