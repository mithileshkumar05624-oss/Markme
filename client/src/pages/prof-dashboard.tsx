import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, Bell, PlayCircle, 
  History, Users, UserCheck, Activity, Filter, 
  Download, CheckCircle2, XCircle, Menu, X,Settings2,ChevronDown, FileText, FileSpreadsheet,
  StopCircle, Sun, Moon, Save, Clock
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { toast } from 'react-toastify';

// shadcn/ui components
import { Badge } from "@/components/ui/badge";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// --- Animation Variants ---
const containerFadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { staggerChildren: 0.1, duration: 0.5 } 
  }
};

const itemScale = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1 }
};

const API_BASE = import.meta.env.VITE_API_URL || "";

const ProfessorDashboard: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"Dashboard" | "Reports">("Dashboard");
  const [reports, setReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  
  // Theme state
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || 
        (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  const isLowAttendance = (studentId: string) => {
    const stat = overallStats.find(s => s.studentId === studentId);
    return stat && stat.percentage < 60;
  };

  // Apply theme on mount and change
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);
  
  // Real API data states
  const [sections, setSections] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [allSessions, setAllSessions] = useState<any[]>([]);
  const [activeSession, setActiveSession] = useState<any | null>(null);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [overallStats, setOverallStats] = useState<any[]>([]);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  // Selection states for initialization
  const [selectedSection, setSelectedSection] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [isInitializing, setIsInitializing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc" | null>(null);
  const [filterDate, setFilterDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PRESENT" | "ABSENT">("ALL");

  const recentSessions = useMemo(() => {
    const valid = allSessions.filter((s: any) => 
      s.isActive || new Date(s.startTime).toISOString().split('T')[0] === filterDate
    );
    // Sort so Active sessions are always at the top
    return valid.sort((a, b) => {
      if (a.isActive && !b.isActive) return -1;
      if (!a.isActive && b.isActive) return 1;
      return new Date(b.startTime).getTime() - new Date(a.startTime).getTime();
    });
  }, [allSessions, filterDate]);

  const dailySummary = useMemo(() => {
    const sessionsToday = allSessions.filter(s => 
      new Date(s.startTime).toISOString().split('T')[0] === filterDate
    );
    return {
      total: sessionsToday.length,
      active: sessionsToday.filter(s => s.isActive).length,
      completed: sessionsToday.filter(s => !s.isActive).length,
    };
  }, [allSessions, filterDate]);

  // User info (mock or from auth context)
  const [profName, setProfName] = useState("Professor");

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      fetchInitialData();
    }
  }, []);

  // Polling for live attendance updates
  useEffect(() => {
    let interval: any;
    if (activeSession) {
      // Immediate fetch then every 5s
      fetchAttendance(activeSession._id);
      interval = setInterval(() => {
        fetchAttendance(activeSession._id);
      }, 50000);
    }
    return () => clearInterval(interval);
  }, [activeSession?._id]);

  // Session Timer Logic
  useEffect(() => {
    let timerId: any;
    if (activeSession && timeLeft !== null) {
      if (timeLeft > 0) {
        timerId = setInterval(() => {
          setTimeLeft(prev => (prev !== null && prev > 0 ? prev - 1 : 0));
        }, 1000);
      } else {
        // Timer reached zero
        toast.info("Session time limit reached. Auto-terminating...");
        endSession();
      }
    } else if (!activeSession) {
      setTimeLeft(null);
    }
    return () => clearInterval(timerId);
  }, [activeSession, timeLeft]);

  // Sync timeLeft when activeSession is loaded/changed
  useEffect(() => {
    if (activeSession) {
      const start = new Date(activeSession.startTime).getTime();
      const now = Date.now();
      const elapsed = Math.floor((now - start) / 1000);
      const remaining = Math.max(300 - elapsed, 0); // 5 minutes = 300 seconds
      setTimeLeft(remaining);
    }
  }, [activeSession]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const fetchInitialData = async () => {
    const token = localStorage.getItem("accessToken");
    if (!token) return; // Wait for token

    try {
      const [secRes, subRes, sesRes, meRes] = await Promise.all([
        fetch(`${API_BASE}/api/sections`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/subjects`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/sessions/my-sessions`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/users/me`, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      // Check if response is OK before parsing JSON
      if (subRes.ok) {
        const subData = await subRes.json();
        if (subData.data) setSubjects(subData.data);
      } else {
        console.error("Subject fetch failed with status:", subRes.status);
        toast.error("Subject list could not be loaded.");
      }

      const [secData, sesData, meData] = await Promise.all([
        secRes.json(), sesRes.json(), meRes.json()
      ]);

      if (secData.data) setSections(secData.data);
      if (sesData.data) {
        setAllSessions(sesData.data);
        
        // If there's an active session, find it to display in the main table
        // Prefer the currently selected one if it's still active, otherwise the first active one
        const currentActiveId = activeSession?._id;
        const active = currentActiveId 
          ? sesData.data.find((s: any) => s._id === currentActiveId && s.isActive)
          || sesData.data.find((s: any) => s.isActive)
          : sesData.data.find((s: any) => s.isActive);

        if (active) {
          setActiveSession(active);
          fetchAttendance(active._id);
        } else {
          setActiveSession(null);
          setAttendance([]);
        }
      }
      if (meData.data) setProfName(meData.data.name);
    } catch (err) {
      console.error("Failed to fetch initial data", err);
      toast.error("Connection error. Please check your internet.");
    }
  };

  const fetchAttendance = async (sessionId: string) => {
    setLoadingAttendance(true);
    const token = localStorage.getItem("accessToken");
    try {
      // 1. Fetch current attendance records from DB
      const attRes = await fetch(`${API_BASE}/api/attendance/session/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const attData = await attRes.json();
      
      // 2. Fetch all students in the section to show everyone (even if not marked)
      const session = activeSession || recentSessions.find(s => s._id === sessionId);
      if (!session) return;
      
      const sectionId = typeof session.section === 'object' ? session.section._id : session.section;
      if (!sectionId) return;

      const stuRes = await fetch(`${API_BASE}/api/users/section/${sectionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const stuData = await stuRes.json();

      if (stuData.data) {
        // Map student list with their attendance status
        const fullAttendance = stuData.data.map((student: any) => {
          const record = attData.data?.find((r: any) => r.student._id === student._id);
          return {
            id: student._id,
            rollNumber: student.rollNumber,
            name: student.name,
            status: record ? record.status.toUpperCase() : "ABSENT"
          };
        });
        setAttendance(fullAttendance);

        // Fetch overall stats for highlighting
        fetchOverallStats(sectionId, session.subject._id || session.subject);
      }
    } catch (err) {
      console.error("Failed to fetch attendance:", err);
    } finally {
      setLoadingAttendance(false);
    }
  };

  const fetchOverallStats = async (sectionId: string, subjectId: string) => {
    const token = localStorage.getItem("accessToken");
    try {
      const res = await fetch(`${API_BASE}/api/attendance/stats/section/${sectionId}/subject/${subjectId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.data) setOverallStats(data.data);
    } catch (err) {
      console.error("Failed to fetch overall stats:", err);
    }
  };

  const logout = () => {
    localStorage.removeItem("accessToken");
    window.location.href = "/login";
  };

  const initializeSession = async () => {
    if (!selectedSection || !selectedSubject) {
      toast.warning("Please select section and subject");
      return;
    }
    setIsInitializing(true);
    const token = localStorage.getItem("accessToken");
    try {
      const res = await fetch(`${API_BASE}/api/sessions`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ section: selectedSection, subject: selectedSubject })
      });
      const data = await res.json();
      if (data.data) {
        setActiveSession(data.data);
        fetchInitialData(); // Refresh history
        fetchAttendance(data.data._id);
        toast.success("Session initialized successfully!");
      } else {
        toast.error(data.message || "Failed to initialize session");
      }
    } catch (err) {
      console.error("Failed to initialize session:", err);
      toast.error("An error occurred while initializing the session");
    } finally {
      setIsInitializing(false);
    }
  };

  const endSession = async (sessionIdOrEvent?: string | React.MouseEvent) => {
    // If called from onClick={endSession}, the first arg is the event object
    const sessionId = typeof sessionIdOrEvent === 'string' ? sessionIdOrEvent : undefined;
    const targetSessionId = sessionId || activeSession?._id;
    
    if (!targetSessionId) {
      toast.error("No active session to terminate");
      return;
    }

    const token = localStorage.getItem("accessToken");
    try {
      const res = await fetch(`${API_BASE}/api/sessions/${targetSessionId}/end`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const data = await res.json();
      if (res.ok) {
        if (activeSession?._id === targetSessionId) {
          setActiveSession(null);
          setAttendance([]);
          setTimeLeft(null);
        }
        fetchInitialData(); // Refresh history
        toast.success("Session terminated successfully and report generated!");
      } else {
        toast.error(data.message || "Failed to terminate session");
      }
    } catch (err) {
      console.error("Failed to end session:", err);
      toast.error("An error occurred while terminating the session");
    }
  };

  const toggleStatus = async (studentId: string, customSessionId?: string) => {
    const targetSessionId = customSessionId || activeSession?._id;
    if (!targetSessionId) return;

    const currentStatus = attendance.find(s => s.id === studentId)?.status;
    const nextStatus = currentStatus === "PRESENT" ? "absent" : "present";
    
    const token = localStorage.getItem("accessToken");
    try {
      const res = await fetch(`${API_BASE}/api/attendance/mark`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ 
          session: activeSession._id, 
          student: studentId, 
          status: nextStatus 
        })
      });
      if (res.ok) {
        setAttendance(prev => prev.map(s => 
          s.id === studentId ? { ...s, status: nextStatus.toUpperCase() } : s
        ));
        // Refresh stats after update
        const session = activeSession || recentSessions.find(s => s._id === targetSessionId);
        if (session) {
           const sectionId = typeof session.section === 'object' ? session.section._id : session.section;
           fetchOverallStats(sectionId, session.subject?._id || session.subject);
        }
        toast.success(`Attendance updated to ${nextStatus.toUpperCase()}`);
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to update attendance");
      }
    } catch (err) {
      console.error("Failed to toggle status:", err);
      toast.error("An error occurred while updating attendance");
    }
  };

  const markAllPresent = async () => {
    if (!activeSession) return;
    const token = localStorage.getItem("accessToken");
    // Only mark those who are currently visible in the filtered list and are ABSENT
    const studentsToMark = filteredAttendance
      .filter(s => s.status !== "PRESENT")
      .map(s => ({ student: s.id, status: "present" }));
    
    if (studentsToMark.length === 0) return;

    try {
      const res = await fetch(`${API_BASE}/api/attendance/bulk-mark`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ 
          session: activeSession._id, 
          attendances: studentsToMark
        })
      });
      if (res.ok) {
        fetchAttendance(activeSession._id);
        toast.success("All students marked present!");
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to mark all students present");
      }
    } catch (err) {
      console.error("Failed to mark all present:", err);
      toast.error("An error occurred during bulk update");
    }
  };

  const filteredAttendance = useMemo(() => {
    let result = attendance.filter(s => 
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      (s.rollNumber && s.rollNumber.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (statusFilter !== "ALL") {
      result = result.filter(s => s.status === statusFilter);
    }

    if (sortOrder) {
      result = [...result].sort((a, b) => {
        const valA = a.rollNumber || "";
        const valB = b.rollNumber || "";
        return sortOrder === "asc" 
          ? valA.localeCompare(valB, undefined, { numeric: true }) 
          : valB.localeCompare(valA, undefined, { numeric: true });
      });
    }

    return result;
  }, [attendance, searchTerm, sortOrder]);

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("Attendance Sheet - Advanced Data Structures", 14, 15);
    doc.setFontSize(10);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 22);
    
    const tableColumn = ["Roll No.", "Student Name", "Status"];
    const tableRows = attendance.map(student => [
      student.rollNumber,
      student.name,
      student.status
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 28,
      theme: 'grid',
      styles: { fontSize: 10, cellPadding: 3 },
      headStyles: { fillColor: [41, 128, 185], textColor: 255 }
    });
    
    doc.save(`Attendance_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(attendance.map(student => ({
      'Roll No.': student.rollNumber,
      'Student Name': student.name,
      'Status': student.status
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Attendance");
    XLSX.writeFile(wb, `Attendance_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const saveReportToDatabase = async () => {
    if (!activeSession) return;
    const token = localStorage.getItem("accessToken");
    try {
      const res = await fetch(`${API_BASE}/api/attendanceReports/${activeSession._id}/generate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success("Attendance report saved to database successfully!");
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to save attendance report");
      }
    } catch (err) {
      console.error("Failed to save report:", err);
      toast.error("An error occurred while saving the report");
    }
  };

  const fetchReportsForSection = async (secId: string) => {
    const token = localStorage.getItem("accessToken");
    try {
      const res = await fetch(`${API_BASE}/api/attendanceReports/section/${secId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.data) {
        setReports(data.data);
        setSelectedReport(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleStatusInReport = async (studentId: string) => {
    if (!selectedReport) return;
    
    const token = localStorage.getItem("accessToken");
    const record = selectedReport.records.find((r: any) => r.student === studentId);
    if (!record) return;

    const nextStatus = record.status === "PRESENT" ? "absent" : "present";

    try {
      // 1. Update the actual attendance record in the database
      const markRes = await fetch(`${API_BASE}/api/attendance/mark`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json", 
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ 
          session: selectedReport.session._id, 
          student: studentId, 
          status: nextStatus 
        })
      });

      if (markRes.ok) {
        // 2. Re-generate the report to keep it in sync
        const genRes = await fetch(`${API_BASE}/api/attendanceReports/${selectedReport.session._id}/generate`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (genRes.ok) {
          const newData = await genRes.json();
          setSelectedReport(newData.data);
          toast.success("Report updated successfully");
        }
      }
    } catch (err) {
      console.error("Failed to update report attendance:", err);
      toast.error("Error updating report");
    }
  };

  const exportReportToPDF = (report: any) => {
    const doc = new jsPDF() as any;
    doc.text(`Attendance Report - ${report.session.subject.name}`, 14, 15);
    doc.setFontSize(10);
    doc.text(`Section: ${report.session.section.name} | Date: ${new Date(report.createdAt).toLocaleDateString()}`, 14, 22);
    
    const tableColumn = ["Roll No.", "Student Name", "Status"];
    const tableRows = report.records.map((rec: any) => [rec.rollNumber, rec.name, rec.status]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 28,
      theme: 'grid',
      headStyles: { fillColor: [41, 128, 185] }
    });
    
    doc.save(`Report_${report.session.subject.name}_${new Date(report.createdAt).toISOString().split('T')[0]}.pdf`);
  };

  const exportReportToExcel = (report: any) => {
    const ws = XLSX.utils.json_to_sheet(report.records.map((rec: any) => ({
      'Roll No.': rec.rollNumber,
      'Student Name': rec.name,
      'Status': rec.status
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Attendance Report");
    XLSX.writeFile(wb, `Report_${report.session.subject.name}_${new Date(report.createdAt).toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="flex h-screen flex-col bg-slate-50/50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 overflow-hidden">
      
      {/* --- HEADER --- */}
      <header className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-4 md:px-8 py-3 sticky top-0 z-50">
        <div className="flex items-center gap-4 md:gap-8">
          <motion.div 
            initial={{ rotate: -10 }} 
            animate={{ rotate: 0 }}
            className="flex items-center gap-2 text-primary"
          >
            <div className="bg-primary p-1.5 rounded-lg text-white">
              <CheckCircle2 size={24} />
            </div>
            <h2 className="text-lg font-bold tracking-tight hidden sm:block">Professor Dashboard</h2>
          </motion.div>
          
          <nav className="hidden lg:flex items-center gap-6">
            {['Dashboard', 'Reports'].map((item) => (
              <button 
                key={item} 
                onClick={() => {
                  setActiveTab(item as any);
                  setStatusFilter("ALL");
                }} 
                className={`text-sm font-medium transition-colors hover:text-primary ${
                  activeTab === item ? 'text-primary' : 'text-slate-500'
                }`}
              >
                {item}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          <div className="flex relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors" size={16} />
            <input 
              placeholder="Search students..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-full text-sm w-36 sm:w-48 lg:w-64 focus:ring-2 focus:ring-primary/20 outline-none transition-all"
            />
          </div>
          
            <Button variant="ghost" size="icon" className="rounded-full relative">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-900" />
            </Button>

            <Button 
              variant="ghost" 
              size="icon" 
              className="rounded-full"
              onClick={() => setIsDark(!isDark)}
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </Button>

            <div className="h-8 w-[1px] bg-slate-200 dark:bg-slate-800 hidden sm:block mx-1" />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <div className="flex items-center gap-3 cursor-pointer">
                  <div className="hidden sm:flex flex-col items-end">
                    <span className="text-xs font-bold leading-none">{profName}</span>
                    <span className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">Professor</span>
                  </div>
                  <motion.div whileHover={{ scale: 1.05 }} className="size-9 rounded-full border-2 border-primary p-0.5">
                    <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Robert" alt="Avatar" className="rounded-full bg-slate-100" />
                  </motion.div>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 rounded-xl">
                <DropdownMenuItem onClick={logout} className="cursor-pointer text-red-600 focus:text-red-600 gap-2">
                  <X size={16} /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              {isMobileMenuOpen ? <X /> : <Menu />}
            </Button>
          </div>
      </header>

      {activeTab === "Dashboard" ? (
        <div className="flex flex-1 overflow-hidden flex-col lg:flex-row">
        
        {/* --- LEFT SIDEBAR (SESSION SETUP) --- */}
        <motion.aside 
          initial={{ x: -300 }}
          animate={{ x: 0 }}
          className={`
            fixed inset-0 z-40 lg:relative lg:inset-auto
            ${isMobileMenuOpen ? 'flex' : 'hidden lg:flex'}
            w-full lg:w-80 flex-col gap-6 p-6 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-lg lg:backdrop-blur-none border-r border-slate-200 dark:border-slate-800 overflow-y-auto
          `}
        >
          {/* Setup Card */}
        <Card className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shadow-sm rounded-3xl overflow-hidden max-w-sm">
        <div className="pt-6 pb-6 pl-3 pr-3 space-y-6">
            {/* Header */}
            <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-50 dark:bg-orange-950/30 rounded-lg">
                <Settings2 size={24} className="text-orange-600 dark:text-orange-500" />
            </div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">
                Session Setup
            </h2>
            </div>

            <div className="space-y-5">
            {/* Course Selection */}
            <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider ml-1">
                Course & Branch
                </label>
                <Select value={selectedSection} onValueChange={setSelectedSection} disabled={!!activeSession}>
                <SelectTrigger className="w-full bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 h-12 rounded-xl focus:ring-orange-500/20">
                    <SelectValue placeholder="Select Section" />
                </SelectTrigger>
                <SelectContent>
                    {sections.map(sec => (
                      <SelectItem key={sec._id} value={sec._id}>
                        {sec.course} - {sec.branch} (Year {sec.year}, Sec {sec.name})
                      </SelectItem>
                    ))}
                </SelectContent>
                </Select>
            </div>

            {/* Subject Selection */}
            <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider ml-1">
                Subject
                </label>
                <Select value={selectedSubject} onValueChange={setSelectedSubject} disabled={!!activeSession}>
                <SelectTrigger className="w-full bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 h-12 rounded-xl">
                    <SelectValue placeholder="Select Subject" />
                </SelectTrigger>
                <SelectContent>
                    {subjects.map(sub => (
                      <SelectItem key={sub._id} value={sub._id}>
                        {sub.name} ({sub.code})
                      </SelectItem>
                    ))}
                </SelectContent>
                </Select>
            </div>

            {/* Action Button */}
            <Button 
                onClick={activeSession ? endSession : initializeSession}
                disabled={isInitializing}
                className={`w-full ${activeSession ? 'bg-red-600 hover:bg-red-700 shadow-red-600/20' : 'bg-orange-600 hover:bg-orange-700 shadow-orange-600/20'} text-white shadow-lg py-7 text-lg font-bold rounded-2xl gap-3 mt-4 transition-colors`}
            >
                {isInitializing ? (
                  <div className="loader size-6 border-white"></div>
                ) : activeSession ? (
                  <XCircle size={24} strokeWidth={2.5} />
                ) : (
                  <PlayCircle size={24} strokeWidth={2.5} />
                )}
                {activeSession ? "Terminate Session" : "Initialize Session"}
            </Button>
            {activeSession && (
              <p className="text-[10px] text-center text-orange-600 font-bold animate-pulse mt-1">
                LIVE UPDATES ACTIVE (Refreshing every 5s)
              </p>
            )}
            </div>
        </div>
        </Card>

          {/* History Card */}
          <div className="flex-1 flex flex-col min-h-0">
              <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 flex items-center justify-between mb-4">
                <span className="flex items-center gap-2">
                  <History size={16} className="text-primary" /> Sessions
                </span>
                <input 
                  type="date" 
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="text-xs bg-transparent border border-slate-200 dark:border-slate-700 rounded px-2 py-1 outline-none text-slate-600 dark:text-slate-300 focus:ring-1 focus:ring-primary cursor-pointer"
                />
              </h3>

              {/* Daily Summary Stats */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                <div className="bg-white/50 dark:bg-slate-900/50 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                  <p className="text-[9px] font-bold text-slate-400 uppercase">Sessions</p>
                  <p className="text-lg font-black">{dailySummary.total}</p>
                </div>
                <div className="bg-white/50 dark:bg-slate-900/50 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                  <p className="text-[9px] font-bold text-slate-400 uppercase">Active</p>
                  <p className="text-lg font-black text-primary">{dailySummary.active}</p>
                </div>
              </div>

              <ScrollArea className="flex-1 pr-4">
                <div className="space-y-3">
                  {recentSessions.map((session) => (
                    <motion.div 
                      key={session._id} 
                      whileHover={{ x: 5 }}
                      onClick={() => {
                        if (session.isActive) {
                          setActiveSession(session);
                        }
                        fetchAttendance(session._id);
                      }}
                      className={`p-3 bg-white dark:bg-slate-900 rounded-xl border cursor-pointer transition-shadow hover:shadow-md ${session.isActive ? 'border-primary' : 'border-slate-200 dark:border-slate-800'}`}
                    >
                      <div className="flex justify-between items-start">
                        <p className="text-xs font-bold text-primary mb-1">SECTION {session.section.name}</p>
                        <div className="flex items-center gap-2">
                          {session.isActive ? (
                            <Badge className="text-[8px] h-4 bg-green-500 hover:bg-green-600">LIVE</Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[8px] h-4 bg-slate-200 dark:bg-slate-700">STORED</Badge>
                          )}
                          {session.isActive && (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                endSession(e);
                              }}
                              className="text-red-500 hover:text-red-700 transition-colors"
                              title="Terminate Session"
                            >
                              <StopCircle size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-sm font-bold">{session.subject.name}</p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {new Date(session.startTime).toLocaleDateString()} • {session.sessionCode}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </ScrollArea>
          </div>
        </motion.aside>

        {/* --- MAIN CONTENT --- */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
          
          {/* Stats Row */}
          <motion.div 
            variants={containerFadeUp} 
            initial="hidden" 
            animate="visible"
            className="grid grid-cols-1 sm:grid-cols-3 gap-4"
          >
            {[
              { label: 'Total Students', value: attendance.length.toString(), icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
              { label: 'Present Today', value: attendance.filter(s => s.status === 'PRESENT').length.toString(), icon: UserCheck, color: 'text-green-500', bg: 'bg-green-500/10' },
              { label: 'Attendance Rate', value: attendance.length > 0 ? `${Math.round((attendance.filter(s => s.status === 'PRESENT').length / attendance.length) * 100)}%` : '0%', icon: Activity, color: 'text-orange-500', bg: 'bg-orange-500/10' }
            ].map((stat, i) => (
              <motion.div key={i} variants={itemScale} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex justify-between items-center group">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                  <p className="text-3xl font-black mt-1">{stat.value}</p>
                </div>
                <div className={`${stat.bg} ${stat.color} p-3 rounded-xl group-hover:scale-110 transition-transform`}>
                  <stat.icon size={24} />
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Attendance Table Card */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col h-[500px] lg:h-auto"
          >
            {/* Table Header Controls */}
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/30 dark:bg-slate-800/20">
              <div>
                <h3 className="text-xl font-black tracking-tight">{activeSession ? 'Active Session' : 'Attendance Sheet'}</h3>
                <p className="text-xs text-slate-500 font-medium">
                  {activeSession ? `${activeSession.subject.name} • Sec ${activeSession.section.name} • Code: ${activeSession.sessionCode}` : 'Select a session or initialize new one'}
                </p>
              </div>
            <div className="flex gap-2 w-full sm:w-auto">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={markAllPresent}
                  disabled={!activeSession || attendance.every(s => s.status === 'PRESENT')}
                  className="flex-1 sm:flex-none gap-2 rounded-xl text-green-600 border-green-200 hover:bg-green-50"
                 >
                  <UserCheck size={14} /> Mark All Present
                </Button>
                 <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="flex-1 sm:flex-none gap-2 rounded-xl">
                      <Filter size={14} /> Filter: {statusFilter}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40 rounded-xl">
                    <DropdownMenuItem onClick={() => setStatusFilter("ALL")} className="cursor-pointer">All Students</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setStatusFilter("PRESENT")} className="cursor-pointer text-green-600">Present Only</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setStatusFilter("ABSENT")} className="cursor-pointer text-red-600">Absent Only</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="flex-1 sm:flex-none gap-2 rounded-xl">
                      <Download size={14} /> Export <ChevronDown size={14} className="opacity-50" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40 rounded-xl">
                    <DropdownMenuItem onClick={exportToPDF} className="cursor-pointer gap-2">
                      <FileText size={16} className="text-red-500" /> Export to PDF
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={exportToExcel} className="cursor-pointer gap-2">
                      <FileSpreadsheet size={16} className="text-green-600" /> Export to Excel
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={saveReportToDatabase} className="cursor-pointer gap-2">
                      <Save size={16} className="text-blue-600" /> Save to DB
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* shadcn Table + ScrollArea */}
            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-slate-800/50 sticky top-0 z-10">
                    <TableRow className="hover:bg-transparent border-none">
                      <TableHead 
                        className="w-[120px] font-bold text-[10px] uppercase cursor-pointer hover:text-primary transition-colors"
                        onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                      >
                        <div className="flex items-center gap-1">
                          Roll No. {sortOrder === "asc" ? "↑" : sortOrder === "desc" ? "↓" : ""}
                        </div>
                      </TableHead>
                      <TableHead className="font-bold text-[10px] uppercase">Student Name</TableHead>
                      <TableHead className="font-bold text-[10px] uppercase">Status</TableHead>
                      <TableHead className="text-right font-bold text-[10px] uppercase pr-8">Marking</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <AnimatePresence>
                      {loadingAttendance ? (
                        <TableRow><TableCell colSpan={4} className="text-center py-10 text-slate-400">Loading student list...</TableCell></TableRow>
                      ) : filteredAttendance.length === 0 ? (
                        <TableRow><TableCell colSpan={4} className="text-center py-10 text-slate-400">No students found</TableCell></TableRow>
                      ) : filteredAttendance.map((student) => (
                        <TableRow 
                          key={student.id} 
                          className={`group hover:bg-slate-50/50 dark:hover:bg-slate-800/30 ${isLowAttendance(student.id) ? 'bg-red-50/50 dark:bg-red-950/20' : ''}`}
                        >
                          <TableCell className="font-mono text-xs text-slate-400">
                            {student.rollNumber || 'N/A'}
                            {isLowAttendance(student.id) && (
                              <Badge variant="outline" className="ml-2 text-[8px] border-red-500 text-red-500 h-4">LOW</Badge>
                            )}
                          </TableCell>
                          <TableCell className="font-bold">{student.name}</TableCell>
                          <TableCell>
                            <Badge variant={student.status === 'PRESENT' ? 'default' : 'destructive'} className="rounded-md text-[10px] px-2 py-0">
                              {student.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right pr-6">
                            <motion.button 
                              whileTap={{ scale: 0.9 }}
                              onClick={() => {
                                // Logic for sessionId selection could go here if needed
                                toggleStatus(student.id); 
                              }}
                              className={`
                                relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none
                                ${student.status === 'PRESENT' ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-700'}
                              `}
                            >
                              <motion.span 
                                animate={{ x: student.status === 'PRESENT' ? 24 : 4 }}
                                className="inline-block size-4 transform rounded-full bg-white shadow-lg ring-0 transition-transform" 
                              />
                            </motion.button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </AnimatePresence>
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>

            {/* Footer Actions */}
            <div className="p-6 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-3">
              <div className="flex items-center gap-4">
                {activeSession && timeLeft !== null && (
                  <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${timeLeft < 60 ? 'border-red-500 bg-red-50 dark:bg-red-950/20 text-red-600' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'}`}>
                    <Clock size={18} className={timeLeft < 60 ? 'animate-pulse' : ''} />
                    <span className="font-mono font-bold text-lg">{formatTime(timeLeft)}</span>
                    <span className="text-[10px] uppercase font-bold opacity-70 ml-1">remaining</span>
                  </div>
                )}
              </div>
              <Button 
                onClick={endSession}
                disabled={!activeSession}
                className="bg-slate-900 dark:bg-primary hover:bg-black dark:hover:bg-primary/90 rounded-xl font-bold px-8 shadow-xl"
              >
                Terminate Session
              </Button>
            </div>
          </motion.div>
        </main>
      </div>
      ) : (
        <div className="flex flex-1 flex-col p-4 md:p-8 overflow-y-auto w-full max-w-6xl mx-auto space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6 mb-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><History className="text-primary"/> Saved Attendance Reports</h2>
            <div className="flex gap-4 items-end">
              <div className="space-y-2 flex-1 max-w-xs">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Select Section</label>
                <Select onValueChange={(val) => { fetchReportsForSection(val); }}>
                  <SelectTrigger className="w-full bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl"><SelectValue placeholder="Choose a section" /></SelectTrigger>
                  <SelectContent>
                    {sections.map((sec) => (
                      <SelectItem key={sec._id} value={sec._id}>
                        {sec.course} - {sec.branch} (Sec {sec.name})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          
          {!selectedReport ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {reports.length === 0 ? <p className="text-slate-500 text-sm">No reports found. Select a section.</p> : null}
              {reports.map((rep) => (
                <div key={rep._id} onClick={() => {
                  setSelectedReport(rep);
                  setStatusFilter("ALL");
                }} className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl cursor-pointer hover:border-primary transition-colors flex flex-col gap-2 shadow-sm">
                   <div className="flex justify-between items-center"><Badge variant="outline" className="border-primary text-primary">Saved Report</Badge><span className="text-xs text-slate-500">{new Date(rep.createdAt).toLocaleDateString()}</span></div>
                   <p className="font-bold text-lg leading-tight mt-1">{rep.session?.subject?.name || "Subject"}</p>
                   <p className="text-xs font-medium text-slate-500 bg-slate-50 dark:bg-slate-800 self-start px-2 py-1 rounded">Sec {rep.session?.section?.name} • Code: {rep.session?.sessionCode}</p>
                   <p className="text-sm text-slate-400 mt-2 flex items-center gap-2"><Users size={14}/> Students Processed: {rep.records?.length}</p>
                </div>
              ))}
            </div>
          ) : (
             <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col">
                <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h3 className="font-black text-2xl tracking-tight text-primary">{selectedReport.session?.subject?.name || "Subject"}</h3>
                    <p className="text-sm text-slate-500 font-medium mt-1">Generated: {new Date(selectedReport.createdAt).toLocaleString()} • Section {selectedReport.session?.section?.name}</p>
                  </div>
                   <div className="flex gap-2 w-full sm:w-auto">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="rounded-xl gap-2 flex-1 sm:flex-none">
                          <Filter size={14} /> {statusFilter}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40 rounded-xl">
                        <DropdownMenuItem onClick={() => setStatusFilter("ALL")} className="cursor-pointer">All</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setStatusFilter("PRESENT")} className="cursor-pointer text-green-600">Present</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setStatusFilter("ABSENT")} className="cursor-pointer text-red-600">Absent</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button variant="outline" size="sm" onClick={() => exportReportToPDF(selectedReport)} className="rounded-xl gap-2 flex-1 sm:flex-none">
                      <FileText size={14} className="text-red-500"/> PDF
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => exportReportToExcel(selectedReport)} className="rounded-xl gap-2 flex-1 sm:flex-none">
                      <FileSpreadsheet size={14} className="text-green-500"/> Excel
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setSelectedReport(null)} className="rounded-xl shadow-sm bg-white dark:bg-slate-900 flex-1 sm:flex-none">Back</Button>
                  </div>
                </div>
                <div className="p-0 overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-slate-50 dark:bg-slate-800/50">
                      <TableRow className="border-none">
                        <TableHead className="font-bold uppercase text-[10px]">Roll No.</TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Student Name</TableHead>
                        <TableHead className="font-bold uppercase text-[10px]">Status</TableHead>
                        <TableHead className="text-right font-bold uppercase text-[10px] pr-8">Manage</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedReport.records?.filter((rec: any) => {
                        const matchesSearch = rec.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                             (rec.rollNumber && rec.rollNumber.toLowerCase().includes(searchTerm.toLowerCase()));
                        const matchesStatus = statusFilter === "ALL" || rec.status === statusFilter;
                        return matchesSearch && matchesStatus;
                      }).map((rec: any) => (
                        <TableRow key={rec.student} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                          <TableCell className="font-mono text-xs text-slate-500">{rec.rollNumber || 'N/A'}</TableCell>
                          <TableCell className="font-bold">{rec.name}</TableCell>
                          <TableCell>
                            <Badge variant={rec.status === 'PRESENT' ? 'default' : 'destructive'} className="text-[10px] px-2 py-0 rounded-md">
                              {rec.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right pr-6">
                            <motion.button 
                              whileTap={{ scale: 0.9 }}
                              onClick={() => toggleStatusInReport(rec.student)}
                              className={`
                                relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none
                                ${rec.status === 'PRESENT' ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-700'}
                              `}
                            >
                              <motion.span 
                                animate={{ x: rec.status === 'PRESENT' ? 24 : 4 }}
                                className="inline-block size-4 transform rounded-full bg-white shadow-lg" 
                              />
                            </motion.button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
             </div>
          )}
        </div>
      )}
    </div>
  );
};



const Card = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <div className={`rounded-2xl border ${className}`}>{children}</div>
);

export default ProfessorDashboard;