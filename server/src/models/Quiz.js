const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  prompt: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true,
  },
  choices: {
    type: [String],
    required: true,
    validate: {
      validator: (choiceList) => choiceList.length === 4,
      message: 'Each question needs exactly 4 answer choices',
    },
  },
  correctChoiceIndex: {
    type: Number,
    required: true,
    min: 0,
    max: 3,
  },
});
// Subdocuments get their own _id automatically — we rely on that id later
// to match a submitted answer back to the right question without relying
// on array order, which is safer if a quiz is ever edited mid-flight.

const quizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Quiz title is required'],
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: 60,
    },
    timeLimitSeconds: {
      type: Number,
      required: [true, 'Time limit is required'],
      min: [10, 'Time limit must be at least 10 seconds'],
    },
    questions: {
      type: [questionSchema],
      validate: {
        validator: (questionList) => questionList.length > 0,
        message: 'A quiz needs at least one question',
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Quiz', quizSchema);
