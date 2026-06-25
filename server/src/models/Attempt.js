const mongoose = require('mongoose');

const submittedAnswerSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    selectedChoiceIndex: {
      type: Number,
      required: true,
      min: 0,
      max: 3,
    },
  },
  { _id: false }
);

/**
 * An Attempt is created the moment a user starts a quiz (status: 'in-progress')
 * and is the source of truth for the countdown — the client derives remaining
 * time from `startedAt`, never from its own clock. This is what lets a page
 * refresh mid-quiz recover cleanly: re-fetch the attempt, recompute elapsed
 * time, carry on.
 */
const attemptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    status: {
      type: String,
      enum: ['in-progress', 'completed'],
      default: 'in-progress',
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    submittedAt: Date,
    answers: {
      type: [submittedAnswerSchema],
      default: [],
    },
    correctCount: Number,
    totalQuestions: Number,
    timeTakenSeconds: Number,
    wasLateSubmission: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Powers "has this user got an in-progress attempt on this quiz" lookups,
// and keeps history queries (a user's past attempts on a quiz) fast.
attemptSchema.index({ user: 1, quiz: 1 });

module.exports = mongoose.model('Attempt', attemptSchema);
