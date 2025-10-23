import React, { useState } from 'react';
import { CheckCircle, XCircle, Phone, PhoneOff } from 'lucide-react';

/**
 * CallSimulator component allows testing the AI Voice Agent by simulating customer calls.
 * Users can input caller info, type questions, send them to the backend, and view responses.
 */
function CallSimulator() {
  // -------------------- State Variables --------------------
  const [callerName, setCallerName] = useState('John Doe');         // Name of the caller
  const [callerPhone, setCallerPhone] = useState('+15551234567');   // Caller phone number
  const [question, setQuestion] = useState('');                     // Question/message input
  const [loading, setLoading] = useState(false);                    // Loading state for API call
  const [response, setResponse] = useState(null);                   // AI response object
  const [error, setError] = useState(null);                         // Error message if API fails
  const [callHistory, setCallHistory] = useState([]);               // Last 10 simulated calls

  // Backend API URL from environment variable or fallback
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  // Predefined sample questions for quick testing
  const sampleQuestions = [
    "What are your hours?",
    "Do you do hair coloring?",
    "How much does a haircut cost?",
    "Can I book an appointment for tomorrow?",
    "Do you offer wedding hair services?",
    "I want a refund for my last visit",
  ];

  // -------------------- Functions --------------------

  /**
   * Sends the current question to the backend simulation API and updates state with response.
   */
  const simulateCall = async () => {
    if (!question.trim()) return;
    
    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      console.log('Sending question to backend:', question);
      
      const res = await fetch(`${API_URL}/api/test/simulate-call`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, callerPhone, callerName })
      });

      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data = await res.json();
      
      console.log('Response received:', data);
      setResponse(data);

      // Update call history - keep latest 10 calls
      setCallHistory(prev => [{
        timestamp: new Date().toLocaleTimeString(),
        caller: callerName,
        question,
        answered: data.result?.answered,
        escalated: data.result?.escalated,
        source: data.result?.source,
        answerText: data.result?.answer,
      }, ...prev].slice(0, 10));

      setQuestion(''); // Clear input
    } catch (err) {
      console.error('Error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handles Enter key press to submit question (without Shift+Enter)
   */
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      simulateCall();
    }
  };

  // -------------------- JSX --------------------
  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* Header Section */}
      <div className="text-center mb-10">
        <h2 className="text-4xl sm:text-5xl font-extrabold text-primary mb-3 tracking-tight">
          AI Voice Agent Simulator
        </h2>
        <p className="text-base-light text-lg sm:text-xl mb-5">
          Test the AI receptionist by simulating customer calls
        </p>
        {/* Agent Status Badge */}
        <div className="inline-flex items-center gap-2 bg-success/20 text-success px-5 py-2.5 rounded-full text-base font-bold border border-success/30">
          <span className="w-2.5 h-2.5 bg-success rounded-full animate-pulse"></span>
          Agent Status: Connected
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid lg:grid-cols-2 gap-8 mb-8">
        {/* Left Column - Call Interface */}
        <div className="card">
          <h3 className="text-2xl font-bold text-primary mb-6 pb-3 border-b border-border">
            Make a Test Call
          </h3>

          <div className="space-y-6">
            {/* Caller Name Input */}
            <div>
              <label className="block text-base-light font-semibold mb-2 text-base">Caller Name</label>
              <input
                type="text"
                value={callerName}
                onChange={(e) => setCallerName(e.target.value)}
                placeholder="John Doe"
                className="input" 
              />
            </div>

            {/* Phone Number Input */}
            <div>
              <label className="block text-base-light font-semibold mb-2 text-base">Phone Number</label>
              <input
                type="tel"
                value={callerPhone}
                onChange={(e) => setCallerPhone(e.target.value)}
                placeholder="+15551234567"
                className="input"
              />
            </div>

            {/* Question / Message Input */}
            <div>
              <label className="block text-base-light font-semibold mb-2 text-base">Question / Message</label>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Type your question here and press ENTER..."
                rows={4}
                className="input resize-none" 
              />
            </div>

            {/* Quick Sample Questions */}
            <div>
              <label className="block text-base-light font-semibold mb-3 text-base">Quick Questions:</label>
              <div className="flex flex-wrap gap-2">
                {sampleQuestions.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => setQuestion(q)}
                    className="bg-surface-dark text-base-light border border-border px-4 py-2 rounded-full text-sm cursor-pointer 
                               hover:bg-primary/20 hover:text-primary hover:border-primary transition-all duration-200"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Call Button */}
            <button
              onClick={simulateCall}
              disabled={loading || !question.trim()}
              className="w-full btn-primary py-4 text-lg mt-4 disabled:bg-surface-dark disabled:text-muted disabled:scale-100 disabled:shadow-none disabled:cursor-not-allowed"
            >
              {loading ? (
                  <span className="flex items-center justify-center space-x-2">
                    <div className="animate-wave"></div>
                    <div className="animate-wave animation-delay-200"></div>
                    <div className="animate-wave animation-delay-400"></div>
                    <span>Calling...</span>
                  </span>
                ) : 'Place Call'}
            </button>

            {/* Display AI Response */}
            {response && (
              <div className="bg-success/10 border-l-4 border-success p-5 rounded-lg mt-4 text-base-light">
                {/* Success Header */}
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle className="w-6 h-6 text-success" />
                  <strong className="text-xl font-semibold text-success">Call Completed</strong>
                </div>

                {/* Answered from knowledge base */}
                {response.result?.answered && (
                  <>
                    <p className="text-base text-base-light/90 mb-3">
                      Question answered from <strong className="text-secondary">{response.result.source}</strong>
                    </p>
                    {response.result.answer && (
                      <div className="mt-3 p-4 bg-card rounded-md border border-border">
                        <label className="block text-info font-semibold text-sm mb-2 uppercase">AI Response:</label>
                        <p className="text-base-light text-base italic">"{response.result.answer}"</p>
                      </div>
                    )}
                  </>
                )}

                {/* Escalated to supervisor */}
                {response.result?.escalated && (
                  <>
                    <p className="text-base text-warning font-semibold mb-2">
                      Escalated to supervisor - Check "Pending Requests" tab
                    </p>
                    {response.result.answer && (
                      <div className="mt-3 p-4 bg-card rounded-md border border-border">
                        <label className="block text-info font-semibold text-sm mb-2 uppercase">Message to Caller:</label>
                        <p className="text-base-light text-base italic">"{response.result.answer}"</p>
                      </div>
                    )}
                  </>
                )}

                <p className="text-sm text-text-muted mt-4 pt-3 border-t border-border">
                  Check backend terminal for full conversation details
                </p>
              </div>
            )}

            {/* Display Error Message */}
            {error && (
              <div className="bg-error/10 border-l-4 border-error p-5 rounded-lg mt-4 text-base-light">
                <div className="flex items-center gap-2 mb-3">
                  <XCircle className="w-6 h-6 text-error" />
                  <strong className="text-xl font-semibold text-error">Call Failed</strong>
                </div>
                <p className="text-base text-base-light/90">{error}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Call History */}
        <div className="card">
          <h3 className="text-2xl font-bold text-primary mb-6 pb-3 border-b border-border">
            Recent Calls
          </h3>

          {callHistory.length === 0 ? (
            <div className="text-center py-16 text-text-muted">
              <PhoneOff className="w-16 h-16 mx-auto mb-4 opacity-20 text-text-muted" strokeWidth={1.5} />
              <p className="text-xl font-medium text-base-light/50 mb-2">No recent calls</p>
              <small className="text-base text-text-muted">Make a test call to see history</small>
            </div>
          ) : (
            <div className="max-h-[500px] overflow-y-auto space-y-4 pr-1 custom-scrollbar">
              {callHistory.map((call, i) => (
                <div 
                    key={i} 
                  className="card-subtle p-4 border-l-4 border-primary/50 hover:border-primary transition-all duration-200"
                >
                  <div className="flex justify-between items-start mb-3">
                    <strong className="text-base-light text-base font-semibold">{call.caller}</strong>
                    <span className="text-sm text-text-muted">{call.timestamp}</span>
                  </div>
                  <p className="text-base italic text-base-light/80 mb-3">"{call.question}"</p>
                  
                  {call.answerText && (
                    <div className="p-3 bg-surface-dark/50 rounded-md mt-3 text-sm border border-border">
                        <span className="text-info font-semibold mr-2">AI:</span>
                      <span className="text-base-light/70 italic">"{call.answerText}"</span>
                    </div>
                  )}

                  <div className="mt-3">
                    {call.answered ? (
                      <span className="badge-success text-sm">
                        Answered ({call.source})
                      </span>
                    ) : call.escalated ? (
                      <span className="badge-warning text-sm">
                        Escalated
                      </span>
                    ) : (
                      <span className="badge-info text-sm">
                        Processing
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Info Panel - How It Works */}
      <div className="card mt-8 bg-surface-dark border border-secondary/50">
        <h4 className="text-secondary text-xl font-bold mb-5">How This Works</h4>
        <div className="grid sm:grid-cols-3 gap-6">
          <div className="bg-secondary/10 p-4 rounded-lg border-l-4 border-secondary transition-shadow duration-300 hover:shadow-lg hover:shadow-secondary/10">
            <strong className="block text-base-light mb-1">1. Call Placed</strong>
            <p className="text-text-muted text-sm">Question sent to AI agent for processing</p>
            <p className="text-xs text-primary/50 mt-1">Initiates simulation API</p>
          </div>
          <div className="bg-secondary/10 p-4 rounded-lg border-l-4 border-secondary transition-shadow duration-300 hover:shadow-lg hover:shadow-secondary/10">
            <strong className="block text-base-light mb-1">2. AI Processing</strong>
            <p className="text-text-muted text-sm">Searches knowledge base, consults Gemini AI, and escalates if necessary.</p>
            <p className="text-xs text-primary/50 mt-1">Logic is executed on backend</p>
          </div>
          <div className="bg-secondary/10 p-4 rounded-lg border-l-4 border-secondary transition-shadow duration-300 hover:shadow-lg hover:shadow-secondary/10">
            <strong className="block text-base-light mb-1">3. Response</strong>
            <p className="text-text-muted text-sm">Answer delivered immediately or supervisor notified for follow-up.</p>
            <p className="text-xs text-primary/50 mt-1">Results displayed below</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CallSimulator;
