import apiClient from './client';

export function startAttempt(quizId) {
  return apiClient.post('/attempts/start', { quizId }).then((res) => res.data);
}

export function fetchAttempt(attemptId) {
  return apiClient.get(`/attempts/${attemptId}`).then((res) => res.data);
}

export function submitAttempt(attemptId, answers) {
  return apiClient.post(`/attempts/${attemptId}/submit`, { answers }).then((res) => res.data);
}
