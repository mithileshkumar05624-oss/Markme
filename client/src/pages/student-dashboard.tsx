import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Bell, Activity, CheckCircle2, Menu, X, History, 
  Clock, CalendarDays, User, BookOpen, Sun, Moon
} from 'lucide-react';
import { toast } from 'react-toastify';
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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

const StudentDashboard: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"Dashboard" | "Reports">("Dashboard");
  
  // Theme state
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || 
        (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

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
  
  const [activeSessions, setActiveSessions] = useState<any[]>([]);
  const [pastAttendance, setPastAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentInfo, setStudentInfo] = useState<any>(null);
  const [historyFilterDate, setHistoryFilterDate] = useState("");
  const [historyFilterSubject, setHistoryFilterSubject] = useState("ALL");

  const uniqueSubjects = useMemo(() => {
    const subs = new Set(pastAttendance.map(r => r.subject));
    return Array.from(subs);
  }, [pastAttendance]);

  const filteredHistory = useMemo(() => {
    return pastAttendance.filter((r) => {
      let matchesDate = true;
      let matchesSubject = true;
      
      if (historyFilterDate && r.rawDate) {
        matchesDate = new Date(r.rawDate).toISOString().split('T')[0] === historyFilterDate;
      }
      
      if (historyFilterSubject !== "ALL") {
        matchesSubject = r.subject === historyFilterSubject;
      }
      
      return matchesDate && matchesSubject;
    });
  }, [pastAttendance, historyFilterDate, historyFilterSubject]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  // Polling for status updates if an active session exists
  useEffect(() => {
    const interval = setInterval(() => {
      fetchInitialData();
    }, 10000); // 10s is enough for students
    return () => clearInterval(interval);
  }, []);

  const fetchInitialData = async () => {
    const token = localStorage.getItem("accessToken");
    if (!token) return;

    try {
      const [meRes, activeRes, historyRes] = await Promise.all([
        fetch(`${API_BASE}/api/users/me`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/sessions/active`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/attendance/my-history`, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      if (!meRes.ok || !activeRes.ok || !historyRes.ok) {
        throw new Error("Failed to fetch some dashboard data");
      }

      const [meData, activeData, historyData] = await Promise.all([
        meRes.json(), activeRes.json(), historyRes.json()
      ]);

      if (meData.data) setStudentInfo(meData.data);

      if (activeData.data) {
        const sessionsWithStatus = await Promise.all(activeData.data.map(async (session: any) => {
          try {
            const statusRes = await fetch(`${API_BASE}/api/attendance/session/${session._id}/student/me`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            if (statusRes.ok) {
              const statusData = await statusRes.json();
              return {
                ...session,
                status: statusData.data ? statusData.data.status.toUpperCase() : "PENDING"
              };
            }
          } catch (e) { console.error(e); }
          return { ...session, status: "PENDING" };
        }));
        setActiveSessions(sessionsWithStatus);
      }

      if (historyData.data) {
        setPastAttendance(historyData.data.map((record: any) => ({
          id: record._id,
          subject: record.session.subject.name,
          date: new Date(record.markedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
          rawDate: record.markedAt,
          status: record.status.toUpperCase()
        })));
      }
    } catch (err) {
      console.error("Failed to fetch student dashboard data:", err);
      toast.error("Error loading dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  const markPresent = async (sessionId: string) => {
    const token = localStorage.getItem("accessToken");
    try {
      const res = await fetch(`${API_BASE}/api/attendance/self-mark`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ session: sessionId })
      });
      if (res.ok) {
        fetchInitialData(); // Refresh to show PRESENT
        toast.success("Attendance marked successfully!");
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to mark attendance");
      }
    } catch (err) {
      console.error("Failed to mark attendance:", err);
      toast.error("An error occurred while marking attendance");
    }
  };

  const logout = () => {
    localStorage.removeItem("accessToken");
    window.location.href = "/login";
  };

  const attendanceRate = useMemo(() => {
    const present = pastAttendance.filter(r => r.status === 'PRESENT').length;
    const total = pastAttendance.length;
    return total > 0 ? (present / total) * 100 : 0;
  }, [pastAttendance]);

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
            <h2 className="text-lg font-bold tracking-tight hidden sm:block">MarkMe Student</h2>
          </motion.div>
          
          <nav className="hidden lg:flex items-center gap-6">
            {['Dashboard', 'Reports'].map((item) => (
              <button 
                key={item} 
                onClick={() => setActiveTab(item as any)} 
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

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-xs font-bold leading-none">{studentInfo?.name || "Student"}</span>
              <span className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">{studentInfo?.section?.course} - Sec {studentInfo?.section?.name}</span>
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <motion.div whileHover={{ scale: 1.05 }} className="size-9 rounded-full border-2 border-primary p-0.5 cursor-pointer">
                  <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Student" alt="Avatar" className="rounded-full bg-slate-100" />
                </motion.div>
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
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden flex-col lg:flex-row p-4 md:p-8 gap-6 justify-center">
        
        {/* --- MAIN CONTENT --- */}
        <main className="flex-1 max-w-5xl w-full flex flex-col gap-6 overflow-y-auto pr-2 pb-8">
          {activeTab === "Dashboard" ? (
            <>
          <div className="mb-2">
            <h1 className="text-2xl font-black tracking-tight">Welcome back!</h1>
            <p className="text-slate-500 text-sm">Here is your attendance snapshot for today.</p>
          </div>

          <motion.div 
            variants={containerFadeUp} 
            initial="hidden" 
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {/* Active Sessions Card */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 flex flex-col">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                  <Activity size={24} className="text-blue-600 dark:text-blue-500 animate-pulse" />
                </div>
                <h2 className="text-xl font-bold tracking-tight">Active Sessions Now</h2>
              </div>
              
              <ScrollArea className="flex-1">
                <div className="space-y-4">
                  {loading ? (
                    <div className="text-center p-8 text-slate-400">Loading sessions...</div>
                  ) : activeSessions.length === 0 ? (
                    <div className="text-center p-8 text-slate-400 flex flex-col items-center">
                      <BookOpen size={48} className="opacity-20 mb-4" />
                      <p>No active sessions right now.</p>
                      <p className="text-xs mt-1">When a professor starts a session, it will appear here.</p>
                    </div>
                  ) : (
                    activeSessions.map((session) => (
                      <motion.div 
                        key={session._id}
                        whileHover={{ scale: 1.01 }}
                        className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-blue-100 dark:border-slate-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 group"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Badge className="bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 border-none px-2 py-0 hidden sm:flex">
                              Sec {session.section.name}
                            </Badge>
                            <h3 className="text-lg font-bold">{session.subject.name}</h3>
                          </div>
                          
                          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                            <span className="flex items-center gap-1.5"><User size={14} /> {session.professor.name}</span>
                            <span className="flex items-center gap-1.5"><Clock size={14} /> {new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-2 w-full sm:w-auto">
                          <span className="text-xs font-bold text-slate-400 uppercase">Your Status</span>
                          {session.status === 'PRESENT' ? (
                            <Badge variant="default" className="bg-green-500 hover:bg-green-600 text-white shadow-lg shadow-green-500/20 py-1.5 px-4 rounded-xl text-sm w-full justify-center">
                              PRESENT
                            </Badge>
                          ) : (
                            <Button 
                              onClick={() => markPresent(session._id)}
                              className="bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/20 py-1.5 px-4 rounded-xl text-sm w-full justify-center"
                            >
                              MARK PRESENT
                            </Button>
                          )}
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </div>

            {/* Attendance Summary */}
            <div className="bg-slate-900 text-white rounded-3xl shadow-xl p-6 flex flex-col relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <CheckCircle2 size={120} />
              </div>
              
              <h2 className="text-lg font-bold mb-8 relative z-10">Overall Attendance</h2>
              
              <div className="mt-auto relative z-10 space-y-6">
                <div>
                  <div className="flex justify-between items-end mb-2">
                    <span className="text-sm font-medium text-slate-400">Total Rate</span>
                    <span className={`text-4xl font-black ${attendanceRate < 60 ? 'text-red-500' : 'text-white'}`}>
                      {Math.round(attendanceRate)}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${attendanceRate}%` }}
                      transition={{ duration: 1, delay: 0.5 }}
                      className={`h-full ${attendanceRate < 60 ? 'bg-red-500' : 'bg-primary'}`}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800">
                  <div>
                    <span className="block text-xs text-slate-400">Classes Attended</span>
                    <span className="block text-xl font-bold mt-1 text-green-400">{pastAttendance.filter(r => r.status === 'PRESENT').length}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-400">Classes Missed</span>
                    <span className="block text-xl font-bold mt-1 text-red-400">{pastAttendance.filter(r => r.status !== 'PRESENT').length}</span>
                  </div>
                </div>
              </div>
            </div>
            
          </motion.div>

          {/* Recent History */}
          <motion.div variants={itemScale} className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
             <div className="flex items-center justify-between mb-6">
               <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    <History size={20} className="text-slate-600 dark:text-slate-400" />
                  </div>
                  <h2 className="text-lg font-bold tracking-tight">Recent History</h2>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={historyFilterSubject}
                    onChange={(e) => setHistoryFilterSubject(e.target.value)}
                    className="text-xs bg-transparent border border-slate-200 dark:border-slate-700 rounded px-2 py-1 outline-none text-slate-600 dark:text-slate-300 focus:ring-1 focus:ring-primary cursor-pointer w-32"
                  >
                    <option value="ALL">All Subjects</option>
                    {uniqueSubjects.map(sub => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                  <input 
                    type="date"
                    value={historyFilterDate}
                    onChange={(e) => setHistoryFilterDate(e.target.value)}
                    className="text-xs bg-transparent border border-slate-200 dark:border-slate-700 rounded px-2 py-1 outline-none text-slate-600 dark:text-slate-300 focus:ring-1 focus:ring-primary cursor-pointer"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {filteredHistory.map(record => (
                  <div key={record.id} className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col gap-3">
                    <div className="flex justify-between items-start">
                      <div className="p-1.5 bg-slate-50 dark:bg-slate-800 rounded-md">
                        <CalendarDays size={14} className="text-slate-400" />
                      </div>
                      <Badge variant={record.status === 'PRESENT' ? 'default' : 'destructive'} className="text-[10px] uppercase">
                        {record.status}
                      </Badge>
                    </div>
                    <div>
                      <p className="font-bold text-sm line-clamp-1">{record.subject}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{record.date}</p>
                    </div>
                  </div>
                ))}
              </div>
          </motion.div>
          </>
          ) : (
             <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col mb-10">
                <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                   <h3 className="font-black text-2xl tracking-tight flex items-center gap-2"><History className="text-primary"/> Full Attendance Report</h3>
                   <p className="text-sm text-slate-500 font-medium mt-1">Your entire documented attendance history over all courses.</p>
                </div>
                <div className="p-0 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-800/50">
                      <tr>
                        <th className="p-4 font-bold uppercase text-[10px] text-slate-500 border-b border-slate-200 dark:border-slate-700">Subject</th>
                        <th className="p-4 font-bold uppercase text-[10px] text-slate-500 border-b border-slate-200 dark:border-slate-700">Date Recorded</th>
                        <th className="p-4 font-bold uppercase text-[10px] text-slate-500 border-b border-slate-200 dark:border-slate-700 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pastAttendance.length === 0 ? (
                        <tr><td colSpan={3} className="text-center p-8 text-slate-500">No attendance history found.</td></tr>
                      ) : pastAttendance.map(rec => (
                        <tr key={rec.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                          <td className="p-4 font-bold text-sm tracking-tight">{rec.subject}</td>
                          <td className="p-4 text-sm text-slate-500">{new Date(rec.rawDate).toLocaleString()}</td>
                          <td className="p-4 text-right">
                             <Badge variant={rec.status === 'PRESENT' ? 'default' : 'destructive'} className="text-[10px] px-2 py-0">
                              {rec.status}
                             </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
             </div>
          )}

        </main>
      </div>
    </div>
  );
};

export default StudentDashboard;
