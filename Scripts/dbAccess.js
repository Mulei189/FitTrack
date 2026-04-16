import mongoose from 'mongoose';
import { MONGO_URI } from '../Config/env.js';

// Connect to database
await mongoose.connect(MONGO_URI);

// Get database instance
const db = mongoose.connection.db;

console.log('Connected to database:', db.databaseName);
console.log('Collections:', await db.listCollections().toArray());

// Example: Query all users
const users = await db.collection('users').find({}).toArray();
console.log('Users count:', users.length);

// Example: Query payments
const payments = await db.collection('payments').find({}).toArray();
console.log('Payments count:', payments.length);

// Close connection
await mongoose.disconnect();
