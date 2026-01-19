import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import Login from "./pages/Login";
import AdminCourses from "./admin/AdminCourses";
import AdminRooms from "./admin/AdminRooms";
import AdminInstructors from "./admin/AdminInstructors";
import AdminStudents from "./admin/AdminStudents";
import CoordinatorCourses from "./Coordinator/CoordinatorCourses";
import CoordinatorStudents from "./Coordinator/CoordinatorStudents";
import StudentCourses from "./student/StudentCourses";
import AdminExamTypes from "./admin/AdminExamTypes";
import AdminGenerateSchedule  from "./admin/AdminGenerateSchedule";
import AdminEnrollments from "./admin/AdminEnrollments";
import ViewPublishedSchedule from './admin/ViewPublishedSchedule';
import  InstructorCourses from "./proctor/InstructorCourses";
import AdminAssignProctors from "./admin/AdminAssignProctors";
import InstructorProctoring from "./proctor/InstructorProctering";
import "./App.css";
import WarningIcon from '@mui/icons-material/Warning';
import { Dashboard, School, People,  Schedule,  CalendarToday,  MeetingRoom, 
  //  AccessTime ,
  // DateRange,
  // Class,
  // Assessment,
  // Settings,
  // Logout,
  // MenuBook,
  // Book
} from '@mui/icons-material';

function ProtectedRoute({ children, allowedRoles }) {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  if (!token || !user.role) return <Navigate to="/login" />;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/login" />;
  }

  return children;
}

// Add this component to handle automatic redirection
function AutoRedirect() {
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  
  // If we're on the login page but user is logged in, redirect to appropriate dashboard
  if (location.pathname === '/login' && user.role) {
    return <Navigate to={getDefaultRoute(user.role)} replace />;
  }
  
  return null;
}

function App() {
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (user) setCurrentUser(JSON.parse(user));
  }, []);

  const logout = () => {
    localStorage.clear();
    setCurrentUser(null);
    window.location.href = "/login";
  };

  // Don't show sidebar on login page
  if (!currentUser) {
    return (
      <Router>
        <div className="app-container">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<Navigate to="/login" />} />
          </Routes>
        </div>
      </Router>
    );
  }

  return (
    <Router>
      <div className="app-with-sidebar">
        {/* Auto redirect component */}
        <AutoRedirect />
        
        {/* Side Navigation */}
        <nav className="side-nav">
          <div className="side-nav-header">
            <div className="user-welcome">
              Welcome, <strong>{currentUser.full_name}</strong>
            </div>
            <div className="user-info">
              ID: {currentUser.university_id}
            </div>
          </div>
          
          <ul className="side-nav-menu">
            {/* Admin Navigation */}
     
{currentUser.role === 1 && (
  <>
    <li className="side-nav-item">
      <Link to="/admin" className="side-nav-link">
        <Dashboard sx={{ mr: 1, fontSize: 20 }} />
        Admin Dashboard
      </Link>
    </li>
    <li className="side-nav-item">
      <Link to="/admin/courses" className="side-nav-link">
        <School sx={{ mr: 1, fontSize: 20 }} />
        Courses
      </Link>
    </li>
    <li className="side-nav-item">
      <Link to="/admin/rooms" className="side-nav-link">
        <MeetingRoom sx={{ mr: 1, fontSize: 20 }} />
        Rooms
      </Link>
    </li>
    <li className="side-nav-item">
      <Link to="/admin/instructors" className="side-nav-link">
        <People sx={{ mr: 1, fontSize: 20 }} />
        Instructors
      </Link>
    </li>
    <li className="side-nav-item">
      <Link to="/admin/students" className="side-nav-link">
        <School sx={{ mr: 1, fontSize: 20 }} />
        Students
      </Link>
    </li>
   <li className="side-nav-item">
    <Link to="/admin/enrollments-admin" className="side-nav-link">
        <School sx={{ mr: 1, fontSize: 20 }} />
        enrollments
      </Link>
    </li>
    <li className="side-nav-item">
      <Link to="/admin/exam-types" className="side-nav-link">
        <WarningIcon  sx={{ mr: 1, fontSize: 20 }} />
        Time Settings
      </Link>
    </li>
    <li className="side-nav-item">
      <Link to="/admin/generate-schedule" className="side-nav-link">
        <Schedule sx={{ mr: 1, fontSize: 20 }} />
        Generate Exam Schedule
      </Link>
    </li>
    <li className="side-nav-item">
      <Link to="/admin/schedule-view" className="side-nav-link">
        <CalendarToday sx={{ mr: 1, fontSize: 20 }} />
        View Schedules
      </Link>
    </li>
      <li className="side-nav-item">
      <Link to="/admin/Assign-proctors" className="side-nav-link">
        <People sx={{ mr: 1, fontSize: 20 }} />
       Proctors
      </Link>
    </li>
  </>
)}
              
            
            {/* Coordinator Navigation */}
            {currentUser.role === 2 && (
              <>
                <li className="side-nav-item">
                  <Link to="/coordinator" className="side-nav-link">Coordinator Dashboard</Link>
                </li>
                <li className="side-nav-item">
                  <Link to="/coordinator/courses" className="side-nav-link">Manage Courses</Link>
                </li>
                <li className="side-nav-item">
                  <Link to="/coordinator/students" className="side-nav-link">Manage Students</Link>
                </li>
              </>
            )}
            
          {/* Instructor Navigation */}
{currentUser.role === 3 && (
  <>
    <li className="side-nav-item">
      <Link to="/instructor" className="side-nav-link">Instructor Dashboard</Link>
    </li>
    <li className="side-nav-item">
      <Link to="/instructor/courses" className="side-nav-link">My Courses</Link> {/* Add this line */}
    </li>
        <li className="side-nav-item">
      <Link to="/proctering-assign" className="side-nav-link">proctering</Link> {/* Add this line */}
    </li>
  </>
)}
            
            {/* Student Navigation */}
            {currentUser.role === 4 && (
              <>
                <li className="side-nav-item">
                  <Link to="/student" className="side-nav-link">Student Dashboard</Link>
                </li>
                <li className="side-nav-item">
                  <Link to="/student/courses" className="side-nav-link">My Courses</Link>
                </li>
              </>
            )}
          </ul>
          
          <button onClick={logout} className="logout-btn-sidebar">
            Logout
          </button>
        </nav>

        {/* Main Content */}
        <main className="main-content">
          <Routes>
            {/* Redirect login route to dashboard if already logged in */}
            <Route path="/login" element={<Navigate to={getDefaultRoute(currentUser.role)} replace />} />
            
            {/* Admin Routes */}
            
            <Route path="/admin" element={<ProtectedRoute allowedRoles={[1]}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/courses" element={<ProtectedRoute allowedRoles={[1]}><AdminCourses /></ProtectedRoute>} />
            <Route path="/admin/rooms" element={<ProtectedRoute allowedRoles={[1]}><AdminRooms /></ProtectedRoute>} />
            <Route path="/admin/instructors" element={<ProtectedRoute allowedRoles={[1]}><AdminInstructors /></ProtectedRoute>} />
            <Route path="/admin/students" element={<ProtectedRoute allowedRoles={[1]}><AdminStudents /></ProtectedRoute>} />
            <Route path="/admin/enrollments-admin" element={<ProtectedRoute allowedRoles={[1]}><AdminEnrollments /></ProtectedRoute>} />
            <Route path="/admin/generate-schedule" element={<ProtectedRoute allowedRoles={[1]}> <AdminGenerateSchedule /> </ProtectedRoute> }/>
            <Route path="/admin/schedule-view" element={<ProtectedRoute allowedRoles={[1]}><ViewPublishedSchedule /></ProtectedRoute>} />
            <Route path="/admin/exam-types" element={<ProtectedRoute allowedRoles={[1]}><AdminExamTypes /></ProtectedRoute>} />
             <Route path="/admin/assign-proctors" element={<ProtectedRoute allowedRoles={[1]}><AdminAssignProctors /></ProtectedRoute>} />
             <Route path="/admin/enrollments-admin" element={ <ProtectedRoute allowedRoles={[1]}> <AdminEnrollments /> </ProtectedRoute>} />

            {/* Coordinator Routes */}
            <Route path="/coordinator" element={<ProtectedRoute allowedRoles={[2]}><CoordinatorDashboard /></ProtectedRoute>} />
            <Route path="/coordinator/courses" element={<ProtectedRoute allowedRoles={[2]}><CoordinatorCourses /></ProtectedRoute>} />
            <Route path="/coordinator/students" element={<ProtectedRoute allowedRoles={[2]}><CoordinatorStudents /></ProtectedRoute>} />

          {/* Instructor Routes */}
<Route path="/instructor" element={<ProtectedRoute allowedRoles={[3]}><InstructorDashboard /></ProtectedRoute>} />
<Route path="/proctering-assign" element={<ProtectedRoute allowedRoles={[3]}><InstructorProctoring /></ProtectedRoute>} />
<Route path="/instructor/courses" element={<ProtectedRoute allowedRoles={[3]}><InstructorCourses /></ProtectedRoute>} /> {/* Add this line */}

            {/* Student Routes */}
            <Route path="/student" element={<ProtectedRoute allowedRoles={[4]}><StudentDashboard /></ProtectedRoute>} />
            <Route path="/student/courses" element={<ProtectedRoute allowedRoles={[4]}><StudentCourses /></ProtectedRoute>} />

            {/* Default route */}
            <Route path="/" element={<Navigate to={getDefaultRoute(currentUser.role)} replace />} />
            <Route path="*" element={<Navigate to={getDefaultRoute(currentUser.role)} replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

// Helper function to get default route based on role
function getDefaultRoute(role) {
  switch(role) {
    case 1: return '/admin';
    case 2: return '/coordinator';
    case 3: return '/instructor';
    case 4: return '/student';
    default: return '/login';
  }
}

// Dashboard components
function AdminDashboard() {
  return (
    <div className="admin-panel">
      <h1>Super Admin Panel</h1>
      <p>Welcome to the Admin Dashboard</p>
    </div>
  );
}

function CoordinatorDashboard() {
  return (
    <div className="coordinator-panel">
      <h1>Department Coordinator Panel</h1>
      <p>Welcome to the Coordinator Dashboard</p>
    </div>
  );
}

function InstructorDashboard() {
  return (
    <div className="instructor-panel">
      <h1>Instructor Panel</h1>
      <p>Welcome to the Instructor Dashboard</p>
    </div>
  );
}

function StudentDashboard() {
  return (
    <div className="student-panel">
      <h1>Student Panel</h1>
      <p>Welcome to the Student Dashboard</p>
    </div>
  );
}

export default App; 