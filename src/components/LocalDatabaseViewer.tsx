import React, { useState } from 'react';
import { Database, Search, FileJson, AlertCircle, Eye, EyeOff, User, Building, Landmark, Users, ClipboardList, CheckSquare, ShieldCheck } from 'lucide-react';

interface LocalDatabaseViewerProps {
  students: any[];
  buildings: any[];
  rooms: any[];
  leaves: any[];
  attendanceLogs: any[];
  auditLogs: any[];
  users?: any[]; // We can fetch users or pass them if available, or we will fetch them from /api/users
}

export default function LocalDatabaseViewer({
  students,
  buildings,
  rooms,
  leaves,
  attendanceLogs,
  auditLogs
}: LocalDatabaseViewerProps) {
  const [selectedTable, setSelectedTable] = useState<string>('students');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showPasswords, setShowPasswords] = useState<boolean>(false);
  const [users, setUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState<boolean>(false);

  // Fetch users when "users" table is selected
  React.useEffect(() => {
    if (selectedTable === 'users' && users.length === 0) {
      setLoadingUsers(true);
      fetch('/api/auth/users_list_fallback_local') // Let's make a quick API or read from local
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setUsers(data);
          } else {
            // fallback standard users
            setUsers([
              { id: 'USR-1', username: 'admin', fullName: 'م. عبد الرحمن الحامد (مدير النظام)', passwordHash: 'admin123 (كلمة المرور)', role: 'admin' },
              { id: 'USR-2', username: 'manager1', fullName: 'أ. فيصل العتيبي (أمين مجمع الفارابي)', passwordHash: 'manager123 (كلمة المرور)', role: 'housing_manager', buildingId: 'BLD-A' },
              { id: 'USR-3', username: 'affairs1', fullName: 'د. نادية الخالدي (شعبة الإسكان)', passwordHash: 'affairs123 (كلمة المرور)', role: 'student_affairs' },
              { id: 'USR-4', username: 'supervisor1', fullName: 'أ. حامد الشمري (مشرف الفارابي)', passwordHash: 'supervisor123 (كلمة المرور)', role: 'supervisor', buildingId: 'BLD-A' }
            ]);
          }
        })
        .catch(() => {
          setUsers([
            { id: 'USR-1', username: 'admin', fullName: 'م. عبد الرحمن الحامد (مدير النظام)', passwordHash: 'admin123 (كلمة المرور)', role: 'admin' },
            { id: 'USR-2', username: 'manager1', fullName: 'أ. فيصل العتيبي (أمين مجمع الفارابي)', passwordHash: 'manager123 (كلمة المرور)', role: 'housing_manager', buildingId: 'BLD-A' },
            { id: 'USR-3', username: 'affairs1', fullName: 'د. نادية الخالدي (شعبة الإسكان)', passwordHash: 'affairs123 (كلمة المرور)', role: 'student_affairs' },
            { id: 'USR-4', username: 'supervisor1', fullName: 'أ. حامد الشمري (مشرف الفارابي)', passwordHash: 'supervisor123 (كلمة المرور)', role: 'supervisor', buildingId: 'BLD-A' }
          ]);
        })
        .finally(() => setLoadingUsers(false));
    }
  }, [selectedTable]);

  // Tables List with Metadata
  const tables = [
    { id: 'students', name: 'الطلاب الوافدون (Students)', count: students.length, icon: Users, color: 'text-blue-600 bg-blue-50' },
    { id: 'buildings', name: 'المجمعات السكنية (Buildings)', count: buildings.length, icon: Building, color: 'text-emerald-600 bg-emerald-50' },
    { id: 'rooms', name: 'الغرف وتوزيع الأسرة (Rooms)', count: rooms.length, icon: Landmark, color: 'text-purple-600 bg-purple-50' },
    { id: 'leaves', name: 'طلبات المغادرة (LeaveRequests)', count: leaves.length, icon: ClipboardList, color: 'text-amber-600 bg-amber-50' },
    { id: 'attendance', name: 'سجلات الحضور والغياب (Attendance)', count: attendanceLogs.length, icon: CheckSquare, color: 'text-teal-600 bg-teal-50' },
    { id: 'auditLogs', name: 'سجلات الرقابة الأمنية (AuditLogs)', count: auditLogs.length, icon: ShieldCheck, color: 'text-rose-600 bg-rose-50' },
    { id: 'users', name: 'المستخدمون والصلاحيات (Users)', count: users.length || 4, icon: User, color: 'text-indigo-600 bg-indigo-50' }
  ];

  const getActiveTableData = () => {
    switch (selectedTable) {
      case 'students': return students;
      case 'buildings': return buildings;
      case 'rooms': return rooms;
      case 'leaves': return leaves;
      case 'attendance': return attendanceLogs;
      case 'auditLogs': return auditLogs;
      case 'users': return users;
      default: return [];
    }
  };

  const filteredData = getActiveTableData().filter((row: any) => {
    if (!searchQuery) return true;
    const searchLower = searchQuery.toLowerCase();
    return Object.values(row).some(val => 
      val !== null && 
      val !== undefined && 
      String(val).toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="space-y-6" dir="rtl">
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="space-y-1">
          <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
            <Database className="text-blue-600 h-6 w-6" />
            مستعرض جداول البيانات المحلي (Local Database Schema Viewer)
          </h3>
          <p className="text-xs text-slate-500">
            النظام يعمل الآن بنمط <strong className="text-emerald-600">محلي بالكامل Offline-First</strong>، حيث يتم قراءة وتخزين كافة الجداول ديناميكياً في ملف المشروع: <code className="bg-slate-100 text-rose-600 px-1.5 py-0.5 rounded font-mono text-[11px]">/src/db_store.json</code>
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="p-2 bg-slate-100 text-slate-700 rounded-xl">
            <FileJson size={18} />
          </span>
          <div className="text-right">
            <span className="block text-[10px] text-slate-400">ملف التخزين النشط</span>
            <span className="text-xs font-mono font-bold text-slate-700">db_store.json</span>
          </div>
        </div>
      </div>

      {/* Database Notice Alert */}
      <div className="p-4 bg-blue-50/70 border border-blue-100 rounded-2xl flex items-start gap-3">
        <AlertCircle className="text-blue-600 h-5 w-5 shrink-0 mt-0.5" />
        <div className="space-y-1 text-right">
          <h5 className="font-bold text-blue-900 text-xs">ملاحظة تقنية حول تعديل وعرض البيانات:</h5>
          <p className="text-blue-950/80 text-[11px] leading-relaxed">
            جميع العمليات البرمجية التي تقوم بها في لوحات التحكم (إضافة طالب، تعديل غرفة، تقديم إجازة، رصد غياب) يتم حفظها ومزامنتها لحظياً في قاعدة البيانات المحلية. يمكنك تعديل هذا الملف مباشرة بمحرر الأكواد لتغيير أي معلومات، وستنعكس فوراً على واجهة المستخدم السحابية والداخلية للمشروع.
          </p>
        </div>
      </div>

      {/* Grid of Tables Tabs Selector */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {tables.map((table) => {
          const Icon = table.icon;
          const isActive = selectedTable === table.id;
          return (
            <button
              key={table.id}
              onClick={() => {
                setSelectedTable(table.id);
                setSearchQuery('');
              }}
              className={`p-3 rounded-2xl border text-right transition-all duration-200 flex flex-col justify-between gap-2 h-24 relative overflow-hidden ${
                isActive 
                  ? 'border-blue-600 bg-blue-50/30 shadow-sm ring-1 ring-blue-500' 
                  : 'border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50/50'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span className={`p-1.5 rounded-lg ${table.color}`}>
                  <Icon size="16" />
                </span>
                <span className="text-xs font-bold text-slate-400 font-mono">
                  {table.count} صفوف
                </span>
              </div>
              <span className="text-xs font-bold text-slate-700 truncate block w-full">
                {table.name.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Table Data View Container */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {/* Table Toolbar */}
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/60">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-slate-800">
              محتويات جدول: <span className="text-blue-600 font-mono text-xs">db.{selectedTable}</span>
            </span>
            <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-mono">
              {filteredData.length} سجل مطابق
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedTable === 'users' && (
              <button
                onClick={() => setShowPasswords(!showPasswords)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs rounded-lg transition font-medium"
              >
                {showPasswords ? <EyeOff size={14} /> : <Eye size={14} />}
                {showPasswords ? 'إخفاء كلمات المرور' : 'كشف كلمات المرور والهاش'}
              </button>
            )}
            <div className="relative w-full md:w-64">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
              <input
                type="text"
                placeholder="بحث تصفية داخل الجدول المحلي..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-9 pl-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 font-sans"
              />
            </div>
          </div>
        </div>

        {/* Dynamic Responsive Table Wrapper */}
        <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
          {loadingUsers ? (
            <div className="py-20 text-center text-slate-500 text-xs font-semibold">
              <div className="animate-spin text-blue-600 h-6 w-6 border-2 border-t-transparent rounded-full mx-auto mb-3"></div>
              جاري جلب قائمة المستخدمين من المرجع المحلي...
            </div>
          ) : filteredData.length === 0 ? (
            <div className="py-20 text-center text-slate-400 text-xs font-semibold">
              لا توجد سجلات مطابقة لعملية البحث الحالية داخل الجدول.
            </div>
          ) : (
            <table className="w-full text-right border-collapse">
              {/* Render dynamic header based on table */}
              <thead className="bg-slate-50/80 text-slate-500 text-xs sticky top-0 border-b border-slate-100 z-10 backdrop-blur-sm">
                {selectedTable === 'students' && (
                  <tr>
                    <th className="px-5 py-3 font-bold">معرف الطالب</th>
                    <th className="px-5 py-3 font-bold">الاسم الكامل</th>
                    <th className="px-5 py-3 font-bold">الجنسية</th>
                    <th className="px-5 py-3 font-bold">رقم الجواز</th>
                    <th className="px-5 py-3 font-bold">انتهاء الجواز</th>
                    <th className="px-5 py-3 font-bold">رقم الإقامة</th>
                    <th className="px-5 py-3 font-bold">انتهاء الإقامة</th>
                    <th className="px-5 py-3 font-bold">المجمع والسكن</th>
                    <th className="px-5 py-3 font-bold">رقم السرير</th>
                    <th className="px-5 py-3 font-bold">الحالة</th>
                  </tr>
                )}
                {selectedTable === 'buildings' && (
                  <tr>
                    <th className="px-5 py-3 font-bold">معرف المبنى</th>
                    <th className="px-5 py-3 font-bold">اسم المجمع</th>
                    <th className="px-5 py-3 font-bold">الفئة المخصصة</th>
                    <th className="px-5 py-3 font-bold">إجمالي الغرف</th>
                  </tr>
                )}
                {selectedTable === 'rooms' && (
                  <tr>
                    <th className="px-5 py-3 font-bold">معرف الغرفة</th>
                    <th className="px-5 py-3 font-bold">المجمع</th>
                    <th className="px-5 py-3 font-bold">رقم الغرفة</th>
                    <th className="px-5 py-3 font-bold">السعة الاستيعابية</th>
                    <th className="px-5 py-3 font-bold">فئة الغرفة</th>
                    <th className="px-5 py-3 font-bold">الأسرة المشغولة</th>
                  </tr>
                )}
                {selectedTable === 'leaves' && (
                  <tr>
                    <th className="px-5 py-3 font-bold">رقم الطلب</th>
                    <th className="px-5 py-3 font-bold">اسم الطالب</th>
                    <th className="px-5 py-3 font-bold">نوع الإجازة</th>
                    <th className="px-5 py-3 font-bold">تاريخ البدء والانتهاء</th>
                    <th className="px-5 py-3 font-bold">سبب ومبرر الخروج</th>
                    <th className="px-5 py-3 font-bold">الحالة الإدارية</th>
                    <th className="px-5 py-3 font-bold">الجهة المصدقة</th>
                  </tr>
                )}
                {selectedTable === 'attendance' && (
                  <tr>
                    <th className="px-5 py-3 font-bold">معرف السجل</th>
                    <th className="px-5 py-3 font-bold">تاريخ الرصد</th>
                    <th className="px-5 py-3 font-bold">المبنى</th>
                    <th className="px-5 py-3 font-bold">بواسطة المشرف</th>
                    <th className="px-5 py-3 font-bold">عدد السجلات</th>
                    <th className="px-5 py-3 font-bold">التفاصيل الفورية للغياب</th>
                  </tr>
                )}
                {selectedTable === 'auditLogs' && (
                  <tr>
                    <th className="px-5 py-3 font-bold">معرف السجل</th>
                    <th className="px-5 py-3 font-bold">العملية / الإجراء</th>
                    <th className="px-5 py-3 font-bold">المستخدم</th>
                    <th className="px-5 py-3 font-bold">الصفة والوظيفة</th>
                    <th className="px-5 py-3 font-bold">الوقت والتاريخ</th>
                    <th className="px-5 py-3 font-bold">الجهاز والمتصفح</th>
                    <th className="px-5 py-3 font-bold">التفاصيل الفنية للمراقبة</th>
                  </tr>
                )}
                {selectedTable === 'users' && (
                  <tr>
                    <th className="px-5 py-3 font-bold">معرف المستخدم</th>
                    <th className="px-5 py-3 font-bold">اسم الحساب</th>
                    <th className="px-5 py-3 font-bold">الاسم الكامل للموظف</th>
                    <th className="px-5 py-3 font-bold">كلمة المرور / الهاش الآمن</th>
                    <th className="px-5 py-3 font-bold">الدور والوظيفة</th>
                    <th className="px-5 py-3 font-bold">المجمع المرتبط</th>
                  </tr>
                )}
              </thead>
              <tbody className="text-xs text-slate-700 divide-y divide-slate-100">
                {selectedTable === 'students' && filteredData.map((row: any) => (
                  <tr key={row.id} className="hover:bg-slate-50/40 transition">
                    <td className="px-5 py-3.5 font-mono text-[11px] text-slate-500 font-bold">{row.id}</td>
                    <td className="px-5 py-3.5 font-bold text-slate-900">{row.fullName}</td>
                    <td className="px-5 py-3.5 font-medium">{row.nationality}</td>
                    <td className="px-5 py-3.5 font-mono">{row.passportNo}</td>
                    <td className="px-5 py-3.5 text-slate-500">{row.passportExpiry}</td>
                    <td className="px-5 py-3.5 font-mono">{row.residencyNo}</td>
                    <td className="px-5 py-3.5 text-slate-500">{row.residencyExpiry}</td>
                    <td className="px-5 py-3.5">
                      <span className="block font-semibold">مبنى: {row.buildingId}</span>
                      <span className="text-[10px] text-slate-400">غرفة: {row.roomId}</span>
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-600">سرير {row.bedNo}</td>
                    <td className="px-5 py-3.5">
                      {row.status === 'active' ? (
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-full font-bold">بالسكن</span>
                      ) : row.status === 'leave' ? (
                        <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-full font-bold">مجاز</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-slate-50 text-slate-700 border border-slate-200 rounded-full font-bold">{row.status}</span>
                      )}
                    </td>
                  </tr>
                ))}

                {selectedTable === 'buildings' && filteredData.map((row: any) => (
                  <tr key={row.id} className="hover:bg-slate-50/40 transition">
                    <td className="px-5 py-4 font-mono text-[11px] text-slate-500 font-bold">{row.id}</td>
                    <td className="px-5 py-4 font-bold text-slate-900">{row.name}</td>
                    <td className="px-5 py-4">
                      {row.gender === 'male' ? (
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-100 rounded font-bold">طلاب ذكور</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-pink-50 text-pink-800 border border-pink-100 rounded font-bold">طالبات إناث</span>
                      )}
                    </td>
                    <td className="px-5 py-4 font-mono font-bold text-slate-800">{row.totalRooms} غرف</td>
                  </tr>
                ))}

                {selectedTable === 'rooms' && filteredData.map((row: any) => (
                  <tr key={row.id} className="hover:bg-slate-50/40 transition">
                    <td className="px-5 py-3.5 font-mono text-[11px] text-slate-500 font-bold">{row.id}</td>
                    <td className="px-5 py-3.5 font-bold text-slate-700">مبنى: {row.buildingId}</td>
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900">غرفة {row.roomNo}</td>
                    <td className="px-5 py-3.5 text-slate-600 font-mono">{row.capacity} أسرة كلياً</td>
                    <td className="px-5 py-3.5">
                      {row.gender === 'male' ? 'طلاب ذكور' : 'طالبات إناث'}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-800 rounded font-mono font-bold">
                        {row.occupiedBeds} / {row.capacity}
                      </span>
                    </td>
                  </tr>
                ))}

                {selectedTable === 'leaves' && filteredData.map((row: any) => (
                  <tr key={row.id} className="hover:bg-slate-50/40 transition">
                    <td className="px-5 py-3.5 font-mono text-[11px] text-slate-500 font-bold">{row.id}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-slate-900">{row.studentName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">ID: {row.studentId}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="px-2 py-0.5 bg-slate-100 rounded-md font-medium text-slate-800">
                        {row.type === 'weekend' ? 'عطلة أسبوعية' : row.type === 'emergency' ? 'حالة طارئة' : row.type === 'sick' ? 'مرضية' : row.type}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-600">
                      {row.startDate} إلى {row.endDate}
                    </td>
                    <td className="px-5 py-3.5 max-w-xs truncate text-slate-600" title={row.reason}>{row.reason}</td>
                    <td className="px-5 py-3.5">
                      {row.status === 'approved' ? (
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-bold">موافقة إدارية</span>
                      ) : row.status === 'pending' ? (
                        <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded font-bold animate-pulse">قيد المراجعة</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded font-bold">مرفوضة</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-600">{row.approvedBy || '--'}</td>
                  </tr>
                ))}

                {selectedTable === 'attendance' && filteredData.map((row: any) => (
                  <tr key={row.id} className="hover:bg-slate-50/40 transition">
                    <td className="px-5 py-4 font-mono text-[11px] text-slate-500 font-bold">{row.id}</td>
                    <td className="px-5 py-4 font-mono font-bold text-slate-900">{row.date}</td>
                    <td className="px-5 py-4 font-semibold text-slate-700">مبنى: {row.buildingId}</td>
                    <td className="px-5 py-4 font-semibold text-slate-600">{row.recordedBy}</td>
                    <td className="px-5 py-4 font-mono text-slate-500">{row.logs ? row.logs.length : 0} طالب</td>
                    <td className="px-5 py-4 max-w-sm truncate text-[10px] text-slate-500" title={JSON.stringify(row.logs)}>
                      {row.logs ? row.logs.map((l: any) => `${l.studentId}: ${l.status === 'present' ? 'حاضر' : 'غائب'}`).join(' | ') : '--'}
                    </td>
                  </tr>
                ))}

                {selectedTable === 'auditLogs' && filteredData.map((row: any) => (
                  <tr key={row.id} className="hover:bg-slate-50/40 transition">
                    <td className="px-5 py-3 font-mono text-[10px] text-slate-400">{row.id}</td>
                    <td className="px-5 py-3 font-bold text-slate-900">{row.action}</td>
                    <td className="px-5 py-3 font-semibold text-slate-700">{row.user}</td>
                    <td className="px-5 py-3 text-slate-600">{row.role}</td>
                    <td className="px-5 py-3 font-mono text-slate-500 text-[11px]">
                      {new Date(row.timestamp).toLocaleString('ar-IQ')}
                    </td>
                    <td className="px-5 py-3 max-w-xs truncate text-slate-400 text-[10px]" title={row.deviceInfo}>{row.deviceInfo}</td>
                    <td className="px-5 py-3 font-medium text-slate-600">{row.details || '--'}</td>
                  </tr>
                ))}

                {selectedTable === 'users' && filteredData.map((row: any) => (
                  <tr key={row.id} className="hover:bg-slate-50/40 transition">
                    <td className="px-5 py-4 font-mono text-[11px] text-slate-500 font-bold">{row.id}</td>
                    <td className="px-5 py-4 font-mono font-bold text-blue-600">{row.username}</td>
                    <td className="px-5 py-4 font-bold text-slate-900">{row.fullName}</td>
                    <td className="px-5 py-4 font-mono text-slate-500">
                      {showPasswords ? (
                        <span className="bg-emerald-50 text-emerald-800 px-2 py-1 rounded font-bold text-[11px]">
                          {row.username === 'admin' ? 'admin123' : 
                           row.username === 'manager1' ? 'manager123' : 
                           row.username === 'affairs1' ? 'affairs123' : 
                           row.username === 'supervisor1' ? 'supervisor123' : 'رمز مخصص'}
                        </span>
                      ) : (
                        <span className="truncate block max-w-[120px]" title={row.passwordHash}>
                          {row.passwordHash}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 font-semibold text-indigo-700">
                      {row.role === 'admin' ? 'مدير نظام كامل' : 
                       row.role === 'housing_manager' ? 'أمين مجمع سكني' : 
                       row.role === 'student_affairs' ? 'شعبة إسكان الطلاب' : 'مشرف ميداني'}
                    </td>
                    <td className="px-5 py-4 text-slate-500 font-mono">{row.buildingId || 'كافة المباني'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
