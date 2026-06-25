// Formats a whole number of seconds as mm:ss (e.g. 95 -> "1:35").
// Quizzes here are short enough that we never need an hours place.
export function formatSecondsAsClock(totalSeconds) {
  const safeSeconds = Math.max(Math.round(totalSeconds), 0);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
