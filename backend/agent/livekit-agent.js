

const GeminiClient = require('./gemini-client');
const { Room, RoomEvent } = require('@livekit/rtc-node');
const axios = require('axios');
const { SYSTEM_PROMPT } = require('./prompts');
const KnowledgeBaseManager = require('./knowledge-base');
require('dotenv').config();

/**
 * AIAgent class handles real-time AI-driven conversations
 * through LiveKit. It connects to a room, listens for messages,
 * processes questions using the knowledge base or AI model,
 * and responds with generated answers.
 */
class AIAgent {
  constructor() {
    this.room = null;                          // Active LiveKit room instance
    this.knowledgeBase = KnowledgeBaseManager; // Knowledge base handler for quick lookups
    this.grokClient = new GeminiClient();      // Custom AI client for generating responses
    this.currentSession = null;                // Current call/session context
    this.serverUrl = process.env.SERVER_URL || 'http://localhost:3000'; // API backend URL
    this.currentParticipant = null;            // Currently connected caller/participant
  }

  /**
   * Connects the AI Agent to a LiveKit room using a token.
   * Sets up event listeners and logs detailed connection info.
   */
  async connect(roomName, token) {
    try {
      console.log('🔌 Initializing LiveKit connection...');
      console.log('   URL:', process.env.LIVEKIT_URL);
      console.log('   Room:', roomName);
      console.log('   Token length:', token?.length || 0);
      
      this.room = new Room();
      
      // Set up all LiveKit event listeners before connecting
      this.setupEventHandlers();
      
      // Connection configuration
      const connectOptions = {
        autoSubscribe: true,
        dynacast: true,
        adaptiveStream: true,
        protocolVersion: 9,
      };
      
      console.log('🔗 Attempting connection...');
      const url = process.env.LIVEKIT_URL.trim();
      
      await this.room.connect(url, token, connectOptions);
      
      console.log(` Agent connected to room: ${roomName}`);
      console.log(` Connection state: ${this.room.state}`);
      console.log(`\n Test the agent:`);
      console.log(`   1. Join room "${roomName}" in LiveKit dashboard`);
      console.log(`   2. Or use Postman: POST http://localhost:3000/api/test/simulate-call`);
      console.log(`\nAgent is listening for messages...\n`);
      
      return true;
    } catch (error) {
      console.error(' Failed to connect agent:', error);
      console.error('   Error type:', error.constructor.name);
      console.error('   Error message:', error.message);
      
      // Helpful debug guide for LiveKit connection issues
      if (error.message?.includes('region info')) {
        console.error('\n Debug Info:');
        console.error('   LIVEKIT_URL:', process.env.LIVEKIT_URL);
        console.error('   URL length:', process.env.LIVEKIT_URL?.length);
        console.error('   Starts with wss://:', process.env.LIVEKIT_URL?.startsWith('wss://'));
        console.error('   Token provided:', !!token);
        console.error('\n Possible issues:');
        console.error('   1. Extra whitespace in LIVEKIT_URL');
        console.error('   2. Token expired or invalid');
        console.error('   3. Firewall blocking WebSocket');
        console.error('   4. LiveKit project suspended/deleted');
      }
      
      throw error;
    }
  }

  /**
   * Attaches all LiveKit room event listeners.
   * Handles connection state, participant join/leave, and message data.
   */
  setupEventHandlers() {
    this.room.on(RoomEvent.Connected, () => {
      console.log(' Room connection established');
    });

    this.room.on(RoomEvent.Disconnected, () => {
      console.log('  Disconnected from room');
    });

    this.room.on(RoomEvent.Reconnecting, () => {
      console.log(' Reconnecting to room...');
    });

    this.room.on(RoomEvent.Reconnected, () => {
      console.log(' Reconnected to room');
    });

    // When a caller joins, start a new session
    this.room.on(RoomEvent.ParticipantConnected, (participant) => {
      console.log(` Caller joined: ${participant.identity}`);
      this.currentParticipant = participant;
      this.handleNewCall(participant);
    });

    // Handle incoming data messages from participants
    this.room.on(RoomEvent.DataReceived, async (payload, participant) => {
      try {
        const message = new TextDecoder().decode(payload);
        console.log(` Received: "${message}" from ${participant.identity}`);
        
        await this.processQuestion(message, {
          phone: participant.metadata || '+1234567890',
          name: participant.identity
        });
      } catch (error) {
        console.error('Error processing message:', error);
      }
    });

    // Log when a participant leaves
    this.room.on(RoomEvent.ParticipantDisconnected, (participant) => {
      console.log(` ${participant.identity} left the call`);
      this.currentParticipant = null;
    });
  }

  /**
   * Initializes a new session when a caller joins.
   * Sends a greeting message to start the conversation.
   */
  async handleNewCall(participant) {
    this.currentSession = {
      participantId: participant.identity,
      callerPhone: participant.metadata || 'unknown',
      startTime: new Date(),
      sessionId: `session_${Date.now()}`
    };

    await this.speak("Hello! Thank you for calling Luxe Beauty Salon. How can I help you today?");
  }

  /**
   * Core question-handling logic.
   * 1. Checks knowledge base.
   * 2. Falls back to AI model.
   * 3. Escalates to supervisor if needed.
   */
  async processQuestion(question, callerInfo = {}) {
    console.log(`\n Question: "${question}"`);

    try {
      // 1️⃣ Check knowledge base first
      const knownAnswer = await this.knowledgeBase.search(question);
      if (knownAnswer) {
        console.log(` Found answer in knowledge base`);
        await this.speak(knownAnswer);
        return { answered: true, source: 'knowledge_base', answer: knownAnswer };
      }

      // 2️⃣ Ask AI model if no match found
      const aiResponse = await this.getAIResponse(question);
      
      // Handle supervisor escalation if AI can’t answer
      if (aiResponse.needsEscalation) {
        console.log(` Escalating to supervisor...`);
        await this.escalateToSupervisor(question, callerInfo);
        const escalationMessage = "I apologize, I cannot answer that question right now. Let me check with my supervisor and get back to you.";
        await this.speak(escalationMessage);
        return { answered: false, escalated: true, answer: escalationMessage };
      }

      // If AI provides an answer
      if (aiResponse.answer) {
        await this.speak(aiResponse.answer);
        return { answered: true, source: 'ai', answer: aiResponse.answer };
      }

      // 3️⃣ Unexpected state fallback
      console.error(' Unexpected state');
      const errorMessage = "I apologize, I'm having technical difficulties. Let me have my supervisor call you back.";
      await this.speak(errorMessage);
      await this.escalateToSupervisor(question, callerInfo);
      return { answered: false, error: true, answer: errorMessage };

    } catch (error) {
      // Handles unexpected runtime issues
      console.error(' Error processing question:', error);
      const errorMessage = "I apologize, I'm having technical difficulties. Let me have my supervisor call you back.";
      await this.speak(errorMessage);
      await this.escalateToSupervisor(question, callerInfo);
      return { answered: false, error: true, answer: errorMessage };
    }
  }

  /**
   * Generates AI response using Gemini client.
   * Falls back to rule-based answers or escalates if necessary.
   */
  async getAIResponse(question) {
    const systemPrompt = SYSTEM_PROMPT + this.knowledgeBase.getSystemPromptAddition();
    
    // Step 1: Check if the question should be escalated
    const needsEscalation = await this.grokClient.shouldEscalate(question, systemPrompt);
    
    if (needsEscalation) {
      console.log(' AI determined escalation is needed');
      return { needsEscalation: true };
    }

    // Step 2: Attempt to generate AI response
    console.log(' AI generating response...');
    let answer = await this.grokClient.chat(systemPrompt, question);
    
    if (answer) {
      console.log(' AI provided answer');
      return { needsEscalation: false, answer };
    }

    // Step 3: Fallback to rule-based responses
    console.log(' Gemini chat failed, attempting rule-based fallback...');
    answer = this.grokClient.getRuleBasedAnswer(question);
    
    if (answer) {
      console.log(' Rule-based answer found');
      return { needsEscalation: false, answer };
    }
    
    // Step 4: Force escalation if no valid answer found
    console.log(' Forcing escalation.');
    return { needsEscalation: true }; 
  }

  /**
   * Sends a message (AI's response) back to the caller via LiveKit data channel.
   */
  async speak(text) {
    console.log(`\n AI Agent: "${text}"\n`);
    
    if (this.room && this.room.localParticipant) {
      try {
        const encoder = new TextEncoder();
        const data = encoder.encode(text);
        await this.room.localParticipant.publishData(data, { 
          reliable: true,
          destinationIdentities: this.currentParticipant ? [this.currentParticipant.identity] : []
        });
        console.log(' Response sent via LiveKit');
      } catch (error) {
        console.error(' Failed to send via LiveKit:', error.message);
      }
    }
  }

  /**
   * Creates a help request ticket for supervisor escalation.
   * Notifies supervisor for manual follow-up.
   */
  async escalateToSupervisor(question, callerInfo) {
    try {
      const response = await axios.post(`${this.serverUrl}/api/requests/create`, {
        question,
        callerPhone: callerInfo.phone || this.currentSession?.callerPhone || '+1234567890',
        callerName: callerInfo.name || 'Unknown Caller',
        callSessionId: this.currentSession?.sessionId
      });

      console.log(` Help request created: ${response.data.id}`);
      this.notifySupervisor(response.data);
      return response.data;
    } catch (error) {
      console.error(' Failed to create help request:', error);
      throw error;
    }
  }

  /**
   * Simulates an SMS notification to the supervisor.
   */
  notifySupervisor(request) {
    console.log('\n [SIMULATED SMS TO SUPERVISOR]');
    console.log(`To: ${process.env.SUPERVISOR_PHONE || '+1234567890'}`);
    console.log(`Message: Hey, I need help answering: "${request.question}"`);
    console.log(`Caller: ${request.callerName} (${request.callerPhone})`);
    console.log(`Request ID: ${request.id}`);
    console.log(`View at: http://localhost:5173\n`);
  }

  /**
   * Handles supervisor-provided answers.
   * Updates the knowledge base and sends the response to the caller.
   */
  async handleSupervisorResponse(requestId, answer) {
    try {
      const request = await axios.get(`${this.serverUrl}/api/requests/${requestId}`);
      await this.knowledgeBase.add(request.data.question, answer, requestId);
      this.textCaller(request.data.callerPhone, answer);
      console.log(`✅ Knowledge base updated and caller notified`);
    } catch (error) {
      console.error(' Failed to handle supervisor response:', error);
    }
  }

  /**
   * Simulates sending an SMS reply to the original caller.
   */
  textCaller(phone, message) {
    console.log('\n [SIMULATED SMS TO CALLER]');
    console.log(`To: ${phone}`);
    console.log(`Message: Hi! Here's the answer to your question: ${message}`);
    console.log(`Thank you for contacting Luxe Beauty Salon!\n`);
  }

  /**
   * Disconnects the AI agent from the LiveKit room gracefully.
   */
  async disconnect() {
    if (this.room) {
      await this.room.disconnect();
      console.log(' Agent disconnected from room');
    }
  }

  /**
   * Checks if the agent is currently connected to LiveKit.
   */
  isConnected() {
    return this.room && this.room.state === 'connected';
  }
}

module.exports = AIAgent;
