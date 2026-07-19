import React, { useState, useEffect } from 'react';
import { Calendar, Users, Home, ClipboardList, AlertCircle, ShieldAlert, CheckCircle2, Clock } from 'lucide-react';
import { Student, LeaveRequest, AttendanceLog, Building } from '../types';

interface HousingOfficerStatsProps {
  students: Student[];
  buildings?: Building[];
}

export default function HousingOfficerStats({ students, buildings = [] }: HousingOfficerStatsProps) {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetchLeavesAndAttendance();
  }, []);

  const fetchLeavesAndAttendance = async () => {
    try {
      const [leavesRes, attRes] = await Promise.all([
        fetch('/api/leaves'),
        fetch('/api/attendance')
      ]);
      if (leavesRes.ok) setLeaves(await leavesRes.json());
      if (attRes.ok) setAttendanceLogs(await attRes.json());
    } catch (e) {
      console.error(e);
    }
  };

  // 1. Total count calculations
  const totalStudents = students.filter(s => s.status !== 'transferred').length;
  const currentlyPresent = students.filter(s => s.status === 'active').length;
  const currentlyOnLeave = students.filter(s => s.status === 'leave').length;

  // 2. Overdue Return count
  const getOverdueStudents = () => {
    const overdueList: any[] = [];
    const today = new Date();
    
    students.forEach(s => {
      if (s.status === 'leave') {
        const latestLeave = leaves.find(l => l.studentId === s.id && l.status === 'approved' && !l.actualReturnDate);
        if (latestLeave && latestLeave.endDate) {
          const expReturn = new Date(latestLeave.endDate);
          if (expReturn < today) {
            overdueList.push({
              student: s,
              leave: latestLeave,
              daysOverdue: Math.ceil((today.getTime() - expReturn.getTime()) / (1000 * 60 * 60 * 24))
            });
          }
        }
      }
    });

    return overdueList;
  };

  const overdueStudentsList = getOverdueStudents();
  const overdueCount = overdueStudentsList.length;

  // 3. Attendance stats for today or selected date
  const getAttendanceStatsForDate = (dateStr: string) => {
    const logs = attendanceLogs.filter(log => log.date === dateStr);
    const present = logs.filter(l => l.status === 'present').length;
    const absent = logs.filter(l => l.status === 'absent').length;
    const leave = logs.filter(l => l.status === 'leave').length;
    return { present, absent, leave, total: logs.length };
  };

  const dayAttStats = getAttendanceStatsForDate(selectedDate);

  // 4. Residency Expiry Tracking
  const getDaysRemaining = (expiryDate: string) => {
    const exp = new Date(expiryDate);
    const now = new Date();
    const diff = exp.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const residencyExpiryList = students
    .filter(s => s.status !== 'transferred')
    .map(s => {
      const days = s.residencyExpiry ? getDaysRemaining(s.residencyExpiry) : -999;
      return { student: s, daysRemaining: days };
    })
    .filter(item => item.daysRemaining <= 30) // Show expired or expiring in <= 30 days
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  return (
    <div className="space-y-6" id="housing-officer-stats-container">
      {/* Bento Grid Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Students Card */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-sans">العدد الكلي للطلبة الوافدين</span>
            <div className="text-3xl font-bold text-white font-mono mt-1">{totalStudents}</div>
          </div>
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
            <Users className="h-6 w-6" />
          </div>
        </div>

        {/* Present Card */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-sans">الطلبة المتواجدين بالسكن حالياً</span>
            <div className="text-3xl font-bold text-emerald-400 font-mono mt-1">{currentlyPresent}</div>
          </div>
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <Home className="h-6 w-6" />
          </div>
        </div>

        {/* On Leave Card */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-sans">الطلبة المجازين والمغادرين</span>
            <div className="text-3xl font-bold text-amber-400 font-mono mt-1">{currentlyOnLeave}</div>
          </div>
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
            <ClipboardList className="h-6 w-6" />
          </div>
        </div>

        {/* Overdue Card */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-sans">المتأخرين المتجاوزين لمهلة العودة</span>
            <div className="text-3xl font-bold text-red-400 font-mono mt-1">{overdueCount}</div>
          </div>
          <div className="p-3 bg-red-500/10 text-red-400 rounded-xl">
            <Clock className="h-6 w-6 animate-pulse" />
          </div>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Overdue Returns Follow-up */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-md font-bold text-white font-sans flex items-center gap-1.5 text-red-400">
            <ShieldAlert className="h-5 w-5" />
            متابعة المتأخرين عن العودة (المتجاوزين لتواريخ الإجازة)
          </h3>
          <p className="text-xs text-slate-400 font-sans">
            الطلاب الذين انقضت مدة إجازاتهم ومغادرتهم دون تسجيل عودتهم إلى الأقسام الداخلية من قبل أمناء المجمعات.
          </p>

          <div className="overflow-hidden border border-slate-800 rounded-xl max-h-[300px] overflow-y-auto">
            <table className="w-full border-collapse text-right text-sm">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950 text-slate-400 text-xs">
                  <th className="p-3">اسم الطالب</th>
                  <th className="p-3">البناية</th>
                  <th className="p-3">تاريخ العودة المفترض</th>
                  <th className="p-3">مدة التأخير</th>
                </tr>
              </thead>
              <tbody>
                {overdueStudentsList.map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-800/50 hover:bg-slate-950/20 text-white">
                    <td className="p-3 font-semibold">{item.student.fullName}</td>
                    <td className="p-3 text-slate-400 font-sans text-xs">
                      {buildings.find(b => b.id === item.student.buildingId)?.name || item.student.buildingId}
                    </td>
                    <td className="p-3 text-slate-400 font-mono text-xs">{item.leave.endDate}</td>
                    <td className="p-3">
                      <span className="bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded text-xs font-mono">
                        {item.daysOverdue} يوم تأخير
                      </span>
                    </td>
                  </tr>
                ))}
                {overdueStudentsList.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-500">
                      لا يوجد متأخرين عن العودة اليوم. جميع المغادرين ضمن الفترات الزمنية المسموحة.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Daily Attendance Dashboard */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <h3 className="text-md font-bold text-white font-sans flex items-center gap-1.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              متابعة التواجد والغياب اليومي للأقسام
            </h3>
            
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none"
            />
          </div>

          <p className="text-xs text-slate-400 font-sans">
            ملخص برصد الحضور اليومي للمشرفين الميدانيين لتاريخ المختار.
          </p>

          <div className="grid grid-cols-3 gap-4 bg-slate-950 p-4 rounded-xl border border-slate-800/50 text-center">
            <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-lg">
              <div className="text-[10px] text-emerald-400 font-sans">إجمالي الحاضرين</div>
              <div className="text-xl font-bold text-emerald-400 font-mono mt-1">{dayAttStats.present}</div>
            </div>
            <div className="p-3 bg-red-500/5 border border-red-500/10 rounded-lg">
              <div className="text-[10px] text-red-400 font-sans">إجمالي الغائبين</div>
              <div className="text-xl font-bold text-red-400 font-mono mt-1">{dayAttStats.absent}</div>
            </div>
            <div className="p-3 bg-amber-500/5 border border-amber-500/10 rounded-lg">
              <div className="text-[10px] text-amber-400 font-sans">المغادرين/المجازين</div>
              <div className="text-xl font-bold text-amber-400 font-mono mt-1">{dayAttStats.leave}</div>
            </div>
          </div>

          <div className="text-xs text-slate-400 text-center font-sans">
            {dayAttStats.total > 0 ? (
              <span>تم رصد الحضور لـ <strong className="text-slate-200 font-mono">{dayAttStats.total}</strong> طالب في هذا اليوم بنسبة تواجد بلغت <strong className="text-emerald-400 font-mono">{Math.round((dayAttStats.present / dayAttStats.total) * 100)}%</strong></span>
            ) : (
              <span className="text-slate-500">لم يتم رصد أو تسجيل الحضور بعد لتاريخ هذا اليوم المختار.</span>
            )}
          </div>
        </div>

      </div>

      {/* Residency Expirations and Missing Residencies */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <h3 className="text-md font-bold text-white font-sans flex items-center gap-1.5 text-amber-400">
          <AlertCircle className="h-5 w-5" />
          متابعة تواريخ انتهاء الإقامة للطلبة الوافدين (الإقامات غير السارية أو التي ستنتهي قريباً)
        </h3>
        <p className="text-xs text-slate-400 font-sans">
          يسرد هذا الجدول الطلاب الذين انتهت إقاماتهم السنوية أو ستنتهي خلال 30 يوماً للمباشرة بتجديدها لدى الجهات الحكومية العراقية فوراً.
        </p>

        <div className="overflow-hidden border border-slate-800 rounded-xl">
          <table className="w-full border-collapse text-right text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950 text-slate-400 text-xs">
                <th className="p-4">اسم الطالب الوافد</th>
                <th className="p-4">الجنسية والبلد</th>
                <th className="p-4">رقم الإقامة</th>
                <th className="p-4">تاريخ انتهاء الإقامة</th>
                <th className="p-4">الأيام المتبقية</th>
              </tr>
            </thead>
            <tbody>
              {residencyExpiryList.map((item, idx) => {
                const isExpired = item.daysRemaining < 0;
                return (
                  <tr key={idx} className="border-b border-slate-800/50 hover:bg-slate-950/20 text-white transition">
                    <td className="p-4 font-semibold">{item.student.fullName}</td>
                    <td className="p-4 text-slate-300">{item.student.nationality}</td>
                    <td className="p-4 text-slate-400 font-mono text-xs">{item.student.residencyNo || '—'}</td>
                    <td className="p-4 text-slate-400 font-mono text-xs">{item.student.residencyExpiry || '—'}</td>
                    <td className="p-4">
                      {isExpired ? (
                        <span className="bg-red-500/15 text-red-400 border border-red-500/30 px-3 py-1 rounded-full text-xs font-semibold">
                          منتهية منذ {Math.abs(item.daysRemaining)} يوم!
                        </span>
                      ) : (
                        <span className="bg-amber-500/15 text-amber-400 border border-amber-500/30 px-3 py-1 rounded-full text-xs font-semibold">
                          ينتهي خلال {item.daysRemaining} يوم
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {residencyExpiryList.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-slate-500">
                    رائع! كل إقامات الطلاب الوافدين سارية ولا توجد إقامات منتهية أو قاربت على الانتهاء خلال 30 يوماً.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
