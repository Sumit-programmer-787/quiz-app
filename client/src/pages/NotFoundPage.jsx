import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="page-container">
      <div className="empty-state">
        <h2>Page not found</h2>
        <p>That link doesn't lead anywhere in QuizSprint.</p>
        <Link to="/" className="button button-secondary">
          Back to quizzes
        </Link>
      </div>
    </div>
  );
}
