import React from 'react';
import { Users, Home, ClipboardList, ShieldAlert, BadgeAlert, RefreshCw, Landmark } from 'lucide-react';

interface DashboardProps {
  stats: any;
  onRefresh: () => void;
  loading: boolean;
  onNavigateToTab: (tab: string) => void;
}

export default function Dashboard({ stats, onRefresh, loading, onNavigateToTab }: DashboardProps) {
  if (!stats) return null;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Upper bar with refresh button and caching alert */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
        <div>
          <h3 className="text-lg font-bold text-slate-800">إحصائيات الإسكان الجامعي النشطة</h3>
          <p className="text-slate-500 text-xs">
            {stats.cached ? 'تُعرض البيانات من الذاكرة المخبأة (Cached) لضمان سرعة الاستجابة.' : 'تم تحديث البيانات مباشرة من قاعدة البيانات المركزية.'}
          </p>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 disabled:text-slate-400 rounded-lg text-sm font-semibold transition"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          تحديث فوري للمؤشرات
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total active students */}
        <div className="bg-gradient-to-br from-blue-900 to-slate-900 p-5 rounded-2xl text-white shadow-md relative overflow-hidden">
          <div className="flex justify-between items-center">
            <span className="text-slate-300 text-xs font-semibold">الطلاب الوافدون النشطون</span>
            <span className="p-2 bg-blue-800/50 rounded-lg text-blue-300">
              <Users size="18" />
            </span>
          </div>
          <div className="mt-4">
            <h4 className="text-3xl font-bold font-sans">{stats.activeStudents}</h4>
            <p className="text-slate-400 text-[11px] mt-1">من أصل {stats.totalStudents} طالباً مسجلاً في النظام</p>
          </div>
          <div className="absolute -bottom-6 -left-6 opacity-10">
            <Users size="100" />
          </div>
        </div>

        {/* Card 2: Occupied beds / capacity */}
        <div className="bg-gradient-to-br from-emerald-800 to-slate-900 p-5 rounded-2xl text-white shadow-md relative overflow-hidden">
          <div className="flex justify-between items-center">
            <span className="text-slate-300 text-xs font-semibold">الأسرّة المشغولة بالسكن</span>
            <span className="p-2 bg-emerald-800/50 rounded-lg text-emerald-300">
              <Landmark size="18" />
            </span>
          </div>
          <div className="mt-4">
            <h4 className="text-3xl font-bold font-sans">
              {stats.occupiedBeds} <span className="text-lg text-slate-400">/ {stats.totalBeds || 0}</span>
            </h4>
            <p className="text-slate-400 text-[11px] mt-1">تتوفر حالياً {stats.emptyBeds} أسرّة شاغرة للتسكين</p>
          </div>
          <div className="absolute -bottom-6 -left-6 opacity-10">
            <Home size="100" />
          </div>
        </div>

        {/* Card 3: Pending Leave Requests */}
        <div className="bg-gradient-to-br from-amber-800 to-slate-900 p-5 rounded-2xl text-white shadow-md relative overflow-hidden">
          <div className="flex justify-between items-center">
            <span className="text-slate-300 text-xs font-semibold">طلبات مغادرة معلقة</span>
            <span className="p-2 bg-amber-800/50 rounded-lg text-amber-300">
              <ClipboardList size="18" />
            </span>
          </div>
          <div className="mt-4">
            <h4 className="text-3xl font-bold font-sans">{stats.pendingLeavesCount}</h4>
            <p className="text-slate-400 text-[11px] mt-1">بانتظار تدقيق شعبة الإسكان</p>
          </div>
          <div className="absolute -bottom-6 -left-6 opacity-10">
            <ClipboardList size="100" />
          </div>
        </div>

        {/* Card 4: Total Active Leaves */}
        <div className="bg-gradient-to-br from-purple-800 to-slate-900 p-5 rounded-2xl text-white shadow-md relative overflow-hidden">
          <div className="flex justify-between items-center">
            <span className="text-slate-300 text-xs font-semibold">الطلاب المجازون حالياً</span>
            <span className="p-2 bg-purple-800/50 rounded-lg text-purple-300">
              <Users size="18" />
            </span>
          </div>
          <div className="mt-4">
            <h4 className="text-3xl font-bold font-sans">{stats.leaveStudents}</h4>
            <p className="text-slate-400 text-[11px] mt-1">حالة مغادرة فعالة حالياً</p>
          </div>
          <div className="absolute -bottom-6 -left-6 opacity-10">
            <Users size="100" />
          </div>
        </div>
      </div>

      {/* Critical Alerts Center */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Column 1: Passport & Residency Expiry Warnings */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
          <h4 className="text-base font-bold text-slate-800 border-b pb-3 flex items-center gap-2">
            <ShieldAlert className="text-amber-500 h-5 w-5" />
            تنبيهات انتهاء الجوازات والإقامات (أقل من 30 يوماً)
          </h4>

          {stats.passportAlerts.length === 0 && stats.residencyAlerts.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              لا توجد جوازات أو إقامات منتهية الصلاحية قريباً.
            </div>
          ) : (
            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {stats.passportAlerts.map((p: any) => (
                <div key={`p-${p.id}`} className="bg-amber-50/50 border border-amber-200/60 rounded-xl p-3.5 flex justify-between items-center gap-3">
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 text-sm">{p.fullName}</p>
                    <p className="text-xs text-slate-500">جنسية: {p.nationality} | رقم الجواز: {p.passportNo}</p>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="inline-block px-2 py-0.5 bg-amber-100 text-amber-800 font-semibold text-[11px] rounded">
                      جواز سفر
                    </span>
                    <p className="text-xs font-semibold text-red-600 font-sans">{p.daysRemaining} يوم متبقي</p>
                  </div>
                </div>
              ))}

              {stats.residencyAlerts.map((r: any) => (
                <div key={`r-${r.id}`} className="bg-rose-50/50 border border-rose-200/60 rounded-xl p-3.5 flex justify-between items-center gap-3">
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 text-sm">{r.fullName}</p>
                    <p className="text-xs text-slate-500">جنسية: {r.nationality} | رقم الإقامة: {r.residencyNo}</p>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="inline-block px-2 py-0.5 bg-rose-100 text-rose-800 font-semibold text-[11px] rounded">
                      بطاقة الإقامة
                    </span>
                    <p className="text-xs font-semibold text-red-600 font-sans">{r.daysRemaining} يوم متبقي</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Column 2: Repeated Absences Warnings */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
          <h4 className="text-base font-bold text-slate-800 border-b pb-3 flex items-center gap-2">
            <BadgeAlert className="text-red-500 h-5 w-5" />
            إنذارات الغياب المتكرر (3 غيابات أو أكثر)
          </h4>

          {stats.highAbsenceAlerts.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              لا توجد أي تنبيهات لغياب الطلاب حالياً. جميع الطلبة ملتزمون بالحضور.
            </div>
          ) : (
            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {stats.highAbsenceAlerts.map((alert: any) => (
                <div key={alert.studentId} className="bg-red-50/50 border border-red-200/60 rounded-xl p-3.5 flex justify-between items-center gap-3">
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 text-sm">{alert.fullName}</p>
                    <p className="text-xs text-slate-500">الجنسية: {alert.nationality} | مبنى السكن: {alert.building}</p>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="inline-block px-2 py-0.5 bg-red-100 text-red-800 font-bold text-[11px] rounded">
                      إنذار أحمر
                    </span>
                    <p className="text-xs font-bold text-red-600 font-sans">تكرر الغياب {alert.absenceCount} مرات</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Responsive Info Boxes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-3">
          <ShieldAlert className="text-blue-600 h-5 w-5 mt-0.5 shrink-0" />
          <div className="space-y-1">
            <h5 className="font-bold text-slate-800 text-xs">نظام الأمان وصلاحيات الاستخدام (RBAC)</h5>
            <p className="text-slate-500 text-[11px] leading-relaxed">
              يتم فلترة العمليات وصلاحيات الأزرار والصفحات بدقة متناهية بناءً على دور المستخدم النشط، مع تتبع كل حركة داخل النظام في سجل تدقيق غير قابل للحذف نهائياً.
            </p>
          </div>
        </div>
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-3">
          <ClipboardList className="text-blue-600 h-5 w-5 mt-0.5 shrink-0" />
          <div className="space-y-1">
            <h5 className="font-bold text-slate-800 text-xs">مراقبة طلبات المغادرة الذكية</h5>
            <p className="text-slate-500 text-[11px] leading-relaxed">
              عند اعتماد طلب مغادرة لطالب من قبل شعبة الإسكان، يقوم السيستم تلقائياً بتحويل حالته إلى "مجاز/مغادر" لمنع تسجيل أي غياب خاطئ له من قبل المشرفين الميدانيين.
            </p>
          </div>
        </div>
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-3">
          <RefreshCw className="text-blue-600 h-5 w-5 mt-0.5 shrink-0" />
          <div className="space-y-1">
            <h5 className="font-bold text-slate-800 text-xs">طريقة الاستفادة من مركز المطورين</h5>
            <p className="text-slate-500 text-[11px] leading-relaxed">
              يمكن لمدير النظام الانتقال إلى تبويب "مستودع الأكواد" لنسخ سكريبت PostgreSQL وهيكل Google Apps Script لتصدير ونشر النظام فوراً على الخدمات السحابية.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
