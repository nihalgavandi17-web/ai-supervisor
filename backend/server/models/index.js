

// Import Sequelize instance and all models
const { sequelize } = require('./db');
const HelpRequest = require('./HelpRequest');
const KnowledgeBase = require('./KnowledgeBase');

/**
 * Model Associations
 * -------------------
 * This file defines the relationships between different database models.
 * It ensures Sequelize understands how models are connected for queries and joins.
 */

// A KnowledgeBase entry can be linked to a specific HelpRequest
// (i.e., the question-answer pair came from a particular help request)
KnowledgeBase.belongsTo(HelpRequest, {
  foreignKey: 'sourceRequestId', // The field in KnowledgeBase that references HelpRequest
  as: 'sourceRequest'            // Alias for accessing related HelpRequest data
});

// A HelpRequest can generate multiple KnowledgeBase entries
// (useful when multiple verified answers come from a single request)
HelpRequest.hasMany(KnowledgeBase, {
  foreignKey: 'sourceRequestId', // The linking field used by KnowledgeBase
  as: 'knowledgeEntries'         // Alias for fetching related KnowledgeBase records
});

// Export all models and the Sequelize instance for use throughout the app
module.exports = {
  sequelize,
  HelpRequest,
  KnowledgeBase
};
