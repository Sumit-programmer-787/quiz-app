import apiClient from './client';

export function fetchLeaderboard(quizId) {
  return apiClient.get(`/leaderboard/${quizId}`).then((res) => res.data);
}
