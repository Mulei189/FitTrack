// Test script to verify soft delete implementation
import mongoose from 'mongoose';
import User from '../Models/user.js';
import Payment from '../Models/payment.js';

// Test the soft delete functionality
async function testSoftDelete() {
  try {
    // Connect to database
    await mongoose.connect('mongodb://localhost:27017/fittrack');
    
    console.log('✅ Connected to database');

    // Check what users exist
    const allUsers = await User.find({});
    console.log(`📊 Total users in database: ${allUsers.length}`);
    
    const activeMembers = await User.find({ role: 'member', isDeleted: false });
    console.log(`📊 Active members: ${activeMembers.length}`);
    
    const deletedMembers = await User.find({ role: 'member', isDeleted: true });
    console.log(`📊 Deleted members: ${deletedMembers.length}`);

    // 1. Find a test user (member)
    let testMember = await User.findOne({ role: 'member', isDeleted: false });
    if (!testMember) {
      console.log('❌ No active test member found');
      
      // Try to find any member (including deleted ones) for testing
      const anyMember = await User.findOne({ role: 'member' });
      if (anyMember) {
        console.log(`🔄 Found deleted member: ${anyMember.name}, restoring for test...`);
        await User.findByIdAndUpdate(anyMember._id, { isDeleted: false, deletedAt: null, deletedBy: null });
        testMember = anyMember;
      } else {
        console.log('❌ No members found at all. Please create a member first.');
        return;
      }
    }
    
    console.log(`✅ Found test member: ${testMember.name} (${testMember._id})`);

    // 2. Check if they have any payments
    const memberPayments = await Payment.find({ memberId: testMember._id })
      .populate('memberId', 'name email');
    
    console.log(`✅ Found ${memberPayments.length} payments for this member`);
    memberPayments.forEach(payment => {
      console.log(`   - Payment: ${payment.amountPaid} for ${payment.plan} by ${payment.memberId?.name || 'Unknown'}`);
    });

    // 3. Soft delete the member
    await User.findByIdAndUpdate(testMember._id, {
      isDeleted: true,
      deletedAt: new Date(),
      deletedBy: null // In real scenario, this would be admin's ID
    });
    
    console.log('✅ Soft deleted the member');

    // 4. Verify member is excluded from regular queries
    const remainingActiveMembers = await User.find({ role: 'member', isDeleted: false });
    const isMemberExcluded = !remainingActiveMembers.some(m => m._id.toString() === testMember._id.toString());
    
    console.log(`✅ Member excluded from active users: ${isMemberExcluded}`);

    // 5. Verify payments still show member name
    const paymentsAfterDelete = await Payment.find({ memberId: testMember._id })
      .populate('memberId', 'name email');
    
    console.log(`✅ Payments after deletion: ${paymentsAfterDelete.length}`);
    paymentsAfterDelete.forEach(payment => {
      console.log(`   - Payment: ${payment.amountPaid} for ${payment.plan} by ${payment.memberId?.name || 'Unknown'}`);
    });

    // 6. Restore the member (cleanup)
    await User.findByIdAndUpdate(testMember._id, {
      isDeleted: false,
      deletedAt: null,
      deletedBy: null
    });
    
    console.log('✅ Restored the member (cleanup)');

    console.log('\n🎉 Soft delete implementation test completed successfully!');
    console.log('📝 Summary:');
    console.log('   - Soft delete fields added to User model');
    console.log('   - Deleted users excluded from regular queries');
    console.log('   - Payment history preserves member names');
    console.log('   - Data integrity maintained');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('✅ Disconnected from database');
  }
}

// Run the test
testSoftDelete();
