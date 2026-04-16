import mongoose from 'mongoose';
import User from './Models/user.js';

const checkUsersAndRoles = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/fittrack');
        console.log('✅ Connected to MongoDB');

        // Check all users
        const allUsers = await User.find({});
        console.log(`📊 Total users in database: ${allUsers.length}`);
        
        if (allUsers.length === 0) {
            console.log('❌ No users found in database!');
            console.log('💡 You need to create users first. Run: node seedAdmin.js');
            return;
        }

        // Check users by role
        const trainers = await User.find({ role: 'trainer' });
        const members = await User.find({ role: 'member' });
        const admins = await User.find({ role: 'admin' });

        console.log(`👨‍💼 Trainers: ${trainers.length}`);
        console.log(`👥 Members: ${members.length}`);
        console.log(`👑 Admins: ${admins.length}`);

        if (trainers.length > 0) {
            console.log('\n📋 Available Trainers:');
            trainers.forEach((trainer, index) => {
                console.log(`${index + 1}. ${trainer.name || trainer.email} (ID: ${trainer._id})`);
            });
        }

        if (members.length > 0) {
            console.log('\n📋 Available Members:');
            members.forEach((member, index) => {
                console.log(`${index + 1}. ${member.name || member.email} (ID: ${member._id})`);
            });
        }

        // Check if any users have assigned trainers
        const membersWithTrainers = await User.find({ 
            role: 'member', 
            'assignedTrainer.trainer': { $exists: true } 
        });
        console.log(`\n🔗 Members with assigned trainers: ${membersWithTrainers.length}`);

    } catch (error) {
        console.error('❌ Error checking users:', error);
    } finally {
        await mongoose.disconnect();
    }
};

checkUsersAndRoles();
