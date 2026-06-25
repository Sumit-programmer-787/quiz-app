import apiClient from './client';

export function fetchQuizzes(category) {
  return apiClient.get('/quizzes', { params: category ? { category } : {} }).then((res) => res.data);
}

export function fetchQuizById(quizId) {
  return apiClient.get(`/quizzes/${quizId}`).then((res) => res.data);
}

export function createQuiz(payload) {
  return apiClient.post('/quizzes', payload).then((res) => res.data);
}

export function updateQuiz(quizId, payload) {
  return apiClient.put(`/quizzes/${quizId}`, payload).then((res) => res.data);
}

export function deleteQuiz(quizId) {
  return apiClient.delete(`/quizzes/${quizId}`).then((res) => res.data);
}
