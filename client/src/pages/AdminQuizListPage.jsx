import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchQuizzes, deleteQuiz } from '../api/quizzes';
import { extractErrorMessage } from '../utils/extractErrorMessage';
import LoadingState from '../components/LoadingState';
import StatusBanner from '../components/StatusBanner';
import './AdminQuizListPage.css';

export default function AdminQuizListPage() {
  const [quizzes, setQuizzes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let isMounted = true;

    fetchQuizzes()
      .then(({ quizzes: fetchedQuizzes }) => {
        if (isMounted) setQuizzes(fetchedQuizzes);
      })
      .catch((err) => {
        if (isMounted) setErrorMessage(extractErrorMessage(err, 'Could not load quizzes.'));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleDelete(quiz) {
    const confirmed = window.confirm(
      `Delete "${quiz.title}"? Past attempts on it are kept, but it will no longer be available to take.`
    );
    if (!confirmed) return;

    setDeletingId(quiz.id);
    setErrorMessage('');
    try {
      await deleteQuiz(quiz.id);
      setQuizzes((prev) => prev.filter((q) => q.id !== quiz.id));
    } catch (err) {
      setErrorMessage(extractErrorMessage(err, 'Could not delete that quiz.'));
    } finally {
      setDeletingId(null);
    }
  }

  if (isLoading) {
    return <LoadingState label="Loading quizzes…" />;
  }

  return (
    <div className="page-container">
      <div className="admin-header">
        <h1>Manage quizzes</h1>
        <Link to="/admin/quizzes/new" className="button button-primary">
          New quiz
        </Link>
      </div>

      {errorMessage && <StatusBanner tone="error" onDismiss={() => setErrorMessage('')}>{errorMessage}</StatusBanner>}

      {quizzes.length === 0 ? (
        <div className="empty-state">
          <h2>No quizzes yet</h2>
          <p>Create your first quiz to get things started.</p>
        </div>
      ) : (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Time limit</th>
                <th>Questions</th>
                <th aria-label="Actions"></th>
              </tr>
            </thead>
            <tbody>
              {quizzes.map((quiz) => (
                <tr key={quiz.id}>
                  <td>{quiz.title}</td>
                  <td>
                    <span className="badge">{quiz.category}</span>
                  </td>
                  <td className="mono-number">{Math.round(quiz.timeLimitSeconds / 60)} min</td>
                  <td className="mono-number">{quiz.questionCount}</td>
                  <td className="admin-row-actions">
                    <Link to={`/admin/quizzes/${quiz.id}/edit`} className="button button-secondary">
                      Edit
                    </Link>
                    <button
                      type="button"
                      className="button button-danger"
                      onClick={() => handleDelete(quiz)}
                      disabled={deletingId === quiz.id}
                    >
                      {deletingId === quiz.id ? 'Deleting…' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
