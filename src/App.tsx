import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Alert, Button, Container, Spinner } from 'react-bootstrap';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { loginPath } from './services/session';
import { SchoolProvider, useSchool } from './contexts/SchoolContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { LangProvider, useLang } from './contexts/LangContext';
import { mainRole } from './navigation/sidebarConfig';
import { UserRole } from './types';
import { PublicPage } from './components/PublicPage';
import { ChangePasswordForm } from './components/ChangePasswordForm';
import { Page } from './components/Page';
import { Login } from './pages/Login';
import { Setup } from './pages/Setup';
import { ForgotPassword } from './pages/ForgotPassword';
import { ResetPassword } from './pages/ResetPassword';
import { AdminDashboard } from './pages/AdminDashboard';
import { DeskDashboard } from './pages/DeskDashboard';
import { TeacherDashboard } from './pages/TeacherDashboard';
import { StudentDashboard } from './pages/StudentDashboard';
import { ParentDashboard } from './pages/ParentDashboard';
import { Profile } from './pages/Profile';
import { Settings } from './pages/Settings';
import { Schools } from './pages/Schools';
import { UserAccounts } from './pages/UserAccounts';
import { CustomFieldsManagement } from './pages/CustomFieldsManagement';
import { StudentList } from './pages/StudentList';
import { StudentForm } from './pages/StudentForm';
import { ImportPeople } from './pages/ImportPeople';
import { StudentDetail } from './pages/StudentDetail';
import { ClassList } from './pages/ClassList';
import { ClassForm } from './pages/ClassForm';
import { ClassDetail } from './pages/ClassDetail';
import { SubjectList } from './pages/SubjectList';
import { SubjectForm } from './pages/SubjectForm';
import { ExamList } from './pages/ExamList';
import { ExamForm } from './pages/ExamForm';
import { ExamMarks } from './pages/ExamMarks';
import { FeeCollection } from './pages/FeeCollection';
import { FeeDefaulters } from './pages/FeeDefaulters';
import { FeeSummary } from './pages/FeeSummary';
import { StudentAccount } from './pages/StudentAccount';
import { FeeList } from './pages/FeeList';
import { FeeForm } from './pages/FeeForm';
import { FeeReceipt } from './pages/FeeReceipt';
import { TimetableList } from './pages/TimetableList';
import { TimetableFormImproved as TimetableForm } from './pages/TimetableFormImproved';
import { TeacherList } from './pages/TeacherList';
import { TeacherForm } from './pages/TeacherForm';
import { TeacherDetail } from './pages/TeacherDetail';
import { Notifications } from './pages/Notifications';
import { CreateNotification } from './pages/CreateNotification';
import { AttendancePage } from './pages/Attendance';
import { ParentAssignments, StudentAssignments } from './pages/StudentAssignments';
import { StudentExams } from './pages/StudentExams';
import { ParentQuizzes, StudentQuizzes } from './pages/StudentQuizzes';
import { ParentStudyMaterials, StudentStudyMaterials } from './pages/StudentStudyMaterials';
import { StudentAttendance } from './pages/StudentAttendance';
import { StudentTimetable } from './pages/StudentTimetable';
import { StudentFees } from './pages/StudentFees';
import { ParentChildren } from './pages/ParentChildren';
import { ParentAttendance } from './pages/ParentAttendance';
import { ParentTimetable } from './pages/ParentTimetable';
import { ParentPerformance } from './pages/ParentPerformance';
import { ParentFees } from './pages/ParentFees';
import { TeacherMyClasses } from './pages/TeacherMyClasses';
import { TeacherAssignments } from './pages/TeacherAssignments';
import { TeacherStudyMaterials } from './pages/TeacherStudyMaterials';
import { TeacherQuizTest } from './pages/TeacherQuizTest';
import { TeacherAttendance } from './pages/TeacherAttendance';
import { TeacherGrading } from './pages/TeacherGrading';
import { TeacherTimetable } from './pages/TeacherTimetable';
import { TeacherStudents } from './pages/TeacherStudents';
import { TeacherApprovals } from './pages/TeacherApprovals';
import { ContactSupport } from './pages/ContactSupport';
import { AdminReports } from './pages/AdminReports';
import { AdminCalendar } from './pages/AdminCalendar';
import { AdminApprovals } from './pages/AdminApprovals';
import { StaffLeave } from './pages/StaffLeave';
import { Payroll } from './pages/Payroll';
import { PayslipPage } from './pages/PayslipPage';
import { TeacherSalary } from './pages/TeacherSalary';
import { Gallery } from './pages/Gallery';
import { ClassDiary, ParentDiary, StudentDiary } from './pages/ClassDiary';
import { Documents, ParentDocuments, StudentDocuments } from './pages/Documents';
import { Meetings, ParentMeetings } from './pages/Meetings';
import { ParentRequests, Requests, StudentRequests, TeacherGatePasses } from './pages/Requests';
import { Messages } from './pages/Messages';
import { ParentHealth, StudentHealth } from './pages/Health';
import { Holidays } from './pages/Holidays';
import { GalleryAlbumPage } from './pages/GalleryAlbumPage';
import { Hostels } from './pages/Hostels';
import { Transport } from './pages/Transport';
import { NewSchoolYear } from './pages/NewSchoolYear';
import { pageIsOn } from './utils/features';
import './App.css';

/** Asks for a sign-in, for a new password when the current one was made up by the school, and for the right role. */
const Protected: React.FC<{ roles?: UserRole[]; children: React.ReactElement }> = ({ roles, children }) => {
  const { isAuthenticated, isLoading, mustChangePassword, passwordChanged, hasRole, logout } = useAuth();
  const { t } = useLang();
  const { rules } = useSchool();
  const { pathname, search } = useLocation();

  if (isLoading) {
    return (
      <Container className="d-flex justify-content-center align-items-center min-vh-100">
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }
  if (!isAuthenticated) return <Navigate to={loginPath()} replace state={{ from: pathname + search }} />;
  if (mustChangePassword) {
    return (
      <PublicPage title={t('Choose your own password')} subtitle={t('Your password was set by the school. Replace it before you continue.')}>
        <ChangePasswordForm onChanged={passwordChanged} />
        <Button variant="link" className="mt-3 p-0" onClick={() => logout()}>{t('Sign out')}</Button>
      </PublicPage>
    );
  }
  if (!pageIsOn(rules, pathname)) {
    return (
      <Page title={t('Not in use')}>
        <Alert variant="info">{t('Your school has switched this part of the app off.')}</Alert>
      </Page>
    );
  }
  if (roles && !hasRole(...roles)) {
    // Links in older notices: the same login may have got the pages of a parent since, or lost them
    const twin = pathname.startsWith('/student/') && hasRole('PARENT') ? pathname.replace('/student/', '/parent/').replace(/exams$/, 'performance')
      : pathname.startsWith('/parent/') && hasRole('STUDENT') ? pathname.replace('/parent/', '/student/').replace(/performance$/, 'exams') : '';
    if (twin) return <Navigate to={twin} replace />;
    return (
      <Page title={t('No access')}>
        <Alert variant="warning">{t('Your account cannot open this page.')}</Alert>
      </Page>
    );
  }
  return children;
};

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  switch (mainRole(user?.roles)) {
    case 'ADMIN':
      return <AdminDashboard />;
    case 'TEACHER':
      return <TeacherDashboard />;
    case 'ACCOUNTANT':
    case 'RECEPTIONIST':
    case 'HR':
      return <DeskDashboard />;
    case 'STUDENT':
      return <StudentDashboard />;
    case 'PARENT':
      return <ParentDashboard />;
    default:
      return (
        <Page title="">
          <Alert variant="warning">{t('This account has no role. Ask the school office to correct it.')}</Alert>
        </Page>
      );
  }
};

const ADMIN: UserRole[] = ['ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN'];
const STAFF: UserRole[] = [...ADMIN, 'TEACHER'];
/** The principal reads what the office works with. */
const SCHOOL_VIEW: UserRole[] = [...ADMIN, 'PRINCIPAL'];
const TEACHER: UserRole[] = ['TEACHER'];
const STUDENT: UserRole[] = ['STUDENT'];
const PARENT: UserRole[] = ['PARENT'];

const pages: { path: string; page: React.ReactElement; roles?: UserRole[] }[] = [
  // Everyone
  { path: '/dashboard', page: <Dashboard /> },
  { path: '/profile', page: <Profile /> },
  { path: '/settings', page: <Settings /> },
  { path: '/contact-support', page: <ContactSupport /> },
  { path: '/notifications', page: <Notifications /> },
  { path: '/holidays', page: <Holidays /> },
  { path: '/gallery', page: <Gallery /> },
  { path: '/gallery/album/:id', page: <GalleryAlbumPage /> },

  // School office
  { path: '/students', page: <StudentList />, roles: [...SCHOOL_VIEW, 'RECEPTIONIST'] },
  { path: '/students/new', page: <StudentForm />, roles: [...ADMIN, 'RECEPTIONIST'] },
  { path: '/students/import', page: <ImportPeople key="students" kind="students" />, roles: ADMIN },
  { path: '/students/:id/edit', page: <StudentForm />, roles: [...ADMIN, 'RECEPTIONIST'] },
  { path: '/students/:id', page: <StudentDetail />, roles: [...STAFF, 'RECEPTIONIST'] },
  { path: '/teachers', page: <TeacherList />, roles: [...SCHOOL_VIEW, 'HR'] },
  { path: '/teachers/new', page: <TeacherForm />, roles: ADMIN },
  { path: '/teachers/import', page: <ImportPeople key="teachers" kind="teachers" />, roles: ADMIN },
  { path: '/teachers/:id/edit', page: <TeacherForm />, roles: ADMIN },
  { path: '/teachers/:id', page: <TeacherDetail />, roles: [...SCHOOL_VIEW, 'HR'] },
  { path: '/classes', page: <ClassList />, roles: SCHOOL_VIEW },
  { path: '/classes/new', page: <ClassForm />, roles: ADMIN },
  { path: '/classes/edit/:id', page: <ClassForm />, roles: ADMIN },
  { path: '/classes/:id', page: <ClassDetail />, roles: SCHOOL_VIEW },
  { path: '/school-year', page: <NewSchoolYear />, roles: ADMIN },
  { path: '/subjects', page: <SubjectList />, roles: ADMIN },
  { path: '/subjects/new', page: <SubjectForm />, roles: ADMIN },
  { path: '/subjects/:id/edit', page: <SubjectForm />, roles: ADMIN },
  { path: '/fees', page: <FeeList />, roles: [...SCHOOL_VIEW, 'ACCOUNTANT'] },
  { path: '/fees/collection', page: <FeeCollection />, roles: [...SCHOOL_VIEW, 'ACCOUNTANT'] },
  { path: '/fees/defaulters', page: <FeeDefaulters />, roles: [...SCHOOL_VIEW, 'ACCOUNTANT'] },
  { path: '/fees/student', page: <StudentAccount />, roles: [...SCHOOL_VIEW, 'ACCOUNTANT'] },
  { path: '/fees/student/:id', page: <StudentAccount />, roles: [...SCHOOL_VIEW, 'ACCOUNTANT'] },
  { path: '/fees/summary', page: <FeeSummary />, roles: [...SCHOOL_VIEW, 'ACCOUNTANT'] },
  { path: '/fees/new', page: <FeeForm />, roles: [...ADMIN, 'ACCOUNTANT'] },
  { path: '/fees/:id/edit', page: <FeeForm />, roles: ADMIN },
  { path: '/hostels', page: <Hostels />, roles: SCHOOL_VIEW },
  { path: '/transport', page: <Transport />, roles: SCHOOL_VIEW },
  { path: '/timetable', page: <TimetableList />, roles: SCHOOL_VIEW },
  { path: '/timetable/new', page: <TimetableForm />, roles: ADMIN },
  { path: '/timetable/:id/edit', page: <TimetableForm />, roles: ADMIN },
  { path: '/attendance', page: <AttendancePage />, roles: SCHOOL_VIEW },
  { path: '/admin/reports', page: <AdminReports />, roles: SCHOOL_VIEW },
  { path: '/admin/calendar', page: <AdminCalendar />, roles: ADMIN },
  { path: '/admin/approvals', page: <AdminApprovals />, roles: ADMIN },
  { path: '/staff/leave', page: <StaffLeave />, roles: [...SCHOOL_VIEW, 'HR'] },
  { path: '/payroll', page: <Payroll />, roles: [...ADMIN, 'HR'] },
  { path: '/payroll/:month/:teacherId', page: <PayslipPage />, roles: [...ADMIN, 'HR'] },
  { path: '/admin/users', page: <UserAccounts />, roles: ADMIN },
  { path: '/admin/custom-fields', page: <CustomFieldsManagement />, roles: ADMIN },
  { path: '/admin/schools', page: <Schools />, roles: ['SUPER_ADMIN'] },

  { path: '/requests', page: <Requests />, roles: ADMIN },

  // School office and teachers
  { path: '/diary', page: <ClassDiary />, roles: STAFF },
  { path: '/documents', page: <Documents />, roles: STAFF },
  { path: '/meetings', page: <Meetings />, roles: ADMIN },
  { path: '/exams', page: <ExamList />, roles: STAFF },
  { path: '/exams/new', page: <ExamForm />, roles: STAFF },
  { path: '/exams/:id/edit', page: <ExamForm />, roles: STAFF },
  { path: '/exams/:id/marks', page: <ExamMarks />, roles: STAFF },
  { path: '/notifications/create', page: <CreateNotification />, roles: STAFF },

  // The receipt is for the office and for the family that paid
  { path: '/fees/:id/receipt', page: <FeeReceipt />, roles: [...SCHOOL_VIEW, 'ACCOUNTANT', 'STUDENT', 'PARENT'] },

  { path: '/messages', page: <Messages />, roles: [...TEACHER, ...PARENT, ...STUDENT] },

  { path: '/teacher/my-classes', page: <TeacherMyClasses />, roles: TEACHER },
  { path: '/teacher/assignments', page: <TeacherAssignments />, roles: TEACHER },
  { path: '/teacher/study-materials', page: <TeacherStudyMaterials />, roles: TEACHER },
  { path: '/teacher/quiz-test', page: <TeacherQuizTest />, roles: TEACHER },
  { path: '/teacher/attendance', page: <TeacherAttendance />, roles: TEACHER },
  { path: '/teacher/grading', page: <TeacherGrading />, roles: TEACHER },
  { path: '/teacher/timetable', page: <TeacherTimetable />, roles: TEACHER },
  { path: '/teacher/students', page: <TeacherStudents />, roles: TEACHER },
  { path: '/teacher/meetings', page: <Meetings />, roles: TEACHER },
  { path: '/teacher/gate-passes', page: <TeacherGatePasses />, roles: TEACHER },
  { path: '/teacher/salary', page: <TeacherSalary />, roles: TEACHER },
  { path: '/teacher/approvals', page: <TeacherApprovals />, roles: TEACHER },

  { path: '/student/assignments', page: <StudentAssignments />, roles: STUDENT },
  { path: '/student/study-materials', page: <StudentStudyMaterials />, roles: STUDENT },
  { path: '/student/quizzes', page: <StudentQuizzes />, roles: STUDENT },
  { path: '/student/exams', page: <StudentExams />, roles: STUDENT },
  { path: '/student/attendance', page: <StudentAttendance />, roles: STUDENT },
  { path: '/student/timetable', page: <StudentTimetable />, roles: STUDENT },
  { path: '/student/diary', page: <StudentDiary />, roles: STUDENT },
  { path: '/student/documents', page: <StudentDocuments />, roles: STUDENT },
  { path: '/student/requests', page: <StudentRequests />, roles: STUDENT },
  { path: '/student/health', page: <StudentHealth />, roles: STUDENT },
  { path: '/student/fees', page: <StudentFees />, roles: STUDENT },

  { path: '/parent/dashboard', page: <ParentDashboard />, roles: PARENT },
  { path: '/parent/children', page: <ParentChildren />, roles: PARENT },
  { path: '/parent/attendance', page: <ParentAttendance />, roles: PARENT },
  { path: '/parent/assignments', page: <ParentAssignments />, roles: PARENT },
  { path: '/parent/study-materials', page: <ParentStudyMaterials />, roles: PARENT },
  { path: '/parent/quizzes', page: <ParentQuizzes />, roles: PARENT },
  { path: '/parent/performance', page: <ParentPerformance />, roles: PARENT },
  { path: '/parent/timetable', page: <ParentTimetable />, roles: PARENT },
  { path: '/parent/fees', page: <ParentFees />, roles: PARENT },
  { path: '/parent/diary', page: <ParentDiary />, roles: PARENT },
  { path: '/parent/documents', page: <ParentDocuments />, roles: PARENT },
  { path: '/parent/meetings', page: <ParentMeetings />, roles: PARENT },
  { path: '/parent/requests', page: <ParentRequests />, roles: PARENT },
  { path: '/parent/health', page: <ParentHealth />, roles: PARENT },
  { path: '/parent/leave', page: <ParentAttendance key="leave" tab="leave" />, roles: PARENT },
];

function App() {
  return (
    <LangProvider>
      <ThemeProvider>
        <AuthProvider>
          <SchoolProvider>
            <Router>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/s/:school" element={<Login />} />
                <Route path="/setup" element={<Setup />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                {pages.map(({ path, page, roles }) => (
                  // The key gives "new" and "edit" of the same form their own state
                  <Route key={path} path={path} element={<Protected key={path} roles={roles}>{page}</Protected>} />
                ))}
                {/* Addresses used in older notifications and bookmarks */}
                <Route path="/student/notifications" element={<Navigate to="/notifications" replace />} />
                <Route path="/parent/notifications" element={<Navigate to="/notifications" replace />} />
                <Route path="/principal/approvals" element={<Navigate to="/teacher/approvals" replace />} />
                <Route path="/admin/gallery" element={<Navigate to="/gallery" replace />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Router>
          </SchoolProvider>
        </AuthProvider>
      </ThemeProvider>
    </LangProvider>
  );
}

export default App;
