import { Poll, IPoll } from '../models/Poll';
import { Vote, IVote } from '../models/Vote';
import mongoose from 'mongoose';

export class PollService {
    async getActivePoll(): Promise<IPoll | null> {
        const poll = await Poll.findOne({ isActive: true });
        if (!poll) return null;

        const now = new Date();
        const endsAt = poll.endsAt ? new Date(poll.endsAt) : null;

        // Auto-close poll if time expired
        if (endsAt && now > endsAt) {
            await Poll.findByIdAndUpdate(poll._id, { isActive: false });
            return null; // Return null because it's no longer active
        }

        return poll;
    }

    async getAllPolls(): Promise<any[]> {
        const polls = await Poll.find().sort({ createdAt: -1 }).lean();
        // For each poll, get the vote counts
        const history = await Promise.all(polls.map(async (poll) => {
            const votes = await this.getVoteCounts(poll._id.toString());
            return { ...poll, votes };
        }));
        return history;
    }

    async createPoll(question: string, options: { id: string, text: string }[], timeLimitSeconds: number) {
        // End any currently active poll
        await Poll.updateMany({ isActive: true }, { isActive: false });

        const now = new Date();
        const endsAt = new Date(now.getTime() + timeLimitSeconds * 1000);

        const poll = new Poll({
            question,
            options,
            timeLimitSeconds,
            startedAt: now,
            endsAt,
            isActive: true,
        });

        await poll.save();
        return poll;
    }

    async endActivePoll() {
        const poll = await Poll.findOne({ isActive: true });
        if (poll) {
            poll.isActive = false;
            await poll.save();
            return poll;
        }
        return null;
    }

    async getVoteCounts(pollId: string) {
        const votes = await Vote.aggregate([
            { $match: { pollId: new mongoose.Types.ObjectId(pollId) } },
            { $group: { _id: '$selectedOptionId', count: { $sum: 1 } } }
        ]);

        // Format to a record: { [optionId]: count }
        const result: Record<string, number> = {};
        votes.forEach(v => {
            result[v._id] = v.count;
        });
        return result;
    }

    async submitVote(pollId: string, studentName: string, selectedOptionId: string): Promise<boolean> {
        try {
            const poll = await Poll.findById(pollId);
            if (!poll || !poll.isActive) return false;

            const now = new Date();
            if (poll.endsAt && now > poll.endsAt) {
                poll.isActive = false;
                await poll.save();
                return false; // Time expired
            }

            const vote = new Vote({
                pollId: new mongoose.Types.ObjectId(pollId),
                studentName,
                selectedOptionId,
            });

            await vote.save();
            return true;
        } catch (error: any) {
            // 11000 is MongoDB duplicate key error (our unique compound index)
            if (error && error.code === 11000) {
                console.log(`Student ${studentName} already voted in poll ${pollId}`);
                return false;
            }
            throw error;
        }
    }
}
