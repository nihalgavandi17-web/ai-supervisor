

// Import dependencies
const express = require('express');           // Web framework
const cors = require('cors');                 // Enable Cross-Origin Resource Sharing
const { Server } = require('socket.io');      // WebSocket server
const http = require('http');                 // Node HTTP server
const { initializeDatabase, sequelize } = require('./models/db'); // Database initialization
const startTimeoutScheduler = require('./timeout-scheduler');    // Scheduler for handling timeouts
const requestsRouter = require('./routes/requests');             // Requests API routes
const knowledgeRouter = require('./routes/knowledge');           // Knowledge base API routes
const AIAgent = require('../agent/livekit-agent');               // AI Agent for processing questions
require('dotenv').config(); // Load environment variables

const app = express();                          // Initialize Express app
const server = http.createServer(app);          // Create HTTP server for Socket.IO
const io = new Server(server, {                // Initialize Socket.IO with CORS
  cors: { origin: process.env.FRONTEND_URL || 'http://localhost:5173' }
});

// -------------------- Middleware --------------------

// Enable CORS for frontend communication
app.use(cors());

// Parse incoming JSON requests
app.use(express.json());

// Debug middleware - log all incoming requests
app.use((req, res, next) => {
  console.log(` ${req.method} ${req.path}`);
  next();
});

// -------------------- AI Agent Setup --------------------

// Initialize AI agent instance
const agent = new AIAgent();

// Make io and agent available to routes via app locals
app.set('io', io);
app.set('agent', agent);

// -------------------- Routes --------------------

// Routes for handling help requests
app.use('/api/requests', requestsRouter);

// Routes for knowledge base queries
app.use('/api/knowledge', knowledgeRouter);

// Test endpoint to simulate a phone call
app.post('/api/test/simulate-call', async (req, res) => {
  try {
    const { question, callerPhone, callerName } = req.body;
    
    console.log('\n SIMULATING CALL');
    console.log(`Caller: ${callerName} (${callerPhone})`);
    console.log(`Question: "${question}"\n`);

    // Process the question through AI agent
    const result = await agent.processQuestion(question, {
      phone: callerPhone,
      name: callerName
    });

    // Debug: log the response being sent to frontend
    console.log('\n SENDING TO FRONTEND:');
    console.log(JSON.stringify({ success: true, result }, null, 2));
    console.log('');

    res.json({ success: true, result });
  } catch (error) {
    console.error('Test call failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// Health check endpoint for server monitoring
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// -------------------- WebSocket Setup --------------------

// Listen for WebSocket connections from frontend/supervisor UI
io.on('connection', (socket) => {
  console.log(' Supervisor UI connected via WebSocket');

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(' Supervisor UI disconnected');
  });
});

// -------------------- Server Initialization --------------------

const PORT = process.env.PORT || 3000;

// Initialize database and start server
initializeDatabase().then(() => {
  server.listen(PORT, () => {
    console.log(`\n Server running on http://localhost:${PORT}`);
    console.log(` Frontend should run on http://localhost:5173`);

    // Start the timeout scheduler with Socket.IO
    startTimeoutScheduler(io);

    // Print useful test endpoints for debugging
    console.log(`\n Test endpoints:`);
    console.log(`   Health: curl http://localhost:${PORT}/api/health`);
    console.log(`   Search: curl -X POST http://localhost:${PORT}/api/knowledge/search -H "Content-Type: application/json" -d '{"question":"test"}'`);
    console.log(`   Simulate: curl -X POST http://localhost:${PORT}/api/test/simulate-call -H "Content-Type: application/json" -d '{"question":"What are your hours?","callerPhone":"+1555123","callerName":"Test"}'\n`);
  });
});

// -------------------- Graceful Shutdown --------------------

// Handle termination signals to close server cleanly
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
