import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import AppShell from './components/AppShell';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import EmployeesPage from './pages/EmployeesPage';
import OfficesPage from './pages/OfficesPage';
import AttendancePage from './pages/AttendancePage';
import ReportsPage from './pages/ReportsPage';
import './styles.css';

function RoleRoute({ role, children }) {
  return <ProtectedRoute role={role}>{children}</ProtectedRoute>;
}

export default function App() {
  return <AuthProvider><BrowserRouter><Routes>
    <Route path="/login" element={<Login />} />
    <Route element={<ProtectedRoute />}>
      <Route element={<AppShell />}>
        <Route index element={<Dashboard />} />
        <Route path="employees" element={<RoleRoute role="admin"><EmployeesPage /></RoleRoute>} />
        <Route path="offices" element={<RoleRoute role="admin"><OfficesPage /></RoleRoute>} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="reports" element={<RoleRoute role="admin"><ReportsPage /></RoleRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Route>
  </Routes></BrowserRouter></AuthProvider>;
}
