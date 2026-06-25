import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { fetchAttempt } from '../api/attempts';
import { fetchLeaderboard } from '../api/leaderboard';
import { extractErrorMessage } from '../utils/extractErrorMessage';
import { formatSecondsAsClock } from '../utils/formatSecondsAsClock';
import LoadingState from '../components/LoadingState';
import StatusBanner from '../components/StatusBanner';
import './ResultsPage.css';

export default function ResultsPage() {
  const { attemptId } = useParams();
  const location = useLocation();

  const [result, setResult] = useState(location.state?.result ?? null);
  const [loadError, setLoadError] = useState('');
  const [isLoadingResult, setIsLoadingResult] = useState(!location.state?.result);

  const [viewerRank, setViewerRank] = useState(null);
  const [totalRankedUsers, setTotalRankedUsers] = useState(0);
  const [isLoadingRank, setIsLoadingRank] = useState(true);

  // A refresh on this page has no router state to fall back on — re-fetch
  // straight from the attempt itself, which still returns the completed
  // result (see attemptController.getAttempt).
  useEffect(() => {
    if (result) return;
    let isMounted = true;

    fetchAttempt(attemptId)
      .then((data) => {
        if (!isMounted) return;
        if (data.status === 'completed') {
          setResult(data.result);
        } else {
          setLoadError('This attempt is still in progress.');
        }
      })
      .catch((err) => {
        if (isMounted) setLoadError(extractErrorMessage(err, 'Could not load this result.'));
      })
      .finally(() => {
        if (isMounted) setIsLoadingResult(false);
      });

    return () => {
      isMounted = false;
    };
  }, [attemptId, result]);

  useEffect(() => {
    if (!result?.quizId) return;
    let isMounted = true;

    fetchLeaderboard(result.quizId)
      .then((data) => {
        if (!isMounted) return;
        setViewerRank(data.viewerRank);
        setTotalRankedUsers(data.totalRankedUsers);
      })
      .catch(() => {
        // The leaderboard is a bonus on this page, not the main event —
        // fail quietly rather than blocking the score from showing.
      })
      .finally(() => {
        if (isMounted) setIsLoadingRank(false);
      });

    return () => {
      isMounted = false;
    };
  }, [result?.quizId]);

  if (isLoadingResult) {
    return <LoadingState label="Loading your result…" />;
  }

  if (loadError || !result) {
    return (
      <div className="page-container">
        <StatusBanner tone="error">{loadError || 'No result to show.'}</StatusBanner>
        <Link to="/" className="button button-secondary">
          Back to quizzes
        </Link>
      </div>
    );
  }

  return (
    <div className="page-container results-page">
      <div className="card results-summary">
        <span className="results-summary__label">Your score</span>
        <span className="results-summary__percentage mono-number">{result.percentage}%</span>
        <p className="results-summary__fraction">
          <span className="mono-number">{result.correctCount}</span> of <span className="mono-number">{result.totalQuestions}</span> correct
        </p>
        <p className="results-summary__feedback">{result.feedback}</p>

        {result.wasLateSubmission && (
          <StatusBanner tone="notice">This submission landed a little after the time limit — it was still graded as-is.</StatusBanner>
        )}

        <dl className="results-summary__details">
          <div>
            <dt>Time taken</dt>
            <dd className="mono-number">{formatSecondsAsClock(result.timeTakenSeconds)}</dd>
          </div>
          <div>
            <dt>Leaderboard rank</dt>
            <dd className="mono-number">
              {isLoadingRank ? '…' : viewerRank ? `#${viewerRank.rank} of ${totalRankedUsers}` : '—'}
            </dd>
          </div>
        </dl>

        <div className="results-summary__actions">
          <Link to={`/quizzes/${result.quizId}/leaderboard`} className="button button-primary">
            View leaderboard
          </Link>
          <Link to={`/quizzes/${result.quizId}/take`} className="button button-secondary">
            Retake quiz
          </Link>
          <Link to="/" className="button button-ghost">
            Browse more quizzes
          </Link>
        </div>
      </div>
    </div>
  );
}
