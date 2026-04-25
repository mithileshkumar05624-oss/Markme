import { BrowserRouter, Routes, Route } from 'react-router';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import NeonLogin from "./pages/login.tsx";
import Signup from "./pages/signup.tsx";
import ProfessorDashboard from "./pages/prof-dashboard.tsx";
import StudentDashboard from "./pages/student-dashboard.tsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<NeonLogin />} />
        <Route path="/login" element={<NeonLogin />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/prof-dashboard" element={<ProfessorDashboard />} />
        <Route path="/student-dashboard" element={<StudentDashboard />} />
      </Routes>
      <ToastContainer 
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
    </BrowserRouter>
  );
}

export default App;