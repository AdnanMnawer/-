import React, { useState } from 'react';
import { ClipboardList, Plus, FileSpreadsheet, Check, X, Calendar, User, Search, AlertCircle } from 'lucide-react';
import { Student, LeaveRequest } from '../types';

interface LeavesListProps {
  leaves: LeaveRequest[];
  students: Student[];
  role: string;
  username: string;
  onAddLeave: (leaveData: any) => Promise<boolean>;
  onUpdateLeaveStatus: (id: string, status: 'approved' | 'rejected') => Promise<boolean>;
}

export default function LeavesList({
  leaves,
  students,
  role,
  username,
  onAddLeave,
  onUpdateLeaveStatus
}: LeavesListProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [type, setType] = useState<'weekend' | 'emergency' | 'sick' | 'other'>('weekend');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Allowed Roles
  const isHousingManager = role === 'housing_manager' || role === 'admin';
  const isStudentAffairs = role === 'student_affairs' || role === 'admin';

  // Filter students that can take leave (status !== 'transferred')
  const activeStudents = students.filter(s => s.status !== 'transferred');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!studentId || !type || !startDate || !endDate || !reason) {
      setErrorMsg('يرجى تعبئة جميع تفاصيل طلب الإجازة');
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      setErrorMsg('تاريخ بداية الإجازة لا يمكن أن يكون بعد تاريخ الانتهاء');
      return;
    }

    const payload = {
      studentId,
      type,
      startDate,
      endDate,
      reason,
      requesterUsername: username,
      requesterRole: role
    };

    const success = await onAddLeave(payload);
    if (success) {
      setSuccessMsg('تم تقديم طلب المغادرة بنجاح وبانتظار موافقة شعبة الإسكان');
      setStudentId('');
      setReason('');
      setStartDate('');
      setEndDate('');
      setTimeout(() => setShowAddForm(false), 2000);
    } else {
      setErrorMsg('فشل تسجيل الطلب السحابي. يرجى المحاولة لاحقاً.');
    }
  };

  const handleStatusChange = async (id: string, newStatus: 'approved' | 'rejected') => {
    const confirmMsg = newStatus === 'approved' 
      ? 'هل أنت متأكد من الموافقة الإدارية على هذا الطلب وتأكيد خروج الطالب من السكن؟'
      : 'هل أنت متأكد من رفض طلب مغادرة الطالب؟';
    
    if (window.confirm(confirmMsg)) {
      const success = await onUpdateLeaveStatus(id, newStatus);
      if (!success) {
        alert('فشل تغيير حالة الطلب. قد يكون لديك نقص في الصلاحية.');
      }
    }
  };

  const getLeaveTypeLabel = (leaveType: string) => {
    switch (leaveType) {
      case 'weekend':
        return <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-lg font-semibold">عطلة نهاية الأسبوع</span>;
      case 'emergency':
        return <span className="px-2 py-0.5 bg-red-50 text-red-700 text-xs rounded-lg font-semibold">حالة طارئة جداً</span>;
      case 'sick':
        return <span className="px-2 py-0.5 bg-teal-50 text-teal-700 text-xs rounded-lg font-semibold">إجازة مرضية</span>;
      case 'other':
        return <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-xs rounded-lg font-semibold">أخرى</span>;
      default:
        return <span>{leaveType}</span>;
    }
  };

  const getStatusBadge = (statusVal: string) => {
    switch (statusVal) {
      case 'pending':
        return <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-xs rounded-full font-bold">قيد المراجعة</span>;
      case 'approved':
        return <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs rounded-full font-bold">تمت الموافقة</span>;
      case 'rejected':
        return <span className="px-2.5 py-1 bg-red-100 text-red-800 text-xs rounded-full font-bold">مرفوض إدارياً</span>;
      default:
        return <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full font-bold">{statusVal}</span>;
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div className="space-y-1">
          <h3 className="text-xl font-bold text-slate-800">إدارة طلبات وموافقات المغادرة الإدارية</h3>
          <p className="text-slate-500 text-xs">مراجعة طلبات الإجازات لضمان أمن المجمعات السكنية ومزامنة سجلات الحضور والغياب.</p>
        </div>
        {isHousingManager && (
          <button
            onClick={() => {
              setShowAddForm(!showAddForm);
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition shadow-md shadow-blue-600/10"
          >
            <Plus size="18" />
            تقديم طلب مغادرة
          </button>
        )}
      </div>

      {/* Add Request Form */}
      {showAddForm && (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4 animate-slideDown">
          <h4 className="font-bold text-slate-800 text-sm border-b pb-2 flex items-center gap-2">
            <ClipboardList className="text-blue-600" />
            استمارة تقديم طلب خروج مؤقت لطالب وافد
          </h4>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-right">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">اختر الطالب الوافد *</label>
              <select
                required
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
              >
                <option value="">-- اختر الطالب للطلب السحابي --</option>
                {activeStudents.map(s => (
                  <option key={s.id} value={s.id}>{s.fullName} ({s.nationality})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">نوع المغادرة المطلوبة *</label>
              <select
                required
                value={type}
                onChange={(e: any) => setType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
              >
                <option value="weekend">عطلة نهاية الأسبوع</option>
                <option value="emergency">حالة طارئة جداً</option>
                <option value="sick">إجازة مرضية</option>
                <option value="other">أخرى</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">تاريخ بدء المغادرة *</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">تاريخ العودة المتوقع *</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className="block text-xs font-bold text-slate-700">السبب الإداري والتفاصيل *</label>
              <textarea
                required
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="تفاصيل المبرر لخروج الطالب، والجهة المقصودة للزيارة، أو رقم الهاتف المؤقت..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="md:col-span-2 flex flex-col md:flex-row justify-between items-center gap-4 pt-2">
              <div className="space-y-1">
                {errorMsg && <p className="text-red-600 text-xs font-bold">{errorMsg}</p>}
                {successMsg && <p className="text-emerald-600 text-xs font-bold">{successMsg}</p>}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50 transition"
                >
                  إلغاء الأمر
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition"
                >
                  حفظ وتقديم الطلب
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Leave Requests Table */}
      {leaves.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
          لا توجد طلبات إجازة أو مغادرة مسجلة في السحابة حالياً.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-right text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-600">
                  <th className="px-6 py-4 font-bold">اسم الطالب</th>
                  <th className="px-6 py-4 font-bold">نوع ومبرر المغادرة</th>
                  <th className="px-6 py-4 font-bold">تاريخ وتوقيت المغادرة</th>
                  <th className="px-6 py-4 font-bold">حالة الموافقة</th>
                  {isStudentAffairs && <th className="px-6 py-4 font-bold text-center">القرار الإداري</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {leaves.map((leave) => (
                  <tr key={leave.id} className="hover:bg-slate-50/50 transition">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">{leave.studentName}</div>
                      <div className="text-xs text-blue-600 font-mono mt-1">ID: {leave.studentId}</div>
                    </td>
                    <td className="px-6 py-4 max-w-xs">
                      <div className="mb-1">{getLeaveTypeLabel(leave.type)}</div>
                      <p className="text-slate-600 text-xs leading-relaxed line-clamp-2" title={leave.reason}>
                        {leave.reason}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-slate-800 text-xs font-semibold flex items-center gap-1.5">
                        <Calendar size="13" className="text-slate-400" />
                        من: <span className="font-sans text-slate-950 font-bold">{leave.startDate}</span>
                      </div>
                      <div className="text-slate-800 text-xs font-semibold flex items-center gap-1.5 mt-1">
                        <Calendar size="13" className="text-slate-400" />
                        إلى: <span className="font-sans text-slate-950 font-bold">{leave.endDate}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div>{getStatusBadge(leave.status)}</div>
                        {leave.approvedBy && (
                          <div className="text-[10px] text-slate-400">
                            بواسطة: <span className="font-semibold text-slate-600">{leave.approvedBy}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    {isStudentAffairs && (
                      <td className="px-6 py-4 text-center">
                        {leave.status === 'pending' ? (
                          <div className="flex justify-center gap-1.5">
                            <button
                              onClick={() => handleStatusChange(leave.id, 'approved')}
                              className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold transition flex items-center gap-1"
                            >
                              <Check size="13" /> موافقة
                            </button>
                            <button
                              onClick={() => handleStatusChange(leave.id, 'rejected')}
                              className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-xs font-semibold transition flex items-center gap-1"
                            >
                              <X size="13" /> رفض
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-semibold italic">مغلق ومعالج</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Leave Constraints Card */}
      <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-xl flex items-start gap-3">
        <AlertCircle className="text-blue-600 h-5 w-5 mt-0.5 shrink-0" />
        <div className="space-y-1">
          <h5 className="font-bold text-blue-900 text-xs">قواعد المغادرة والسكن الخارجي المبرمج</h5>
          <p className="text-blue-950/70 text-[11px] leading-relaxed">
            يتحول ملف الطالب المعتمدة مغادرته تلقائياً إلى حالة "مجاز / مغادر". هذا التعديل يمنع تلقائياً مشرفي المجمع الميدانيين من تسجيل الطالب كـ "غائب" خلال فترة إجازته، مما يمنع صدور إنذارات أو تنبيهات غياب خاطئة.
          </p>
        </div>
      </div>
    </div>
  );
}
