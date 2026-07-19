import React, { useState, useEffect } from 'react';
import { ClipboardList, LogOut, CheckSquare, Calendar, ShieldCheck, MapPin, Phone, User, Info, AlertTriangle, CheckCircle, Printer, Search, Building, Globe, Users, Home } from 'lucide-react';
import { Student, LeaveRequest, Building as BuildingType, Room, AttendanceLog } from '../types';
import QRCode from 'qrcode';

interface HousingManagerPanelProps {
  students: Student[];
  onRefreshStudents: () => void;
  currentUser: any;
  buildings?: BuildingType[];
  rooms?: Room[];
  attendanceLogs?: AttendanceLog[];
}

const StudentQRCode = ({ text, size = 80 }: { text: string; size?: number }) => {
  const [qrSrc, setQrSrc] = useState<string>('');

  useEffect(() => {
    if (!text) return;
    QRCode.toDataURL(text, {
      margin: 1,
      width: 300,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    })
      .then(url => {
        setQrSrc(url);
      })
      .catch(err => {
        console.error('Failed to generate QR code', err);
      });
  }, [text]);

  if (!qrSrc) {
    return (
      <div style={{ width: size, height: size }} className="bg-slate-100 flex items-center justify-center rounded">
        <span className="text-[9px] text-slate-400">...</span>
      </div>
    );
  }

  return (
    <img
      src={qrSrc}
      alt="Student QR Code"
      style={{ width: size, height: size }}
      className="object-contain"
    />
  );
};

export default function HousingManagerPanel({ students, onRefreshStudents, currentUser, buildings = [], rooms = [], attendanceLogs = [] }: HousingManagerPanelProps) {
  const userBuildingIds = currentUser.buildingIds && currentUser.buildingIds.length > 0 
    ? currentUser.buildingIds 
    : (currentUser.buildingId ? [currentUser.buildingId] : []);

  const hasBuildingRestriction = userBuildingIds.length > 0;

  const matchesUserBuildings = (bldId: string) => {
    if (!hasBuildingRestriction) return true;
    return userBuildingIds.includes(bldId);
  };

  const getBuildingName = (id: string) => {
    const bld = buildings.find(b => b.id === id);
    return bld ? bld.name : id;
  };

  const [bldStudents, setBldStudents] = useState<Student[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [activeTab, setActiveTab] = useState<'inside' | 'outside'>('inside');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'leave'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [panelTab, setPanelTab] = useState<'students' | 'history' | 'attendance_report'>('students');
  const [printingAllLeaves, setPrintingAllLeaves] = useState<boolean>(false);

  // Attendance report states
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportBuildingId, setReportBuildingId] = useState('');
  const [reportSearchTerm, setReportSearchTerm] = useState('');
  const [printingAttendanceReport, setPrintingAttendanceReport] = useState<boolean>(false);

  useEffect(() => {
    if (userBuildingIds.length > 0 && !reportBuildingId) {
      setReportBuildingId(userBuildingIds[0]);
    } else if (buildings.length > 0 && !reportBuildingId) {
      setReportBuildingId(buildings[0].id);
    }
  }, [currentUser, buildings, userBuildingIds]);

  useEffect(() => {
    if (printingAttendanceReport) {
      const timer = setTimeout(() => {
        window.print();
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [printingAttendanceReport]);

  // Modals
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showDepartModal, setShowDepartModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [printingLeave, setPrintingLeave] = useState<LeaveRequest | null>(null);
  const [printingStudentHistory, setPrintingStudentHistory] = useState<{
    student: Student | null;
    studentLeaves: LeaveRequest[];
    studentName: string;
    studentId: string;
  } | null>(null);

  // Auto-print effect when individual leave or all leaves are prepared for printing
  useEffect(() => {
    if (printingLeave) {
      const timer = setTimeout(() => {
        window.print();
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [printingLeave]);

  useEffect(() => {
    if (printingAllLeaves) {
      const timer = setTimeout(() => {
        window.print();
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [printingAllLeaves]);

  useEffect(() => {
    if (printingStudentHistory) {
      const timer = setTimeout(() => {
        window.print();
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [printingStudentHistory]);

  // Departure Form States
  const [departureType, setDepartureType] = useState<'inside' | 'outside'>('inside');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [durationDays, setDurationDays] = useState(3);
  const [passportDelivered, setPassportDelivered] = useState(false);
  const [approvalLetter, setApprovalLetter] = useState('');
  const [destination, setDestination] = useState('');
  const [hostName, setHostName] = useState('');
  const [hostProvince, setHostProvince] = useState('');
  const [hostAddress, setHostAddress] = useState('');
  const [hostPhone, setHostPhone] = useState('');
  const [reason, setReason] = useState('');

  // Return Form States
  const [actualReturnDate, setActualReturnDate] = useState(new Date().toISOString().split('T')[0]);

  // Messages
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    filterStudents();
    fetchLeaves();
  }, [students, currentUser]);

  const filterStudents = () => {
    // Only show students belonging to the manager's assigned building(s)
    if (hasBuildingRestriction) {
      setBldStudents(students.filter(s => matchesUserBuildings(s.buildingId)));
    } else {
      setBldStudents(students); // fallback
    }
  };

  const fetchLeaves = async () => {
    try {
      const res = await fetch('/api/leaves');
      if (res.ok) {
        const data = await res.json();
        setLeaves(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Stats Calculations
  const currentlyDeparted = bldStudents.filter(s => s.status === 'leave').length;

  const getOverdueStudentsCount = () => {
    let count = 0;
    const today = new Date();
    bldStudents.forEach(s => {
      if (s.status === 'leave') {
        // Find latest departure request that has no actualReturnDate
        const dept = leaves.find(l => l.studentId === s.id && l.status === 'approved' && !l.actualReturnDate);
        if (dept && dept.endDate) {
          const expReturn = new Date(dept.endDate);
          if (expReturn < today) {
            count++;
          }
        }
      }
    });
    return count;
  };

  const overdueCount = getOverdueStudentsCount();

  const handleOpenDepart = (student: Student) => {
    setSelectedStudent(student);
    setDepartureType('inside');
    setStartDate(new Date().toISOString().split('T')[0]);
    setDurationDays(3);
    setPassportDelivered(false);
    setApprovalLetter('');
    setDestination('');
    setHostName('');
    setHostProvince('');
    setHostAddress('');
    setHostPhone('');
    setReason('');
    setError('');
    setMessage('');
    setShowDepartModal(true);
  };

  const handleOpenReturn = (student: Student) => {
    setSelectedStudent(student);
    setActualReturnDate(new Date().toISOString().split('T')[0]);
    setError('');
    setMessage('');
    setShowReturnModal(true);
  };

  const handleConfirmDeparture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    setError('');
    setMessage('');

    if (departureType === 'outside') {
      if (!passportDelivered) {
        setError('يجب تأكيد أنه تم تسليم جواز السفر المادي إلى الطالب من قبل الجامعة قبل إكمال المغادرة خارج العراق.');
        return;
      }
    } else {
      if (!approvalLetter || !destination || !hostName || !hostAddress || !hostPhone || !durationDays || !reason) {
        setError('يرجى تعبئة كافة التفاصيل المطلوبة لمغادرة داخل العراق وجميع الحقول إلزامية');
        return;
      }
    }

    setLoading(true);
    try {
      const payload = {
        studentId: selectedStudent.id,
        departureType,
        startDate,
        durationDays,
        passportDelivered,
        approvalLetter,
        destination,
        hostName,
        hostProvince: "", // deleted as requested
        hostAddress,
        hostPhone,
        reason: reason || (departureType === 'outside' ? "مغادرة خارج العراق" : "مغادرة داخل العراق"),
        requesterUsername: currentUser.username,
        requesterRole: currentUser.role
      };

      const res = await fetch('/api/leaves/depart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        setMessage('تم تسجيل المغادرة بنجاح وتحديث حالة الطالب في السكن');
        setTimeout(() => {
          setShowDepartModal(false);
          onRefreshStudents();
          fetchLeaves();
          // Trigger the printable receipt voucher view immediately
          if (data && data.departure) {
            setPrintingLeave(data.departure);
          }
        }, 1500);
      } else {
        const d = await res.json();
        setError(d.error || 'حدث خطأ أثناء المغادرة');
      }
    } catch (err) {
      setError('تعذر تسجيل المغادرة بسبب عطل في الشبكة');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await fetch('/api/leaves/return', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: selectedStudent.id,
          actualReturnDate,
          requesterUsername: currentUser.username,
          requesterRole: currentUser.role
        })
      });

      if (res.ok) {
        setMessage('تم تسجيل عودة الطالب بنجاح وإرجاعه لحالة النشاط بالسكن');
        setTimeout(() => {
          setShowReturnModal(false);
          onRefreshStudents();
          fetchLeaves();
        }, 1500);
      } else {
        const d = await res.json();
        setError(d.error || 'فشل تسجيل العودة');
      }
    } catch (err) {
      setError('حدث خطأ بالشبكة');
    } finally {
      setLoading(false);
    }
  };

  const getStudentLeaveDetails = (s: Student) => {
    const dept = leaves.find(l => l.studentId === s.id && l.status === 'approved' && !l.actualReturnDate);
    return dept;
  };

  // Filter students based on local search
  const filteredBldStudents = bldStudents.filter(s => {
    // Search filter
    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      const matchName = s.fullName.toLowerCase().includes(term);
      const matchId = s.id.toLowerCase().includes(term);
      const matchPass = s.passportNo?.toLowerCase().includes(term) || false;
      const matchNation = s.nationality?.toLowerCase().includes(term) || false;
      if (!matchName && !matchId && !matchPass && !matchNation) return false;
    }

    // Status filter
    if (statusFilter === 'active') return s.status === 'active';
    if (statusFilter === 'leave') return s.status === 'leave';
    return s.status !== 'transferred';
  });

  const currentlyActive = bldStudents.filter(s => s.status === 'active').length;
  const departedInside = bldStudents.filter(s => {
    if (s.status !== 'leave') return false;
    const leave = getStudentLeaveDetails(s);
    return leave?.departureType === 'inside';
  }).length;
  const departedOutside = bldStudents.filter(s => {
    if (s.status !== 'leave') return false;
    const leave = getStudentLeaveDetails(s);
    return leave?.departureType === 'outside' || !leave?.departureType;
  }).length;

  return (
    <div className="space-y-6" id="housing-manager-container">
      {/* Top Banner & Quick stats specific to building */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden text-right">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl"></div>
        <div>
          <span className="text-xs font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-3 py-1 rounded-full font-sans">
            بنايتك المنسوبة: {userBuildingIds.length > 0 ? userBuildingIds.map(id => getBuildingName(id)).join('، ') : 'كل البنايات'}
          </span>
          <h2 className="text-xl font-bold text-white mt-2 font-sans">تسجيل حركة ومغادرات الطلاب الوافدين</h2>
          <p className="text-slate-400 text-sm mt-1 leading-relaxed">
            تسجيل مغادرة الطلبة الوافدين (داخل/خارج العراق) ومتابعة التواريخ وتسجيل عودتهم للأقسام فوراً مع طباعة إثباتات المغادرة الرسمية.
          </p>
        </div>
      </div>

      {/* Grid of Statistics - Premium, high contrast, beautiful vibrant colors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Students */}
        <div className="bg-slate-900 border border-slate-800/80 hover:border-blue-500/30 rounded-xl p-4 shadow-md transition flex items-center gap-4 text-right">
          <div className="bg-blue-500/10 border border-blue-500/20 p-2.5 rounded-xl text-blue-400 shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400">إجمالي طلاب السجل</div>
            <div className="text-2xl font-extrabold text-blue-400 font-mono mt-1">{bldStudents.length}</div>
          </div>
        </div>

        {/* Active Students */}
        <div className="bg-slate-900 border border-slate-800/80 hover:border-emerald-500/30 rounded-xl p-4 shadow-md transition flex items-center gap-4 text-right">
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl text-emerald-400 shrink-0">
            <Home className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400">المتواجدين بالسكن</div>
            <div className="text-2xl font-extrabold text-emerald-400 font-mono mt-1">{currentlyActive}</div>
          </div>
        </div>

        {/* Departed Inside Iraq */}
        <div className="bg-slate-900 border border-slate-800/80 hover:border-amber-500/30 rounded-xl p-4 shadow-md transition flex items-center gap-4 text-right">
          <div className="bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-xl text-amber-400 shrink-0">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400">مغادرين داخل العراق</div>
            <div className="text-2xl font-extrabold text-amber-400 font-mono mt-1">{departedInside}</div>
          </div>
        </div>

        {/* Departed Outside Iraq */}
        <div className="bg-slate-900 border border-slate-800/80 hover:border-purple-500/30 rounded-xl p-4 shadow-md transition flex items-center gap-4 text-right">
          <div className="bg-purple-500/10 border border-purple-500/20 p-2.5 rounded-xl text-purple-400 shrink-0">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400">مغادرين خارج العراق</div>
            <div className="text-2xl font-extrabold text-purple-400 font-mono mt-1">{departedOutside}</div>
          </div>
        </div>

        {/* Overdue Returns */}
        <div className="bg-slate-900 border border-slate-800/80 hover:border-red-500/30 rounded-xl p-4 shadow-md transition flex items-center gap-4 text-right col-span-1">
          <div className="bg-red-500/10 border border-red-500/20 p-2.5 rounded-xl text-red-400 shrink-0">
            <AlertTriangle className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400">متأخرين عن العودة</div>
            <div className="text-2xl font-extrabold text-red-400 font-mono mt-1">{overdueCount}</div>
          </div>
        </div>
      </div>

      {/* Primary Sub-Navigation Tabs */}
      <div className="flex border-b border-slate-800 gap-1 mt-2 print:hidden">
        <button
          onClick={() => setPanelTab('students')}
          className={`pb-3 px-6 text-sm font-bold transition flex items-center gap-2 ${
            panelTab === 'students'
              ? 'border-b-2 border-blue-500 text-blue-400 font-black'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Building className="h-4 w-4" />
          <span>إدارة ومتابعة طلبة المجمع الحاليين</span>
        </button>
        <button
          onClick={() => setPanelTab('history')}
          className={`pb-3 px-6 text-sm font-bold transition flex items-center gap-2 ${
            panelTab === 'history'
              ? 'border-b-2 border-blue-500 text-blue-400 font-black'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          <span>سجل حركة الإجازات والمغادرات الشامل ({leaves.filter(l => matchesUserBuildings(l.buildingId)).length})</span>
        </button>
        <button
          onClick={() => setPanelTab('attendance_report')}
          className={`pb-3 px-6 text-sm font-bold transition flex items-center gap-2 ${
            panelTab === 'attendance_report'
              ? 'border-b-2 border-blue-500 text-blue-400 font-black'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <CheckSquare className="h-4 w-4 text-emerald-500" />
          <span>تقارير حضور وانصراف حسب التاريخ</span>
        </button>
      </div>

      {panelTab === 'students' && (
        <>
          {/* Filter tab & search buttons */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row justify-between items-center gap-4 text-right print:hidden">
            {/* Real-time search box */}
            <div className="relative w-full md:w-96">
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                <Search className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="ابحث باسم الطالب، رقم الجواز، أو الجنسية..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-10 pl-4 py-2 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500 transition text-right font-sans"
              />
            </div>

            <div className="flex gap-2 w-full md:w-auto overflow-x-auto scrollbar-none">
              {[
                { id: 'all', label: 'جميع طلاب المجمع' },
                { id: 'active', label: 'المتواجدين بالسكن حالياً' },
                { id: 'leave', label: 'المغادرين (خارج السكن)' }
              ].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => setStatusFilter(opt.id as any)}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition shrink-0 ${
                    statusFilter === opt.id
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Students list */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <table className="w-full border-collapse text-right text-sm">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950 text-slate-400 text-xs font-sans">
                  <th className="p-4">اسم الطالب</th>
                  <th className="p-4">الغرفة والسرير</th>
                  <th className="p-4">حالة التواجد</th>
                  <th className="p-4">تفاصيل المغادرة</th>
                  <th className="p-4 text-left">الإجراءات والسجل</th>
                </tr>
              </thead>
              <tbody>
                {filteredBldStudents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-500 text-xs font-sans">
                      لا يوجد طلاب يطابقون خيارات البحث والتصفية المحددة حالياً.
                    </td>
                  </tr>
                ) : (
                  filteredBldStudents.map(s => {
                    const currentLeave = getStudentLeaveDetails(s);
                    const isOverdue = s.status === 'leave' && currentLeave && new Date(currentLeave.endDate) < new Date();
                    return (
                      <tr key={s.id} className="border-b border-slate-800/50 hover:bg-slate-950/30 text-white transition">
                        <td className="p-4 font-semibold text-slate-200">
                          <div>{s.fullName}</div>
                          <div className="text-xs text-slate-500 font-mono mt-0.5">{s.id} | {s.nationality}</div>
                        </td>
                        <td className="p-4 font-sans text-xs text-slate-400">
                          غرفة {s.roomId ? s.roomId.replace('RM-', '') : '—'} | سرير {s.bedNo}
                        </td>
                        <td className="p-4">
                          {s.status === 'active' ? (
                            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full text-xs font-sans font-medium">
                              داخل السكن (نشط)
                            </span>
                          ) : (
                            <span className={`px-2.5 py-1 rounded-full text-xs font-sans font-medium ${
                              isOverdue
                                ? 'bg-red-500/10 text-red-400 border border-red-500/20 animate-pulse'
                                : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            }`}>
                              {isOverdue ? 'متأخر عن العودة!' : 'مغادر خارج السكن'}
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          {s.status === 'leave' && currentLeave ? (
                            <div className="space-y-1">
                              <span className="text-xs text-blue-400 block font-semibold">
                                {currentLeave.departureType === 'outside' ? '✈️ خارج العراق' : '🚗 داخل العراق'}
                              </span>
                              <span className="text-xs text-slate-400 block">
                                تاريخ الخروج: {currentLeave.startDate} | المتوقع: {currentLeave.endDate}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-600 font-sans">—</span>
                          )}
                        </td>
                        <td className="p-4 text-left">
                          {s.status === 'active' ? (
                            <div className="flex items-center gap-2 justify-end">
                              <button
                                onClick={() => {
                                  const studLeaves = leaves
                                    .filter(item => item.studentId === s.id)
                                    .sort((a, b) => b.startDate.localeCompare(a.startDate));
                                  setPrintingStudentHistory({
                                    student: s,
                                    studentLeaves: studLeaves,
                                    studentName: s.fullName,
                                    studentId: s.id
                                  });
                                }}
                                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-xs font-medium py-1.5 px-2.5 rounded-lg transition flex items-center gap-1.5 font-sans"
                                title="طباعة السجل الكامل لحركات الطالب"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                <span>سجل الحركات</span>
                              </button>
                              <button
                                onClick={() => handleOpenDepart(s)}
                                id={`depart-btn-${s.id}`}
                                className="bg-blue-600/20 hover:bg-blue-600 border border-blue-500/30 hover:border-blue-500 text-blue-400 hover:text-white text-xs font-medium py-1.5 px-3 rounded-lg transition"
                              >
                                تسجيل مغادرة
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 justify-end">
                              <button
                                onClick={() => {
                                  const studLeaves = leaves
                                    .filter(item => item.studentId === s.id)
                                    .sort((a, b) => b.startDate.localeCompare(a.startDate));
                                  setPrintingStudentHistory({
                                    student: s,
                                    studentLeaves: studLeaves,
                                    studentName: s.fullName,
                                    studentId: s.id
                                  });
                                }}
                                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-xs font-medium py-1.5 px-2.5 rounded-lg transition flex items-center gap-1.5 font-sans"
                                title="طباعة السجل الكامل لحركات الطالب"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                <span>سجل الحركات</span>
                              </button>
                              <button
                                onClick={() => {
                                  const currentLeave = getStudentLeaveDetails(s);
                                  if (currentLeave) {
                                    setPrintingLeave(currentLeave);
                                  } else {
                                    setPrintingLeave({
                                      id: `LR-${Date.now()}`,
                                      studentId: s.id,
                                      studentName: s.fullName,
                                      buildingId: s.buildingId,
                                      type: 'other',
                                      startDate: new Date().toISOString().split('T')[0],
                                      endDate: new Date().toISOString().split('T')[0],
                                      status: 'approved',
                                      reason: 'مغادرة مسجلة في السكن',
                                      createdAt: new Date().toISOString(),
                                      departureType: 'inside'
                                    });
                                  }
                                }}
                                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-xs font-medium py-1.5 px-2.5 rounded-lg transition flex items-center gap-1.5 font-sans"
                                title="طباعة وصل مغادرة الطالب"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                <span>طباعة وصل</span>
                              </button>
                              <button
                                onClick={() => handleOpenReturn(s)}
                                id={`return-btn-${s.id}`}
                                className="bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/30 hover:border-emerald-500 text-emerald-400 hover:text-white text-xs font-medium py-1.5 px-3 rounded-lg transition"
                              >
                                تسجيل عودة
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {panelTab === 'history' && (
        <>
          {/* History Search and Comprehensive print report header */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row justify-between items-center gap-4 text-right print:hidden">
            <div className="relative w-full md:w-96">
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                <Search className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="ابحث باسم الطالب، رقم الجواز، أو الوجهة..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-10 pl-4 py-2 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500 transition text-right font-sans"
              />
            </div>

            <button
              onClick={() => setPrintingAllLeaves(true)}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-lg shadow-blue-500/10 flex items-center gap-2 font-sans transition shrink-0"
            >
              <Printer className="h-4 w-4" />
              <span>طباعة تقرير السجل الشامل لكافة المغادرين</span>
            </button>
          </div>

          {/* Historical leaves list */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <table className="w-full border-collapse text-right text-sm">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950 text-slate-400 text-xs font-sans">
                  <th className="p-4">اسم الطالب</th>
                  <th className="p-4">نوع وتفاصيل المغادرة</th>
                  <th className="p-4">تاريخ الخروج / المتوقع</th>
                  <th className="p-4">تاريخ العودة الفعلي</th>
                  <th className="p-4">تفاصيل الوجهة أو الجواز</th>
                  <th className="p-4">حالة الإجازة</th>
                  <th className="p-4 text-left">طباعة</th>
                </tr>
              </thead>
              <tbody>
                {leaves.filter(l => {
                  if (!matchesUserBuildings(l.buildingId)) return false;
                  if (searchTerm.trim() !== '') {
                    const term = searchTerm.toLowerCase();
                    const matchName = l.studentName.toLowerCase().includes(term);
                    const matchId = l.studentId.toLowerCase().includes(term);
                    const matchReason = l.reason?.toLowerCase().includes(term) || false;
                    const matchDest = l.destination?.toLowerCase().includes(term) || false;
                    return matchName || matchId || matchReason || matchDest;
                  }
                  return true;
                }).length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500 text-xs font-sans">
                      لا توجد مغادرات مسجلة تطابق خيارات البحث حالياً.
                    </td>
                  </tr>
                ) : (
                  leaves.filter(l => {
                    if (!matchesUserBuildings(l.buildingId)) return false;
                    if (searchTerm.trim() !== '') {
                      const term = searchTerm.toLowerCase();
                      const matchName = l.studentName.toLowerCase().includes(term);
                      const matchId = l.studentId.toLowerCase().includes(term);
                      const matchReason = l.reason?.toLowerCase().includes(term) || false;
                      const matchDest = l.destination?.toLowerCase().includes(term) || false;
                      return matchName || matchId || matchReason || matchDest;
                    }
                    return true;
                  }).map(l => {
                    const isOverdue = !l.actualReturnDate && new Date(l.endDate) < new Date();
                    return (
                      <tr key={l.id} className="border-b border-slate-800/50 hover:bg-slate-950/30 text-white transition">
                        <td className="p-4 font-semibold text-slate-200">
                          <div>{l.studentName}</div>
                          <div className="text-xs text-slate-500 font-sans mt-0.5">{l.studentId} | {getBuildingName(l.buildingId)}</div>
                        </td>
                        <td className="p-4">
                          <span className={`text-xs font-bold ${l.departureType === 'outside' ? 'text-purple-400' : 'text-amber-400'}`}>
                            {l.departureType === 'outside' ? '✈️ خارج العراق' : '🚗 داخل العراق'}
                          </span>
                        </td>
                        <td className="p-4 font-sans text-xs text-slate-400">
                          <div>{l.startDate}</div>
                          <div className="text-[10px] text-slate-500">المتوقع: {l.endDate}</div>
                        </td>
                        <td className="p-4 font-sans text-xs text-slate-300">
                          {l.actualReturnDate ? (
                            <span className="text-emerald-400 font-bold">{l.actualReturnDate}</span>
                          ) : (
                            <span className="text-slate-500">— لم يعد بعد —</span>
                          )}
                        </td>
                        <td className="p-4 text-xs text-slate-400 max-w-[200px] truncate" title={l.reason}>
                          {l.departureType === 'outside' ? (
                            <span className="text-purple-400 font-bold">تم تسليم الجواز للطالب</span>
                          ) : (
                            <span>{l.destination || l.reason}</span>
                          )}
                        </td>
                        <td className="p-4">
                          {l.actualReturnDate ? (
                            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full text-xs font-medium">
                              عاد للسكن بنجاح
                            </span>
                          ) : isOverdue ? (
                            <span className="bg-red-500/10 text-red-400 border border-red-500/20 px-2.5 py-1 rounded-full text-xs font-medium animate-pulse">
                              متأخر عن العودة!
                            </span>
                          ) : (
                            <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2.5 py-1 rounded-full text-xs font-medium">
                              مغادر حالياً
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-left">
                          <button
                            onClick={() => {
                              const studObj = students.find(s => s.id === l.studentId) || null;
                              const studLeaves = leaves
                                .filter(item => item.studentId === l.studentId)
                                .sort((a, b) => b.startDate.localeCompare(a.startDate));
                              setPrintingStudentHistory({
                                student: studObj,
                                studentLeaves: studLeaves,
                                studentName: l.studentName,
                                studentId: l.studentId
                              });
                            }}
                            className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-xs font-medium py-1.5 px-3 rounded-lg transition flex items-center gap-1.5 font-sans animate-pulse-subtle"
                            title="طباعة السجل الكامل لحركات الطالب"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>طباعة السجل</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {panelTab === 'attendance_report' && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row justify-between items-center gap-4 text-right print:hidden">
            <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
              {/* Date Filter */}
              <div className="flex flex-col gap-1.5 w-full md:w-auto">
                <label className="text-xs text-slate-400 font-medium font-sans">تاريخ التقرير:</label>
                <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-white">
                  <Calendar className="h-4 w-4 text-blue-500" />
                  <input
                    type="date"
                    value={reportDate}
                    onChange={e => setReportDate(e.target.value)}
                    className="bg-transparent text-xs font-mono focus:outline-none text-right"
                  />
                </div>
              </div>

              {/* Building Filter */}
              <div className="flex flex-col gap-1.5 w-full md:w-auto">
                <label className="text-xs text-slate-400 font-medium font-sans">المجمع السكني:</label>
                <select
                  value={reportBuildingId}
                  onChange={e => setReportBuildingId(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-blue-500 transition font-sans"
                >
                  {buildings.filter(b => matchesUserBuildings(b.id)).map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              {/* Search filter inside report */}
              <div className="flex flex-col gap-1.5 w-full md:w-auto">
                <label className="text-xs text-slate-400 font-medium font-sans">البحث في التقرير:</label>
                <div className="relative">
                  <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                    <Search className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    value={reportSearchTerm}
                    onChange={e => setReportSearchTerm(e.target.value)}
                    placeholder="ابحث باسم الطالب..."
                    className="bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-4 py-2.5 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500 transition text-right font-sans w-full md:w-64"
                  />
                </div>
              </div>
            </div>

            {/* Print Action */}
            <div className="w-full md:w-auto flex justify-end">
              <button
                onClick={() => setPrintingAttendanceReport(true)}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-3 px-6 rounded-xl transition flex items-center gap-2 shadow-lg shadow-blue-600/10 font-sans"
              >
                <Printer className="h-4 w-4" />
                <span>طباعة تقرير الحضور والغياب للمجمع</span>
              </button>
            </div>
          </div>

          {/* Report Statistics Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-4 text-right">
              <div className="bg-blue-500/10 border border-blue-500/20 p-2.5 rounded-xl text-blue-400 shrink-0">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-400 font-sans">العدد الكلي للطلبة بالمجمع</div>
                <div className="text-2xl font-extrabold text-blue-400 font-mono mt-1">
                  {students.filter(s => s.buildingId === (reportBuildingId || userBuildingIds[0] || (buildings[0]?.id || '')) && s.status !== 'transferred').length}
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-4 text-right">
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl text-emerald-400 shrink-0">
                <Home className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-400 font-sans">إجمالي الحضور اليومي</div>
                <div className="text-2xl font-extrabold text-emerald-400 font-mono mt-1">
                  {attendanceLogs.filter(log => log.date === reportDate && log.buildingId === (reportBuildingId || userBuildingIds[0] || (buildings[0]?.id || '')) && log.status === 'present').length}
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-4 text-right">
              <div className="bg-red-500/10 border border-red-500/20 p-2.5 rounded-xl text-red-400 shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-400 font-sans">إجمالي الغياب الميداني</div>
                <div className="text-2xl font-extrabold text-red-400 font-mono mt-1">
                  {attendanceLogs.filter(log => log.date === reportDate && log.buildingId === (reportBuildingId || userBuildingIds[0] || (buildings[0]?.id || '')) && log.status === 'absent').length}
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-4 text-right">
              <div className="bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-xl text-amber-400 shrink-0">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-400 font-sans">مغادرين بإجازة رسمية</div>
                <div className="text-2xl font-extrabold text-amber-400 font-mono mt-1">
                  {attendanceLogs.filter(log => log.date === reportDate && log.buildingId === (reportBuildingId || userBuildingIds[0] || (buildings[0]?.id || '')) && log.status === 'leave').length}
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-4 text-right">
              <div className="bg-slate-850 border border-slate-800 p-2.5 rounded-xl text-slate-400 shrink-0">
                <Info className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-400 font-sans">غرف لم يتم رصدها اليوم</div>
                <div className="text-2xl font-extrabold text-slate-400 font-mono mt-1">
                  {(() => {
                    const bldId = reportBuildingId || userBuildingIds[0] || (buildings[0]?.id || '');
                    const bldRooms = rooms.filter(r => r.buildingId === bldId);
                    const loggedRoomIds = new Set(attendanceLogs.filter(log => log.date === reportDate && log.buildingId === bldId).map(log => log.roomId));
                    // A room is considered not fully logged if there are active students in it but no logs for that room yet
                    const bldStudents = students.filter(s => s.buildingId === bldId && s.status !== 'transferred' && s.roomId);
                    const uniqueActiveRooms = Array.from(new Set(bldStudents.map(s => s.roomId)));
                    const unmarkedRooms = uniqueActiveRooms.filter(rId => !loggedRoomIds.has(rId));
                    return unmarkedRooms.length;
                  })()}
                </div>
              </div>
            </div>
          </div>

          {/* Report Data Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 border-b border-slate-800 bg-slate-950/30 flex justify-between items-center">
              <h3 className="text-sm font-bold text-white font-sans flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-blue-500" />
                <span>سجل كشف حضور ومغادرات المجمع السكني لتاريخ {reportDate}</span>
              </h3>
              <span className="text-xs text-slate-400 bg-slate-950 px-3 py-1 rounded-full border border-slate-800 font-mono">
                {getBuildingName(reportBuildingId || userBuildingIds[0] || (buildings[0]?.id || ''))}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/50 text-slate-400 text-xs font-bold font-sans">
                    <th className="p-4">اسم الطالب الكامل</th>
                    <th className="p-4">الجنسية</th>
                    <th className="p-4 text-center">رقم الشقة</th>
                    <th className="p-4 text-center">رقم الغرفة</th>
                    <th className="p-4 text-center">حالة الحضور</th>
                    <th className="p-4">ملاحظات الباحث الاجتماعي / المشرف</th>
                    <th className="p-4">رصد بواسطة</th>
                    <th className="p-4 text-center">وقت الرصد</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {(() => {
                    const bldId = reportBuildingId || userBuildingIds[0] || (buildings[0]?.id || '');
                    const bldStudents = students.filter(s => s.buildingId === bldId && s.status !== 'transferred');
                    const filtered = bldStudents.filter(s => {
                      if (reportSearchTerm.trim() !== '') {
                        return s.fullName.toLowerCase().includes(reportSearchTerm.toLowerCase());
                      }
                      return true;
                    });

                    if (filtered.length === 0) {
                      return (
                        <tr>
                          <td colSpan={8} className="p-8 text-center text-slate-500 text-xs font-sans">
                            لا يوجد طلاب يطابقون خيارات البحث في هذا المجمع.
                          </td>
                        </tr>
                      );
                    }

                    const bldLogsForDate = attendanceLogs.filter(log => log.date === reportDate && log.buildingId === bldId);

                    return filtered.map(student => {
                      const log = bldLogsForDate.find(l => l.studentId === student.id);
                      return (
                        <tr key={student.id} className="hover:bg-slate-950/20 text-xs text-white transition">
                          <td className="p-4 font-semibold text-slate-200 font-sans">
                            {student.fullName}
                          </td>
                          <td className="p-4 text-slate-400 font-sans">
                            {student.nationality}
                          </td>
                          <td className="p-4 text-center text-slate-300 font-mono">
                            {student.apartment || '—'}
                          </td>
                          <td className="p-4 text-center text-slate-300 font-mono">
                            {student.roomId ? student.roomId.replace('RM-', '') : '—'}
                          </td>
                          <td className="p-4 text-center">
                            {log ? (
                              log.status === 'present' ? (
                                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded text-[11px] font-sans">
                                  ✓ حاضر
                                </span>
                              ) : log.status === 'absent' ? (
                                <span className="bg-red-500/10 text-red-400 border border-red-500/20 px-2.5 py-0.5 rounded text-[11px] font-sans font-bold">
                                  ✗ غائب
                                </span>
                              ) : (
                                <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded text-[11px] font-sans">
                                  ✈ مجاز
                                </span>
                              )
                            ) : student.status === 'leave' ? (
                              <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded text-[11px] font-sans">
                                ✈ مجاز (خارج السكن)
                              </span>
                            ) : (
                              <span className="bg-slate-800 text-slate-400 px-2.5 py-0.5 rounded text-[11px] font-sans">
                                معلق (لم يرصد)
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-slate-400 max-w-[200px] truncate font-sans" title={log?.notes}>
                            {log?.notes || '—'}
                          </td>
                          <td className="p-4 text-slate-400 font-sans">
                            {log?.recordedBy || '—'}
                          </td>
                          <td className="p-4 text-center text-slate-500 font-mono">
                            {log?.createdAt ? new Date(log.createdAt).toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' }) : '—'}
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Register Departure Modal */}
      {showDepartModal && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950/50">
              <h3 className="text-lg font-bold text-white font-sans flex items-center gap-2">
                <LogOut className="text-blue-500 h-5 w-5" />
                تسجيل مغادرة للطالب: {selectedStudent.fullName}
              </h3>
              <button onClick={() => setShowDepartModal(false)} className="text-slate-400 hover:text-white text-2xl">&times;</button>
            </div>

            <form onSubmit={handleConfirmDeparture} className="p-6 space-y-6">
              {message && (
                <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-xl text-sm font-sans animate-fade-in">
                  <CheckCircle className="h-4 w-4" />
                  <span>{message}</span>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-sm font-sans animate-fade-in">
                  <AlertTriangle className="h-4 w-4" />
                  <span>{error}</span>
                </div>
              )}

              {/* Departure type selection */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">جهة المغادرة *</label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setDepartureType('inside')}
                    className={`p-3 rounded-xl border text-sm font-medium transition ${
                      departureType === 'inside'
                        ? 'bg-blue-600/10 border-blue-500 text-blue-400 shadow-inner'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    مغادرة داخل العراق
                  </button>
                  <button
                    type="button"
                    onClick={() => setDepartureType('outside')}
                    className={`p-3 rounded-xl border text-sm font-medium transition ${
                      departureType === 'outside'
                        ? 'bg-blue-600/10 border-blue-500 text-blue-400 shadow-inner'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    مغادرة خارج العراق
                  </button>
                </div>
              </div>

              {/* Common Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">تاريخ بدء المغادرة *</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm font-mono focus:outline-none"
                  />
                </div>
                {departureType === 'inside' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-2">مدة المغادرة بالأيام (كم يوم) *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={120}
                      value={durationDays}
                      onChange={e => setDurationDays(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm font-mono focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Specific fields for Outside Iraq */}
              {departureType === 'outside' && (
                <div className="bg-slate-950 p-4 border border-slate-800 rounded-xl space-y-4">
                  <span className="text-xs text-blue-400 font-semibold flex items-center gap-1">
                    <Info className="h-3.5 w-3.5" />
                    المتطلبات القانونية للمغادرة الخارجية
                  </span>
                  
                  <label className="flex items-center gap-3 cursor-pointer p-2 hover:bg-slate-900 rounded-lg transition">
                    <input
                      type="checkbox"
                      checked={passportDelivered}
                      onChange={e => setPassportDelivered(e.target.checked)}
                      className="accent-blue-600 h-4 w-4"
                    />
                    <span className="text-sm text-slate-300 select-none">تم تسليم جواز السفر الأصلي إلى الطالب من قبل الجامعة لغرض السفر خارج العراق *</span>
                  </label>
                </div>
              )}

              {/* Specific fields for Inside Iraq */}
              {departureType === 'inside' && (
                <div className="space-y-4 bg-slate-950 p-5 rounded-2xl border border-slate-800">
                  <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1">
                    <MapPin className="h-4 w-4 text-cyan-500" />
                    بيانات كتاب الموافقة والشخص المغادر إليه
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-2">بيانات كتاب الموافقة الصادر *</label>
                      <input
                        type="text"
                        required
                        value={approvalLetter}
                        onChange={e => setApprovalLetter(e.target.value)}
                        placeholder="مثال: كتاب موافقة رقم 4022 بتاريخ..."
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-2">تفاصيل الوجهة المغادر إليها (المدينة/الجهة) *</label>
                      <input
                        type="text"
                        required
                        value={destination}
                        onChange={e => setDestination(e.target.value)}
                        placeholder="مثال: محافظة النجف - فندق قصر الضيافة"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-2">اسم الشخص المغادر إليه (الاسم الثلاثي) *</label>
                      <input
                        type="text"
                        required
                        value={hostName}
                        onChange={e => setHostName(e.target.value)}
                        placeholder="مثال: علي مرتضى المياحي"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-2">رقم هاتف الشخص المغادر إليه *</label>
                      <input
                        type="text"
                        required
                        value={hostPhone}
                        onChange={e => setHostPhone(e.target.value)}
                        placeholder="مثال: +9647801234567"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-2">عنوان الإقامة والشخص المغادر إليه بالتفصيل *</label>
                      <input
                        type="text"
                        required
                        value={hostAddress}
                        onChange={e => setHostAddress(e.target.value)}
                        placeholder="مثال: حي الحنانة - شارع البريد - زقاق الميدان - قرب مجمع الهدى"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">أسباب وتفاصيل إضافية للمغادرة *</label>
                <textarea
                  required
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  placeholder="اكتب أسباب وتفاصيل إضافية للمغادرة بالتفصيل كحقل إلزامي..."
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-white placeholder-slate-600 text-sm focus:outline-none"
                />
              </div>

              {/* Submit panel */}
              <div className="pt-4 border-t border-slate-800 flex justify-end gap-2 bg-slate-950/20 -mx-6 -mb-6 p-6">
                <button
                  type="button"
                  onClick={() => setShowDepartModal(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium py-2 px-5 rounded-xl transition"
                >
                  إلغاء التراجع
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium py-2 px-6 rounded-xl transition shadow-lg shadow-blue-600/10"
                >
                  {loading ? 'جاري المغادرة...' : 'تأكيد تسجيل المغادرة'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Register Return Modal */}
      {showReturnModal && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full shadow-2xl">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950/50">
              <h3 className="text-lg font-bold text-white font-sans">تسجيل عودة الطالب: {selectedStudent.fullName}</h3>
              <button onClick={() => setShowReturnModal(false)} className="text-slate-400 hover:text-white text-2xl">&times;</button>
            </div>

            <form onSubmit={handleConfirmReturn} className="p-6 space-y-4">
              {message && (
                <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-xl text-sm font-sans animate-fade-in">
                  <CheckCircle className="h-4 w-4" />
                  <span>{message}</span>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-sm font-sans animate-fade-in">
                  <AlertTriangle className="h-4 w-4" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">تاريخ العودة الفعلي للأقسام *</label>
                <input
                  type="date"
                  required
                  value={actualReturnDate}
                  onChange={e => setActualReturnDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm font-mono focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-2 bg-slate-950/20 -mx-6 -mb-6 p-6">
                <button
                  type="button"
                  onClick={() => setShowReturnModal(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium py-2 px-5 rounded-xl"
                >
                  إلغاء التراجع
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-medium py-2 px-6 rounded-xl transition"
                >
                  {loading ? 'جاري المعالجة...' : 'تسجيل وتأكيد العودة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Leave Receipt (Half A4 size report) */}
      {printingLeave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-md overflow-y-auto printable-document-modal-backdrop print:absolute print:inset-0 print:bg-white print:p-0 print:m-0" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-6 print:border-0 print:bg-white print:text-black print:p-0 print:shadow-none print:w-full print:max-w-none">
            
            {/* Header / Sidebar for controls in view mode */}
            <div className="flex justify-between items-center bg-slate-950/60 p-4 -mx-6 -mt-6 border-b border-slate-800 rounded-t-3xl print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="text-blue-500 h-5 w-5" />
                <h3 className="text-sm font-bold text-white font-sans">معاينة وطباعة وصل مغادرة الطالب الوافد</h3>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold py-1.5 px-4 rounded-xl transition flex items-center gap-1 shadow-lg shadow-blue-600/10"
                >
                  <Printer className="h-4 w-4" />
                  <span>بدء الطباعة الآن</span>
                </button>
                <button
                  onClick={() => setPrintingLeave(null)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold py-1.5 px-3 rounded-xl transition"
                >
                  إغلاق النافذة
                </button>
              </div>
            </div>

            {/* Print Content - Half A4 Page layout */}
            <div className="printable-document-sheet bg-white text-slate-950 p-6 rounded-2xl border border-slate-300 shadow-inner print:shadow-none print:border-0 print:p-2 w-full mx-auto" style={{ direction: 'rtl' }}>
              {/* Official Header */}
              <div className="flex justify-between items-center border-b-2 border-slate-800 pb-3 mb-4">
                <div className="flex items-center gap-3">
                  {/* Decorative Emblem or Simple Flag Placeholder */}
                  <div className="w-10 h-10 border border-slate-400 bg-slate-50 flex flex-col items-center justify-center rounded">
                    <span className="text-[14px] font-black text-slate-800 font-sans">IQ</span>
                  </div>
                  <div className="text-right font-sans leading-snug">
                    <h1 className="text-xs font-black text-slate-950">جمهورية العراق</h1>
                    <h2 className="text-[10px] font-bold text-slate-700">وزارة التعليم العالي والبحث العلمي</h2>
                    <h3 className="text-[9px] text-slate-600">شعبة شؤون الأقسام الداخلية الوافدة</h3>
                  </div>
                </div>
                <div className="text-center font-sans">
                  <h2 className="text-xs font-black text-slate-950 bg-slate-100 border border-slate-300 px-3 py-1 rounded">
                    وصل مغادرة مؤقتة للطالب الوافد
                  </h2>
                  <p className="text-[8px] text-slate-500 mt-1 font-mono">
                    ID: DS-LEAVE-{printingLeave.id?.substring(0, 8).toUpperCase()}
                  </p>
                </div>
                <div className="text-left space-y-0.5 text-[9px] font-mono leading-relaxed font-semibold">
                  <p>تاريخ الطباعة: {new Date().toLocaleDateString('ar-IQ')}</p>
                  <p>نوع المغادرة: {printingLeave.departureType === 'outside' ? 'خارج جمهورية العراق' : 'داخل جمهورية العراق'}</p>
                  <p>الصفة القانونية: مغادرة مرخصة</p>
                </div>
              </div>

              {/* Student details table */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-[10px] font-extrabold text-slate-900 border-r-4 border-blue-600 pr-1.5 mb-2 bg-slate-50 py-0.5 font-sans">
                    أولاً: تفاصيل الطالب الوافد المغادر
                  </h4>
                  <table className="w-full text-[10px] border-collapse border border-slate-300 font-sans text-right">
                    <tbody>
                      <tr>
                        <td className="border border-slate-300 bg-slate-50 p-1.5 font-bold w-1/4">اسم الطالب الكامل</td>
                        <td className="border border-slate-300 p-1.5 w-1/4 font-extrabold text-slate-900">{printingLeave.studentName}</td>
                        <td className="border border-slate-300 bg-slate-50 p-1.5 font-bold w-1/4">رقم التعريف الجامعي</td>
                        <td className="border border-slate-300 p-1.5 w-1/4 font-mono">{printingLeave.studentId}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 bg-slate-50 p-1.5 font-bold">بناية السكن الحالية</td>
                        <td className="border border-slate-300 p-1.5">{getBuildingName(printingLeave.buildingId) || '—'}</td>
                        <td className="border border-slate-300 bg-slate-50 p-1.5 font-bold">جهة وتفاصيل المغادرة</td>
                        <td className="border border-slate-300 p-1.5 font-semibold text-slate-800">
                          {printingLeave.departureType === 'outside' ? '✈️ خارج العراق' : '🚗 داخل العراق'}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 bg-slate-50 p-1.5 font-bold">تاريخ الخروج المعتمد</td>
                        <td className="border border-slate-300 p-1.5 font-mono text-blue-700 font-semibold">{printingLeave.startDate}</td>
                        <td className="border border-slate-300 bg-slate-50 p-1.5 font-bold">تاريخ العودة المفترض</td>
                        <td className="border border-slate-300 p-1.5 font-mono text-red-600 font-semibold">{printingLeave.endDate}</td>
                      </tr>
                      {printingLeave.departureType === 'outside' && (
                        <tr>
                          <td className="border border-slate-300 bg-slate-50 p-1.5 font-bold">تسليم جواز السفر المادي</td>
                          <td className="border border-slate-300 p-1.5 font-extrabold text-emerald-700" colSpan={3}>
                            ✓ نعم - تم تسليم جواز السفر الأصلي للطالب من قبل الجامعة لغرض السفر خارج العراق.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Specific destinations / hosting details */}
                {printingLeave.departureType === 'inside' && (
                  <div>
                    <h4 className="text-[10px] font-extrabold text-slate-900 border-r-4 border-blue-600 pr-1.5 mb-2 bg-slate-50 py-0.5 font-sans">
                      ثانياً: تفاصيل وجهة السكن داخل العراق ومعلومات المضيف
                    </h4>
                    <table className="w-full text-[10px] border-collapse border border-slate-300 font-sans text-right">
                      <tbody>
                        <tr>
                          <td className="border border-slate-300 bg-slate-50 p-1.5 font-bold w-1/4">بيانات كتاب الموافقة</td>
                          <td className="border border-slate-300 p-1.5 w-1/4 font-semibold">{approvalLetter || 'كتاب رسمي معتمد من الشعبة'}</td>
                          <td className="border border-slate-300 bg-slate-50 p-1.5 font-bold w-1/4">تفاصيل الوجهة والمدينة</td>
                          <td className="border border-slate-300 p-1.5 w-1/4 font-semibold">{destination || '—'}</td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 bg-slate-50 p-1.5 font-bold">اسم الشخص المغادر إليه</td>
                          <td className="border border-slate-300 p-1.5 font-semibold">{hostName || '—'}</td>
                          <td className="border border-slate-300 bg-slate-50 p-1.5 font-bold">رقم هاتف الشخص المضيف</td>
                          <td className="border border-slate-300 p-1.5 font-mono font-semibold">{hostPhone || '—'}</td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 bg-slate-50 p-1.5 font-bold">عنوان الإقامة بالتفصيل</td>
                          <td className="border border-slate-300 p-1.5" colSpan={3}>{hostAddress || '—'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Reason & notes */}
                <div>
                  <h4 className="text-[10px] font-extrabold text-slate-900 border-r-4 border-blue-600 pr-1.5 mb-2 bg-slate-50 py-0.5 font-sans">
                    ثالثاً: مبررات المغادرة والملاحظات الإدارية
                  </h4>
                  <div className="border border-slate-300 p-2 rounded bg-slate-50 text-[10px] leading-relaxed text-slate-800 text-justify font-sans">
                    {printingLeave.reason || 'مغادرة مؤقتة مصرح بها ومرخصة رسمياً من قسم الإسكان للأسباب المذكورة بطلب الطالب.'}
                  </div>
                </div>
              </div>

              {/* Legal Notice & Responsibility */}
              <div className="bg-slate-50 p-2 rounded border border-slate-200 text-right mt-3 font-sans">
                <h5 className="text-[9px] font-black text-slate-800">تعهد وإقرار الطالب الوافد:</h5>
                <p className="text-[8px] text-slate-600 leading-normal text-justify">
                  أتعهد أنا الطالب الوافد المذكور أعلاه بالالتزام بالعودة للسكن الجامعي في الموعد المحدد لانتهاء مغادرتي، وفي حال التأخر دون عذر قاهر وموافقة خطية مسبقة، أتحمل كامل التبعات والجزاءات القانونية والإدارية المنصوص عليها في تعليمات الأقسام الداخلية.
                </p>
                <div className="flex justify-between items-center pt-2 text-[8px] font-bold text-slate-700">
                  <span>توقيع الطالب الوافد: .......................................</span>
                  <span>توقيع مشرف البناية: .......................................</span>
                </div>
              </div>

              {/* Signatures & Stamps */}
              <div className="grid grid-cols-3 gap-4 pt-3 mt-3 border-t border-slate-300 text-center text-[10px] font-sans">
                <div className="space-y-0.5">
                  <p className="font-extrabold text-slate-900">مشرف مجمع الإسكان واللجنة</p>
                  <p className="text-slate-500 text-[8px]">التدقيق والمتابعة اليومية للطلبة</p>
                  <div className="h-6"></div>
                  <p className="text-slate-700 text-[8px]">التوقيع: .......................................</p>
                </div>

                <div className="flex flex-col items-center justify-center space-y-0.5 border-x border-slate-200 px-1">
                  <div className="w-16 h-16 flex items-center justify-center bg-white p-1 rounded border border-slate-300">
                    <StudentQRCode text={`DS-LEAVE-${printingLeave.id?.substring(0, 8).toUpperCase()}`} size={56} />
                  </div>
                  <p className="text-[8px] text-slate-500 font-mono font-bold">LV-ID: {printingLeave.id?.substring(0,8).toUpperCase()}</p>
                </div>

                <div className="space-y-0.5">
                  <p className="font-extrabold text-slate-900">مدير قسم شؤون الأقسام الداخلية</p>
                  <p className="text-slate-500 text-[8px]">المصادقة والختم الرسمي للشعبة</p>
                  <div className="h-6"></div>
                  <p className="text-slate-700 text-[8px]">التوقيع والختم: .......................................</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Comprehensive Leaves History Report */}
      {printingAllLeaves && (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-sm overflow-y-auto printable-document-modal-backdrop" dir="rtl">
          {/* Controls Bar */}
          <div className="bg-slate-900 border-b border-slate-800 p-4 shrink-0 flex justify-between items-center print:hidden font-sans">
            <div className="flex items-center gap-2">
              <Printer className="text-blue-500 h-5 w-5" />
              <h3 className="text-sm font-bold text-white">معاينة وطباعة التقرير الشامل لحركة ومغادرات الطلبة الوافدين</h3>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => window.print()}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold py-2 px-5 rounded-xl transition flex items-center gap-1 shadow-lg shadow-blue-600/10"
              >
                <Printer className="h-4 w-4" />
                <span>بدء طباعة التقرير الشامل</span>
              </button>
              <button
                onClick={() => setPrintingAllLeaves(false)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold py-2 px-4 rounded-xl transition"
              >
                إغلاق
              </button>
            </div>
          </div>

          {/* Paper Sheet Document Preview Container */}
          <div className="p-8 w-full max-w-5xl mx-auto print:p-0">
            <div className="printable-document-sheet bg-white text-slate-950 p-8 rounded-xl border border-slate-200 shadow-2xl space-y-6 w-full print:border-0 print:shadow-none print:p-2 print:text-black">
              {/* Official Header */}
              <div className="flex justify-between items-center border-b-2 border-slate-950 pb-4">
                <div className="text-right space-y-1 text-[11px] font-sans leading-relaxed">
                  <p className="font-extrabold text-sm">جمهورية العراق</p>
                  <p className="font-semibold text-slate-800">وزارة التعليم العالي والبحث العلمي</p>
                  <p className="font-bold text-slate-800">شعبة شؤون الأقسام الداخلية الوافدة</p>
                  {userBuildingIds.length > 0 && <p className="font-bold text-slate-900">المجمع السكني: {userBuildingIds.map(id => getBuildingName(id)).join('، ')}</p>}
                </div>
                <div className="flex flex-col items-center justify-center">
                  <div className="w-14 h-14 border border-slate-400 bg-slate-50 flex flex-col items-center justify-center rounded">
                    <span className="text-[20px] font-black text-slate-800 font-sans">IQ</span>
                  </div>
                </div>
                <div className="text-left space-y-1 text-[10px] font-mono leading-relaxed">
                  <p>الرقم: DS-ALL-LV-{Date.now().toString().substring(5, 12)}</p>
                  <p>التاريخ: {new Date().toLocaleDateString('ar-IQ')}</p>
                  <p>نوع المستند: تقرير إحصائي شامل</p>
                </div>
              </div>

              {/* Title Banner */}
              <div className="text-center py-3 bg-slate-50 rounded-lg border border-slate-300">
                <h2 className="text-base font-black text-slate-900 tracking-wide font-sans">
                  تقرير سجل حركة ومغادرات وعودة الطلبة الوافدين الشامل
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 font-sans">
                  كافة الحركات المسجلة لطلبة السكن الجامعي (مغادرات داخل وخارج جمهورية العراق)
                </p>
              </div>

              {/* Table of all Leaves */}
              <table className="w-full text-[11px] border-collapse border border-slate-400 font-sans text-right">
                <thead>
                  <tr className="bg-slate-100 text-slate-900 font-extrabold border border-slate-400">
                    <th className="border border-slate-400 p-2 w-[5%] text-center">#</th>
                    <th className="border border-slate-400 p-2 w-[22%]">اسم الطالب الكامل</th>
                    <th className="border border-slate-400 p-2 w-[15%] text-center">التعريف الجامعي / البناية</th>
                    <th className="border border-slate-400 p-2 w-[13%] text-center">نوع المغادرة</th>
                    <th className="border border-slate-400 p-2 w-[12%] text-center">تاريخ الخروج</th>
                    <th className="border border-slate-400 p-2 w-[12%] text-center">العودة المتوقعة</th>
                    <th className="border border-slate-400 p-2 w-[12%] text-center">العودة الفعلية</th>
                    <th className="border border-slate-400 p-2 w-[10%] text-center">الحالة الحالية</th>
                  </tr>
                </thead>
                <tbody>
                  {leaves.filter(l => matchesUserBuildings(l.buildingId)).length === 0 ? (
                    <tr>
                      <td colSpan={8} className="border border-slate-400 p-4 text-center text-slate-500">
                        لا توجد مغادرات مسجلة في النظام حالياً.
                      </td>
                    </tr>
                  ) : (
                    leaves.filter(l => matchesUserBuildings(l.buildingId)).map((l, index) => {
                      const isOverdue = !l.actualReturnDate && new Date(l.endDate) < new Date();
                      return (
                        <tr key={l.id} className="border border-slate-400">
                          <td className="border border-slate-400 p-2 text-center font-mono">{index + 1}</td>
                          <td className="border border-slate-400 p-2 font-bold text-slate-900">{l.studentName}</td>
                          <td className="border border-slate-400 p-2 text-center font-sans text-xs">{l.studentId} / {getBuildingName(l.buildingId)}</td>
                          <td className="border border-slate-400 p-2 text-center font-bold">
                            {l.departureType === 'outside' ? '✈️ خارج العراق' : '🚗 داخل العراق'}
                          </td>
                          <td className="border border-slate-400 p-2 text-center font-mono">{l.startDate}</td>
                          <td className="border border-slate-400 p-2 text-center font-mono">{l.endDate}</td>
                          <td className="border border-slate-400 p-2 text-center font-mono font-bold text-emerald-800">
                            {l.actualReturnDate || '— لم يعد بعد —'}
                          </td>
                          <td className="border border-slate-400 p-2 text-center">
                            {l.actualReturnDate ? (
                              <span className="text-emerald-700 font-bold">✓ متواجد حالياً</span>
                            ) : isOverdue ? (
                              <span className="text-red-600 font-extrabold">⚠️ متأخر!</span>
                            ) : (
                              <span className="text-blue-600 font-bold">✈️ مغادر</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>

              {/* Notice & Admin Certification */}
              <div className="bg-slate-50 p-3 rounded border border-slate-300 text-right mt-4 font-sans text-[10px] leading-relaxed text-slate-700">
                <p className="font-extrabold text-slate-900 mb-1">تأكيد ومطابقة البيانات:</p>
                <p>
                  يتم سحب هذا السجل رسمياً لمراجعة التزام الطلبة الوافدين الأجانب بلوائح الأقسام الداخلية في جامعة كربلاء. وتعتبر كافة تواريخ الخروج والعودة المحددة أعلاه مطابقة للتواقيع المادية والبصمات المسجلة في السجل اليومي لشعبة الإسكان.
                </p>
              </div>

              {/* Signatures & Stamps */}
              <div className="grid grid-cols-2 gap-8 pt-6 mt-6 border-t border-slate-300 text-center text-[11px] font-sans">
                <div className="space-y-1">
                  <p className="font-extrabold text-slate-900">لجنة المتابعة وتدقيق المغادرة</p>
                  <p className="text-slate-500 text-[9px]">الاسم: ............................................................</p>
                  <div className="h-10"></div>
                  <p className="text-slate-700 text-[9px]">التوقيع: .......................................</p>
                </div>

                <div className="space-y-1">
                  <p className="font-extrabold text-slate-900">مدير شعبة شؤون الأقسام الداخلية</p>
                  <p className="text-slate-500 text-[9px]">الاسم والختم الرسمي للشعبة</p>
                  <div className="h-10"></div>
                  <p className="text-slate-700 text-[9px]">التوقيع والختم: .......................................</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Student Individual Movements History Report */}
      {printingStudentHistory && (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-sm overflow-y-auto printable-document-modal-backdrop" dir="rtl">
          {/* Controls Bar */}
          <div className="bg-slate-900 border-b border-slate-800 p-4 shrink-0 flex justify-between items-center print:hidden font-sans">
            <div className="flex items-center gap-2">
              <Printer className="text-blue-500 h-5 w-5" />
              <h3 className="text-sm font-bold text-white">معاينة وطباعة السجل التاريخي لحركات الطالب</h3>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => window.print()}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold py-2 px-5 rounded-xl transition flex items-center gap-1 shadow-lg shadow-blue-600/10"
              >
                <Printer className="h-4 w-4" />
                <span>بدء طباعة السجل للطالب</span>
              </button>
              <button
                onClick={() => setPrintingStudentHistory(null)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold py-2 px-4 rounded-xl transition"
              >
                إغلاق
              </button>
            </div>
          </div>

          {/* Paper Sheet Document Preview Container */}
          <div className="p-8 w-full max-w-4xl mx-auto print:p-0">
            <div className="printable-document-sheet bg-white text-slate-950 p-8 rounded-xl border border-slate-200 shadow-2xl space-y-6 w-full print:border-0 print:shadow-none print:p-2 print:text-black">
              {/* Official Header */}
              <div className="flex justify-between items-center border-b-2 border-slate-950 pb-4">
                <div className="text-right space-y-1 text-[11px] font-sans leading-relaxed">
                  <p className="font-extrabold text-sm text-slate-900">جمهورية العراق</p>
                  <p className="font-semibold text-slate-800">وزارة التعليم العالي والبحث العلمي</p>
                  <p className="font-bold text-slate-800">شعبة شؤون الأقسام الداخلية الوافدة</p>
                  {printingStudentHistory.student?.buildingId && (
                    <p className="font-bold text-slate-900">المجمع السكني: {getBuildingName(printingStudentHistory.student.buildingId)}</p>
                  )}
                </div>
                <div className="flex flex-col items-center justify-center">
                  <div className="w-14 h-14 border border-slate-400 bg-slate-50 flex flex-col items-center justify-center rounded">
                    <span className="text-[20px] font-black text-slate-800 font-sans">IQ</span>
                  </div>
                </div>
                <div className="text-left space-y-1 text-[10px] font-mono leading-relaxed">
                  <p>رقم الطالب: {printingStudentHistory.studentId}</p>
                  <p>التاريخ: {new Date().toLocaleDateString('ar-IQ')}</p>
                  <p>نوع المستند: سجل حركات تفصيلي</p>
                </div>
              </div>

              {/* Title Banner */}
              <div className="text-center py-3 bg-slate-50 rounded-lg border border-slate-300">
                <h2 className="text-base font-black text-slate-900 tracking-wide font-sans">
                  سجل حركة مغادرات وعودة الطالب الوافد التفصيلي
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 font-sans">
                  تقرير رسمي يوضح كافة الإجازات والعودة الفعلية المسجلة للطالب في النظام
                </p>
              </div>

              {/* Student Info Card & Photo */}
              <div className="flex gap-4 items-stretch font-sans">
                <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-4 p-4 bg-slate-50/50 rounded-lg border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-500 block">اسم الطالب الكامل:</span>
                    <strong className="text-slate-900 text-sm font-black">{printingStudentHistory.studentName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">الرقم الجامعي / التعريفي:</span>
                    <strong className="text-slate-900 font-mono font-bold">{printingStudentHistory.studentId}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">الجنسية:</span>
                    <strong className="text-slate-900 font-bold">{printingStudentHistory.student?.nationality || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">رقم جواز السفر:</span>
                    <strong className="text-slate-900 font-mono font-bold">{printingStudentHistory.student?.passportNo || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">الغرفة والسرير:</span>
                    <strong className="text-slate-900">
                      {printingStudentHistory.student?.roomId ? `غرفة ${printingStudentHistory.student.roomId.replace('RM-', '')}` : '—'} 
                      {printingStudentHistory.student?.bedNo ? ` | سرير ${printingStudentHistory.student.bedNo}` : ''}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">الكلية والقسم:</span>
                    <strong className="text-slate-900">
                      {printingStudentHistory.student?.college ? `${printingStudentHistory.student.college}` : '—'}
                      {printingStudentHistory.student?.department ? ` / ${printingStudentHistory.student.department}` : ''}
                    </strong>
                  </div>
                </div>
                {printingStudentHistory.student?.personalPhoto && (
                  <div className="shrink-0 flex items-center justify-center p-1.5 border border-slate-200 rounded-lg bg-white shadow-sm">
                    <img 
                      src={printingStudentHistory.student.personalPhoto} 
                      alt={printingStudentHistory.studentName} 
                      className="w-16 h-20 object-cover rounded"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
              </div>

              {/* Movements Table */}
              <div className="space-y-2">
                <h3 className="text-xs font-extrabold text-slate-900 border-r-2 border-blue-500 pr-2">جدول حركة مغادرات وعودة الطالب (مرتبة من الأحدث إلى الأقدم):</h3>
                <table className="w-full text-[11px] border-collapse border border-slate-400 font-sans text-right">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900 font-extrabold border border-slate-400">
                      <th className="border border-slate-400 p-2 w-[5%] text-center">#</th>
                      <th className="border border-slate-400 p-2 w-[18%] text-center">نوع المغادرة</th>
                      <th className="border border-slate-400 p-2 w-[15%] text-center">تاريخ الخروج</th>
                      <th className="border border-slate-400 p-2 w-[15%] text-center">العودة المتوقعة</th>
                      <th className="border border-slate-400 p-2 w-[15%] text-center">العودة الفعلية</th>
                      <th className="border border-slate-400 p-2 w-[22%]">الوجهة أو السبب</th>
                      <th className="border border-slate-400 p-2 w-[10%] text-center">حالة الحركة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printingStudentHistory.studentLeaves.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="border border-slate-400 p-4 text-center text-slate-500">
                          لا توجد مغادرات مسجلة لهذا الطالب في النظام حالياً.
                        </td>
                      </tr>
                    ) : (
                      printingStudentHistory.studentLeaves.map((l, idx) => {
                        const isOverdue = !l.actualReturnDate && new Date(l.endDate) < new Date();
                        return (
                          <tr key={l.id} className="border border-slate-400">
                            <td className="border border-slate-400 p-2 text-center font-mono">{idx + 1}</td>
                            <td className="border border-slate-400 p-2 text-center font-bold">
                              {l.departureType === 'outside' ? '✈️ خارج العراق' : '🚗 داخل العراق'}
                            </td>
                            <td className="border border-slate-400 p-2 text-center font-mono">{l.startDate}</td>
                            <td className="border border-slate-400 p-2 text-center font-mono">{l.endDate}</td>
                            <td className="border border-slate-400 p-2 text-center font-mono font-bold text-emerald-800">
                              {l.actualReturnDate || '— لم يعد بعد —'}
                            </td>
                            <td className="border border-slate-400 p-2">
                              {l.departureType === 'outside' ? (
                                <span className="font-bold text-purple-800">تم تسليم جواز السفر الأصلي للطالب</span>
                              ) : (
                                <span>{l.destination || l.reason || 'إجازة اعتيادية'}</span>
                              )}
                            </td>
                            <td className="border border-slate-400 p-2 text-center">
                              {l.actualReturnDate ? (
                                <span className="text-emerald-700 font-bold">✓ عاد بنجاح</span>
                              ) : isOverdue ? (
                                <span className="text-red-600 font-extrabold">⚠️ متأخر!</span>
                              ) : (
                                <span className="text-blue-600 font-bold">✈️ مغادر حالياً</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Certification & Audit info */}
              <div className="flex justify-between items-center gap-4 bg-slate-50 p-3 rounded border border-slate-300 text-[10px] text-slate-700 font-sans">
                <div className="space-y-0.5 leading-relaxed">
                  <p className="font-extrabold text-slate-900">تعهد ومصادقة إدارة السكن الجامعي:</p>
                  <p>
                    تُصادق شعبة شؤون الأقسام الداخلية على مطابقة هذه الحركة التاريخية لواقع سجلات الحضور والغياب اليومية والملفات المادية الخاصة بالطالب المذكور أعلاه.
                  </p>
                </div>
                <div className="flex flex-col items-center justify-center shrink-0 border-r border-slate-300 pr-4">
                  <StudentQRCode text={`STUDENT-HST-${printingStudentHistory.studentId}`} size={56} />
                  <p className="text-[7px] text-slate-500 font-mono mt-0.5">REF: {printingStudentHistory.studentId}</p>
                </div>
              </div>

              {/* Signatures & Stamps */}
              <div className="grid grid-cols-2 gap-8 pt-6 mt-6 border-t border-slate-300 text-center text-[11px] font-sans">
                <div className="space-y-1">
                  <p className="font-extrabold text-slate-900">مسؤول مجمع الأقسام الداخلية</p>
                  <p className="text-slate-500 text-[9px]">الاسم والختم الوظيفي للمجمع</p>
                  <div className="h-10"></div>
                  <p className="text-slate-700 text-[9px]">التوقيع: .......................................</p>
                </div>

                <div className="space-y-1">
                  <p className="font-extrabold text-slate-900">مدير شعبة شؤون الأقسام الداخلية</p>
                  <p className="text-slate-500 text-[9px]">الختم الرسمي للشعبة</p>
                  <div className="h-10"></div>
                  <p className="text-slate-700 text-[9px]">التوقيع والختم: .......................................</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Daily Attendance Report */}
      {printingAttendanceReport && (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-sm overflow-y-auto printable-document-modal-backdrop" dir="rtl">
          {/* Controls Bar */}
          <div className="bg-slate-900 border-b border-slate-800 p-4 shrink-0 flex justify-between items-center print:hidden font-sans">
            <div className="flex items-center gap-2">
              <Printer className="text-blue-500 h-5 w-5" />
              <h3 className="text-sm font-bold text-white">معاينة وطباعة تقرير حضور المجمع اليومي</h3>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => window.print()}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold py-2 px-5 rounded-xl transition flex items-center gap-1 shadow-lg shadow-blue-600/10"
              >
                <Printer className="h-4 w-4" />
                <span>بدء الطباعة</span>
              </button>
              <button
                onClick={() => setPrintingAttendanceReport(false)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold py-2 px-4 rounded-xl transition"
              >
                إغلاق
              </button>
            </div>
          </div>

          {/* Paper Sheet Preview */}
          <div className="p-8 w-full max-w-4xl mx-auto print:p-0">
            <div className="printable-document-sheet bg-white text-slate-950 p-8 rounded-xl border border-slate-200 shadow-2xl space-y-6 w-full print:border-0 print:shadow-none print:p-2 print:text-black">
              {/* Official Header */}
              <div className="flex justify-between items-center border-b-2 border-slate-950 pb-4">
                <div className="text-right space-y-1 text-[11px] font-sans leading-relaxed">
                  <p className="font-extrabold text-sm text-slate-900">جمهورية العراق</p>
                  <p className="font-semibold text-slate-800">وزارة التعليم العالي والبحث العلمي</p>
                  <p className="font-bold text-slate-800">جامعة كربلاء - الأقسام الداخلية</p>
                  <p className="font-bold text-slate-900">المجمع السكني: {getBuildingName(reportBuildingId || userBuildingIds[0] || (buildings[0]?.id || ''))}</p>
                </div>
                <div className="flex flex-col items-center justify-center">
                  <div className="w-14 h-14 border border-slate-400 bg-slate-50 flex flex-col items-center justify-center rounded">
                    <span className="text-[20px] font-black text-slate-800 font-sans">IQ</span>
                  </div>
                </div>
                <div className="text-left space-y-1 text-[10px] font-mono leading-relaxed">
                  <p>التاريخ المحدد: {reportDate}</p>
                  <p>تاريخ الطباعة: {new Date().toLocaleDateString('ar-IQ')}</p>
                  <p>نوع المستند: تقرير حضور يومي</p>
                </div>
              </div>

              {/* Title Banner */}
              <div className="text-center py-3 bg-slate-50 rounded-lg border border-slate-300">
                <h2 className="text-base font-black text-slate-900 tracking-wide font-sans">
                  كشف الحضور والغياب اليومي للطلاب الوافدين للأقسام الداخلية
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 font-sans">
                  تقرير إحصائي تفصيلي عن حالة الحضور والغياب والإجازات في المجمع السكني لتاريخ {reportDate}
                </p>
              </div>

              {/* Quick stats on paper */}
              {(() => {
                const bldId = reportBuildingId || userBuildingIds[0] || (buildings[0]?.id || '');
                const bldStudents = students.filter(s => s.buildingId === bldId && s.status !== 'transferred');
                const bldLogsForDate = attendanceLogs.filter(log => log.date === reportDate && log.buildingId === bldId);
                const repPresent = bldLogsForDate.filter(l => l.status === 'present').length;
                const repAbsent = bldLogsForDate.filter(l => l.status === 'absent').length;
                const repLeave = bldLogsForDate.filter(l => l.status === 'leave').length;
                return (
                  <div className="grid grid-cols-4 gap-4 text-center text-xs font-sans">
                    <div className="border border-slate-300 p-2 rounded bg-slate-50">
                      <p className="text-[10px] text-slate-500 font-bold">إجمالي طلاب المجمع</p>
                      <p className="text-lg font-black text-slate-900 font-mono mt-0.5">{bldStudents.length}</p>
                    </div>
                    <div className="border border-slate-300 p-2 rounded bg-slate-50">
                      <p className="text-[10px] text-slate-500 font-bold">إجمالي الحضور</p>
                      <p className="text-lg font-black text-emerald-800 font-mono mt-0.5">{repPresent}</p>
                    </div>
                    <div className="border border-slate-300 p-2 rounded bg-slate-50">
                      <p className="text-[10px] text-slate-500 font-bold">إجمالي الغياب</p>
                      <p className="text-lg font-black text-red-700 font-mono mt-0.5">{repAbsent}</p>
                    </div>
                    <div className="border border-slate-300 p-2 rounded bg-slate-50">
                      <p className="text-[10px] text-slate-500 font-bold">مغادرين بإجازة</p>
                      <p className="text-lg font-black text-amber-700 font-mono mt-0.5">{repLeave}</p>
                    </div>
                  </div>
                );
              })()}

              {/* Table */}
              <table className="w-full text-[10px] border-collapse border border-slate-400 font-sans text-right">
                <thead>
                  <tr className="bg-slate-100 text-slate-900 font-extrabold border border-slate-400">
                    <th className="border border-slate-400 p-2 w-[5%] text-center">#</th>
                    <th className="border border-slate-400 p-2 w-[25%]">اسم الطالب الكامل</th>
                    <th className="border border-slate-400 p-2 w-[15%]">الجنسية</th>
                    <th className="border border-slate-400 p-2 w-[10%] text-center">الشقة</th>
                    <th className="border border-slate-400 p-2 w-[10%] text-center">الغرفة</th>
                    <th className="border border-slate-400 p-2 w-[15%] text-center">الحالة</th>
                    <th className="border border-slate-400 p-2 w-[20%]">الملاحظات</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const bldId = reportBuildingId || userBuildingIds[0] || (buildings[0]?.id || '');
                    const bldStudents = students.filter(s => s.buildingId === bldId && s.status !== 'transferred');
                    const bldLogsForDate = attendanceLogs.filter(log => log.date === reportDate && log.buildingId === bldId);

                    if (bldStudents.length === 0) {
                      return (
                        <tr>
                          <td colSpan={7} className="border border-slate-400 p-4 text-center text-slate-500">
                            لا توجد بيانات حضور مسجلة لهذا اليوم.
                          </td>
                        </tr>
                      );
                    }

                    return bldStudents.map((student, index) => {
                      const log = bldLogsForDate.find(l => l.studentId === student.id);
                      return (
                        <tr key={student.id} className="border border-slate-400">
                          <td className="border border-slate-400 p-2 text-center font-mono">{index + 1}</td>
                          <td className="border border-slate-400 p-2 font-bold text-slate-900">{student.fullName}</td>
                          <td className="border border-slate-400 p-2">{student.nationality}</td>
                          <td className="border border-slate-400 p-2 text-center font-mono">{student.apartment || '—'}</td>
                          <td className="border border-slate-400 p-2 text-center font-mono">{student.roomId ? student.roomId.replace('RM-', '') : '—'}</td>
                          <td className="border border-slate-400 p-2 text-center font-bold">
                            {log ? (
                              log.status === 'present' ? '✓ حاضر' : log.status === 'absent' ? '✗ غائب' : '✈ مجاز'
                            ) : student.status === 'leave' ? '✈ مجاز (خارج السكن)' : 'غير مرصود'}
                          </td>
                          <td className="border border-slate-400 p-2">{log?.notes || '—'}</td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>

              {/* Certification & Signatures */}
              <div className="bg-slate-50 p-3 rounded border border-slate-300 text-right mt-4 font-sans text-[10px] leading-relaxed text-slate-700">
                <p className="font-extrabold text-slate-900 mb-1">إقرار وتأكيد صحة الموقف اليومي:</p>
                <p>
                  نؤكد نحن الممثلين الإداريين للمجمع السكني المذكور أعلاه، بأن هذا الموقف يمثل بدقة حالة تواجد وغياب الطلاب الأجانب المسجلين لدينا لتاريخ {reportDate}، وقد تم التحقق ومطابقة الحالات ميدانياً بواسطة مشرف المجمع.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-6 mt-6 border-t border-slate-300 text-center text-[11px] font-sans">
                <div className="space-y-1">
                  <p className="font-extrabold text-slate-900">أمين مجمع الطلاب (المشرف المسؤول)</p>
                  <p className="text-slate-500 text-[9px]">الاسم: ............................................................</p>
                  <div className="h-10"></div>
                  <p className="text-slate-700 text-[9px]">التوقيع: .......................................</p>
                </div>

                <div className="space-y-1">
                  <p className="font-extrabold text-slate-900">شعبة شؤون الأقسام الداخلية</p>
                  <p className="text-slate-500 text-[9px]">الاسم والختم الرسمي للشعبة</p>
                  <div className="h-10"></div>
                  <p className="text-slate-700 text-[9px]">التوقيع والختم: .......................................</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
