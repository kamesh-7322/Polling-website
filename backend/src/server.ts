import http from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import app from './app';
import { connectDB } from './config/database';
import { setupSockets } from './socket';

dotenv.config();

const port = process.env.PORT || 5000;
const mongoUri = process.env.MONGO_URI || '';

// Connect to Database
connectDB(mongoUri);

// Create HTTP server from Express app
const server = http.createServer(app);

// Setup Socket.io
const io = new Server(server, {
    cors: {
        origin: '*', // For development, allow all origins
        methods: ['GET', 'POST'],
    },
});

setupSockets(io);

// Start Server
server.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
