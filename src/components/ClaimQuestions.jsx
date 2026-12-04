import { formatDate } from '../lib/helpers.js';

// Shows staff questions about the student's own pending claim, and a box to answer the open one.
export default function ClaimQuestions({ claim, onAnswer }) {
  const questions = claim.questions || [];
  if (!questions.length) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const form = e.target;
    onAnswer(claim.id, String(new FormData(form).get('answer') || ''), () => form.reset());
  }

  return (
    <div className="qa">
      {questions.map((q, i) => (
        <div key={i} className="note">
          <b>Staff asked:</b> {q.question} <small className="sub">({formatDate(q.askedAt)})</small>
          {q.answer && <><br /><b>You answered:</b> {q.answer}</>}
          {!q.answer && (
            <form onSubmit={handleSubmit} className="answer-form">
              <label htmlFor={`answer-${claim.id}`}>Your answer</label>
              <textarea id={`answer-${claim.id}`} name="answer" required maxLength={300} />
              <div className="row">
                <button className="btn g">Send answer</button>
              </div>
            </form>
          )}
        </div>
      ))}
    </div>
  );
}
