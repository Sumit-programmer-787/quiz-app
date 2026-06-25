/**
 * Compares submitted answers against a quiz's answer key. Unanswered or
 * unmatched questions simply earn no credit — no error — since a partial
 * submission (timer ran out before every question was touched) is a normal,
 * expected case here, not a failure case.
 */
function gradeQuiz(quiz, submittedAnswers) {
  const answerKey = new Map(
    quiz.questions.map((question) => [question._id.toString(), question.correctChoiceIndex])
  );

  let correctCount = 0;
  for (const answer of submittedAnswers) {
    const correctIndex = answerKey.get(String(answer.questionId));
    if (correctIndex !== undefined && answer.selectedChoiceIndex === correctIndex) {
      correctCount += 1;
    }
  }

  return { correctCount, totalQuestions: quiz.questions.length };
}

module.exports = gradeQuiz;
