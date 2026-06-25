/**
 * Three different "views" of the same Quiz document, kept in one place so
 * the rule "users never receive correctChoiceIndex" can't drift out of sync
 * between, say, the browse list and the quiz-taking screen.
 */

// Lightweight card for the browse/list page — no question content needed yet.
function toBrowseSummary(quiz) {
  return {
    id: quiz._id,
    title: quiz.title,
    category: quiz.category,
    timeLimitSeconds: quiz.timeLimitSeconds,
    questionCount: quiz.questions.length,
    createdAt: quiz.createdAt,
  };
}

// What a quiz-taker is allowed to see: question text and choices, never the answer key.
function toTakerView(quiz) {
  return {
    id: quiz._id,
    title: quiz.title,
    category: quiz.category,
    timeLimitSeconds: quiz.timeLimitSeconds,
    questions: quiz.questions.map((question) => ({
      id: question._id,
      prompt: question.prompt,
      choices: question.choices,
    })),
  };
}

// Full document, answer key included — admin-only (quiz editing, review tools).
function toAdminDetail(quiz) {
  return {
    id: quiz._id,
    title: quiz.title,
    category: quiz.category,
    timeLimitSeconds: quiz.timeLimitSeconds,
    createdBy: quiz.createdBy,
    createdAt: quiz.createdAt,
    updatedAt: quiz.updatedAt,
    questions: quiz.questions.map((question) => ({
      id: question._id,
      prompt: question.prompt,
      choices: question.choices,
      correctChoiceIndex: question.correctChoiceIndex,
    })),
  };
}

module.exports = { toBrowseSummary, toTakerView, toAdminDetail };
