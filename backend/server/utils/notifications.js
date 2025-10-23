

// Load environment variables from .env file
require('dotenv').config();

// NotificationService class handles sending notifications (SMS/email) to supervisor and callers
class NotificationService {
  constructor() {
    // Supervisor's phone number is loaded from environment variables, fallback to default if not set
    this.supervisorPhone = process.env.SUPERVISOR_PHONE || '+1234567890';
  }

  // Simulate sending SMS to supervisor about a new help request
  notifySupervisor(request) {
    console.log('\n [SIMULATED SMS TO SUPERVISOR]');
    console.log(`To: ${this.supervisorPhone}`); // Supervisor's phone
    console.log(`Message: Hey, I need help answering: "${request.question}"`); // Help request content
    console.log(`Caller: ${request.callerName} (${request.callerPhone})`); // Caller info
    console.log(`Request ID: ${request.id}`); // Unique request ID
    console.log(`View at: http://localhost:5173\n`); // URL to view request

    // Production example using Twilio (commented out)
    // await twilioClient.messages.create({
    //   body: `New help request: "${request.question}" from ${request.callerName}`,
    //   to: this.supervisorPhone,
    //   from: process.env.TWILIO_PHONE
    // });
  }

  // Simulate sending SMS to the caller with the answer
  notifyCaller(phone, message) {
    console.log('\n [SIMULATED SMS TO CALLER]');
    console.log(`To: ${phone}`); // Caller's phone number
    console.log(`Message: Hi! Here's the answer to your question: ${message}`); // Message content
    console.log(`Thank you for contacting Luxe Beauty Salon!\n`); // Polite closing

    // Production example using Twilio (commented out)
    // await twilioClient.messages.create({
    //   body: message,
    //   to: phone,
    //   from: process.env.TWILIO_PHONE
    // });
  }

  // Simulate sending email notification to supervisor
  emailSupervisor(request) {
    console.log('\n [SIMULATED EMAIL TO SUPERVISOR]');
    console.log(`To: supervisor@luxesalon.com`); // Supervisor's email
    console.log(`Subject: New Help Request #${request.id}`); // Email subject with request ID
    console.log(`Body: ${request.callerName} needs help with: "${request.question}"`); // Email body
    console.log(`Reply at: http://localhost:5173\n`); // URL for quick access
  }
}

// Export a singleton instance of NotificationService for use throughout the app
module.exports = new NotificationService();
