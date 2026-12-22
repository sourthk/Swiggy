// Vercel serverless entry. Every /api/* request is sent here (see vercel.json).
// It runs the same Express routes as the local server, on saved Swiggy data only.
import app from '../server/index.js';

export default app;
