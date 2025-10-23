

// Import Sequelize utilities for model definition
const { DataTypes } = require('sequelize');
// Import initialized Sequelize instance
const { sequelize } = require('./db');

/**
 * KnowledgeBase Model
 * --------------------
 * Stores verified question–answer pairs that the system can use
 * to automatically respond to user or caller queries.
 * Each record can optionally link back to the HelpRequest it originated from.
 */
const KnowledgeBase = sequelize.define('KnowledgeBase', {
  // Unique identifier for each knowledge base entry (UUID ensures global uniqueness)
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },

  // The original user or caller question stored in text format
  question: {
    type: DataTypes.TEXT,
    allowNull: false
  },

  // The verified AI or supervisor-provided answer to the question
  answer: {
    type: DataTypes.TEXT,
    allowNull: false
  },

  // Optional category for grouping entries (e.g., billing, services, scheduling)
  category: {
    type: DataTypes.STRING,
    allowNull: true
  },

  // Links the entry to its originating HelpRequest (if applicable)
  sourceRequestId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'HelpRequests', // References the HelpRequest table
      key: 'id'              // Foreign key column in that table
    }
  },

  // Tracks how many times this entry has been accessed or used
  usageCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },

  // Records the last time this entry was accessed
  lastUsedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },

  // Indicates if the entry has been verified for accuracy
  verified: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  // Automatically adds createdAt and updatedAt timestamps
  timestamps: true,

  // Adds indexes to improve search and filtering performance
  indexes: [
    { fields: ['category'] },
    { fields: ['verified'] }
  ]
});

// Export model for use in other modules (controllers, services, etc.)
module.exports = KnowledgeBase;
