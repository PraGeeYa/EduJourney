import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import { Spinner } from './components/ui';

import Home from './pages/Home';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import StudentForm from './pages/StudentForm';
import StudentProfile from './pages/StudentProfile';
import Exams from './pages/Exams';
import MarksEntry from './pages/MarksEntry';
import Attendance from './pages/Attendance';
import Scholarship from './pages/Scholarship';
import Progress from './pages/Progress';
import Parents from './pages/Parents';
import Reports from './pages/Reports';
import Years from './pages/Years';
import Promotion from './pages/Promotion';
import ArchivePage from './pages/Archive';
import SettingsPage from './pages/Settings';
import Backup from './pages/Backup';
import LessonPlans from './pages/LessonPlans';
import LessonPlanForm from './pages/LessonPlanForm';
import { LessonPlanView, LessonPlanBook } from './pages/LessonPlanView';

function Protected() {
  const { teacher, loading } = useAuth();
  if (loading) return <Spinner className="h-screen" />;
  if (!teacher) return <Navigate to="/home" replace />;
  return (
    <AppProvider>
      <Layout />
    </AppProvider>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/home" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Protected />}>
        <Route index element={<Dashboard />} />
        <Route path="students" element={<Students />} />
        <Route path="students/new" element={<StudentForm />} />
        <Route path="students/:id" element={<StudentProfile />} />
        <Route path="students/:id/edit" element={<StudentForm />} />
        <Route path="exams" element={<Exams />} />
        <Route path="exams/:id" element={<MarksEntry />} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="lesson-plans" element={<LessonPlans />} />
        <Route path="lesson-plans/new" element={<LessonPlanForm />} />
        <Route path="lesson-plans/book" element={<LessonPlanBook />} />
        <Route path="lesson-plans/:id" element={<LessonPlanView />} />
        <Route path="lesson-plans/:id/edit" element={<LessonPlanForm />} />
        <Route path="scholarship" element={<Scholarship />} />
        <Route path="progress" element={<Progress />} />
        <Route path="parents" element={<Parents />} />
        <Route path="reports" element={<Reports />} />
        <Route path="years" element={<Years />} />
        <Route path="promotion" element={<Promotion />} />
        <Route path="archive" element={<ArchivePage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="backup" element={<Backup />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
