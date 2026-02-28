import { Request, Response } from 'express';
import { PollService } from '../services/poll.service';

const pollService = new PollService();

export class PollController {
    async getActivePoll(req: Request, res: Response) {
        try {
            const poll = await pollService.getActivePoll();
            if (!poll) {
                return res.status(200).json({ poll: null });
            }

            // Calculate remaining time
            const now = new Date();
            const endsAt = new Date(poll.endsAt!);
            const remainingSeconds = Math.max(0, Math.floor((endsAt.getTime() - now.getTime()) / 1000));

            // Get current votes summary as well
            const votes = await pollService.getVoteCounts(poll._id.toString());

            res.status(200).json({
                poll,
                remainingSeconds,
                votes,
                serverTime: now.toISOString(),
            });
        } catch (error) {
            console.error('Error fetching active poll:', error);
            res.status(500).json({ error: 'Server error' });
        }
    }

    async getHistory(req: Request, res: Response) {
        try {
            const history = await pollService.getAllPolls();
            res.status(200).json({ history });
        } catch (error) {
            console.error('Error fetching poll history:', error);
            res.status(500).json({ error: 'Server error' });
        }
    }
}
