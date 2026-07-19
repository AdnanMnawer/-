import React, { useState } from 'react';
import { ShieldCheck, Search, Filter, Monitor, AlertTriangle } from 'lucide-react';
import { AuditLog } from '../types';

interface AuditLogViewerProps {
  logs: AuditLog[];
}

export default function AuditLogViewer({ logs }: AuditLogViewerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('all');

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          log.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (log.details && log.details.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesRole = selectedRoleFilter === 'all' || log.role === selectedRoleFilter;

    return matchesSearch && matchesRole;
  });

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin':
        return <span className="px-2 py-0.5 bg-red-50 text-red-700 text-[10px] rounded border border-red-100 font-bold">مدير نظام</span>;
      case 'housing_manager':
        return <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] rounded border border-blue-100 font-bold">أمين مجمع</span>;
      case 'student_affairs':
        return <span className="px-2 py-0.5 bg-teal-50 text-teal-700 text-[10px] rounded border border-teal-100 font-bold">شعبة إسكان</span>;
      case 'supervisor':
        return <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] rounded border border-slate-200 font-bold">مشرف ميداني</span>;
      default:
        return <span className="px-2 py-0.5 bg-slate-50 text-slate-500 text-[10px] rounded">{role}</span>;
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b pb-3">
          <ShieldCheck className="text-emerald-600 h-6 w-6" />
          <h3 className="text-xl font-bold text-slate-800">سجل التدقيق والمراقبة الأمنية (Audit Trail)</h3>
        </div>
        <p className="text-slate-500 text-xs">
          نظام رقابي يسجل بدقة أجزاء الثانية كل الإجراءات الإدارية المنجزة، وهو <strong className="text-red-600">غير قابل للتعديل أو الحذف نهائياً</strong> لضمان النزاهة المطلقة للبيانات.
        </p>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث بنوع العملية، اسم المستخدم، أو تفاصيل الإجراء..."
            className="w-full pr-10 pl-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 transition"
          />
        </div>
        <div className="w-full md:w-64">
          <select
            value={selectedRoleFilter}
            onChange={(e) => setSelectedRoleFilter(e.target.value)}
            className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 transition"
          >
            <option value="all">كل أدوار الصلاحيات</option>
            <option value="admin">مدير النظام</option>
            <option value="housing_manager">أمين المجمع</option>
            <option value="student_affairs">شعبة الإسكان</option>
            <option value="supervisor">المشرف الميداني</option>
          </select>
        </div>
      </div>

      {/* Audit List */}
      {filteredLogs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
          لم يتم العثور على أي حركات سجل التدقيق تطابق البحث.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden text-right">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-right text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-600">
                  <th className="px-6 py-4 font-bold">العملية والوصف</th>
                  <th className="px-6 py-4 font-bold">الموظف والصفة</th>
                  <th className="px-6 py-4 font-bold">الوقت والتاريخ</th>
                  <th className="px-6 py-4 font-bold">بيانات الجهاز</th>
                  <th className="px-6 py-4 font-bold">التفاصيل الفنية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 font-sans">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900 text-xs">{log.action}</div>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-mono">ID: {log.id}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800 text-xs">{log.user}</div>
                      <div className="mt-1">{getRoleLabel(log.role)}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-slate-950 font-bold text-xs">
                        {new Date(log.timestamp).toLocaleString('ar-IQ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-slate-500 text-xs max-w-xs truncate" title={log.deviceInfo}>
                        <Monitor size="13" className="text-slate-400" />
                        <span className="truncate">{log.deviceInfo}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 max-w-sm">
                      <p className="text-slate-600 text-xs leading-relaxed font-sans block" title={log.details}>
                        {log.details || '---'}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Security alert footnote */}
      <div className="p-4 bg-red-50 border border-red-150 rounded-xl flex items-start gap-3 text-red-900">
        <AlertTriangle className="text-red-600 h-5 w-5 mt-0.5 shrink-0 animate-bounce" />
        <div className="space-y-1">
          <h5 className="font-bold text-red-950 text-xs">حماية سجل التوثيق الإداري (Audit Trail Hardening)</h5>
          <p className="text-red-900/80 text-[11px] leading-relaxed">
            وفقاً لمتطلبات الأنظمة السحابية عالية الأمان المعتمدة، فإن هذا الجدول محمي برمجياً بقواعد SQL تمنع أي محاولة حذف (DELETE) أو تعديل (UPDATE) من قبل أي مستخدم، بما في ذلك حساب مدير النظام نفسه.
          </p>
        </div>
      </div>
    </div>
  );
}
