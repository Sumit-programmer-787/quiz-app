import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchQuizzes } from '../api/quizzes';
import { extractErrorMessage } from '../utils/extractErrorMessage';
import LoadingState from '../components/LoadingState';
import StatusBanner from '../components/StatusBanner';
import './BrowseQuizzesPage.css';

export default function BrowseQuizzesPage() {
  const [quizzes, setQuizzes] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    let isMounted = true;

    fetchQuizzes()
      .then(({ quizzes: fetchedQuizzes }) => {
        if (isMounted) setQuizzes(fetchedQuizzes);
      })
      .catch((err) => {
        if (isMounted) setLoadError(extractErrorMessage(err, 'Could not load quizzes.'));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const categories = useMemo(() => {
    const unique = new Set(quizzes.map((quiz) => quiz.category));
    return ['all', ...unique];
  }, [quizzes]);

  const visibleQuizzes = useMemo(() => {
    if (selectedCategory === 'all') return quizzes;
    return quizzes.filter((quiz) => quiz.category === selectedCategory);
  }, [quizzes, selectedCategory]);

  if (isLoading) {
    return <LoadingState label="Loading quizzes…" />;
  }

  return (
    <div className="page-container">
      <div className="browse-header">
        <div>
          <h1>Browse quizzes</h1>
          <p className="browse-subtitle">Pick one, beat the clock, see how you rank.</p>
        </div>

        {categories.length > 2 && (
          <div className="form-field browse-filter">
            <label htmlFor="category-filter">Category</label>
            <select id="category-filter" value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category === 'all' ? 'All categories' : category}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loadError && <StatusBanner tone="error">{loadError}</StatusBanner>}

      {!loadError && visibleQuizzes.length === 0 && (
        <div className="empty-state">
          <h2>No quizzes here yet</h2>
          <p>Check back soon, or ask an admin to publish one.</p>
        </div>
      )}

      <div className="quiz-grid">
        {visibleQuizzes.map((quiz) => (
          <article key={quiz.id} className="card quiz-card">
            <span className="badge">{quiz.category}</span>
            <h3 className="quiz-card__title">{quiz.title}</h3>
            <div className="quiz-card__meta">
              <span>
                <span className="mono-number">{quiz.questionCount}</span> questions
              </span>
              <span>
                <span className="mono-number">{Math.round(quiz.timeLimitSeconds / 60)}</span> min
              </span>
            </div>
            <div className="quiz-card__actions">
              <Link to={`/quizzes/${quiz.id}/take`} className="button button-primary">
                Start quiz
              </Link>
              <Link to={`/quizzes/${quiz.id}/leaderboard`} className="button button-ghost">
                Leaderboard
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
