import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchLeaderboard } from '../api/leaderboard';
import { useAuth } from '../context/useAuth';
import { extractErrorMessage } from '../utils/extractErrorMessage';
import { formatSecondsAsClock } from '../utils/formatSecondsAsClock';
import LoadingState from '../components/LoadingState';
import StatusBanner from '../components/StatusBanner';
import './LeaderboardPage.css';

export default function LeaderboardPage() {
  const { quizId } = useParams();
  const { user } = useAuth();

  const [board, setBoard] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    fetchLeaderboard(quizId)
      .then((data) => {
        if (isMounted) setBoard(data);
      })
      .catch((err) => {
        if (isMounted) setLoadError(extractErrorMessage(err, 'Could not load the leaderboard.'));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [quizId]);

  if (isLoading) {
    return <LoadingState label="Loading the leaderboard…" />;
  }

  if (loadError) {
    return (
      <div className="page-container">
        <StatusBanner tone="error">{loadError}</StatusBanner>
      </div>
    );
  }

  const viewerIsInTopTen = board.viewerRank && board.viewerRank.rank <= 10;

  return (
    <div className="page-container">
      <div className="leaderboard-header">
        <div>
          <h1>{board.quiz.title}</h1>
          <p className="leaderboard-subtitle">Top 10, ranked by score then by speed.</p>
        </div>
        <Link to={`/quizzes/${quizId}/take`} className="button button-primary">
          Take this quiz
        </Link>
      </div>

      {board.topEntries.length === 0 ? (
        <div className="empty-state">
          <h2>No completed attempts yet</h2>
          <p>Be the first to set a score on this quiz.</p>
        </div>
      ) : (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Name</th>
                <th>Score</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {board.topEntries.map((entry) => (
                <tr key={entry.userId} className={entry.userId === user.id ? 'is-you' : ''}>
                  <td className="mono-number">#{entry.rank}</td>
                  <td>
                    {entry.displayName}
                    {entry.userId === user.id && <span className="badge leaderboard-you-badge">You</span>}
                  </td>
                  <td className="mono-number">{entry.percentage}%</td>
                  <td className="mono-number">{formatSecondsAsClock(entry.timeTakenSeconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {board.viewerRank && !viewerIsInTopTen && (
        <div className="card leaderboard-viewer-row">
          <span>
            Your rank: <span className="mono-number">#{board.viewerRank.rank}</span> of{' '}
            <span className="mono-number">{board.totalRankedUsers}</span>
          </span>
          <span className="mono-number">{board.viewerRank.percentage}%</span>
          <span className="mono-number">{formatSecondsAsClock(board.viewerRank.timeTakenSeconds)}</span>
        </div>
      )}

      {!board.viewerRank && board.topEntries.length > 0 && (
        <p className="leaderboard-no-attempt">You haven't completed this quiz yet — take it to get on the board.</p>
      )}
    </div>
  );
}
