import React, { useState, useEffect } from 'react';
import {
  Home,
  Users,
  Building,
  ClipboardList,
  CheckSquare,
  ShieldCheck,
  Database,
  Lock,
  User,
  LogOut,
  AlertCircle,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  FileJson
} from 'lucide-react';

// Import Types
import { User as UserType, Student, Building as BuildingType, Room, LeaveRequest, AttendanceLog, AuditLog } from './types';

// Import Components
import Dashboard from './components/Dashboard';
import StudentsList from './components/StudentsList';
import BuildingsRooms from './components/BuildingsRooms';
import LeavesList from './components/LeavesList';
import AttendanceManager from './components/AttendanceManager';
import AuditLogViewer from './components/AuditLogViewer';
import DeveloperHub from './components/DeveloperHub';
import LocalDatabaseViewer from './components/LocalDatabaseViewer';

// Import New Role-Specific Components
import StudentRegistration from './components/StudentRegistration';
import HousingManagerPanel from './components/HousingManagerPanel';
import EveningSupervisorPanel from './components/EveningSupervisorPanel';
import HousingOfficerStats from './components/HousingOfficerStats';
import FieldsConfigPanel from './components/FieldsConfigPanel';
import AccountsPanel from './components/AccountsPanel';
import StudentDocumentsPanel from './components/StudentDocumentsPanel';

export default function App() {
  // Auth state
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');

  // Data state
  const [students, setStudents] = useState<Student[]>([]);
  const [buildings, setBuildings] = useState<BuildingType[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState<any>(null);

  // App control states
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [loading, setLoading] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);

  // 1. Initial login verification on mount
  useEffect(() => {
    const cachedUser = localStorage.getItem('housing_user');
    const cachedToken = localStorage.getItem('housing_token');
    if (cachedUser && cachedToken) {
      setCurrentUser(JSON.parse(cachedUser));
      setToken(cachedToken);
    }
  }, []);

  // 2. Fetch stats and data whenever user is logged in
  useEffect(() => {
    if (currentUser) {
      fetchData();
    }
  }, [currentUser]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      // Fetch Stats
      const statsRes = await fetch('/api/dashboard/stats', { headers });
      const statsData = await statsRes.json();
      setStats(statsData);

      // Fetch Students
      const studentsRes = await fetch('/api/students', { headers });
      const studentsData = await studentsRes.json();
      setStudents(studentsData);

      // Fetch Buildings
      const bRes = await fetch('/api/buildings', { headers });
      const bData = await bRes.json();
      setBuildings(bData);

      // Fetch Rooms
      const rRes = await fetch('/api/rooms', { headers });
      const rData = await rRes.json();
      setRooms(rData);

      // Fetch Leaves
      const lRes = await fetch('/api/leaves', { headers });
      const lData = await lRes.json();
      setLeaves(lData);

      // Fetch Attendance
      const aRes = await fetch('/api/attendance', { headers });
      const aData = await aRes.json();
      setAttendanceLogs(aData);

      // Fetch Audit Logs
      const auditRes = await fetch('/api/audit-logs', { headers });
      const auditData = await auditRes.json();
      setAuditLogs(auditData);

    } catch (err) {
      console.error('Error fetching full data from PostgreSQL backend:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const trimmedUsername = usernameInput.trim();
    const trimmedPassword = passwordInput.trim();

    if (!trimmedUsername || !trimmedPassword) {
      setAuthError('يرجى تعبئة اسم المستخدم وكلمة المرور');
      return;
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUsername, password: trimmedPassword })
      });
      const data = await res.json();

      if (res.ok) {
        setCurrentUser(data.user);
        setToken(data.token);
        localStorage.setItem('housing_user', JSON.stringify(data.user));
        localStorage.setItem('housing_token', data.token);
        // Default tab based on role
        if (data.user.role === 'supervisor') {
          setActiveTab('evening_attendance');
        } else if (data.user.role === 'student_affairs') {
          setActiveTab('students_input');
        } else if (data.user.role === 'housing_manager') {
          setActiveTab('departures_returns');
        } else {
          setActiveTab('dashboard');
        }
      } else {
        setAuthError(data.error || 'فشل تسجيل الدخول الآمن');
      }
    } catch (err) {
      setAuthError('تعذر الاتصال بالخادم الرئيسي');
    }
  };

  const handleQuickLogin = (user: string, pass: string) => {
    setUsernameInput(user);
    setPasswordInput(pass);
    setAuthError('');
  };

  const handleLogout = () => {
    localStorage.removeItem('housing_user');
    localStorage.removeItem('housing_token');
    setCurrentUser(null);
    setToken(null);
    setUsernameInput('');
    setPasswordInput('');
    setActiveTab('dashboard');
  };

  // CRUD Wrapper Methods to connect to Backend APIs
  const handleAddStudent = async (studentData: any) => {
    try {
      const res = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentData)
      });
      if (res.ok) {
        await fetchData();
        return true;
      }
      return false;
    } catch (err) {
      return false;
    }
  };

  const handleUpdateStudent = async (id: string, studentData: any) => {
    try {
      const res = await fetch(`/api/students/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentData)
      });
      if (res.ok) {
        await fetchData();
        return true;
      }
      return false;
    } catch (err) {
      return false;
    }
  };

  const handleDeleteStudent = async (id: string) => {
    try {
      const res = await fetch(`/api/students/${id}?requesterUsername=${currentUser?.username}&requesterRole=${currentUser?.role}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        await fetchData();
        return true;
      }
      return false;
    } catch (err) {
      return false;
    }
  };

  const handleAddLeave = async (leaveData: any) => {
    try {
      const res = await fetch('/api/leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(leaveData)
      });
      if (res.ok) {
        await fetchData();
        return true;
      }
      return false;
    } catch (err) {
      return false;
    }
  };

  const handleUpdateLeaveStatus = async (id: string, newStatus: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/leaves/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          requesterUsername: currentUser?.username,
          requesterRole: currentUser?.role
        })
      });
      if (res.ok) {
        await fetchData();
        return true;
      }
      return false;
    } catch (err) {
      return false;
    }
  };

  const handleRecordAttendance = async (logs: any[], date: string) => {
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          logs,
          date,
          recordedBy: currentUser?.username,
          requesterRole: currentUser?.role
        })
      });
      const data = await res.json();
      if (res.ok) {
        await fetchData();
        return { success: true, warnings: data.warnings };
      } else {
        alert(data.error || 'فشل تسجيل الغياب بسبب قيود الأمان.');
        return { success: false };
      }
    } catch (err) {
      return { success: false };
    }
  };

  const getRoleLabelArabic = (role: string) => {
    switch (role) {
      case 'admin': return 'مدير النظام';
      case 'housing_manager': return 'أمين المجمع';
      case 'student_affairs': return 'شعبة الإسكان';
      case 'supervisor': return 'المشرف الميداني';
      default: return role;
    }
  };

  // Nav configuration based on RBAC (Role Based Access Control)
  const navItems = [
    { id: 'dashboard', label: 'لوحة التحكم والمؤشرات', icon: Home, roles: ['admin'] },
    
    // Student Affairs (مسؤول شعبة الإسكان)
    { id: 'students_input', label: 'إدخال بيانات الطلاب وتسكينهم', icon: Users, roles: ['admin', 'student_affairs', 'housing_manager'] },
    { id: 'student_documents', label: 'إدارة وثائق ومستمسكات الطلبة', icon: ClipboardList, roles: ['admin', 'student_affairs'] },
    { id: 'statistics', label: 'الإحصائيات التفصيلية والمتابعة', icon: ClipboardList, roles: ['admin', 'student_affairs'] },
    { id: 'fields_config', label: 'تهيئة خيارات الحقول', icon: Building, roles: ['admin', 'student_affairs'] },
    { id: 'accounts', label: 'منح حسابات النظام', icon: ShieldCheck, roles: ['admin', 'student_affairs'] },
    
    // Housing Manager (أمين مجمع الطلاب)
    { id: 'departures_returns', label: 'تسجيل المغادرة والعودة', icon: ClipboardList, roles: ['admin', 'housing_manager'] },
    
    // Field Supervisor (المشرف الميداني)
    { id: 'evening_attendance', label: 'رصد الحضور اليومي للشقق', icon: CheckSquare, roles: ['admin', 'supervisor'] },
    
    // Universal & Debugging
    { id: 'database_explorer', label: 'مستعرض الجداول المحلي', icon: FileJson, roles: ['admin', 'housing_manager', 'student_affairs', 'supervisor'] },
    { id: 'developer', label: 'مستودع الأكواد (Apps Script)', icon: Database, roles: ['admin', 'housing_manager', 'student_affairs', 'supervisor'] },
  ];

  const allowedNavItems = navItems.filter(item => currentUser && item.roles.includes(currentUser.role));

  // 3. Render Authentication View if not logged in
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 relative overflow-hidden" dir="rtl">
        {/* Visual decorations */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full filter blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full filter blur-3xl animate-pulse"></div>

        <div className="max-w-md w-full space-y-6 z-10">
          <div className="text-center space-y-2">
            <h1 className="text-white text-3xl font-extrabold tracking-tight font-sans flex items-center justify-center gap-2">
              <Building className="text-blue-500 h-8 w-8" />
              منظومة الأقسام الداخلية
            </h1>
            <p className="text-slate-400 text-sm">جامعة بابل - نظام إدارة الطلبة الوافدين السحابي</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-2xl space-y-6">
            <h2 className="text-white text-xl font-bold text-center border-b border-slate-800 pb-3">بوابة الدخول الموحدة</h2>

            {authError && (
              <div className="p-3 bg-red-950/50 border border-red-900 rounded-2xl flex items-start gap-2 text-red-400 text-xs font-bold leading-relaxed">
                <AlertCircle className="shrink-0 h-4 w-4 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4 text-right">
              <div className="space-y-1.5">
                <label className="text-slate-300 text-xs font-bold">اسم المستخدم</label>
                <div className="relative">
                  <User className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 h-4 w-4" />
                  <input
                    type="text"
                    required
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="أدخل اسم المستخدم"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 pr-10 pl-4 py-2.5 rounded-xl text-white text-xs focus:outline-none transition font-sans"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 text-xs font-bold">كلمة المرور الآمنة</label>
                <div className="relative">
                  <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 h-4 w-4" />
                  <input
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 pr-10 pl-4 py-2.5 rounded-xl text-white text-xs focus:outline-none transition font-sans"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition duration-200 shadow-lg shadow-blue-600/10 mt-6"
              >
                تحقق ودخول آمن
              </button>
            </form>

            {/* Quick switcher accounts */}
            <div className="border-t border-slate-800/80 pt-4 space-y-3">
              <p className="text-slate-500 text-[11px] text-center font-bold">الدخول السريع للحسابات الافتراضية للتجربة:</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleQuickLogin('admin', 'admin123')}
                  className="p-2 bg-slate-800/40 hover:bg-slate-850 border border-slate-800 hover:border-slate-750 text-[10px] text-slate-300 rounded-xl transition text-right"
                >
                  <span className="block font-bold text-amber-400">مدير النظام</span>
                  admin / admin123
                </button>
                <button
                  onClick={() => handleQuickLogin('manager1', 'manager123')}
                  className="p-2 bg-slate-800/40 hover:bg-slate-850 border border-slate-800 hover:border-slate-750 text-[10px] text-slate-300 rounded-xl transition text-right"
                >
                  <span className="block font-bold text-cyan-400">أمين المجمع</span>
                  manager1 / manager123
                </button>
                <button
                  onClick={() => handleQuickLogin('affairs1', 'affairs123')}
                  className="p-2 bg-slate-800/40 hover:bg-slate-850 border border-slate-800 hover:border-slate-750 text-[10px] text-slate-300 rounded-xl transition text-right"
                >
                  <span className="block font-bold text-emerald-400">شعبة الإسكان</span>
                  affairs1 / affairs123
                </button>
                <button
                  onClick={() => handleQuickLogin('supervisor1', 'supervisor123')}
                  className="p-2 bg-slate-800/40 hover:bg-slate-850 border border-slate-800 hover:border-slate-750 text-[10px] text-slate-300 rounded-xl transition text-right"
                >
                  <span className="block font-bold text-purple-400">المشرف الميداني</span>
                  supervisor1 / supervisor123
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. Main App Layout once Authenticated
  return (
    <div className="min-h-screen bg-slate-50 flex" dir="rtl">
      
      {/* Sidebar for navigation */}
      <aside
        className={`bg-slate-900 text-white w-72 flex flex-col shrink-0 border-l border-slate-800 z-30 transition-all duration-300 absolute md:relative inset-y-0 right-0 ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0 md:w-20'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950">
          {sidebarOpen ? (
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold text-slate-100 flex items-center gap-1.5 font-sans">
                <Building className="text-blue-500 h-5 w-5" />
                الأقسام الداخلية
              </h2>
              <p className="text-[10px] text-slate-400 font-semibold">بوابة المجمعات السكنية</p>
            </div>
          ) : (
            <Building className="text-blue-500 h-6 w-6 mx-auto" />
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-slate-400 hover:text-white p-1 hover:bg-slate-800 rounded-lg md:hidden"
          >
            <X size="18" />
          </button>
        </div>

        {/* User profile card */}
        {sidebarOpen && (
          <div className="p-4 mx-4 my-4 bg-slate-800/60 rounded-xl border border-slate-800/80 flex items-center gap-3 shadow-inner">
            <div className="h-10 w-10 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white shadow-md">
              {currentUser.username[0].toUpperCase()}
            </div>
            <div className="space-y-0.5 text-right overflow-hidden">
              <h4 className="text-xs font-bold text-slate-100 truncate">{currentUser.fullName}</h4>
              <span className="inline-block px-2 py-0.5 bg-blue-500/10 text-blue-400 text-[10px] font-bold rounded-md">
                {getRoleLabelArabic(currentUser.role)}
              </span>
            </div>
          </div>
        )}

        {/* Nav list */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {allowedNavItems.map((item) => {
            const IsActive = activeTab === item.id;
            const IconComponent = item.icon;

            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (window.innerWidth < 768) setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-right transition-all duration-200 ${
                  IsActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                }`}
              >
                <IconComponent className={`h-4.5 w-4.5 ${IsActive ? 'text-white' : 'text-slate-400'}`} />
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-slate-800 bg-slate-955 shrink-0">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-red-400 hover:text-red-300 hover:bg-red-500/5 rounded-xl text-xs font-semibold text-right transition"
          >
            <LogOut className="h-4.5 w-4.5" />
            {sidebarOpen && <span>تسجيل الخروج الأمن</span>}
          </button>
        </div>
      </aside>

      {/* Main viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Header bar */}
        <header className="h-16 bg-white border-b border-slate-100 flex items-center justify-between px-6 shrink-0 z-20">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-1.5 hover:bg-slate-50 text-slate-600 rounded-lg transition"
            >
              <Menu size="20" />
            </button>
            <h2 className="text-base font-bold text-slate-800 hidden md:block">
              نظام إدارة الأقسام السكنية الجامعية الوافدة
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs font-bold text-slate-600">
            <div className="hidden lg:flex flex-col text-left items-end">
              <span className="text-[10px] text-slate-400">تاريخ اليوم</span>
              <span className="text-xs font-bold text-slate-700">
                {new Intl.DateTimeFormat('ar-IQ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date())}
              </span>
            </div>
            <div className="bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              قاعدة البيانات سحابية ومتصلة
            </div>
          </div>
        </header>

        {/* Content Panel */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          {loading && (
            <div className="bg-white/40 backdrop-blur-[1px] absolute inset-0 flex items-center justify-center z-40">
              <div className="text-center space-y-2 bg-white/90 p-5 rounded-2xl border border-slate-100 shadow-xl">
                <div className="animate-spin text-indigo-600 rounded-full h-8 w-8 border-4 border-t-transparent mx-auto"></div>
                <p className="text-xs text-slate-500 font-semibold font-sans">جاري التوثيق والمزامنة مع قاعدة البيانات السحابية...</p>
              </div>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <Dashboard
              stats={stats}
              onRefresh={fetchData}
              loading={loading}
              onNavigateToTab={(tab) => {
                if (tab === 'students') setActiveTab('students_input');
                else if (tab === 'leaves') setActiveTab('departures_returns');
                else if (tab === 'attendance') setActiveTab('evening_attendance');
                else setActiveTab(tab);
              }}
            />
          )}

          {activeTab === 'students_input' && (
            <StudentRegistration
              students={students}
              onRefreshStudents={fetchData}
              role={currentUser.role}
              username={currentUser.username}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'statistics' && (
            <HousingOfficerStats
              students={students}
              buildings={buildings}
            />
          )}

          {activeTab === 'fields_config' && (
            <FieldsConfigPanel
              username={currentUser.username}
              role={currentUser.role}
            />
          )}

          {activeTab === 'student_documents' && (
            <StudentDocumentsPanel
              username={currentUser.username}
              role={currentUser.role}
            />
          )}

          {activeTab === 'accounts' && (
            <AccountsPanel
              buildings={buildings}
              currentUsername={currentUser.username}
            />
          )}

          {activeTab === 'departures_returns' && (
            <HousingManagerPanel
              students={students}
              onRefreshStudents={fetchData}
              currentUser={currentUser}
              buildings={buildings}
              rooms={rooms}
              attendanceLogs={attendanceLogs}
            />
          )}

          {activeTab === 'evening_attendance' && (
            <EveningSupervisorPanel
              students={students}
              onRefreshStudents={fetchData}
              currentUser={currentUser}
              onRecordAttendance={handleRecordAttendance}
              buildings={buildings}
              attendanceLogs={attendanceLogs}
              rooms={rooms}
            />
          )}

          {activeTab === 'audit' && (
            <AuditLogViewer
              logs={auditLogs}
            />
          )}

          {activeTab === 'database_explorer' && (
            <LocalDatabaseViewer
              students={students}
              buildings={buildings}
              rooms={rooms}
              leaves={leaves}
              attendanceLogs={attendanceLogs}
              auditLogs={auditLogs}
            />
          )}

          {activeTab === 'developer' && (
            <DeveloperHub />
          )}
        </main>
      </div>
    </div>
  );
}
