// frontend/src/components/VoiceCallSimulator.jsx
import React, { useState, useEffect, useRef } from 'react';
import {  Pencil,Code,Mic, PhoneCall,  Info } from 'lucide-react';


/**
 * VoiceCallSimulator Component
 *
 * Simulates a live voice call interface:
 * - Listens to the user's microphone input
 * - Transcribes speech to text
 * - Sends text to backend AI for response
 * - Plays AI response via text-to-speech
 * - Logs call history and errors
 */


function VoiceCallSimulator() {
 
    const [isListening, setIsListening] = useState(false); // Recording status
  const [transcript, setTranscript] = useState('');      // Transcribed user speech
  const [callerName, setCallerName] = useState('Voice Caller');
  const [callerPhone, setCallerPhone] = useState('+15551234567');
  const [response, setResponse] = useState(null);        // Backend AI response
  const [error, setError] = useState(null);              // Error messages
  const [isSpeaking, setIsSpeaking] = useState(false);   // TTS in progress
  const [callHistory, setCallHistory] = useState([]);    // Last 10 calls
  const [browserSupport, setBrowserSupport] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  const recognitionRef = useRef(null);                   // SpeechRecognition instance
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  

    // -------------------- Speech Recognition Setup --------------------
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setBrowserSupport(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      const speechToText = event.results[0][0].transcript;
      console.log('Recognized:', speechToText);
      setTranscript(speechToText);
      handleVoiceQuestion(speechToText);
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      
      let errorMessage = 'Voice recognition error';
      switch(event.error) {
        case 'no-speech':
          errorMessage = 'No speech detected. Please try again.';
          break;
        case 'audio-capture':
          errorMessage = 'Microphone not found. Please check your device.';
          break;
        case 'not-allowed':
          errorMessage = 'Microphone permission denied. Please enable microphone access.';
          break;
        case 'network':
          errorMessage = 'Network error occurred. Please check your connection.';
          break;
        default:
          errorMessage = `Voice recognition error: ${event.error}`;
      }
      
      setError(errorMessage);
      setIsListening(false);
      setIsProcessing(false);
    };

    recognition.onend = () => {
      console.log('Recognition ended');
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);
 

   // -------------------- Start & Stop Listening --------------------
  const startListening = () => {
    if (!recognitionRef.current) return;
    
    setError(null);
    setResponse(null);
    setTranscript('');
    setIsListening(true);
    
    try {
      recognitionRef.current.start();
      console.log('Started listening...');
    } catch (err) {
      console.error('Failed to start recognition:', err);
      if (err.name === 'InvalidStateError') {
        recognitionRef.current.stop();
        setTimeout(() => {
          try {
            recognitionRef.current.start();
          } catch (retryErr) {
            setError('Failed to start voice recognition. Please refresh the page.');
            setIsListening(false);
          }
        }, 100);
      } else {
        setError('Failed to start voice recognition');
        setIsListening(false);
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    console.log('Stopped listening');
  };
  

   // -------------------- Process Voice Question --------------------
  const handleVoiceQuestion = async (question) => {
    setIsProcessing(true);
    
    try {
      console.log('Sending question to backend:', question);
      
      const res = await fetch(`${API_URL}/api/test/simulate-call`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, callerPhone, callerName })
      });

      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data = await res.json();
      
      console.log('Full Response received:', data);
      setResponse(data);
      
      setCallHistory(prev => [{
        timestamp: new Date().toLocaleTimeString(),
        caller: callerName,
        question,
        answered: data.result?.answered,
        escalated: data.result?.escalated,
        source: data.result?.source,
        answerText: data.result?.answer,
      }, ...prev].slice(0, 10));

      if (data.result?.answer) {
        console.log('About to speak:', data.result.answer);
        speakResponse(data.result.answer);
      } else if (data.result?.escalated) {
        const fallbackMessage = "I apologize, I need to check with my supervisor. We'll get back to you shortly with an answer.";
        console.log('About to speak (escalation):', fallbackMessage);
        speakResponse(fallbackMessage);
      } else {
        console.warn('No answer field in response!');
        const fallbackMessage = "I've received your question. Let me check on that for you.";
        speakResponse(fallbackMessage);
      }

    } catch (err) {
      console.error('Error processing question:', err);
      setError(`Failed to process question: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };
  

    // -------------------- Text-to-Speech --------------------
  const speakResponse = (text) => {
    if ('speechSynthesis' in window) {
      console.log('Starting text-to-speech...');
      setIsSpeaking(true);
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      
      const voices = window.speechSynthesis.getVoices();
      const femaleVoice = voices.find(voice => 
        voice.name.includes('Female') || 
        voice.name.includes('Samantha') ||
        voice.name.includes('Victoria')
      );
      if (femaleVoice) {
        utterance.voice = femaleVoice;
        console.log('Using voice:', femaleVoice.name);
      }
      
      utterance.onstart = () => console.log('Speech started');
      utterance.onend = () => {
        console.log('Speech finished');
        setIsSpeaking(false);
      };
      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event);
        setIsSpeaking(false);
      };
      
      window.speechSynthesis.speak(utterance);
    } else {
      console.error('speechSynthesis not supported');
    }
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      console.log('Stopped speaking');
    }
  };

  if (!browserSupport) {
    return (
      <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8">
        <div className="card p-12 text-center border-2 border-dashed border-error/50">
          
          <Pencil className="w-12 h-12 mx-auto mb-4 text-error" /> 
          <h2 className="text-2xl font-bold text-error mb-4">Voice Not Supported</h2>
          <p className="text-base-light mb-2">Your browser doesn't support Web Speech API.</p>
          <p className="text-text-muted mb-2">Please use Chrome, Edge, or Safari for voice features.</p>
          <small className="text-text-muted">You can still use the text-based Call Simulator tab.</small>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-4xl font-extrabold text-primary mb-2">Voice Call Simulator</h2>
        <p className="text-base-light text-base mb-4">
          Speak naturally into your microphone - the AI will listen and respond with voice.
        </p>
        <div className="inline-flex items-center gap-2 bg-success/10 border border-success/30 px-5 py-2 rounded-full text-sm">
         
          <Code className="w-4 h-4 text-success" /> 
          <span className="text-success font-bold">Browser Web Speech API</span>
          <span className="text-xs text-text-muted">(Free / No API Keys)</span>
        </div>
      </div>

      {/* Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Voice Interface (Column 1 & 2) */}
        <div className="card lg:col-span-2 p-6 space-y-6">
          <h3 className="text-2xl font-bold text-primary pb-3 border-b border-border">
            AI Call Panel
          </h3>

          {/* Input Fields */}
              <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-text-muted mb-2">Your Name (Caller)</label>
              <input
                type="text"
                value={callerName}
                onChange={(e) => setCallerName(e.target.value)}
                placeholder="Your name"
                disabled={isListening || isSpeaking || isProcessing}
                className="input disabled:opacity-50"
              />
            </div>

            <div className="flex-1">
              <label className="block text-sm font-medium text-text-muted mb-2">Phone Number</label>
              <input
                type="tel"
                value={callerPhone}
                onChange={(e) => setCallerPhone(e.target.value)}
                placeholder="+15551234567"
                disabled={isListening || isSpeaking || isProcessing}
                className="input disabled:opacity-50"
              />
            </div>
          </div>

          {/* Voice Controls & Status */}
          <div className="text-center space-y-6 pt-4 border-t border-primary/20">
            {!isListening && !isSpeaking && !isProcessing && (
              <button
                onClick={startListening}
                className="btn btn-success-lg" // Custom large success button
              >
                
                <Mic className="w-8 h-8 mr-2" /> 
                Click to Start Call & Speak
              </button>
            )}

            {(isListening || isProcessing || isSpeaking) && (
              <div className="flex flex-col items-center space-y-4">
                {/* Stop Button */}
                {isSpeaking ? (
                  <button onClick={stopSpeaking} className="btn bg-error/20 text-error hover:bg-error/30 w-full sm:w-auto px-10">Stop AI Voice</button>
                ) : (
                  <button onClick={stopListening} className="btn bg-error/20 text-error hover:bg-error/30 w-full sm:w-auto px-10">Stop Recording</button>
                )}

                {/* Status Waves */}
                <div className="flex justify-center items-end gap-2 h-10 w-full">
                  <div className={`w-3 h-3 rounded-full ${isListening ? 'bg-info animate-wave animation-delay-0' : isProcessing ? 'bg-primary animate-pulse' : 'bg-secondary animate-wave animation-delay-0'}`}></div>
                  <div className={`w-3 h-3 rounded-full ${isListening ? 'bg-info animate-wave animation-delay-200' : isProcessing ? 'bg-primary animate-pulse' : 'bg-secondary animate-wave animation-delay-200'}`}></div>
                  <div className={`w-3 h-3 rounded-full ${isListening ? 'bg-info animate-wave animation-delay-400' : isProcessing ? 'bg-primary animate-pulse' : 'bg-secondary animate-wave animation-delay-400'}`}></div>
                </div>
                <p className={`text-xl font-bold animate-pulse ${isListening ? 'text-info' : isProcessing ? 'text-primary' : 'text-secondary'}`}>
                  {isListening ? 'AI Listening...' : isProcessing ? 'AI Processing...' : 'AI Speaking...'}
                </p>
              </div>
            )}
          </div>

          {/* Transcript & Response Area */}
          <div className="space-y-4 pt-4 border-t border-border">
            {/* Transcript */}
            {transcript && (
              <div className="bg-surface-dark p-4 rounded-lg border-l-4 border-info">
                <label className="block text-info font-semibold text-xs mb-1 uppercase">Caller Transcript:</label>
                <p className="text-base-light italic">"{transcript}"</p>
              </div>
            )}

            {/* Response */}
            {response && (
              <div className={`p-4 rounded-lg ${response.result?.answered ? 'bg-success/10 border-l-4 border-success' : 'bg-warning/10 border-l-4 border-warning'}`}>
                <div className="flex items-center gap-2 mb-2">
                  <strong className="text-lg text-base-light">
                    {response.result?.answered ? '✅ Call Answered' : '⚠️ Call Escalated'}
                  </strong>
                </div>
                {response.result?.answered && (
                  <>
                    <p className="text-sm text-text-muted">
                      AI retrieved answer from <strong>{response.result.source}</strong>
                    </p>
                    {response.result.answer && (
                      <p className="text-base italic text-secondary mt-2">
                        "{response.result.answer}"
                      </p>
                    )}
                  </>
                )}
                {response.result?.escalated && (
                  <p className="text-base text-warning font-medium">
                    Escalated to supervisor for training. Check "Pending Requests" tab.
                  </p>
                )}
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="bg-error/10 border-l-4 border-error p-4 rounded-lg">
                <strong className="text-lg text-error mb-2 block">🚫 Call Error</strong>
                <p className="text-sm text-base-light">{error}</p>
              </div>
            )}
          </div>
        </div>

        {/* Call History (Column 3) */}
        <div className="card p-6">
          <h3 className="text-xl font-bold text-primary pb-3 border-b border-border mb-5">
            Recent Activity
          </h3>

          {callHistory.length === 0 ? (
            <div className="text-center py-12 text-text-muted">
              
              <PhoneCall className="w-12 h-12 mx-auto mb-4 opacity-50" /> 
              <p className="text-lg">No recent calls logged</p>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
              {callHistory.map((call, i) => (
                <div key={i} className="card-subtle p-3 rounded-lg border-l-4 border-info/50 hover:border-info transition-colors">
                  <div className="flex justify-between items-center mb-2">
                    <strong className="text-base-light text-sm">{call.caller}</strong>
                    <span className="text-xs text-text-muted">{call.timestamp}</span>
                  </div>
                  <p className="text-sm italic text-info mb-2 line-clamp-2">"{call.question}"</p>
                  
                  <div className="mt-2">
                    {call.answered ? (
                      <span className="badge-success">
                        Answered {call.source ? `(${call.source})` : ''}
                      </span>
                    ) : call.escalated ? (
                      <span className="badge-warning">
                        Escalated
                      </span>
                    ) : (
                      <span className="badge-info">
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

      {/* Instructions (Moved to be less prominent) */}
      <div className="card-subtle p-6 rounded-xl border border-primary/20">
        <h4 className="text-primary text-xl font-bold mb-4 flex items-center gap-2">
         
          <Info className="w-5 h-5" /> 
          Usage Instructions
        </h4>
        <div className="grid md:grid-cols-3 gap-5 text-sm">
            <div className="space-y-1">
              <strong className="text-base-light block mb-1">1. Start & Speak</strong>
              <p className="text-text-muted">Click the **Start Call & Speak** button and wait for the browser mic icon to appear. Ask your question clearly.</p>
            </div>
            <div className="space-y-1">
              <strong className="text-base-light block mb-1">2. AI Processing</strong>
              <p className="text-text-muted">The transcript appears, and the system sends the text to the AI for lookup and processing.</p>
            </div>
            <div className="space-y-1">
              <strong className="text-base-light block mb-1">3. AI Response</strong>
              <p className="text-text-muted">The AI answers via Text-to-Speech (TTS) or escalates the question to the Supervisor dashboard.</p>
            </div>
        </div>
      </div>
    </div>
  );
}

export default VoiceCallSimulator;





