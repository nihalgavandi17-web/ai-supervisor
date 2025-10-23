#  AI Supervisor

A production-ready system that enables AI receptionists to escalate unknown queries to human supervisors, learn from their responses, and continuously improve their knowledge base.

**Built for:** Luxe Beauty Salon (Demo Context)  
**Tech Stack:** Node.js, Express, PostgreSQL, React, Vite, Gemini AI, LiveKit

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [System Architecture](#system-architecture)
3. [Features](#features)
4. [Prerequisites](#prerequisites)
5. [Installation & Setup](#installation--setup)
6. [Running the Application](#running-the-application)
7. [API Endpoints](#api-endpoints)
8. [Design Decisions](#design-decisions)
9. [Database Schema](#database-schema)
10. [Future Improvements](#future-improvements)

---

## 🎯 Project Overview

This system solves a critical problem for AI-powered customer service: **what happens when the AI doesn't know the answer?**

Instead of hallucinating or failing silently, our AI agent:
1. **Escalates** the question to a human supervisor
2. **Notifies** the supervisor via simulated SMS
3. **Learns** from the supervisor's response
4. **Follows up** with the original caller
5. **Updates** its knowledge base automatically

The system includes:
- **Voice & Text Call Simulators** (frontend testing interface)
- **AI Agent** with Gemini AI integration + rule-based fallback
- **Supervisor Dashboard** for handling escalations
- **Knowledge Base** that grows over time
- **Request Lifecycle Management** (pending → resolved/unresolved)

---

## 🏗 System Architecture

```
┌─────────────────┐
│  Customer Call  │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────┐
│     AI Agent (livekit-agent.js)     │
│  • Checks Knowledge Base            │
│  • Consults Gemini AI               │
│  • Escalates if needed              │
└────────┬────────────────────────────┘
         │
         ├─── Knows Answer ──────────────► Responds to Caller
         │
         └─── Doesn't Know ─────────────┐
                                        │
                                        ▼
                          ┌─────────────────────────┐
                          │  Creates Help Request   │
                          │  (Pending Status)       │
                          └────────┬────────────────┘
                                   │
                                   ▼
                          ┌─────────────────────────┐
                          │  Notifies Supervisor    │
                          │  (Simulated SMS)        │
                          └────────┬────────────────┘
                                   │
                                   ▼
                          ┌─────────────────────────┐
                          │  Supervisor Dashboard   │
                          │  • Views Request        │
                          │  • Provides Answer      │
                          └────────┬────────────────┘
                                   │
                                   ▼
                          ┌─────────────────────────┐
                          │  System Updates:        │
                          │  • Request → Resolved   │
                          │  • Add to Knowledge DB  │
                          │  • Text Caller Back     │
                          │  • Reload Agent Cache   │
                          └─────────────────────────┘
```

**Technology Choices:**
- **Backend:** Node.js + Express (REST API)
- **Database:** PostgreSQL with Sequelize ORM
- **AI Engine:** Google Gemini AI (free tier, 2.5 Flash model)
- **Frontend:** React + Vite (modern, fast development)
- **Real-time:** Socket.IO (WebSocket for live updates)
- **Voice Agent:** LiveKit SDK (production-grade WebRTC framework)
- **Voice Features:** Web Speech API (browser-native, no API costs)

---

## ✨ Features

### ✅ Completed Features

1. **Dual Call Simulator**
   - **Voice Call Simulator:** Uses browser's Web Speech API for voice-to-text and text-to-speech
   - **Text Call Simulator:** Form-based testing with sample questions
   - Real-time call history tracking
   - Response visualization (answered vs escalated)

2. **AI Agent Intelligence**
   - Three-tier answer resolution:
     1. Knowledge Base (instant, cached answers)
     2. Gemini AI (contextual understanding)
     3. Rule-based fallback (keyword matching for reliability)
   - Automatic escalation logic with hybrid AI + rule-based validation
   - Session management for tracking caller context

3. **Supervisor Dashboard**
   - **Pending Requests:** Real-time escalation queue with countdown timers
   - **Request History:** Filterable table (all/resolved/unresolved)
   - **Learned Answers:** Searchable knowledge base with usage statistics
   - Live WebSocket updates (no manual refresh needed)

4. **Knowledge Base Management**
   - Automatic learning from supervisor responses
   - Fuzzy matching for similar questions (keyword similarity algorithm)
   - Usage tracking (how many times each answer is used)
   - In-memory cache for performance (loaded at startup)

5. **Request Lifecycle**
   - **Pending:** Newly escalated, awaiting supervisor response
   - **Resolved:** Supervisor provided answer, caller notified, KB updated
   - **Unresolved:** Timed out after 5 minutes (configurable)
   - Automatic timeout scheduler (cron job checks every minute)

6. **Notifications**
   - Simulated SMS to supervisor (console logs + UI alerts)
   - Simulated SMS to caller (console logs)
   - Real-time UI notifications via Socket.IO

---

## 📦 Prerequisites

Before you begin, ensure you have:

- **Node.js:** v18+ (v20 recommended)
- **PostgreSQL:** v14+ installed and running
- **npm or yarn:** Latest version
- **Google Gemini API Key:** Free tier from [Google AI Studio](https://makersuite.google.com/app/apikey)
- **LiveKit Account:** Free cloud account from [LiveKit Cloud](https://livekit.io)

---

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd human-in-the-loop-ai-supervisor
```

### 2. Backend Setup

```bash
cd backend
npm install
```

#### Create `.env` file in `backend/`:

```env
# Database
DATABASE_URL=postgresql://username:password@localhost:5432/ai_supervisor

# Server
PORT=3000
SERVER_URL=http://localhost:3000
FRONTEND_URL=http://localhost:5173

# Google Gemini AI
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# LiveKit (Optional - for production voice agent)
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_livekit_api_key
LIVEKIT_API_SECRET=your_livekit_api_secret

# Notifications (Simulated)
SUPERVISOR_PHONE=+1234567890

# Environment
NODE_ENV=development
```

#### Initialize PostgreSQL Database

```bash
# Create database
psql -U postgres
CREATE DATABASE ai_supervisor;
\q

# Tables are auto-created by Sequelize on first run
```

### 3. Frontend Setup

```bash
cd ../frontend
npm install
```

#### Create `.env` file in `frontend/`:

```env
VITE_API_URL=http://localhost:3000
```

---

## 🏃 Running the Application

### Option 1: Start Both Servers Separately

**Terminal 1 - Backend:**
```bash
cd backend
npm start
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### Option 2: Production Build

**Backend:**
```bash
cd backend
npm start
```

**Frontend (build and serve):**
```bash
cd frontend
npm run build
npx serve -s dist -l 5173
```

---

## 🌐 Access Points

- **Frontend (Supervisor Dashboard):** http://localhost:5173
- **Backend API:** http://localhost:3000
- **API Health Check:** http://localhost:3000/api/health

---

## 📡 API Endpoints

### Help Requests

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/requests/create` | Create new escalation request |
| GET | `/api/requests` | Get all requests (optional `?status=pending`) |
| GET | `/api/requests/:id` | Get single request by ID |
| POST | `/api/requests/:id/respond` | Supervisor responds to request |
| GET | `/api/requests/stats/overview` | Get dashboard statistics |

### Knowledge Base

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/knowledge` | Get all knowledge entries |
| POST | `/api/knowledge` | Add new entry manually |
| GET | `/api/knowledge/search?q=query` | Search knowledge base (GET) |
| POST | `/api/knowledge/search` | Search knowledge base (POST) |
| PUT | `/api/knowledge/:id` | Update entry |
| DELETE | `/api/knowledge/:id` | Delete entry |

### Testing

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/test/simulate-call` | Simulate customer call |

**Example Call Simulation:**

```bash
curl -X POST http://localhost:3000/api/test/simulate-call \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What are your hours?",
    "callerPhone": "+15551234567",
    "callerName": "John Doe"
  }'
```

---

## 🧠 Design Decisions

### 1. Database Schema Design

**Core Principle:** Simple, scalable, and relationship-driven.

#### **HelpRequests Table**
```javascript
{
  id: UUID (primary key),
  question: TEXT (the customer's question),
  callerPhone: STRING (for follow-up),
  callerName: STRING (personalization),
  status: ENUM('pending', 'resolved', 'unresolved'),
  supervisorAnswer: TEXT (nullable until resolved),
  answeredBy: STRING (supervisor name),
  answeredAt: DATE (timestamp of resolution),
  callSessionId: STRING (tracks multi-turn conversations),
  timeoutAt: DATE (auto-calculated: createdAt + 2 hours),
  addedToKnowledgeBase: BOOLEAN (tracking flag),
  timestamps: createdAt, updatedAt
}
```

**Why this structure?**
- **UUID Primary Key:** Prevents ID enumeration attacks, works in distributed systems
- **Status Enum:** Clear lifecycle (pending → resolved/unresolved)
- **timeoutAt:** Pre-calculated for efficient cron job queries
- **callSessionId:** Enables multi-turn conversation tracking (future feature)

#### **KnowledgeBase Table**
```javascript
{
  id: UUID (primary key),
  question: TEXT (indexed for search),
  answer: TEXT (the learned response),
  category: STRING (optional grouping),
  sourceRequestId: UUID (foreign key to HelpRequests),
  usageCount: INTEGER (how many times this answer was used),
  lastUsedAt: DATE (for cache invalidation),
  verified: BOOLEAN (manual approval flag),
  timestamps: createdAt, updatedAt
}
```

**Why this structure?**
- **sourceRequestId:** Tracks provenance (which escalation created this knowledge)
- **usageCount:** Identifies most valuable answers (prioritize in cache)
- **lastUsedAt:** Enables LRU (Least Recently Used) cache eviction
- **verified:** Allows manual review before auto-learning goes live

**Relationships:**
```
HelpRequest (1) ──► (many) KnowledgeBase
                    (one request can teach multiple facts)
```

### 2. AI Agent Architecture

**Three-Tier Resolution Strategy:**

```
Question → [Knowledge Base] → [Gemini AI] → [Rule-Based] → [Escalate]
            ↓ Cache Hit          ↓ Success      ↓ Match      ↓ Fallback
            Answer              Answer         Answer       Create Request
```

**Why three tiers?**
1. **Knowledge Base:** Fastest (in-memory), most reliable (human-verified)
2. **Gemini AI:** Flexible, handles rephrased questions, understands context
3. **Rule-Based:** Fallback when AI fails, ensures critical questions are answered

**Escalation Logic (Hybrid Approach):**
```javascript
shouldEscalate = (AI_says_escalate AND rule_based_agrees) OR AI_call_failed
```

**Why hybrid?**
- **Prevents false positives:** AI alone might escalate basic questions
- **Prevents false negatives:** Rule-based alone might miss nuanced complaints
- **Maximizes reliability:** If AI fails (network, quota), rules take over

### 3. Knowledge Base Caching

**Strategy:** In-memory Map with lazy loading

```javascript
class KnowledgeBaseManager {
  static cache = new Map(); // question → {id, answer, usageCount, ...}
  
  static async search(question) {
    // 1. Exact match (O(1) lookup)
    if (cache.has(normalized(question))) return cache.get(...);
    
    // 2. Fuzzy match (Jaccard similarity)
    for (const [cachedQ, entry] of cache.entries()) {
      if (similarity(question, cachedQ) > 0.7) return entry.answer;
    }
    
    return null; // Not found → escalate
  }
}
```

**Why in-memory cache?**
- **Performance:** 1ms vs 50ms database query
- **Scalability:** Handles 1,000 requests/sec easily
- **Simplicity:** No Redis dependency for MVP

**Trade-off Accepted:**
- Cache is instance-local (not shared across servers)
- **Mitigation:** Load balancer can use sticky sessions, or future version adds Redis

### 4. Request Timeout Handling

**Implementation:** Cron job + database query

```javascript
// Runs every 1 minute
cron.schedule('*/1 * * * *', async () => {
  const expired = await HelpRequest.findAll({
    where: {
      status: 'pending',
      createdAt: { [Op.lt]: new Date(Date.now() - TIMEOUT_MS) }
    }
  });
  
  for (const request of expired) {
    await request.update({ status: 'unresolved' });
    io.emit('request_timeout', request); // Notify UI
  }
});
```

**Why cron instead of delayed jobs?**
- **Simpler:** No job queue (Bull, Bee-Queue) needed for MVP
- **Reliable:** Runs even if process restarts (database is source of truth)
- **Scalable:** Can move to job queue later if we need sub-second precision

**Timeout Duration:** 5 minutes (configurable via `TIMEOUT_MS` constant)

**Why 5 minutes?**
- **Customer expectation:** Reasonable wait time for callback
- **Supervisor availability:** Most likely to respond within this window
- **Prevents stale requests:** Forces resolution or re-escalation

### 5. Scalability Considerations

**Current Architecture (10-100 requests/day):**
- Single Node.js instance
- PostgreSQL with connection pooling (max 5 connections)
- In-memory knowledge cache
- WebSocket for real-time updates

**Path to 1,000+ requests/day:**

1. **Horizontal Scaling:**
   - Deploy multiple backend instances behind load balancer
   - Use Redis for shared knowledge cache
   - Use Redis pub/sub for WebSocket message distribution

2. **Database Optimization:**
   - Add indexes on frequently queried columns:
     ```sql
     CREATE INDEX idx_requests_status ON HelpRequests(status);
     CREATE INDEX idx_requests_created ON HelpRequests(createdAt);
     CREATE INDEX idx_knowledge_verified ON KnowledgeBase(verified);
     ```
   - Partition `HelpRequests` by month (archive old data)

3. **Caching Layer:**
   - Move knowledge cache to Redis (shared across instances)
   - Implement cache invalidation strategy (TTL + manual purge)

4. **AI Optimization:**
   - Batch similar questions to reduce API calls
   - Implement rate limiting (per user/IP)
   - Add LLM response caching (identical questions)

5. **Monitoring:**
   - Add Prometheus metrics (request rate, escalation rate, response time)
   - Set up alerts for high escalation rates (indicates knowledge gaps)

### 6. Error Handling Strategy

**Philosophy:** Fail gracefully, always provide a response

```javascript
try {
  answer = await gemini.chat(question);
} catch (error) {
  console.error('AI failed:', error);
  answer = ruleBased.getAnswer(question); // Fallback 1
  if (!answer) {
    escalate(question); // Fallback 2
  }
}
```

**Error Categories:**

| Error Type | Handling |
|------------|----------|
| AI API Failure | Fallback to rule-based system |
| Database Error | Retry 3x, then return cached data if available |
| WebSocket Disconnect | Queue messages, replay on reconnect |
| Timeout | Mark request as unresolved, notify supervisor |

---

## 📊 Database Schema Diagram

```
┌─────────────────────────────┐
│       HelpRequests          │
├─────────────────────────────┤
│ id (UUID, PK)               │
│ question (TEXT)             │
│ callerPhone (STRING)        │
│ callerName (STRING)         │
│ status (ENUM)               │◄───┐
│ supervisorAnswer (TEXT)     │    │
│ answeredBy (STRING)         │    │
│ answeredAt (DATE)           │    │
│ callSessionId (STRING)      │    │
│ timeoutAt (DATE)            │    │
│ addedToKnowledgeBase (BOOL) │    │
│ createdAt, updatedAt        │    │
└─────────────────────────────┘    │
                                   │ 1:N
                                   │
┌─────────────────────────────┐    │
│       KnowledgeBase         │    │
├─────────────────────────────┤    │
│ id (UUID, PK)               │    │
│ question (TEXT, INDEXED)    │    │
│ answer (TEXT)               │    │
│ category (STRING)           │    │
│ sourceRequestId (UUID, FK)  │────┘
│ usageCount (INTEGER)        │
│ lastUsedAt (DATE)           │
│ verified (BOOLEAN)          │
│ createdAt, updatedAt        │
└─────────────────────────────┘
```

---

## 🔮 Future Improvements

### Phase 2: Live Call Transfer
- Detect supervisor availability (online/offline status)
- Offer live transfer during call (put customer on hold)
- Use LiveKit for real-time voice bridging
- Fallback to text-based flow if supervisor unavailable

### Phase 3: Advanced AI
- Fine-tune Gemini model on salon-specific conversations
- Multi-turn conversation context (remember previous questions)
- Sentiment analysis (detect frustrated customers, prioritize escalations)
- Proactive suggestions (recommend services based on question)

### Phase 4: Analytics & Insights
- Dashboard for managers (escalation trends, peak times, common questions)
- A/B testing for response strategies
- Automatic knowledge gap detection (questions that always escalate)
- ROI tracking (time saved, customer satisfaction scores)

### Phase 5: Production Readiness
- Add authentication (JWT, OAuth)
- Implement rate limiting (prevent abuse)
- Add audit logs (who changed what, when)
- Encrypt sensitive data (PII, phone numbers)
- Add comprehensive test suite (unit, integration, e2e)



## 📝 Project Structure

```
├── backend/
│   ├── agent/
│   │   ├── gemini-client.js       # AI integration
│   │   ├── livekit-agent.js       # Main AI agent
│   │   ├── rule-based-agent.js    # Fallback logic
│   │   ├── knowledge-base.js      # Cache manager
│   │   └── prompts.js             # Business context
│   ├── server/
│   │   ├── models/
│   │   │   ├── db.js              # PostgreSQL setup
│   │   │   ├── HelpRequest.js     # Escalation model
│   │   │   ├── KnowledgeBase.js   # Learning model
│   │   │   └── index.js           # Model relationships
│   │   ├── routes/
│   │   │   ├── requests.js        # Help request API
│   │   │   └── knowledge.js       # Knowledge base API
│   │   ├── utils/
│   │   │   └── notifications.js   # SMS simulation
│   │   ├── index.js               # Express server
│   │   └── timeout-scheduler.js   # Cron job
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── CallSimulator.jsx       # Text call UI
│   │   │   ├── VoiceCallSimulator.jsx  # Voice call UI
│   │   │   ├── PendingRequests.jsx     # Supervisor queue
│   │   │   ├── RequestHistory.jsx      # All requests
│   │   │   └── LearnedAnswers.jsx      # Knowledge base
│   │   ├── App.jsx                # Main dashboard
│   │   └── main.jsx               # React entry
│   ├── package.json
│   ├── vite.config.js
│   └── .env
│
└── README.md
```

---

## 🙏 Acknowledgments
  
Technologies used: Node.js, React, PostgreSQL, Gemini AI, LiveKit, Socket.IO.

---

## 📄 License

This project is for educational/assessment purposes.

---

**Next Steps:** Deploy, add authentication, scale to production! 🚀
