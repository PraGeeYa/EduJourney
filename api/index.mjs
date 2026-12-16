// Vercel serverless entry: runs the Express API from backend/src/server.js
import app from '../backend/src/server.js';
import { connectDB } from '../backend/src/db/connection.js';

let ready;

export default async function handler(req, res) {
  try {
    ready ??= connectDB();
    await ready;
  } catch (err) {
    ready = undefined;
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ message: 'Database connection failed: ' + err.message }));
    return;
  }
  return app(req, res);
}
