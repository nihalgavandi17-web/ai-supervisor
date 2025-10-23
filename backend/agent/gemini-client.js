const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

class GeminiClient {
  constructor() {
    // Uses GEMINI_API_KEY from .env
    this.ai = new GoogleGenAI({}); 
    // Use a model suitable for chat/text tasks
    this.model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  }

  /**
   * General chat function.
   * @param {string} systemInstruction - The system instruction (prompt).
   * @param {string} userMessage - The user's question.
   * @returns {Promise<string|null>} The AI's response text, or null on error.
   */
  async chat(systemInstruction, userMessage) {
    try {
      const fullPrompt = `${systemInstruction}\n\n${userMessage}`;
      
      const result = await this.ai.models.generateContent({
        model: this.model,
        contents: [
          { role: 'user', parts: [{ text: fullPrompt }] }
        ],
        generationConfig: {  // Changed from 'config' to 'generationConfig'
          temperature: 0.2,
          maxOutputTokens: 500,
        }
      });

      // Extract text from the candidates array
      let text = null;
      
      if (result?.candidates?.[0]?.content?.parts?.[0]?.text) {
        text = result.candidates[0].content.parts[0].text;
      } else if (typeof result?.text === 'function') {
        text = result.text();
      } else if (result?.output) {
        text = result.output;
      }
      
      if (!text) {
        console.error(' Could not extract text from Gemini response');
        console.error('Finish reason:', result?.candidates?.[0]?.finishReason);
        console.error('Full result:', JSON.stringify(result, null, 2).substring(0, 1000));
        return null;
      }

      return text.trim();
    } catch (error) {
      console.error(' Gemini API error:', error.message);
      if (error.stack) console.error(error.stack);
      return null;
    }
  }

  /**
   * Determines if the question requires human escalation.
   * @param {string} question - The customer's question.
   * @param {string} systemPrompt - The full business and instruction prompt.
   * @returns {Promise<boolean>} True if escalation is needed (replies "NO"), false otherwise.
   */
  async shouldEscalate(question, systemPrompt) {
    // Use a simplified prompt for escalation check
    const simplePrompt = `Answer ONLY 'YES' or 'NO'. Should this be escalated? ${question}`;
    
    try {
      const result = await this.ai.models.generateContent({
        model: this.model,
        contents: [
          { role: 'user', parts: [{ text: simplePrompt }] }
        ],
        generationConfig: {
            maxOutputTokens: 50,  // Increased to ensure we get a response
            temperature: 0.1,
            candidateCount: 1
        }
      });

      // Extract text from the candidates array
      let text = null;
      
      if (result?.candidates?.[0]?.content?.parts?.[0]?.text) {
        text = result.candidates[0].content.parts[0].text;
      } else if (typeof result?.text === 'function') {
        text = result.text();
      } else if (result?.output) {
        text = result.output;
      }
      
      if (!text) {
        console.error(' Empty escalation response from Gemini');
        console.error('Finish reason:', result?.candidates?.[0]?.finishReason);
        throw new Error('Empty response from Gemini API');
      }

      text = text.trim().toUpperCase();
      console.log(`[Escalation AI Response]: "${text}"`);

      // Check for YES in the response
      const shouldEscalate = text.includes('YES') && !text.includes('NO');
      
      // Apply rule-based logic as additional validation
      const ruleBasedCheck = this.ruleBased(question);
      
      // If both agree, use that; otherwise prefer rule-based for safety
      if (shouldEscalate === ruleBasedCheck) {
        return shouldEscalate;
      } else {
        console.log(` AI and rule-based disagree. Using rule-based: ${ruleBasedCheck ? 'YES' : 'NO'}`);
        return ruleBasedCheck;
      }

    } catch (error) {
      console.error(` Gemini Escalation Check failed, falling back to rule-based logic:`, error.message);
      
      const needsEscalation = this.ruleBased(question);
      console.log(`Rule-Based Fallback Escalation Decision: ${needsEscalation ? 'YES' : 'NO'}`);
      
      return needsEscalation;
    }
  }

  /**
   * Rule-based escalation logic for fallback scenarios.
   * @param {string} question - The customer's question.
   * @returns {boolean} True if escalation is needed, false otherwise.
   */
  ruleBased(question) {
    const lowerQuestion = question.toLowerCase();
    
    // Keywords that trigger escalation
    const escalationKeywords = [
      'complaint', 'refund', 'cancel booking', 'speak to manager',
      'talk to supervisor', 'not satisfied', 'disappointed',
      'legal', 'lawsuit', 'medical issue', 'injury', 'allergic reaction'
    ];
    
    // Check if question contains escalation keywords
    const needsEscalation = escalationKeywords.some(keyword => 
      lowerQuestion.includes(keyword)
    );
    
    // Questions about basic info don't need escalation
    const basicInfoKeywords = [
      'hours', 'open', 'closed', 'location', 'address', 'phone',
      'service', 'price', 'cost', 'appointment', 'book'
    ];
    
    const isBasicInfo = basicInfoKeywords.some(keyword => 
      lowerQuestion.includes(keyword)
    );
    
    // Don't escalate if it's basic info, escalate if it has escalation keywords
    return needsEscalation && !isBasicInfo;
  }

  /**
   * Provides a hardcoded answer for common, non-escalation questions 
   * when the AI chat API fails.
   * @param {string} question - The customer's question.
   * @returns {string|null} Hardcoded answer or null if no match.
   */
  getRuleBasedAnswer(question) {
    const lowerQuestion = question.toLowerCase();

    if (lowerQuestion.includes('hours') || lowerQuestion.includes('open') || lowerQuestion.includes('closed')) {
      return "We're open Monday through Saturday from 9 AM to 7 PM, and Sunday from 10 AM to 5 PM.";
    }

    if (lowerQuestion.includes('location') || lowerQuestion.includes('address')) {
      return "We're located at 123 Main Street, Downtown. You can also call us at (555) 123-4567.";
    }

    if (lowerQuestion.includes('service') || lowerQuestion.includes('price')) {
      return "We offer haircuts for $50, hair coloring for $120, manicures for $35, pedicures for $45, facials for $80, and massages for $90. First-time clients get 15% off!";
    }

    // If the question passed the AI escalation check but failed the AI chat, 
    // and is not one of these hardcoded answers, we escalate just to be safe.
    return null;
  }

}

module.exports = GeminiClient;


