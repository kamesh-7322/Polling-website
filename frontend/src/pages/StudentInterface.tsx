import { useState, useEffect } from 'react';
import { useSocketContext } from '../context/SocketContext';
import { usePollTimer } from '../hooks/usePollTimer';
import type { IPoll } from '../types';
import { Clock, MessageSquare, Sparkles } from 'lucide-react';

const StudentInterface = () => {
    const { socket } = useSocketContext();
    const [studentName, setStudentName] = useState('');
    const [nameEntered, setNameEntered] = useState(false);

    const [activePoll, setActivePoll] = useState<IPoll | null>(null);
    const [hasVoted, setHasVoted] = useState(false);
    const [selectedOption, setSelectedOption] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const remainingSeconds = usePollTimer(activePoll?.endsAt || null);

    useEffect(() => {
        const name = sessionStorage.getItem('studentName');
        if (name) {
            setStudentName(name);
            setNameEntered(true);
            if (socket) {
                socket.emit('student:join', { studentName: name });
            }
        }

        const fetchActivePoll = async () => {
            try {
                const res = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'}/api/polls/active`);
                const data = await res.json();

                if (data.poll) {
                    setActivePoll({ ...data.poll, votes: data.votes });
                    const votedStore = sessionStorage.getItem(`voted_${data.poll._id}`);
                    if (votedStore) {
                        setHasVoted(true);
                        setSelectedOption(votedStore);
                    }
                }
            } catch (err) {
                console.error('Failed to fetch data', err);
            } finally {
                setLoading(false);
            }
        };

        fetchActivePoll();

        if (socket) {
            socket.on('server:poll_started', (data: { poll: IPoll }) => {
                setActivePoll({ ...data.poll, votes: {} });
                setHasVoted(false);
                setSelectedOption(null);
            });

            socket.on('server:poll_updated', (data: { pollId: string, votes: Record<string, number> }) => {
                setActivePoll(prev => prev?._id === data.pollId ? { ...prev, votes: data.votes } : prev);
            });

            socket.on('server:poll_ended', (data: { pollId: string, votes: Record<string, number> }) => {
                setActivePoll(prev => prev?._id === data.pollId ? { ...prev, votes: data.votes, isActive: false } : prev);

                setTimeout(() => {
                    setActivePoll(null);
                    setHasVoted(false);
                    setSelectedOption(null);
                }, 8000); // Wait 8 seconds before returning to waiting screen
            });

            socket.on('server:vote_success', () => {
                setHasVoted(true);
            });

            socket.on('server:vote_failed', (data: { message: string }) => {
                alert(data.message);
                setHasVoted(false);
                setSelectedOption(null);
            });
        }

        return () => {
            if (socket) {
                socket.off('server:poll_started');
                socket.off('server:poll_updated');
                socket.off('server:poll_ended');
                socket.off('server:vote_success');
                socket.off('server:vote_failed');
            }
        };
    }, [socket]);

    const handleNameSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (studentName.trim()) {
            sessionStorage.setItem('studentName', studentName.trim());
            setNameEntered(true);
            if (socket) {
                socket.emit('student:join', { studentName: studentName.trim() });
            }
        }
    };

    const submitVote = () => {
        if (!selectedOption || !activePoll || hasVoted) return;

        socket?.emit('student:vote', {
            pollId: activePoll._id,
            studentName,
            optionId: selectedOption
        });

        setHasVoted(true);
        sessionStorage.setItem(`voted_${activePoll._id}`, selectedOption);
    };

    const calculatePercentage = (count: number, total: number) => {
        if (total === 0) return 0;
        return Math.round((count / total) * 100);
    };

    const getTotalVotes = (votes?: Record<string, number>) => {
        if (!votes) return 0;
        return Object.values(votes).reduce((a, b) => a + b, 0);
    };

    // Screen 1: Name Entry
    if (!nameEntered) {
        return (
            <div className="card text-center" style={{ maxWidth: '600px', margin: '0 auto', boxShadow: 'none', border: 'none' }}>
                <div className="top-badge" style={{ marginBottom: '2rem' }}>
                    <Sparkles size={12} /> Intervue Poll
                </div>
                <h1 className="title" style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Let's Get Started</h1>
                <p className="subtitle" style={{ maxWidth: '400px', margin: '0 auto 2.5rem auto' }}>
                    If you're a student, you'll be able to <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>submit your answers</span>, participate in live polls, and see how your responses compare with your classmates
                </p>
                <form onSubmit={handleNameSubmit} style={{ maxWidth: '400px', margin: '0 auto' }}>
                    <div className="input-group">
                        <label className="input-label" style={{ fontWeight: 500 }}>Enter your Name</label>
                        <input
                            type="text"
                            className="input-field"
                            value={studentName}
                            onChange={(e) => setStudentName(e.target.value)}
                            required
                        />
                    </div>
                    <button type="submit" className="btn" style={{ marginTop: '1rem' }} disabled={!studentName.trim()}>
                        Continue
                    </button>
                </form>
            </div>
        );
    }

    if (loading) return <div className="loader-container"><div className="spinning-loader"></div></div>;

    // Screen 2 & 3: Waiting or Active Poll
    return (
        <div style={{ maxWidth: '700px', margin: '0 auto', paddingBottom: '4rem' }}>

            {!activePoll ? (
                // Waiting Screen
                <div className="text-center" style={{ padding: '4rem 2rem', marginTop: '10vh' }}>
                    <div className="top-badge" style={{ marginBottom: '3rem' }}>
                        <Sparkles size={12} /> Intervue Poll
                    </div>
                    <div className="loader-container" style={{ height: 'auto', marginBottom: '1.5rem' }}>
                        <div className="spinning-loader" style={{ borderColor: '#e5e7eb', borderBottomColor: 'var(--header-bg)', borderWidth: '5px', width: '60px', height: '60px' }}></div>
                    </div>
                    <h2 className="title" style={{ fontSize: '1.5rem' }}>Wait for the teacher to ask questions..</h2>
                </div>
            ) : (
                // Active Poll Screen
                <div style={{ animation: 'fadeIn 0.5s ease-out' }}>
                    <div className="flex-between mb-4">
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Question 1</h2>
                        {activePoll.isActive && (
                            <span className="timer-badge">
                                <Clock size={18} />
                                00:{remainingSeconds < 10 ? `0${remainingSeconds}` : remainingSeconds}
                            </span>
                        )}
                    </div>

                    <div className="poll-container">
                        <div className="poll-header">
                            {activePoll.question}
                        </div>
                        <div className="poll-body">
                            <div className="options-list">
                                {activePoll.options.map((option, index) => {
                                    const isSelected = selectedOption === option.id;
                                    const showResults = hasVoted || !activePoll.isActive;
                                    const votes = activePoll.votes?.[option.id] || 0;
                                    const total = getTotalVotes(activePoll.votes);
                                    const percentage = showResults ? calculatePercentage(votes, total) : 0;

                                    return (
                                        <div
                                            key={option.id}
                                            onClick={() => !hasVoted && activePoll.isActive && setSelectedOption(option.id)}
                                            style={{
                                                position: 'relative', overflow: 'hidden',
                                                border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                                            }}
                                            className={`option-item ${(!hasVoted && activePoll.isActive) ? '' : 'disabled'} ${isSelected ? 'selected' : ''}`}
                                        >
                                            <div className="option-inner-layer" style={{ paddingRight: showResults ? '1rem' : '1rem' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                    <div className="option-index">{index + 1}</div>
                                                    <span style={{ fontWeight: 500 }}>{option.text}</span>
                                                </div>
                                                {showResults && <span className="font-semibold" style={{ color: isSelected && percentage > 40 ? 'white' : 'var(--text-main)', zIndex: 10 }}>{percentage}%</span>}
                                            </div>

                                            {showResults && (
                                                <div
                                                    style={{
                                                        position: 'absolute', top: 0, left: 0, bottom: 0,
                                                        width: `${percentage}%`, background: 'var(--primary)',
                                                        transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)', zIndex: 1,
                                                        opacity: isSelected ? 1 : 0.6 // Fuller background for selected, lighter for unselected
                                                    }}
                                                />
                                            )}
                                            {/* Text color contrast handling is handled via inline styles if percentage gets high, but we can do a simpler fix by ensuring textual spans have correct z-index and color inversion. For now, the simplest is CSS rules above */}
                                            {showResults && percentage > 30 && (
                                                <style>{`
                                                    .option-item:nth-child(${index + 1}) span:first-of-type {
                                                        color: ${isSelected ? 'white' : 'white'}; /* Both turn white if background comes over them */
                                                    }
                                                    .option-item:nth-child(${index + 1}) .option-index {
                                                        background: white;
                                                        color: var(--primary);
                                                    }
                                                `}</style>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="mt-8 text-center">
                        {!hasVoted && activePoll.isActive ? (
                            <button
                                className="btn"
                                disabled={!selectedOption}
                                onClick={submitVote}
                                style={{ minWidth: '200px' }}
                            >
                                Submit
                            </button>
                        ) : hasVoted && activePoll.isActive ? (
                            <h2 className="title" style={{ fontSize: '1.25rem', color: 'var(--text-main)' }}>Wait for the teacher to ask a new question..</h2>
                        ) : !activePoll.isActive ? (
                            <h2 className="title" style={{ fontSize: '1.25rem', color: 'var(--text-main)' }}>Poll has ended. Final results shown above.</h2>
                        ) : null}
                    </div>
                </div>
            )}

            {/* Chat Bubble Icon at bottom right */}
            <div className="chat-bubble">
                <MessageSquare size={24} />
            </div>
        </div>
    );
};

export default StudentInterface;
