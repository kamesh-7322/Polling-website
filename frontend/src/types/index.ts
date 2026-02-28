export interface IOption {
    id: string;
    text: string;
}

export interface IPoll {
    _id: string;
    question: string;
    options: IOption[];
    timeLimitSeconds: number;
    startedAt: string | null;
    endsAt: string | null;
    isActive: boolean;
    votes?: Record<string, number>;
}
