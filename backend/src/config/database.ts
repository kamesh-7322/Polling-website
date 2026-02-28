import mongoose from 'mongoose';

export const connectDB = async (mongoUri: string) => {
    try {
        if (!mongoUri) {
            console.warn('MongoDB URI is not provided. Skipping database connection.');
            return;
        }
        await mongoose.connect(mongoUri);
        console.log('MongoDB connected successfully');
    } catch (error) {
        console.error('MongoDB connection error:', error);
        process.exit(1);
    }
};
