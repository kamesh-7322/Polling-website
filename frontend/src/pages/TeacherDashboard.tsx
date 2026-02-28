import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocketContext } from '../context/SocketContext';
import { usePollTimer } from '../hooks/usePollTimer';
import type { IPoll } from '../types';
import { Plus, Trash2, LayoutDashboard, Clock, History, MessageSquare } from 'lucide-react';

const TeacherDashboard = () => {
    const navigate = useNavigate();
    const { socket, isConnected } = useSocketContext();

    const [activePoll, setActivePoll] = useState<IPoll | null>(null);
    const [history, setHistory] = useState<IPoll[]>([]);
    const [loading, setLoading] = useState(true);

    const [question, setQuestion] = useState('');
    const [options, setOptions] = useState([{ id: '1', text: '' }, { id: '2', text: '' }]);
    const [timeLimit, setTimeLimit] = useState(30);

    const remainingSeconds = usePollTimer(activePoll?.endsAt || null);

    useEffect(() => {
        if (socket) {
            socket.emit('teacher:join');
        }

        const fetchData = async () => {
            try {
                const [activeRes, historyRes] = await Promise.all([
                    fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'}/api/polls/active`),
                    fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'}/api/polls/history`)
                ]);

                const activeData = await activeRes.json();
                const historyData = await historyRes.json();

                if (activeData.poll) {
                    setActivePoll({ ...activeData.poll, votes: activeData.votes });
                }
                setHistory(historyData.history || []);
            } catch (err) {
                console.error('Failed to fetch data', err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();

        if (socket) {
            socket.on('server:poll_updated', (data: { pollId: string, votes: Record<string, number> }) => {
                setActivePoll(prev => prev?._id === data.pollId ? { ...prev, votes: data.votes } : prev);
            });

            socket.on('server:poll_ended', () => {
                setActivePoll(null);
                fetchData();
            });
        }

        return () => {
            if (socket) {
                socket.off('server:poll_updated');
                socket.off('server:poll_ended');
            }
        };
    }, [socket]);

    const handleCreatePoll = (e: React.FormEvent) => {
        e.preventDefault();
        if (!socket || !isConnected) return alert('Socket not connected');

        const validOptions = options.filter(o => o.text.trim() !== '');
        if (validOptions.length < 2) return alert('Please provide at least 2 options');

        socket.emit('teacher:create_poll', {
            question,
            options: validOptions,
            timeLimitSeconds: timeLimit
        });

        socket.once('server:poll_started', (data: { poll: IPoll }) => {
            setActivePoll({ ...data.poll, votes: {} });
            setQuestion('');
            setOptions([{ id: '1', text: '' }, { id: '2', text: '' }]);
        });
    };

    const addOption = () => {
        if (options.length >= 5) return;
        setOptions([...options, { id: Date.now().toString(), text: '' }]);
    };

    const removeOption = (index: number) => {
        if (options.length <= 2) return;
        setOptions(options.filter((_, i) => i !== index));
    };

    const updateOption = (index: number, text: string) => {
        const newOptions = [...options];
        newOptions[index].text = text;
        setOptions(newOptions);
    };

    const calculatePercentage = (count: number, total: number) => {
        if (total === 0) return 0;
        return Math.round((count / total) * 100);
    };

    const getTotalVotes = (votes?: Record<string, number>) => {
        if (!votes) return 0;
        return Object.values(votes).reduce((a, b) => a + b, 0);
    };

    if (loading) return <div className="loader-container"><div className="spinning-loader"></div></div>;

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '4rem' }}>
            <div className="flex-between mb-6 border-b pb-4" style={{ borderBottom: '1px solid var(--border)' }}>
                <h1 className="title" style={{ marginBottom: 0, textAlign: 'left', fontSize: '1.5rem' }}>
                    <LayoutDashboard size={24} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '0.5rem' }} />
                    Teacher Dashboard
                </h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span className={`badge ${isConnected ? 'badge-active' : 'badge-ended'}`}>
                        {isConnected ? '🟢 Live' : '🔴 Disconnected'}
                    </span>
                    <button className="btn btn-secondary" style={{ width: 'auto', padding: '0.5rem 1rem', borderRadius: '24px' }} onClick={() => navigate('/')}>Exit</button>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>

                {/* Active Poll or Create Poll */}
                <div>
                    {activePoll ? (
                        <div style={{ animation: 'fadeIn 0.5s ease-out' }}>
                            <div className="flex-between mb-4">
                                <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Active Poll</h2>
                                <span className="timer-badge">
                                    <Clock size={18} />
                                    00:{remainingSeconds < 10 ? `0${remainingSeconds}` : remainingSeconds}
                                </span>
                            </div>

                            <div className="poll-container">
                                <div className="poll-header">
                                    {activePoll.question}
                                </div>
                                <div className="poll-body">
                                    <div className="options-list">
                                        {activePoll.options.map((option, index) => {
                                            const votes = activePoll.votes?.[option.id] || 0;
                                            const total = getTotalVotes(activePoll.votes);
                                            const percentage = calculatePercentage(votes, total);

                                            return (
                                                <div
                                                    key={option.id}
                                                    className="option-item disabled"
                                                    style={{ position: 'relative', overflow: 'hidden' }}
                                                >
                                                    <div className="flex-between w-full" style={{ position: 'relative', zIndex: 1, paddingRight: '0.5rem' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                            <div className="option-index">{index + 1}</div>
                                                            <span style={{ fontWeight: 500 }}>{option.text}</span>
                                                        </div>
                                                        <span className="font-semibold">{percentage}% ({votes})</span>
                                                    </div>

                                                    <div
                                                        style={{
                                                            position: 'absolute', top: 0, left: 0, bottom: 0,
                                                            width: `${percentage}%`, background: 'var(--primary)',
                                                            opacity: 0.2, transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)', zIndex: 0
                                                        }}
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <p className="text-muted text-center text-sm mt-4">Waiting for student responses...</p>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div>
                            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1.5rem' }}>Create New Poll</h2>
                            <div className="poll-container" style={{ marginTop: 0 }}>
                                <div className="poll-body">
                                    <form onSubmit={handleCreatePoll}>
                                        <div className="input-group">
                                            <label className="input-label">Question</label>
                                            <input type="text" className="input-field" value={question} onChange={e => setQuestion(e.target.value)} required placeholder="e.g. Which planet is known as the Red Planet?" />
                                        </div>

                                        <div className="input-group">
                                            <label className="input-label flex-between">
                                                Options
                                                {options.length < 5 && (
                                                    <button type="button" onClick={addOption} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600 }}>
                                                        <Plus size={16} /> Add Option
                                                    </button>
                                                )}
                                            </label>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                                {options.map((opt, i) => (
                                                    <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                                        <div className="option-index" style={{ flexShrink: 0 }}>{i + 1}</div>
                                                        <input value={opt.text} onChange={e => updateOption(i, e.target.value)} className="input-field" placeholder={`Option ${i + 1}`} required />
                                                        {options.length > 2 && (
                                                            <button type="button" onClick={() => removeOption(i)} className="btn btn-secondary" style={{ width: 'auto', padding: '0.75rem', borderRadius: '8px' }}>
                                                                <Trash2 size={18} className="text-danger" />
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="input-group">
                                            <label className="input-label">Time Limit (seconds)</label>
                                            <input type="number" min="10" max="60" className="input-field" value={timeLimit} onChange={e => setTimeLimit(parseInt(e.target.value))} required />
                                        </div>

                                        <button type="submit" className="btn w-full mt-2">Start Poll</button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* History */}
                <div>
                    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <History size={20} className="text-primary" /> Past Polls
                        </h2>
                        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', paddingRight: '0.5rem' }}>
                            {history.length === 0 ? (
                                <div className="poll-container text-center" style={{ marginTop: 0 }}>
                                    <div className="poll-body">
                                        <p className="text-muted">No previous polls.</p>
                                    </div>
                                </div>
                            ) : (
                                history.map(poll => (
                                    <div key={poll._id} className="poll-container" style={{ marginTop: 0, marginBottom: '1rem' }}>
                                        <div className="poll-header" style={{ padding: '0.75rem 1rem', fontSize: '0.9rem' }}>
                                            {poll.question}
                                        </div>
                                        <div className="poll-body" style={{ padding: '1rem' }}>
                                            <div className="options-list" style={{ gap: '0.5rem', marginBottom: 0 }}>
                                                {poll.options.map((opt, i) => {
                                                    const votes = poll.votes?.[opt.id] || 0;
                                                    const total = getTotalVotes(poll.votes);
                                                    const percentage = calculatePercentage(votes, total);

                                                    return (
                                                        <div key={opt.id} style={{ position: 'relative', overflow: 'hidden', padding: '0.5rem', background: 'white', borderRadius: '4px', border: '1px solid var(--border)' }}>
                                                            <div className="flex-between text-sm w-full" style={{ position: 'relative', zIndex: 1, paddingRight: '0.5rem' }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                                    <div className="option-index" style={{ width: '18px', height: '18px', fontSize: '0.6rem' }}>{i + 1}</div>
                                                                    <span>{opt.text}</span>
                                                                </div>
                                                                <span className="font-semibold">{percentage}% ({votes})</span>
                                                            </div>
                                                            <div
                                                                style={{
                                                                    position: 'absolute', top: 0, left: 0, bottom: 0,
                                                                    width: `${percentage}%`, background: 'var(--primary)',
                                                                    opacity: 0.1, zIndex: 0
                                                                }}
                                                            />
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

            </div>

            <div className="chat-bubble">
                <MessageSquare size={24} />
            </div>
        </div>
    );
};

export default TeacherDashboard;
