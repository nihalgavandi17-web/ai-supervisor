const express = require('express');
const router = express.Router();
const { KnowledgeBase, HelpRequest } = require('../models');

// ===========================================================
// NOTE: Define `/search` routes BEFORE `/` routes.
// This ensures Express matches the search endpoints correctly
// and avoids accidentally matching `/` first.
// ===========================================================


// ============================================
//  SEARCH ROUTES (must come first)
// ============================================

/**
 * GET /search
 * Performs a text-based search in the knowledge base using query parameters.
 * Useful for admin or dashboard searches.
 */
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;
    const { Op } = require('sequelize');

    console.log(` GET Knowledge base search: "${q}"`);

    // Perform case-insensitive search on both question and answer fields
    const entries = await KnowledgeBase.findAll({
      where: {
        [Op.or]: [
          { question: { [Op.iLike]: `%${q}%` } },
          { answer: { [Op.iLike]: `%${q}%` } }
        ]
      },
      order: [['usageCount', 'DESC']] // Prioritize frequently used entries
    });

    res.json(entries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /search
 * Used by the AI agent to find answers automatically.
 * It first checks the in-memory agent cache, then falls back to the database.
 */
router.post('/search', async (req, res) => {
  try {
    const { question } = req.body;
    console.log(` POST Knowledge base search: "${question}"`);

    // Ensure a valid question is provided
    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }

    // Try searching from the in-memory agent cache first
    const agent = req.app.get('agent');
    if (agent && agent.knowledgeBase && typeof agent.knowledgeBase.search === 'function') {
      console.log('   Using agent knowledge base...');
      const answer = await agent.knowledgeBase.search(question);

      if (answer) {
        console.log(` Found answer in agent knowledge base`);
        return res.json({ found: true, answer, question });
      }
    }

    // Fallback: search directly in the database
    console.log('   Searching database...');
    const { Op } = require('sequelize');
    const entries = await KnowledgeBase.findAll({
      where: {
        [Op.or]: [
          { question: { [Op.iLike]: `%${question}%` } },
          { answer: { [Op.iLike]: `%${question}%` } }
        ]
      },
      order: [['usageCount', 'DESC']],
      limit: 1
    });

    if (entries.length > 0) {
      console.log(` Found answer in database`);
      return res.json({
        found: true,
        answer: entries[0].answer,
        question
      });
    }

    // No match found
    console.log(`  No answer found`);
    res.json({ found: false, answer: null, question });

  } catch (error) {
    console.error(' Knowledge base POST search error:', error);
    res.status(500).json({
      error: 'Failed to search knowledge base',
      message: error.message
    });
  }
});


// ============================================
//  CRUD ROUTES (must come after /search)
// ============================================

/**
 * GET /
 * Fetches all knowledge base entries.
 * Includes related HelpRequest (if linked).
 */
router.get('/', async (req, res) => {
  try {
    const entries = await KnowledgeBase.findAll({
      order: [['createdAt', 'DESC']],
      include: [{
        model: HelpRequest,
        as: 'sourceRequest',
        required: false
      }]
    });
    res.json(entries);
  } catch (error) {
    console.error('Failed to fetch knowledge base:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /
 * Adds a new knowledge base entry manually.
 * Also refreshes the AI agent’s in-memory cache.
 */
router.post('/', async (req, res) => {
  try {
    const { question, answer, category } = req.body;

    const entry = await KnowledgeBase.create({
      question,
      answer,
      category,
      verified: true
    });

    // Refresh the agent’s cache so new entries are immediately available
    const agent = req.app.get('agent');
    if (agent && agent.knowledgeBase && typeof agent.knowledgeBase.loadCache === 'function') {
      await agent.knowledgeBase.loadCache();
    }

    res.status(201).json(entry);
  } catch (error) {
    console.error('Failed to add knowledge:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /:id
 * Updates an existing knowledge base entry by ID.
 * Reloads the AI agent cache after update.
 */
router.put('/:id', async (req, res) => {
  try {
    const { question, answer, category, verified } = req.body;
    const entry = await KnowledgeBase.findByPk(req.params.id);

    if (!entry) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    await entry.update({ question, answer, category, verified });

    // Refresh agent cache to reflect updated data
    const agent = req.app.get('agent');
    if (agent && agent.knowledgeBase && typeof agent.knowledgeBase.loadCache === 'function') {
      await agent.knowledgeBase.loadCache();
    }

    res.json(entry);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /:id
 * Deletes a knowledge base entry by ID.
 * Reloads agent cache after deletion.
 */
router.delete('/:id', async (req, res) => {
  try {
    const entry = await KnowledgeBase.findByPk(req.params.id);

    if (!entry) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    await entry.destroy();

    // Refresh agent cache after removal
    const agent = req.app.get('agent');
    if (agent && agent.knowledgeBase && typeof agent.knowledgeBase.loadCache === 'function') {
      await agent.knowledgeBase.loadCache();
    }

    res.json({ message: 'Entry deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// Export router for use in server routes
module.exports = router;






