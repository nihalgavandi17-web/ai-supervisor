

// Import Sequelize utilities for defining models and data types
const { DataTypes } = require('sequelize');
// Import initialized Sequelize instance from database configuration
const { sequelize } = require('./db');

/**
 * HelpRequest Model
 * ------------------
 * Represents a help or support request made by a caller.
 * Tracks questions, responses, call details, and resolution status.
 */
const HelpRequest = sequelize.define('HelpRequest', {
  // Unique identifier for each help request (UUID for scalability)
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },

  // The caller's question or issue description
  question: {
    type: DataTypes.TEXT,
    allowNull: false
  },

  // Phone number of the caller
  callerPhone: {
    type: DataTypes.STRING,
    allowNull: false
  },

  // Optional: name of the caller if provided
  callerName: {
    type: DataTypes.STRING,
    allowNull: true
  },

  // Status of the request (pending, resolved, or unresolved)
  status: {
    type: DataTypes.ENUM('pending', 'resolved', 'unresolved'),
    defaultValue: 'pending',
    allowNull: false
  },

  // Response or solution provided by the supervisor/agent
  supervisorAnswer: {
    type: DataTypes.TEXT,
    allowNull: true
  },

  // Name or identifier of the person who answered the request
  answeredBy: {
    type: DataTypes.STRING,
    allowNull: true
  },

  // Timestamp when the request was answered
  answeredAt: {
    type: DataTypes.DATE,
    allowNull: true
  },

  // Unique ID of the call session (if linked to a phone call)
  callSessionId: {
    type: DataTypes.STRING,
    allowNull: true
  },

  // Auto-generated timeout timestamp (2 hours from creation)
  timeoutAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: () => new Date(Date.now() + 2 * 60 * 60 * 1000) // 2 hours
  },

  // Indicates whether this request has been added to the Knowledge Base
  addedToKnowledgeBase: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  // Automatically adds createdAt and updatedAt fields
  timestamps: true,

  // Indexes to speed up database queries for frequently filtered fields
  indexes: [
    { fields: ['status'] },
    { fields: ['callerPhone'] },
    { fields: ['createdAt'] }
  ]
});

// Export the HelpRequest model for use in controllers or services
module.exports = HelpRequest;
