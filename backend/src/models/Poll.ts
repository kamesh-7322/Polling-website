import mongoose, { Document, Schema } from 'mongoose';

export interface IOption {
    id: string; // e.g., 'A', 'B', '1', '2'
    text: string;
}

export interface IPoll extends Document {
    question: string;
    options: IOption[];
    timeLimitSeconds: number; // max 60s
    startedAt: Date | null;
    endsAt: Date | null;
    isActive: boolean;
}

const optionSchema = new Schema<IOption>({
    id: { type: String, required: true },
    text: { type: String, required: true },
});

const pollSchema = new Schema<IPoll>({
    question: { type: String, required: true },
    options: { type: [optionSchema], required: true },
    timeLimitSeconds: { type: Number, required: true, max: 60, min: 1 },
    startedAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    isActive: { type: Boolean, default: false },
}, {
    timestamps: true,
});

export const Poll = mongoose.model<IPoll>('Poll', pollSchema);
