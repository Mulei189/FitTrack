import mongoose from 'mongoose';
import { MONGO_URI } from './Config/env.js';

async function checkAndRemoveTTLIndex() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('✓ Connected to MongoDB');

    const db = mongoose.connection.db;
    const workoutCollection = db.collection('workouts');

    console.log('\n📋 Checking indexes on workouts collection...');
    const indexes = await workoutCollection.listIndexes().toArray();
    
    console.log('Current indexes:');
    indexes.forEach((index) => {
      console.log(`  - ${index.name}:`, index.key, index.expireAfterSeconds ? `(TTL: ${index.expireAfterSeconds}s)` : '');
    });

    // Look for TTL indexes
    let foundTTL = false;
    for (const indexInfo of indexes) {
      if (indexInfo.expireAfterSeconds !== undefined) {
        console.log(`\n⚠️  Found TTL index: ${indexInfo.name}`);
        console.log(`   Expires after: ${indexInfo.expireAfterSeconds} seconds`);
        console.log(`   This is why your workouts are disappearing!\n`);
        
        try {
          await workoutCollection.dropIndex(indexInfo.name);
          console.log(`✓ Dropped TTL index: ${indexInfo.name}`);
          foundTTL = true;
        } catch (err) {
          console.error(`✗ Failed to drop index: ${err.message}`);
        }
      }
    }

    if (!foundTTL) {
      console.log('\n✓ No TTL indexes found - workouts should stay indefinitely');
    } else {
      console.log('\n✓ TTL indexes removed. Workouts will now persist permanently!');
    }

    // Verify the indexes after removal
    console.log('\n📋 Indexes after cleanup:');
    const updatedIndexes = await workoutCollection.listIndexes().toArray();
    updatedIndexes.forEach((index) => {
      console.log(`  - ${index.name}:`, index.key, index.expireAfterSeconds ? `(TTL: ${index.expireAfterSeconds}s)` : '');
    });

    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkAndRemoveTTLIndex();
