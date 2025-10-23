


const KnowledgeBase = require('../server/models/KnowledgeBase');

class KnowledgeBaseManager {
  // In-memory cache to store verified knowledge base entries for faster access
  static cache = new Map();

  /**
   * Loads verified knowledge base entries from the database into memory cache.
   * This improves performance by avoiding repetitive DB lookups during searches.
   */
  static async loadCache() {
    try {
      const entries = await KnowledgeBase.findAll({ where: { verified: true } });
      entries.forEach(entry => {
        this.cache.set(entry.question.toLowerCase().trim(), entry);
      });
      console.log(` Loaded ${this.cache.size} entries into knowledge base cache`);
    } catch (error) {
      console.error(' Failed to load knowledge base cache:', error);
    }
  }

  /**
   * Searches for an answer based on the given question.
   * First attempts an exact match, then performs a fuzzy keyword-based match.
   * @param {string} question - The question to search for.
   * @returns {Promise<string|null>} - The best-matched answer or null if not found.
   */
  static async search(question) {
    const normalizedQuestion = question.toLowerCase().trim();
    
    //  Check for exact match in cache
    if (this.cache.has(normalizedQuestion)) {
      const entry = this.cache.get(normalizedQuestion);
      await this.recordUsage(entry.id); // Track that this entry was used
      return entry.answer;
    }

    // 🔍 Fallback: Perform simple fuzzy match based on word overlap
    for (const [cachedQuestion, entry] of this.cache.entries()) {
      if (this.similarity(normalizedQuestion, cachedQuestion) > 0.7) {
        await this.recordUsage(entry.id);
        return entry.answer;
      }
    }

    //  No suitable match found
    return null;
  }

  /**
   * Calculates similarity between two strings based on shared words.
   * Used for simple fuzzy matching in absence of exact matches.
   * @param {string} str1
   * @param {string} str2
   * @returns {number} Similarity score between 0 and 1
   */
  static similarity(str1, str2) {
    const words1 = str1.split(' ');
    const words2 = str2.split(' ');
    const intersection = words1.filter(word => words2.includes(word));
    return (2 * intersection.length) / (words1.length + words2.length);
  }

  /**
   * Increments usage count and updates last used timestamp
   * whenever a knowledge base entry is accessed.
   * @param {number} entryId - The ID of the knowledge base entry.
   */
  static async recordUsage(entryId) {
    try {
      await KnowledgeBase.increment('usageCount', {
        where: { id: entryId }
      });
      await KnowledgeBase.update(
        { lastUsedAt: new Date() },
        { where: { id: entryId } }
      );
    } catch (error) {
      console.error('Failed to record usage:', error);
    }
  }

  /**
   * Adds a new verified knowledge base entry to both the database and in-memory cache.
   * @param {string} question - The question to store.
   * @param {string} answer - The answer to store.
   * @param {string|null} [sourceRequestId=null] - Optional reference to source request.
   * @returns {Promise<Object>} - The newly created knowledge base entry.
   */
  static async add(question, answer, sourceRequestId = null) {
    try {
      const entry = await KnowledgeBase.create({
        question: question.trim(),
        answer: answer.trim(),
        sourceRequestId,
        verified: true
      });
      
      // Update in-memory cache for immediate availability
      this.cache.set(question.toLowerCase().trim(), entry);
      console.log(` Added to knowledge base: "${question}"`);
      return entry;
    } catch (error) {
      console.error(' Failed to add to knowledge base:', error);
      throw error;
    }
  }

  /**
   * Generates a formatted string containing the most recent knowledge base entries.
   * This can be appended to an AI system prompt to provide recent context or learning.
   * @returns {string} A formatted block of recent Q&A entries.
   */
  static getSystemPromptAddition() {
    if (this.cache.size === 0) return '';
    
    const recentEntries = Array.from(this.cache.values())
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 10);

    return `\n\nRECENTLY LEARNED INFORMATION:\n${
      recentEntries.map(e => `Q: ${e.question}\nA: ${e.answer}`).join('\n\n')
    }`;
  }
}

module.exports = KnowledgeBaseManager;
