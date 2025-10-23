
// ------------------------------------------------------------
// PURE RULE-BASED LOGIC (NO AI INVOLVED)
// This class acts as an AI receptionist that answers salon-related
// questions using static data and predefined rules.
// ------------------------------------------------------------

const { SALON_BUSINESS_INFO } = require('./prompts');
const axios = require('axios');
const KnowledgeBaseManager = require('./knowledge-base');

class RuleBasedAgent {
  constructor() {
    // Base server URL for API communication
    this.serverUrl = process.env.SERVER_URL || 'http://localhost:3000';
    this.currentSession = null;
  }

  // Main entry point — processes a caller's question and decides how to respond
  async processQuestion(question, callerInfo = {}) {
    console.log(`\n Question: "${question}"`);

    try {
      // Step 1: Try to find an existing answer from the knowledge base
      const knownAnswer = await KnowledgeBaseManager.search(question);
      if (knownAnswer) {
        console.log(` Found answer in knowledge base`);
        await this.speak(knownAnswer);
        return { answered: true, source: 'knowledge_base' };
      }

      // Step 2: Match question with predefined rule-based patterns
      const response = this.matchQuestion(question);
      
      // If no suitable rule found, escalate to supervisor
      if (response.needsEscalation) {
        console.log(` Escalating to supervisor...`);
        await this.escalateToSupervisor(question, callerInfo);
        await this.speak("Let me check with my supervisor and get back to you. We'll send you a text message shortly.");
        return { answered: false, escalated: true };
      }

      // Step 3: Respond directly using a rule-based answer
      await this.speak(response.answer);
      return { answered: true, source: 'rules' };

    } catch (error) {
      // Handles unexpected runtime or API errors
      console.error(' Error processing question:', error);
      await this.speak("I apologize, I'm having technical difficulties. Let me have my supervisor call you back.");
      await this.escalateToSupervisor(question, callerInfo);
      return { answered: false, error: true };
    }
  }

  // Matches the user question with known rules or escalation triggers
  matchQuestion(question) {
    const lowerQ = question.toLowerCase().trim();

    // ESCALATION PATTERNS — cases where agent defers to human supervisor
    const escalationPatterns = [
      { keywords: ['book', 'appointment', 'schedule'], reason: 'booking' },
      { keywords: ['available', 'availability', 'free time'], reason: 'availability' },
      { keywords: ['specific', 'stylist name', 'who is', 'sarah', 'emma', 'john'], reason: 'stylist' },
      { keywords: ['parking', 'where to park'], reason: 'parking' },
      { keywords: ['wait time', 'how long', 'busy'], reason: 'wait_time' },
      { keywords: ['discount', 'coupon', 'deal', 'promotion'], reason: 'promotion' },
      { keywords: ['product', 'brand', 'recommend'], reason: 'products' },
      { keywords: ['cancel', 'reschedule', 'change appointment'], reason: 'modification' }
    ];

    // Check if question matches any escalation pattern
    for (const pattern of escalationPatterns) {
      if (pattern.keywords.some(kw => lowerQ.includes(kw))) {
        console.log(` Escalation needed: ${pattern.reason}`);
        return { needsEscalation: true, reason: pattern.reason };
      }
    }

    // ------------------------------------------------------------
    // ANSWERABLE QUESTIONS — simple predefined responses
    // ------------------------------------------------------------

    // Business hours
    if (this.matchesAny(lowerQ, ['hours', 'open', 'close', 'timing', 'when are you'])) {
      return {
        needsEscalation: false,
        answer: `We're open ${SALON_BUSINESS_INFO.hours}. Feel free to call us anytime during these hours!`
      };
    }

    // Location or address
    if (this.matchesAny(lowerQ, ['location', 'address', 'where', 'directions', 'find you'])) {
      return {
        needsEscalation: false,
        answer: `We're located at ${SALON_BUSINESS_INFO.location}. You can reach us at ${SALON_BUSINESS_INFO.phone}.`
      };
    }

    // Contact number
    if (this.matchesAny(lowerQ, ['phone', 'number', 'call', 'contact'])) {
      return {
        needsEscalation: false,
        answer: `You can reach us at ${SALON_BUSINESS_INFO.phone}. We're happy to help!`
      };
    }

    // General services offered
    if (this.matchesAny(lowerQ, ['services', 'what do you', 'offer', 'do you have'])) {
      const serviceList = SALON_BUSINESS_INFO.services.join(', ');
      return {
        needsEscalation: false,
        answer: `We offer ${serviceList}. ${SALON_BUSINESS_INFO.policies.firstTime}`
      };
    }

    // Haircut-related
    if (this.matchesAny(lowerQ, ['haircut', 'cut hair', 'trim'])) {
      return {
        needsEscalation: false,
        answer: `Haircuts are $50. First-time clients get 15% off! Would you like to book an appointment?`
      };
    }

    // Hair coloring
    if (this.matchesAny(lowerQ, ['color', 'dye', 'highlight', 'balayage'])) {
      return {
        needsEscalation: false,
        answer: `Hair coloring is $120. This includes consultation and styling. First-time clients get 15% off!`
      };
    }

    // Manicure
    if (this.matchesAny(lowerQ, ['manicure', 'nails', 'mani'])) {
      return {
        needsEscalation: false,
        answer: `Manicures are $35. We also offer pedicures for $45. First-time clients get 15% off!`
      };
    }

    // Pedicure
    if (this.matchesAny(lowerQ, ['pedicure', 'pedi', 'feet'])) {
      return {
        needsEscalation: false,
        answer: `Pedicures are $45. We also offer manicures for $35. First-time clients get 15% off!`
      };
    }

    // Facial
    if (this.matchesAny(lowerQ, ['facial', 'face treatment', 'skin care'])) {
      return {
        needsEscalation: false,
        answer: `Facials are $80. Our estheticians will customize the treatment for your skin type. First-time clients get 15% off!`
      };
    }

    // Massage
    if (this.matchesAny(lowerQ, ['massage', 'spa', 'relax'])) {
      return {
        needsEscalation: false,
        answer: `Massages are $90 for a one-hour session. It's a great way to relax! First-time clients get 15% off!`
      };
    }

    // General pricing inquiry
    if (this.matchesAny(lowerQ, ['price', 'cost', 'how much', 'expensive'])) {
      return {
        needsEscalation: false,
        answer: `Our prices range from $35 for manicures to $120 for hair coloring. All first-time clients get 15% off! What service are you interested in?`
      };
    }

    // Accepted payment methods
    if (this.matchesAny(lowerQ, ['payment', 'pay', 'card', 'cash', 'credit'])) {
      return {
        needsEscalation: false,
        answer: `We accept ${SALON_BUSINESS_INFO.policies.payment}. Very convenient!`
      };
    }

    // Cancellation policy
    if (this.matchesAny(lowerQ, ['cancel', 'cancellation', 'policy', 'notice'])) {
      return {
        needsEscalation: false,
        answer: `Our cancellation policy requires ${SALON_BUSINESS_INFO.policies.cancellation}. We appreciate your understanding!`
      };
    }

    // First-time discount
    if (this.matchesAny(lowerQ, ['first time', 'new client', 'discount', 'deal'])) {
      return {
        needsEscalation: false,
        answer: `${SALON_BUSINESS_INFO.policies.firstTime} We'd love to have you visit us!`
      };
    }

    // Greetings or thank-you messages
    if (this.matchesAny(lowerQ, ['hello', 'hi', 'hey', 'thank'])) {
      return {
        needsEscalation: false,
        answer: `Hello! Thank you for contacting ${SALON_BUSINESS_INFO.name}. How can I help you today?`
      };
    }

    // Default — no matching rule found, escalate to supervisor
    console.log(` No pattern match found for: "${question}"`);
    return { needsEscalation: true, reason: 'unknown' };
  }

  // Utility function to check if any keyword is present in text
  matchesAny(text, keywords) {
    return keywords.some(keyword => text.includes(keyword));
  }

  // Escalates query to human supervisor and creates a help request
  async escalateToSupervisor(question, callerInfo) {
    try {
      const response = await axios.post(`${this.serverUrl}/api/requests/create`, {
        question,
        callerPhone: callerInfo.phone || '+1234567890',
        callerName: callerInfo.name || 'Unknown Caller',
        callSessionId: `session_${Date.now()}`
      });

      console.log(` Help request created: ${response.data.id}`);
      this.notifySupervisor(response.data);
      return response.data;
    } catch (error) {
      console.error(' Failed to create help request:', error);
      throw error;
    }
  }

  // Simulated notification to supervisor (e.g., SMS or dashboard alert)
  notifySupervisor(request) {
    console.log('\n [SIMULATED SMS TO SUPERVISOR]');
    console.log(`To: ${process.env.SUPERVISOR_PHONE || '+1234567890'}`);
    console.log(`Message: New help request from ${request.callerName}`);
    console.log(`Question: "${request.question}"`);
    console.log(`Request ID: ${request.id}`);
    console.log(`View at: http://localhost:5173\n`);
  }

  // Outputs text as if the AI agent is speaking to the caller
  async speak(text) {
    console.log(`\n AI Agent: "${text}"\n`);
  }

  // Handles supervisor’s response and updates the knowledge base
  async handleSupervisorResponse(requestId, answer) {
    try {
      const response = await axios.get(`${this.serverUrl}/api/requests/${requestId}`);
      const request = response.data;
      
      // Save new answer to knowledge base and notify the caller
      await KnowledgeBaseManager.add(request.question, answer, requestId);
      this.textCaller(request.callerPhone, answer);
      
      console.log(` Knowledge base updated and caller notified`);
    } catch (error) {
      console.error(' Failed to handle supervisor response:', error);
    }
  }

  // Simulates sending SMS to caller with the supervisor’s response
  textCaller(phone, message) {
    console.log('\n [SIMULATED SMS TO CALLER]');
    console.log(`To: ${phone}`);
    console.log(`Message: Hi! Here's the answer to your question: ${message}`);
    console.log(`Thank you for contacting ${SALON_BUSINESS_INFO.name}!\n`);
  }
}

// Exporting the class for external use
module.exports = RuleBasedAgent;
