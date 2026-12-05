import { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth';
import { Layout } from './components/Layout';
import { AttendanceMonitor } from './pages/AttendanceMonitor';
import { Dashboard } from './pages/Dashboard';
import { Employees } from './pages/Employees';
import { LiveAttendance } from './pages/LiveAttendance';
import { Help } from './pages/Help';
import { Login } from './pages/Login';
import { MyAttendance } from './pages/MyAttendance';

function RequireAuth({ children, hr }: { children: ReactNode; hr?: boolean }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="boot"><span className="spinner" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (hr && user.role !== 'HR_ADMIN') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/live-attendance" element={<LiveAttendance />} />
        <Route path="/my-attendance" element={<MyAttendance />} />
        <Route path="/help" element={<Help />} />
        <Route path="/employees" element={<RequireAuth hr><Employees /></RequireAuth>} />
        <Route path="/attendance" element={<RequireAuth hr><AttendanceMonitor /></RequireAuth>} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
