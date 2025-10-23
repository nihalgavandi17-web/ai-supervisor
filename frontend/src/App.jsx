import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import PendingRequests from './components/PendingRequests';
import RequestHistory from './components/RequestHistory';
import LearnedAnswers from './components/LearnedAnswers';
import CallSimulator from './components/CallSimulator';
import VoiceCallSimulator from './components/VoiceCallSimulator';
import { Bot, Phone, MessageSquare, Clock, History, Lightbulb } from 'lucide-react'; // Import icons for tabs and header

// Backend API URL from environment variables or fallback to localhost
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
// Initialize Socket.IO client for real-time updates
const socket = io(API_URL);

function App() {
  // Active tab state to switch between dashboard sections
  const [activeTab, setActiveTab] = useState('voice');
  // Store pending requests fetched from API
  const [pendingRequests, setPendingRequests] = useState([]);
  // Store all requests (history)
  const [allRequests, setAllRequests] = useState([]);
  // Store learned answers (knowledge base)
  const [knowledge, setKnowledge] = useState([]);
  // Store statistics (pending, resolved, today counts)
  const [stats, setStats] = useState({});
  // Loading state for initial data fetch
  const [loading, setLoading] = useState(true);
  // Notifications state for toast messages
  const [notification, setNotification] = useState(null);

  // Fetch data and setup WebSocket when component mounts
  useEffect(() => {
    fetchData();
    setupWebSocket();

    // Cleanup WebSocket events on unmount
    return () => {
      socket.off('connect');
      socket.off('new_request');
      socket.off('request_resolved');
      socket.off('request_timeout');
    };
  }, []);

  // Setup WebSocket event listeners for real-time updates
  const setupWebSocket = () => {
    socket.on('connect', () => console.log('Connected to server'));

    // Triggered when a new request is created
    socket.on('new_request', (request) => {
      showNotification(`New request from ${request.callerName}!`, 'info');
      fetchData(); // Refresh data
    });

    // Triggered when a request is resolved
    socket.on('request_resolved', () => {
      showNotification('Request resolved and caller notified!', 'success');
      fetchData(); // Refresh data
    });

    // Triggered when a pending request times out
    socket.on('request_timeout', () => {
      showNotification('A pending request has timed out.', 'warning');
      fetchData(); // Refresh data
    });
  };

  // Fetch all necessary dashboard data from backend APIs
  const fetchData = async () => {
    try {
      setLoading(true);
      const [pendingRes, allRes, knowledgeRes, statsRes] = await Promise.all([
        axios.get(`${API_URL}/api/requests?status=pending`), // Get pending requests
        axios.get(`${API_URL}/api/requests`), // Get all requests
        axios.get(`${API_URL}/api/knowledge`), // Get knowledge base
        axios.get(`${API_URL}/api/requests/stats/overview`) // Get statistics overview
      ]);

      // Update state with fetched data
      setPendingRequests(pendingRes.data);
      setAllRequests(allRes.data);
      setKnowledge(knowledgeRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      showNotification('Failed to load data', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Handle responding to a request
  const handleRespond = async (requestId, answer, answeredBy) => {
    try {
      await axios.post(`${API_URL}/api/requests/${requestId}/respond`, {
        answer,
        answeredBy
      });
      // fetchData is called by the 'request_resolved' websocket event
    } catch (error) {
      console.error('Failed to respond:', error);
      showNotification('Failed to send response', 'error');
    }
  };

  // Show toast notification for a limited time
  const showNotification = (message, type) => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000); // Auto-hide after 5s
  };

  // Display loading screen while fetching data
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-6 text-center">
        {/* Standardized spinner style */}
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-text text-lg font-medium">Loading supervisor dashboard...</p>
      </div>
    );
  }

  // Helper component to render tab icons based on type
  const TabIcon = ({ type, className }) => {
    switch (type) {
      case 'phone': return <Phone className={className} />;
      case 'message': return <MessageSquare className={className} />;
      case 'clock': return <Clock className={className} />;
      case 'history': return <History className={className} />;
      case 'lightbulb': return <Lightbulb className={className} />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header with title, subtitle and stats */}
      <header className="bg-card border-b border-border shadow-xl">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary flex items-center gap-3">
              <Bot className="w-7 h-7 text-secondary" /> 
              AI Supervisor Dashboard
            </h1>
            <p className="text-text-muted text-sm mt-1">
              Luxe Beauty Salon - Human-in-the-Loop Operations
            </p>
          </div>

          {/* Stats Bar - shows counts for pending, resolved, today, and learned knowledge */}
          <div className="flex gap-6">
            <div className="text-center">
              <span className="block text-2xl font-bold text-warning">
                {stats.pending || 0}
              </span>
              <span className="text-xs text-text-muted">Pending</span>
            </div>
            <div className="text-center">
              <span className="block text-2xl font-bold text-success">
                {stats.resolved || 0}
              </span>
              <span className="text-xs text-text-muted">Resolved</span>
            </div>
            <div className="text-center">
              <span className="block text-2xl font-bold text-info">
                {stats.today || 0}
              </span>
              <span className="text-xs text-text-muted">Today</span>
            </div>
            <div className="text-center">
              <span className="block text-2xl font-bold text-primary">
                {knowledge.length}
              </span>
              <span className="text-xs text-text-muted">Learned</span>
            </div>
          </div>
        </div>
      </header>

      {/* Notification toast */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-xl text-sm font-medium transition-all animate-fade-in ${
            notification.type === 'success'
              ? 'bg-success text-card'
              : notification.type === 'error'
              ? 'bg-error text-card'
              : notification.type === 'warning'
              ? 'bg-warning text-card'
              : 'bg-info text-card'
          }`}
        >
          {notification.message}
        </div>
      )}

      {/* Tab navigation bar */}
      <nav className="bg-card border-b border-border sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-1 overflow-x-auto scrollbar-hide">
            {[ 
              { id: 'voice', label: 'Voice Call', icon: 'phone' },
              { id: 'simulator', label: 'Text Call', icon: 'message' },
              { id: 'pending', label: 'Pending', icon: 'clock', badge: pendingRequests.length },
              { id: 'history', label: 'History', icon: 'history' },
              { id: 'knowledge', label: 'Learned', icon: 'lightbulb' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  tab-button group relative min-w-fit flex items-center gap-2 px-5 py-3
                  ${activeTab === tab.id ? 'tab-active' : 'tab-inactive'}
                `}
              >
                {/* Icon for each tab */}
                <span className="text-lg">
                  {tab.icon === 'phone' && '📞'}
                  {tab.icon === 'message' && '💬'}
                  {tab.icon === 'clock' && '⏱️'}
                  {tab.icon === 'history' && '📜'}
                  {tab.icon === 'lightbulb' && '💡'}
                </span>

                {/* Label - full on desktop, shortened on mobile */}
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.label.split(' ')[0]}</span>

                {/* Badge for pending requests */}
                {tab.badge > 0 && (
                  <span className="absolute -top-1 -right-2 badge-error animate-pulse text-xs">
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main content area - displays components based on active tab */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {activeTab === 'voice' && <VoiceCallSimulator />}
        {activeTab === 'simulator' && <CallSimulator />}
        {activeTab === 'pending' && (
          <PendingRequests requests={pendingRequests} onRespond={handleRespond} />
        )}
        {activeTab === 'history' && <RequestHistory requests={allRequests} />}
        {activeTab === 'knowledge' && (
          <LearnedAnswers knowledge={knowledge} onRefresh={fetchData} />
        )}
      </main>
    </div>
  );
}

export default App;
