import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

const Welcome = () => {
    const navigate = useNavigate();
    const [selectedRole, setSelectedRole] = useState<'student' | 'teacher' | null>(null);

    const handleContinue = () => {
        if (selectedRole === 'student') {
            navigate('/student'); // Now we pass to student, which might need a name entry screen
        } else if (selectedRole === 'teacher') {
            navigate('/teacher');
        }
    };

    return (
        <div className="card text-center" style={{ maxWidth: '700px', margin: '0 auto' }}>
            <div className="top-badge">
                <Sparkles size={12} /> Intervue Poll
            </div>

            <h1 className="title">
                Welcome to the <span style={{ fontWeight: 800 }}>Live Polling System</span>
            </h1>
            <p className="subtitle">
                Please select the role that best describes you to begin using the live polling system
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '3rem' }}>
                <div
                    className={`role-card ${selectedRole === 'student' ? 'selected' : ''}`}
                    onClick={() => setSelectedRole('student')}
                >
                    <h2 className="text-lg font-semibold mb-2">I'm a Student</h2>
                    <p className="text-muted text-sm" style={{ lineHeight: 1.4 }}>
                        Submit answers and see how your responses compare with your classmates.
                    </p>
                </div>

                <div
                    className={`role-card ${selectedRole === 'teacher' ? 'selected' : ''}`}
                    onClick={() => setSelectedRole('teacher')}
                >
                    <h2 className="text-lg font-semibold mb-2">I'm a Teacher</h2>
                    <p className="text-muted text-sm" style={{ lineHeight: 1.4 }}>
                        Submit answers and view live poll results in real-time.
                    </p>
                </div>
            </div>

            <button
                className="btn"
                disabled={!selectedRole}
                onClick={handleContinue}
            >
                Continue
            </button>
        </div>
    );
};

export default Welcome;
