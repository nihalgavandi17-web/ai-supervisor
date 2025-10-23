// start-agent.js - FIXED TOKEN GENERATION
require('dotenv').config();
const AIAgent = require('./agent/livekit-agent');
const { RoomServiceClient, AccessToken } = require('livekit-server-sdk');

console.log(' LiveKit URL:', process.env.LIVEKIT_URL);
console.log(' API Key exists:', !!process.env.LIVEKIT_API_KEY);

async function startAgent() {
  const roomName = `salon_${Date.now()}`;
  
  console.log('\n Starting LiveKit AI Agent...');
  console.log(` Room: ${roomName}\n`);
  
  try {
    // Step 1: Create the room first
    console.log(' Creating room...');
    const roomService = new RoomServiceClient(
      process.env.LIVEKIT_URL,
      process.env.LIVEKIT_API_KEY,
      process.env.LIVEKIT_API_SECRET
    );
    
    try {
      await roomService.createRoom({
        name: roomName,
        emptyTimeout: 300,
        maxParticipants: 10,
      });
      console.log(' Room created:', roomName);
    } catch (err) {
      if (err.message?.includes('already exists')) {
        console.log('ℹ  Room already exists');
      } else {
        console.warn('  Could not create room:', err.message);
      }
    }
    
    // Step 2: Generate token
    console.log(' Generating access token...');
    const token = new AccessToken(
      process.env.LIVEKIT_API_KEY,
      process.env.LIVEKIT_API_SECRET,
      {
        identity: 'ai-receptionist',
        name: 'Luxe Beauty AI',
      }
    );
    
    token.addGrant({
      room: roomName,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });
    
    const jwt = await token.toJwt();
    console.log(' Token generated (length:', jwt.length, ')');
    
    // Step 3: Create and connect agent
    console.log(' Initializing agent...');
    const agent = new AIAgent();
    
    await agent.connect(roomName, jwt);
    console.log(' Agent ready and listening!\n');
    
    // Keep running
    process.on('SIGINT', async () => {
      console.log('\n Shutting down...');
      await agent.disconnect();
      process.exit(0);
    });
    
  } catch (error) {
    console.error(' Failed to connect agent:', error);
    console.error('\n Debug info:');
    console.error('   Error name:', error.name);
    console.error('   Error message:', error.message);
    process.exit(1);
  }
}

startAgent();