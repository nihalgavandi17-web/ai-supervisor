

// Import dependencies
const cron = require('node-cron');             // Cron scheduler for periodic tasks
const { sequelize } = require('./models/db');  // Sequelize instance
const { Op } = require('sequelize');           // Sequelize operators for filtering

// Define the timeout duration (5 minutes)
const TIMEOUT_MS = 5 * 60 * 1000; 

/**
 * Checks all pending help requests and marks them as 'unresolved' if they have timed out.
 * Also emits real-time notifications via Socket.IO.
 * @param {object} io - The Socket.IO instance for real-time notifications.
 */
async function checkTimeouts(io) {
    //  FIX: Retrieve HelpRequest model from Sequelize instance
    const { HelpRequest } = sequelize.models;

    // Safety check to prevent errors if model is not initialized yet
    if (!HelpRequest) {
        console.error(' [Scheduler] HelpRequest model is not yet available. Skipping check.');
        return; 
    }
    
    // Optional verbose log
    // console.log('[Scheduler] Running timeout check...');
    
    try {
        const now = Date.now();
        const expiryTime = new Date(now - TIMEOUT_MS); // Requests older than 5 minutes

        // Find all pending requests older than 5 minutes
        const expired = await HelpRequest.findAll({ 
            where: { 
                status: 'pending',
                createdAt: { [Op.lt]: expiryTime } // Compare creation time
            }
        });

        if (expired.length === 0) return; // Exit if no expired requests

        let timedOutCount = 0;

        // Process each expired request
        for (const request of expired) {
            // Update status to 'unresolved' and add default answer
            await request.update({ 
                status: 'unresolved',
                resolvedAt: new Date(),
                answer: 'Request timed out. Supervisor did not respond in time.'
            });
            
            timedOutCount++;

            // Emit a Socket.IO event to notify frontend in real-time
            io.emit('request_timeout', request); 
            
            console.log(` Request ${request.id} timed out and set to 'unresolved'.`);
            console.log(`[Text Caller]  Apologize to ${request.callerName} (${request.callerPhone}): 'We are sorry, our supervisor was unavailable to respond to your request immediately. Please try calling back later.'`);
        }

        console.log(`[Scheduler] Finished timeout check. ${timedOutCount} requests timed out.`);

    } catch (error) {
        console.error(' [Scheduler] Error during timeout check:', error);
    }
}

/**
 * Initializes and starts the cron job to check timeouts every minute.
 * @param {object} io - The Socket.IO instance for emitting events.
 */
function startTimeoutScheduler(io) {
    // Schedule checkTimeouts to run every minute
    cron.schedule('*/1 * * * *', () => {
        checkTimeouts(io);
    });
    console.log(' Timeout scheduler initialized. Checking every minute.');
}

// Export the scheduler starter function
module.exports = startTimeoutScheduler;
