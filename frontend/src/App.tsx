import { Routes, Route, Navigate } from 'react-router-dom';
import Welcome from './pages/Welcome';
import TeacherDashboard from './pages/TeacherDashboard.tsx';
import StudentInterface from './pages/StudentInterface.tsx';

function App() {
  return (
    <main className="app-container">
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/teacher" element={<TeacherDashboard />} />
        <Route path="/student" element={<StudentInterface />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  );
}

export default App;
