import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createQuiz, fetchQuizById, updateQuiz } from '../api/quizzes';
import { extractErrorMessage } from '../utils/extractErrorMessage';
import LoadingState from '../components/LoadingState';
import StatusBanner from '../components/StatusBanner';
import './AdminQuizFormPage.css';

let temporaryIdCounter = 0;
function nextTemporaryId() {
  temporaryIdCounter += 1;
  return `draft-${temporaryIdCounter}`;
}

function blankQuestion() {
  return { id: nextTemporaryId(), prompt: '', choices: ['', '', '', ''], correctChoiceIndex: 0 };
}

export default function AdminQuizFormPage() {
  const { quizId } = useParams();
  const isEditMode = Boolean(quizId);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(5);
  const [questions, setQuestions] = useState([blankQuestion()]);

  const [isLoading, setIsLoading] = useState(isEditMode);
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isEditMode) return;

    fetchQuizById(quizId)
      .then(({ quiz }) => {
        setTitle(quiz.title);
        setCategory(quiz.category);
        setTimeLimitMinutes(quiz.timeLimitSeconds / 60);
        setQuestions(
          quiz.questions.map((question) => ({
            id: question.id,
            prompt: question.prompt,
            choices: question.choices,
            correctChoiceIndex: question.correctChoiceIndex,
          }))
        );
      })
      .catch((err) => setLoadError(extractErrorMessage(err, 'Could not load this quiz.')))
      .finally(() => setIsLoading(false));
  }, [quizId, isEditMode]);

  function updateQuestionField(questionId, field, value) {
    setQuestions((prev) => prev.map((q) => (q.id === questionId ? { ...q, [field]: value } : q)));
  }

  function updateChoiceText(questionId, choiceIndex, value) {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q;
        const updatedChoices = [...q.choices];
        updatedChoices[choiceIndex] = value;
        return { ...q, choices: updatedChoices };
      })
    );
  }

  function addQuestion() {
    setQuestions((prev) => [...prev, blankQuestion()]);
  }

  function removeQuestion(questionId) {
    setQuestions((prev) => prev.filter((q) => q.id !== questionId));
  }

  function validateForm() {
    if (!title.trim()) return 'Give the quiz a title.';
    if (!category.trim()) return 'Give the quiz a category.';
    if (!timeLimitMinutes || timeLimitMinutes <= 0) return 'Time limit must be greater than zero.';
    if (questions.length === 0) return 'Add at least one question.';

    for (const [index, question] of questions.entries()) {
      if (!question.prompt.trim()) return `Question ${index + 1} needs prompt text.`;
      if (question.choices.some((choice) => !choice.trim())) return `Question ${index + 1} needs all 4 choices filled in.`;
    }
    return '';
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationMessage = validateForm();
    if (validationMessage) {
      setFormError(validationMessage);
      return;
    }

    setFormError('');
    setIsSaving(true);

    const payload = {
      title: title.trim(),
      category: category.trim(),
      timeLimitSeconds: Math.round(timeLimitMinutes * 60),
      questions: questions.map((q) => ({
        prompt: q.prompt.trim(),
        choices: q.choices.map((choice) => choice.trim()),
        correctChoiceIndex: q.correctChoiceIndex,
      })),
    };

    try {
      if (isEditMode) {
        await updateQuiz(quizId, payload);
      } else {
        await createQuiz(payload);
      }
      navigate('/admin');
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Could not save this quiz.'));
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return <LoadingState label="Loading quiz…" />;
  }

  if (loadError) {
    return (
      <div className="page-container">
        <StatusBanner tone="error">{loadError}</StatusBanner>
      </div>
    );
  }

  return (
    <div className="page-container quiz-form-page">
      <h1>{isEditMode ? 'Edit quiz' : 'New quiz'}</h1>

      {formError && <StatusBanner tone="error">{formError}</StatusBanner>}

      <form onSubmit={handleSubmit}>
        <div className="card quiz-form-meta">
          <div className="form-field">
            <label htmlFor="quiz-title">Title</label>
            <input id="quiz-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="quiz-form-meta__row">
            <div className="form-field">
              <label htmlFor="quiz-category">Category</label>
              <input
                id="quiz-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="quiz-time-limit">Time limit (minutes)</label>
              <input
                id="quiz-time-limit"
                type="number"
                min="0.5"
                step="0.5"
                value={timeLimitMinutes}
                onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        <h2 className="quiz-form-section-title">Questions</h2>

        {questions.map((question, index) => (
          <div key={question.id} className="card question-editor">
            <div className="question-editor__header">
              <span className="question-editor__index mono-number">Q{index + 1}</span>
              {questions.length > 1 && (
                <button type="button" className="button button-ghost" onClick={() => removeQuestion(question.id)}>
                  Remove question
                </button>
              )}
            </div>

            <div className="form-field">
              <label htmlFor={`prompt-${question.id}`}>Question text</label>
              <textarea
                id={`prompt-${question.id}`}
                rows={2}
                value={question.prompt}
                onChange={(e) => updateQuestionField(question.id, 'prompt', e.target.value)}
              />
            </div>

            <div className="question-editor__choices">
              {question.choices.map((choiceText, choiceIndex) => (
                <div key={choiceIndex} className="question-editor__choice">
                  <input
                    type="radio"
                    name={`correct-${question.id}`}
                    checked={question.correctChoiceIndex === choiceIndex}
                    onChange={() => updateQuestionField(question.id, 'correctChoiceIndex', choiceIndex)}
                    aria-label={`Mark choice ${choiceIndex + 1} as correct`}
                  />
                  <input
                    type="text"
                    value={choiceText}
                    placeholder={`Choice ${choiceIndex + 1}`}
                    onChange={(e) => updateChoiceText(question.id, choiceIndex, e.target.value)}
                  />
                </div>
              ))}
            </div>
            <p className="form-field-hint">Select the radio button next to the correct choice.</p>
          </div>
        ))}

        <button type="button" className="button button-secondary" onClick={addQuestion}>
          Add question
        </button>

        <div className="quiz-form-actions">
          <button type="submit" className="button button-primary" disabled={isSaving}>
            {isSaving ? 'Saving…' : isEditMode ? 'Save changes' : 'Create quiz'}
          </button>
        </div>
      </form>
    </div>
  );
}
