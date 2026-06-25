const DRAFT_KEY_PREFIX = 'quizsprint.draft.';

export function loadAnswerDraft(attemptId) {
  try {
    const raw = localStorage.getItem(DRAFT_KEY_PREFIX + attemptId);
    return raw ? JSON.parse(raw) : {};
  } catch {
    // A corrupted draft shouldn't block the user from taking the quiz —
    // just start with a clean slate.
    return {};
  }
}

export function saveAnswerDraft(attemptId, answersByQuestionId) {
  try {
    localStorage.setItem(DRAFT_KEY_PREFIX + attemptId, JSON.stringify(answersByQuestionId));
  } catch {
    // Storage can fail (quota, private browsing) — losing the draft backup
    // isn't fatal, the in-memory state still works for the current tab.
  }
}

export function clearAnswerDraft(attemptId) {
  localStorage.removeItem(DRAFT_KEY_PREFIX + attemptId);
}
