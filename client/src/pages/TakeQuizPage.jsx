import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { startAttempt, submitAttempt } from '../api/attempts';
import { extractErrorMessage } from '../utils/extractErrorMessage';
import { loadAnswerDraft, saveAnswerDraft, clearAnswerDraft } from '../utils/answerDraftStorage';
import CountdownTimer from '../components/CountdownTimer';
import LoadingState from '../components/LoadingState';
import StatusBanner from '../components/StatusBanner';
import './TakeQuizPage.css';

export default function TakeQuizPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [phase, setPhase] = useState('loading'); // loading | in-progress | submitting | submit-failed | load-failed
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');

  const [attemptId, setAttemptId] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [deadlineAt, setDeadlineAt] = useState(null);
  const [answers, setAnswers] = useState({}); // { [questionId]: selectedChoiceIndex }

  const isSubmittingRef = useRef(false);

  // Starting an attempt is idempotent server-side, so this safely "resumes"
  // on a refresh instead of restarting the clock — see attemptController.js.
  useEffect(() => {
    let isMounted = true;

    startAttempt(quizId)
      .then((session) => {
        if (!isMounted) return;

        setAttemptId(session.attemptId);
        setQuiz(session.quiz);
        setDeadlineAt(Date.now() + session.remainingSeconds * 1000);
        setAnswers(loadAnswerDraft(session.attemptId));
        setPhase(session.remainingSeconds > 0 ? 'in-progress' : 'submitting');
      })
      .catch((err) => {
        if (!isMounted) return;
        setLoadError(extractErrorMessage(err, 'Could not start this quiz.'));
        setPhase('load-failed');
      });

    return () => {
      isMounted = false;
    };
  }, [quizId]);

  // Mirror answers to localStorage as the user works, keyed by attempt id —
  // this is what lets a refresh (or a re-login after the JWT expires) recover
  // in-progress answers; the timer itself recovers from the server instead.
  useEffect(() => {
    if (attemptId) {
      saveAnswerDraft(attemptId, answers);
    }
  }, [attemptId, answers]);

  function handleSelectChoice(questionId, choiceIndex) {
    setAnswers((prev) => ({ ...prev, [questionId]: choiceIndex }));
  }

  const handleSubmit = useCallback(async () => {
    if (isSubmittingRef.current || !attemptId) return;
    isSubmittingRef.current = true;
    setPhase('submitting');
    setSubmitError('');

    const answersPayload = Object.entries(answers).map(([questionId, selectedChoiceIndex]) => ({
      questionId,
      selectedChoiceIndex,
    }));

    try {
      const result = await submitAttempt(attemptId, answersPayload);
      clearAnswerDraft(attemptId);
      navigate(`/attempts/${attemptId}/results`, { state: { result } });
    } catch (err) {
      isSubmittingRef.current = false;
      setSubmitError(extractErrorMessage(err, 'Could not submit your answers.'));
      setPhase('submit-failed');
    }
  }, [attemptId, answers, navigate]);

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);

  function scrollToQuestion(questionId) {
    document.getElementById(`question-${questionId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (phase === 'loading') {
    return <LoadingState label="Setting up your attempt…" />;
  }

  if (phase === 'load-failed') {
    return (
      <div className="page-container">
        <StatusBanner tone="error">{loadError}</StatusBanner>
      </div>
    );
  }

  return (
    <div className="page-container take-quiz">
      <header className="take-quiz__header">
        <div>
          <h1>{quiz.title}</h1>
          <p className="take-quiz__progress">
            <span className="mono-number">{answeredCount}</span> / <span className="mono-number">{quiz.questions.length}</span> answered
          </p>
        </div>
        <CountdownTimer deadlineAt={deadlineAt} totalSeconds={quiz.timeLimitSeconds} onExpire={handleSubmit} />
      </header>

      <nav className="take-quiz__jumplist" aria-label="Jump to question">
        {quiz.questions.map((question, index) => (
          <button
            key={question.id}
            type="button"
            className={`take-quiz__jumpdot ${answers[question.id] !== undefined ? 'is-answered' : ''}`}
            onClick={() => scrollToQuestion(question.id)}
            aria-label={`Jump to question ${index + 1}${answers[question.id] !== undefined ? ' (answered)' : ' (unanswered)'}`}
          >
            {index + 1}
          </button>
        ))}
      </nav>

      {phase === 'submit-failed' && (
        <StatusBanner tone="error">
          {submitError} Your answers are still here —{' '}
          <button type="button" className="link-button" onClick={handleSubmit}>
            try submitting again
          </button>
          .
        </StatusBanner>
      )}
      {phase === 'submitting' && <StatusBanner tone="notice">Submitting your answers…</StatusBanner>}

      <form
        className="take-quiz__questions"
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        {quiz.questions.map((question, index) => (
          <fieldset key={question.id} id={`question-${question.id}`} className="card question-card">
            <legend className="question-card__prompt">
              <span className="question-card__index mono-number">{index + 1}</span>
              {question.prompt}
            </legend>
            <div className="question-card__choices">
              {question.choices.map((choiceText, choiceIndex) => (
                <label key={choiceIndex} className="choice-option">
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    checked={answers[question.id] === choiceIndex}
                    onChange={() => handleSelectChoice(question.id, choiceIndex)}
                  />
                  <span>{choiceText}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <button type="submit" className="button button-primary button-block" disabled={phase === 'submitting'}>
          Submit answers
        </button>
      </form>
    </div>
  );
}
