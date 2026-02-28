import { useEffect, useState } from 'react';

// Custom hook to calculate remaining time using server time synchronization
export const usePollTimer = (endsAt: string | null, serverTimeStr?: string) => {
    const [remainingTime, setRemainingTime] = useState(0);

    useEffect(() => {
        if (!endsAt) {
            setRemainingTime(0);
            return;
        }

        const targetTime = new Date(endsAt).getTime();

        // To properly calculate the offset, we could compare local time with serverTimeStr
        // However, a simple active countdown is sufficient if we assume minimal clock drift, 
        // or if we rely on remainingSeconds immediately returned by the server on fetch.

        // For simplicity, let's calculate based on local time difference from target Time.
        // If the server clock is wildly different, we would use the difference between 
        // `new Date(serverTimeStr)` and `new Date()` as an offset.
        const localOffset = serverTimeStr
            ? new Date().getTime() - new Date(serverTimeStr).getTime()
            : 0;

        const intervalId = setInterval(() => {
            const now = new Date().getTime() - localOffset;
            const timeLeft = Math.max(0, Math.floor((targetTime - now) / 1000));

            setRemainingTime(timeLeft);

            if (timeLeft <= 0) {
                clearInterval(intervalId);
            }
        }, 1000);

        // Initial calculation to prevent 1s delay
        const initialNow = new Date().getTime() - localOffset;
        const initialTimeLeft = Math.max(0, Math.floor((targetTime - initialNow) / 1000));
        setRemainingTime(initialTimeLeft);

        return () => clearInterval(intervalId);
    }, [endsAt, serverTimeStr]);

    return remainingTime;
};
