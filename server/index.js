import 'dotenv/config';
import { serve } from '@hono/node-server';
import { Server } from 'socket.io';
import app from './app.js';
import { attachGameHandlers } from './gameServer.js';

serve({ fetch: app.fetch, port: 3001 }, () =>
  console.log('API server running on http://localhost:3001'),
);

const io = new Server(3002, {
  cors: { origin: process.env.ALLOWED_ORIGIN || 'http://localhost:5173' },
});
attachGameHandlers(io);
console.log('Game server running on http://localhost:3002');
