const express = require('express');
const router = express.Router();
const HelpRequest = require('../models/HelpRequest');
const KnowledgeBase = require('../models/KnowledgeBase');

// ===========================================================
//  HELP REQUEST ROUTES
// Handles creating, responding, fetching, and statistics
// ===========================================================

// ============================================
//  Create a new help request
// ============================================
router.post('/create', async (req, res) => {
  try {
    const { question, callerPhone, callerName, callSessionId } = req.body;

    const request = await HelpRequest.create({
      question,
      callerPhone,
      callerName: callerName || 'Unknown',
      callSessionId,
      status: 'pending'
    });

    // Notify supervisors via WebSocket
    const io = req.app.get('io');
    io.emit('new_request', request);

    res.status(201).json(request);
  } catch (error) {
    console.error('Failed to create request:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
//  Get all requests (optional filtering by status)
// ============================================
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    const where = status ? { status } : {};

    const requests = await HelpRequest.findAll({
      where,
      order: [['createdAt', 'DESC']]
    });

    res.json(requests);
  } catch (error) {
    console.error('Failed to fetch requests:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
//  Get a single request by ID
// ============================================
router.get('/:id', async (req, res) => {
  try {
    const request = await HelpRequest.findByPk(req.params.id);

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    res.json(request);
  } catch (error) {
    console.error('Failed to fetch request:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
//  Respond to a request (resolve it)
// ============================================
router.post('/:id/respond', async (req, res) => {
  try {
    const { answer, answeredBy } = req.body;
    const request = await HelpRequest.findByPk(req.params.id);

    if (!request) return res.status(404).json({ error: 'Request not found' });
    if (request.status !== 'pending')
      return res.status(400).json({ error: 'Request already processed' });

    // Update request with supervisor response
    await request.update({
      supervisorAnswer: answer,
      answeredBy: answeredBy || 'Supervisor',
      answeredAt: new Date(),
      status: 'resolved'
    });

    // Add entry to knowledge base
    const knowledgeEntry = await KnowledgeBase.create({
      question: request.question,
      answer,
      sourceRequestId: request.id,
      verified: true
    });

    await request.update({ addedToKnowledgeBase: true });

    // Notify agent to handle response
    const agent = req.app.get('agent');
    await agent.handleSupervisorResponse(request.id, answer);

    // Notify supervisors via WebSocket
    const io = req.app.get('io');
    io.emit('request_resolved', request);

    res.json({ request, knowledgeEntry });
  } catch (error) {
    console.error('Failed to respond to request:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
//  Get statistics / dashboard overview
// ============================================
router.get('/stats/overview', async (req, res) => {
  try {
    const { Op } = require('sequelize');
    const now = new Date();
    const dayAgo = new Date(now - 24 * 60 * 60 * 1000);

    const [pending, resolved, unresolved, today] = await Promise.all([
      HelpRequest.count({ where: { status: 'pending' } }),
      HelpRequest.count({ where: { status: 'resolved' } }),
      HelpRequest.count({ where: { status: 'unresolved' } }),
      HelpRequest.count({ where: { createdAt: { [Op.gt]: dayAgo } } })
    ]);

    res.json({
      pending,
      resolved,
      unresolved,
      today,
      total: pending + resolved + unresolved
    });
  } catch (error) {
    console.error('Failed to fetch statistics:', error);
    res.status(500).json({ error: error.message });
  }
});

// Export router
module.exports = router;
