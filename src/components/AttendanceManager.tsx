import React, { useState } from 'react';
import { ClipboardCheck, CheckCircle2, AlertOctagon, UserX, UserCheck, AlertCircle, Calendar, RefreshCw, Eye } from 'lucide-react';
import { Student, Building, Room, AttendanceLog } from '../types';

interface AttendanceManagerProps {
  students: Student[];
  buildings: Building[];
  rooms: Room[];
  attendanceLogs: AttendanceLog[];
  role: string;
  username: string;
  onRecordAttendance: (logs: any[], date: string) => Promise<{ success: boolean; warnings?: string[] }>;
}

export default function AttendanceManager({
  students,
  buildings,
  rooms,
  attendanceLogs,
  role,
  username,
  onRecordAttendance
}: AttendanceManagerProps) {
  const [activeTab, setActiveTab] = useState<'register' | 'history'>('register');
  const [selectedBuildingId, setSelectedBuildingId] = useState(buildings[0]?.id || '');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Track attendance state for each student
  // Key: studentId, Value: { status: 'present'|'absent'|'leave', notes: string }
  const [attendanceState, setAttendanceState] = useState<{ [key: string]: { status: 'present' | 'absent' | 'leave'; notes: string } }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [successMsg, setSuccessMsg] = useState('');

  const buildingStudents = students.filter(s => s.buildingId === selectedBuildingId && s.status !== 'transferred');

  // Initialize state when building or date changes
  React.useEffect(() => {
    const initialState: typeof attendanceState = {};
    buildingStudents.forEach(student => {
      // If student is currently on 'leave', force status to 'leave'
      if (student.status === 'leave') {
        initialState[student.id] = {
          status: 'leave',
          notes: 'مجاز ومغادر للأقسام بموافقة إدارية معتمدة'
        };
      } else {
        initialState[student.id] = {
          status: 'present',
          notes: ''
        };
      }
    });
    setAttendanceState(initialState);
    setWarnings([]);
    setSuccessMsg('');
  }, [selectedBuildingId, students]);

  const handleStatusChange = (studentId: string, status: 'present' | 'absent' | 'leave') => {
    const student = students.find(s => s.id === studentId);
    if (student?.status === 'leave' && status !== 'leave') {
      alert('لا يمكن تعديل حالة الحضور للطالب لأن لديه حالة مغادرة/إجازة فعالة في النظام تمنع رصد الغياب.');
      return;
    }

    setAttendanceState(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status
      }
    }));
  };

  const handleNoteChange = (studentId: string, notes: string) => {
    setAttendanceState(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        notes
      }
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setWarnings([]);
    setSuccessMsg('');

    const logArray = Object.entries(attendanceState).map(([studentId, data]: [string, any]) => ({
      studentId,
      status: data.status,
      notes: data.notes
    }));

    if (logArray.length === 0) {
      setIsSubmitting(false);
      alert('لا يوجد طلاب لتسجيل حضورهم في هذا المبنى.');
      return;
    }

    const result = await onRecordAttendance(logArray, attendanceDate);
    setIsSubmitting(false);

    if (result.success) {
      setSuccessMsg('تم تسجيل ورصد الحضور والغياب اليومي بنجاح في قاعدة البيانات.');
      if (result.warnings && result.warnings.length > 0) {
        setWarnings(result.warnings);
      }
    } else {
      alert('حدث خطأ أثناء رصد الحضور. يرجى التحقق من القوانين والاتصال بالآدمن.');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-slate-800">جهاز رصد وتسجيل الحضور الميداني</h3>
            <p className="text-slate-500 text-xs">رصد الغياب اليومي، تثبيت الملاحظات الميدانية الاستثنائية، وإطلاق إنذارات الغياب المتكرر.</p>
          </div>
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('register')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ClipboardCheck className="inline-block h-3.5 w-3.5 mr-1 ml-1" /> تسجيل الحضور اليومي
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'history' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Eye className="inline-block h-3.5 w-3.5 mr-1 ml-1" /> السجل التاريخي للرصد
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'register' ? (
        <div className="space-y-6">
          {/* Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
            <div className="space-y-1 text-right">
              <label className="block text-xs font-bold text-slate-700">تحديد مبنى الأقسام المعني</label>
              <select
                value={selectedBuildingId}
                onChange={(e) => setSelectedBuildingId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
              >
                {buildings.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1 text-right">
              <label className="block text-xs font-bold text-slate-700">تاريخ الرصد</label>
              <input
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 font-sans"
              />
            </div>
          </div>

          {/* Absence Trigger Alerts */}
          {warnings.length > 0 && (
            <div className="bg-red-50 border border-red-200 p-4 rounded-2xl space-y-2">
              <h5 className="font-bold text-red-900 text-xs flex items-center gap-1.5">
                <AlertOctagon className="text-red-600 h-4 w-4" />
                إنذار غياب متكرر آلي (تم إرساله لأمناء المجمعات وشعبة الإسكان)
              </h5>
              <div className="space-y-1 pr-5">
                {warnings.map((warn, i) => (
                  <p key={i} className="text-red-800 text-[11px] leading-relaxed font-semibold">
                    • {warn}
                  </p>
                ))}
              </div>
            </div>
          )}

          {successMsg && (
            <div className="p-4 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold">
              {successMsg}
            </div>
          )}

          {/* Students list */}
          {buildingStudents.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
              لا يوجد أي طلاب مسجلين في هذا المبنى حالياً.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden text-right">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-right text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-slate-600">
                      <th className="px-6 py-4 font-bold">الطالب</th>
                      <th className="px-6 py-4 font-bold">رقم الغرفة</th>
                      <th className="px-6 py-4 font-bold">حالة الطالب الحالية</th>
                      <th className="px-6 py-4 font-bold text-center">تحديد حالة الحضور اليومي</th>
                      <th className="px-6 py-4 font-bold">ملاحظة ميدانية استثنائية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {buildingStudents.map((student) => {
                      const room = rooms.find(r => r.id === student.roomId);
                      const currentState = attendanceState[student.id] || { status: 'present', notes: '' };
                      const isStudentOnLeave = student.status === 'leave';

                      return (
                        <tr key={student.id} className="hover:bg-slate-50/50 transition">
                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900">{student.fullName}</div>
                            <div className="text-xs text-slate-500 font-mono mt-1">ID: {student.id} | جنسية: {student.nationality}</div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="font-bold font-sans text-slate-800">
                              غرفة {room ? room.roomNumber : student.roomId}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            {isStudentOnLeave ? (
                              <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] rounded font-bold">
                                مغادر / مجاز رسمياً
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] rounded font-bold">
                                متواجد بالسكن
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex justify-center gap-1">
                              {/* Present Button */}
                              <button
                                type="button"
                                disabled={isStudentOnLeave}
                                onClick={() => handleStatusChange(student.id, 'present')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                                  currentState.status === 'present'
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200 disabled:opacity-40'
                                }`}
                              >
                                <UserCheck size="13" /> حاضر
                              </button>

                              {/* Absent Button */}
                              <button
                                type="button"
                                disabled={isStudentOnLeave}
                                onClick={() => handleStatusChange(student.id, 'absent')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                                  currentState.status === 'absent'
                                    ? 'bg-red-600 text-white'
                                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200 disabled:opacity-40'
                                }`}
                              >
                                <UserX size="13" /> غائب
                              </button>

                              {/* Leave Button */}
                              <button
                                type="button"
                                onClick={() => handleStatusChange(student.id, 'leave')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                                  currentState.status === 'leave'
                                    ? 'bg-amber-500 text-white font-bold'
                                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                }`}
                              >
                                <AlertCircle size="13" /> مجاز
                              </button>
                            </div>
                            {isStudentOnLeave && (
                              <p className="text-[9px] text-amber-700 text-center mt-1.5 font-bold">
                                يمنع غياب الطالب لوجود إجازة نشطة
                              </p>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <input
                              type="text"
                              value={currentState.notes}
                              onChange={(e) => handleNoteChange(student.id, e.target.value)}
                              placeholder="أضف ملاحظة (مثال: متأخر بالفحص الطبي)"
                              className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Form submit */}
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-bold rounded-xl shadow-md transition"
                >
                  {isSubmitting ? 'جاري التوثيق والمزامنة السحابية...' : 'حفظ ورصد ورقة الغياب لليوم'}
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        /* History View */
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 border-b pb-3">
            <Calendar className="text-blue-600" />
            <h4 className="font-bold text-slate-800 text-sm">سجلات الحضور والغياب التاريخية المسجلة</h4>
          </div>

          {attendanceLogs.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              لا توجد سجلات رصد مسجلة مسبقاً في السحابة.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-600">
                    <th className="px-4 py-3 font-bold">اسم الطالب</th>
                    <th className="px-4 py-3 font-bold">التاريخ</th>
                    <th className="px-4 py-3 font-bold">الحالة المرصودة</th>
                    <th className="px-4 py-3 font-bold">الملاحظة الميدانية</th>
                    <th className="px-4 py-3 font-bold">رُصد بواسطة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-sans">
                  {attendanceLogs.slice(0, 100).map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50 transition">
                      <td className="px-4 py-3">
                        <span className="font-bold text-slate-900">{log.studentName}</span>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">ID: {log.studentId}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700 text-xs">{log.date}</td>
                      <td className="px-4 py-3 text-xs">
                        {log.status === 'present' && <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold">حاضر</span>}
                        {log.status === 'absent' && <span className="px-2 py-0.5 bg-red-100 text-red-800 rounded font-bold">غائب</span>}
                        {log.status === 'leave' && <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-bold">مجاز</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-xs max-w-xs truncate" title={log.notes}>
                        {log.notes || '---'}
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs font-semibold">{log.recordedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
