import { Server, Socket } from 'socket.io';
import { PollService } from '../services/poll.service';

export const setupSockets = (io: Server) => {
    const pollService = new PollService();

    io.on('connection', (socket: Socket) => {
        console.log(`User connected: ${socket.id}`);

        // --- Student Events ---
        socket.on('student:join', (data: { studentName: string }) => {
            console.log(`Student joined: ${data.studentName}`);
            socket.join('students');
        });

        socket.on('student:vote', async (data: { pollId: string; studentName: string; optionId: string }) => {
            try {
                const success = await pollService.submitVote(data.pollId, data.studentName, data.optionId);
                if (success) {
                    // If vote successful, broadcast updated counts to teachers
                    const votes = await pollService.getVoteCounts(data.pollId);
                    io.to('teachers').emit('server:poll_updated', { pollId: data.pollId, votes });
                    // Optionally, acknowledge to the specific student
                    socket.emit('server:vote_success');
                } else {
                    socket.emit('server:vote_failed', { message: 'Vote rejected (expired or already voted)' });
                }
            } catch (error) {
                console.error('Socket error on vote:', error);
                socket.emit('server:vote_failed', { message: 'Server error' });
            }
        });

        // --- Teacher Events ---
        socket.on('teacher:join', () => {
            console.log(`Teacher joined: ${socket.id}`);
            socket.join('teachers');
        });

        socket.on('teacher:create_poll', async (data: { question: string; options: { id: string, text: string }[]; timeLimitSeconds: number }) => {
            try {
                const poll = await pollService.createPoll(data.question, data.options, data.timeLimitSeconds);
                // Broadcast to all clients (students and teachers)
                io.emit('server:poll_started', { poll, remainingSeconds: poll.timeLimitSeconds });

                // Auto-end poll after timeLimitSeconds
                setTimeout(async () => {
                    const endedPoll = await pollService.endActivePoll();
                    if (endedPoll && endedPoll._id.toString() === poll._id.toString()) {
                        const finalVotes = await pollService.getVoteCounts(poll._id.toString());
                        io.emit('server:poll_ended', { pollId: poll._id, votes: finalVotes });
                    }
                }, data.timeLimitSeconds * 1000);

            } catch (error) {
                console.error('Socket error creating poll:', error);
                socket.emit('server:error', { message: 'Failed to create poll' });
            }
        });

        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.id}`);
        });
    });
};
