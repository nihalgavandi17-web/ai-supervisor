

// Import Sequelize ORM for PostgreSQL connection and model management
const { Sequelize } = require('sequelize');

// Load environment variables from the .env file
require('dotenv').config();

//  Initialize Sequelize with PostgreSQL connection settings
const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',         // Specifies PostgreSQL as the database
  logging: false,              // Disables SQL query logging for cleaner console output
  dialectOptions: {
    // Enable SSL only in production environments for secure connections
    ssl: process.env.NODE_ENV === 'production' ? {
      require: true,
      rejectUnauthorized: false
    } : false
  },
  pool: {
    // Connection pool configuration for better performance and resource management
    max: 5,       // Maximum number of connections in pool
    min: 0,       // Minimum number of connections in pool
    acquire: 30000, // Maximum time (ms) Sequelize will try to get a connection before throwing an error
    idle: 10000     // Time (ms) a connection can be idle before being released
  }
});

/**
 * Initializes the PostgreSQL database connection.
 * - Authenticates the connection
 * - Loads and syncs all models
 * - Optionally loads the knowledge base cache
 */
const initializeDatabase = async () => {
  try {
    // Attempt to connect to the PostgreSQL database
    await sequelize.authenticate();
    console.log(' PostgreSQL connected successfully');
    
    //  Import all models BEFORE syncing
    // This ensures all Sequelize models are registered correctly
    require('./KnowledgeBase');
    require('./HelpRequest');
    
    
    //  Synchronize models with the database schema
    // `alter: true` updates existing tables to match model definitions without dropping data
    await sequelize.sync({ alter: true });
    console.log(' Database models synchronized');
    
    //  After tables are ready, attempt to load the knowledge base cache
    try {
      const KnowledgeBaseManager = require('../../agent/knowledge-base');
      await KnowledgeBaseManager.loadCache();
    } catch (error) {
      console.log('  Knowledge base cache not loaded:', error.message);
    }
    
  } catch (error) {
    //  Handle connection or initialization errors
    console.error(' Database connection failed:', error);
    console.error('Make sure PostgreSQL is running and DATABASE_URL is correct');
    process.exit(1); // Exit the process to avoid running the app with no DB connection
  }
};

// Export the Sequelize instance and initializer function
module.exports = { sequelize, initializeDatabase };
