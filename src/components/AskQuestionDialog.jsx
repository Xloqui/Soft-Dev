import Dialog from './Dialog.jsx';

// Staff ask the student a question about their claim (e.g. "What else is inside the bag?").
// `claim` is the claim being asked about, or null when closed.
export default function AskQuestionDialog({ claim, onAsk, onClose }) {
  function handleSubmit(e) {
    e.preventDefault();
    onAsk(String(new FormData(e.target).get('question') || ''));
  }

  return (
    <Dialog open={Boolean(claim)} onClose={onClose}>
      {claim && (
        <>
          <h3>Ask {claim.ownerName} for more details</h3>
          <p className="sub">
            Ask about something only the owner would know. Don&apos;t give away the hidden details in your question.
          </p>
          <form onSubmit={handleSubmit}>
            <label htmlFor="claim-question">Your question</label>
            <textarea
              id="claim-question"
              name="question"
              required
              maxLength={200}
              placeholder="e.g. What else was inside the front pocket?"
            />
            <div className="row">
              <button className="btn g">Send question</button>
              <button type="button" className="btn l" onClick={onClose}>Cancel</button>
            </div>
          </form>
        </>
      )}
    </Dialog>
  );
}
