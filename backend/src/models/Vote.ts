import mongoose, { Document, Schema } from 'mongoose';

export interface IVote extends Document {
    pollId: mongoose.Types.ObjectId;
    studentName: string;
    selectedOptionId: string;
}

const voteSchema = new Schema<IVote>({
    pollId: { type: Schema.Types.ObjectId, ref: 'Poll', required: true },
    studentName: { type: String, required: true },
    selectedOptionId: { type: String, required: true },
}, {
    timestamps: true,
});

// Ensure a student can only vote once per poll (race condition protection)
voteSchema.index({ pollId: 1, studentName: 1 }, { unique: true });

export const Vote = mongoose.model<IVote>('Vote', voteSchema);
