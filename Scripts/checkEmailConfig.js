// Email Configuration Checker
// Run this script to verify email setup
import dotenv from "dotenv";
import { sendEmail } from "../Utils/email.js";
dotenv.config({ path: "../.env" });

console.log('🔍 Checking Email Configuration...\n');

// Check environment variables
const emailUser = process.env.EMAIL_USER;
const emailPass = process.env.EMAIL_PASS;

console.log('📧 Email Configuration:');
console.log('EMAIL_USER:', emailUser ? `${emailUser.substring(0, 3)}***@***` : 'NOT SET');
console.log('EMAIL_PASS:', emailPass ? 'SET (length: ' + emailPass.length + ')' : 'NOT SET');

if (!emailUser || !emailPass) {
  console.log('\n❌ MISSING EMAIL CONFIGURATION');
  console.log('\n📝 To fix this:');
  console.log('1. Open your .env file in the fittrack root directory');
  console.log('2. Add these lines:');
  console.log('   EMAIL_USER=your-gmail-address@gmail.com');
  console.log('   EMAIL_PASS=your-app-password');
  console.log('\n⚠️  IMPORTANT: Use App Password, not regular Gmail password!');
  console.log('   - Go to Google Account settings');
  console.log('   - Enable 2-Step Verification');
  console.log('   - Generate App Password');
  console.log('   - Use that App Password in EMAIL_PASS');
} else {
  console.log('\n✅ Email configuration appears to be set');
  console.log('📧 Testing email service...');
  
  sendEmail(
    emailUser, // Send test email to yourself
    'FitTrack Email Test',
    `
      <h2>🧪 Email Test Successful!</h2>
      <p>If you receive this email, your FitTrack email service is working correctly.</p>
      <p>Time sent: ${new Date().toLocaleString()}</p>
      <hr>
      <p>You can now receive payment receipts and other notifications.</p>
    `
  ).then(() => {
    console.log('✅ Test email sent successfully!');
    console.log('📧 Check your inbox (including spam folder)');
  }).catch((error) => {
    console.log('❌ Test email failed:', error.message);
    console.log('\n🔧 Common issues:');
    console.log('1. Wrong email/password');
    console.log('2. App Password not enabled');
    console.log('3. Gmail security blocking');
    console.log('4. Network connectivity issues');
  });
}
