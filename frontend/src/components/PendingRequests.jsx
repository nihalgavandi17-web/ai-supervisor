import React, { useState } from 'react';
import { CheckCircle, Clock, MessageSquareMore, PencilLine } from 'lucide-react';

/**
 * PendingRequests Component
 * 
 * Displays all pending help requests that require human supervisor intervention.
 * Features:
 * - Shows caller information, question, and time remaining
 * - Allows supervisor to respond to the request and teach AI
 * - Handles empty state gracefully
 */
function PendingRequests({ requests, onRespond }) {
  // -------------------- State --------------------
  const [responding, setResponding] = useState(null); // Tracks which request is currently being answered
  const [answer, setAnswer] = useState('');           // Input value for the supervisor's answer
  const [answeredBy, setAnsweredBy] = useState('');   // Name of the person answering (optional)

  // -------------------- Submit Handler --------------------
  // Sends supervisor's response back via the onRespond prop
  const handleSubmit = async (requestId) => {
    if (!answer.trim()) {
      alert('Please provide an answer'); // Simple validation
      return;
    }

    await onRespond(requestId, answer, answeredBy || 'Supervisor');
    setResponding(null); // Reset form
    setAnswer('');
    setAnsweredBy('');
  };

  // -------------------- Timeout Helper --------------------
  // Returns a human-readable string for the time left before a request expires
  const getTimeRemaining = (timeoutAt) => {
    const remaining = new Date(timeoutAt) - new Date(); // Difference in milliseconds
    const totalMinutes = Math.floor(remaining / (1000 * 60));
    
    if (remaining < 0) return 'Expired'; // Already timed out
    if (totalMinutes < 60) return `${totalMinutes}m remaining`;

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    
    return `${hours}h ${minutes}m remaining`;
  };

  // -------------------- Empty State --------------------
  if (requests.length === 0) {
    return (
      <div className="card text-center p-12 mt-8 border-dashed border-2 border-success/30">
        <CheckCircle className="w-16 h-16 mx-auto mb-4 text-success/70" />
        <h2 className="text-2xl font-bold text-base-light mb-2">All caught up!</h2>
        <p className="text-text-muted">No pending escalation requests at the moment.</p>
      </div>
    );
  }

  // -------------------- Requests List --------------------
  return (
    <div className="space-y-8 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <h2 className="text-3xl font-extrabold text-primary border-b border-border pb-3">
        Pending Help Requests ({requests.length})
      </h2>
      <p className="text-text-muted text-md -mt-6">
        These questions require a human supervisor response.
      </p>

      {/* Map through all pending requests */}
      <div className="space-y-6">
        {requests.map((request) => (
          <div
            key={request.id}
            className="card p-5 border-l-4 border-error hover:shadow-xl transition-shadow duration-300"
          >
            {/* Request Header: caller info & received time */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 border-b border-dashed border-border pb-3">
              <div>
                <strong className="block text-xl text-base-light font-semibold">{request.callerName}</strong>
                <span className="text-sm text-text-muted">{request.callerPhone}</span>
              </div>
              <div className="text-xs text-text-muted text-left sm:text-right mt-2 sm:mt-0">
                Received: <strong className="text-base-light/80">{new Date(request.createdAt).toLocaleString()}</strong>
              </div>
            </div>

            {/* Customer Question */}
            <div className="mb-4">
              <label className="block font-bold text-primary mb-2 text-sm uppercase tracking-wide">
                Customer Question:
              </label>
              <p className="bg-surface-dark p-3 rounded-lg italic text-base-light/90 border border-border">
                {request.question}
              </p>
            </div>

            {/* Timeout Indicator */}
            <div className="flex items-center gap-2 text-sm font-semibold text-warning mb-4">
              <Clock className="w-5 h-5" />
              Time Left: {getTimeRemaining(request.timeoutAt)}
            </div>

            {/* Response Form */}
            {responding === request.id ? (
              <div className="space-y-3 p-4 bg-surface-dark rounded-lg border border-primary/20">
                {/* Answer Input */}
                <label className="block font-bold text-secondary mb-1 text-sm uppercase tracking-wide">
                  Your Answer:
                </label>
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type the answer the AI should learn and say to the caller..."
                  rows={4}
                  autoFocus
                  className="input resize-none" 
                />

                {/* Answered By Input */}
                <label className="block font-bold text-secondary mb-1 text-xs pt-1">Answered By:</label>
                <input
                  type="text"
                  value={answeredBy}
                  onChange={(e) => setAnsweredBy(e.target.value)}
                  placeholder="Your name (optional)"
                  className="input w-full sm:w-1/2" 
                />

                {/* Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    onClick={() => handleSubmit(request.id)}
                    className="btn btn-success flex-1"
                  >
                    <MessageSquareMore className="w-5 h-5 mr-1" />
                    Send Answer & Teach AI
                  </button>
                  <button
                    onClick={() => {
                      setResponding(null);
                      setAnswer('');
                      setAnsweredBy('');
                    }}
                    className="btn bg-error/20 text-error hover:bg-error/30 flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              // Button to start responding
              <button
                onClick={() => setResponding(request.id)}
                className="btn btn-primary flex items-center gap-2"
              >
                <PencilLine className="w-5 h-5" />
                Respond to Request
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default PendingRequests;
