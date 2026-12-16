// DELETES ALL EduJourney DATA and creates a fresh, empty database (keeps your .env settings).
// Run with:  npm run db:reset
import 'dotenv/config';
import readline from 'readline';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from './connection.js';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question('This will DELETE ALL students, marks and records. Type YES to continue: ', async (answer) => {
  rl.close();
  if (answer.trim() !== 'YES') {
    console.log('Cancelled. Nothing was deleted.');
    process.exit(0);
  }
  await connectDB();
  const name = mongoose.connection.name;
  await mongoose.connection.dropDatabase();
  await disconnectDB();
  console.log(`✔ Database "${name}" deleted. Creating a fresh database…\n`);
  await import('./setup.js');
});
