import React, { useState } from 'react';
import { Search, Plus, Edit2, Trash2, Eye, UserPlus, X, FileText, Check, AlertTriangle, Calendar } from 'lucide-react';
import { Student, Building, Room } from '../types';

interface StudentsListProps {
  students: Student[];
  buildings: Building[];
  rooms: Room[];
  role: string;
  username: string;
  onAddStudent: (studentData: any) => Promise<boolean>;
  onUpdateStudent: (id: string, studentData: any) => Promise<boolean>;
  onDeleteStudent: (id: string) => Promise<boolean>;
}

export default function StudentsList({
  students,
  buildings,
  rooms,
  role,
  username,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent
}: StudentsListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBuildingFilter, setSelectedBuildingFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);

  // Form states
  const [fullName, setFullName] = useState('');
  const [nationality, setNationality] = useState('');
  const [passportNo, setPassportNo] = useState('');
  const [passportExpiry, setPassportExpiry] = useState('');
  const [residencyNo, setResidencyNo] = useState('');
  const [residencyExpiry, setResidencyExpiry] = useState('');
  const [status, setStatus] = useState<'active' | 'leave' | 'transferred'>('active');
  const [buildingId, setBuildingId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [bedNo, setBedNo] = useState('1');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filtering rooms based on selected building in form
  const availableRoomsInForm = rooms.filter(r => r.buildingId === buildingId);
  const selectedRoomDetails = rooms.find(r => r.id === roomId);

  // Allowed roles
  const canModify = role === 'admin' || role === 'housing_manager';

  const resetForm = () => {
    setFullName('');
    setNationality('');
    setPassportNo('');
    setPassportExpiry('');
    setResidencyNo('');
    setResidencyExpiry('');
    setStatus('active');
    setBuildingId(buildings[0]?.id || '');
    setRoomId('');
    setBedNo('1');
    setPhone('');
    setEmail('');
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleOpenAdd = () => {
    setModalMode('add');
    resetForm();
    if (buildings.length > 0) {
      setBuildingId(buildings[0].id);
      const firstRoom = rooms.find(r => r.buildingId === buildings[0].id);
      if (firstRoom) setRoomId(firstRoom.id);
    }
    setShowModal(true);
  };

  const handleOpenEdit = (student: Student) => {
    setModalMode('edit');
    setEditingStudentId(student.id);
    setFullName(student.fullName);
    setNationality(student.nationality);
    setPassportNo(student.passportNo);
    setPassportExpiry(student.passportExpiry);
    setResidencyNo(student.residencyNo);
    setResidencyExpiry(student.residencyExpiry);
    setStatus(student.status);
    setBuildingId(student.buildingId);
    setRoomId(student.roomId);
    setBedNo(String(student.bedNo));
    setPhone(student.phone || '');
    setEmail(student.email || '');
    setErrorMsg('');
    setSuccessMsg('');
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!fullName || !nationality || !passportNo || !passportExpiry || !residencyNo || !residencyExpiry || !buildingId) {
      setErrorMsg('يرجى تعبئة جميع الحقول المطلوبة بنجمة (*)');
      return;
    }

    const payload = {
      fullName,
      nationality,
      passportNo,
      passportExpiry,
      residencyNo,
      residencyExpiry,
      status,
      buildingId,
      roomId: roomId || null,
      bedNo: bedNo ? Number(bedNo) : null,
      phone,
      email,
      requesterUsername: username,
      requesterRole: role
    };

    let success = false;
    if (modalMode === 'add') {
      success = await onAddStudent(payload);
    } else if (modalMode === 'edit' && editingStudentId) {
      success = await onUpdateStudent(editingStudentId, payload);
    }

    if (success) {
      setSuccessMsg(modalMode === 'add' ? 'تم تسجيل الطالب وتسكينه بنجاح!' : 'تم تحديث بيانات الطالب بنجاح!');
      setTimeout(() => {
        setShowModal(false);
        resetForm();
      }, 1500);
    } else {
      setErrorMsg('فشل الإجراء. قد يكون السرير أو السكن المختار ممتلئاً أو مشغولاً بطالب آخر.');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`هل أنت متأكد من رغبتك في حذف ملف الطالب (${name}) نهائياً من قاعدة البيانات السحابية؟`)) {
      const success = await onDeleteStudent(id);
      if (!success) {
        alert('حدث خطأ أثناء محاولة الحذف، أو لا تملك الصلاحية الكافية.');
      }
    }
  };

  // Helper to calculate days remaining and render a beautiful badge
  const renderExpiryBadge = (expiryDate: string) => {
    const expiry = new Date(expiryDate);
    const now = new Date();
    const diffTime = expiry.getTime() - now.getTime();
    const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (days <= 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-800 rounded-full text-xs font-semibold">
          <AlertTriangle className="h-3.5 w-3.5" /> منتهي الصلاحية
        </span>
      );
    } else if (days <= 30) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-semibold">
          <AlertTriangle className="h-3.5 w-3.5" /> تنبيه ({days} يوم)
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-semibold">
          <Check className="h-3.5 w-3.5" /> ساري ({days} يوم)
        </span>
      );
    }
  };

  const getStatusLabel = (statusVal: string) => {
    switch (statusVal) {
      case 'active':
        return <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 text-[11px] rounded-full font-bold">بالسكن حالياً</span>;
      case 'leave':
        return <span className="px-2.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 text-[11px] rounded-full font-bold">مجاز / مغادر</span>;
      case 'transferred':
        return <span className="px-2.5 py-0.5 bg-slate-100 text-slate-600 border border-slate-200 text-[11px] rounded-full font-bold">منقول خارجياً</span>;
      default:
        return <span className="px-2.5 py-0.5 bg-slate-100 text-slate-600 rounded-full font-bold">{statusVal}</span>;
    }
  };

  // Search and Filter Students
  const filteredStudents = students.filter(student => {
    const matchesSearch = student.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          student.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          student.nationality.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          student.passportNo.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesBuilding = selectedBuildingFilter === 'all' || student.buildingId === selectedBuildingFilter;
    
    return matchesSearch && matchesBuilding;
  });

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header operations bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div className="space-y-1">
          <h3 className="text-xl font-bold text-slate-800">إدارة سجلات الطلاب الوافدين</h3>
          <p className="text-slate-500 text-xs">عرض وتدقيق مستندات الإقامة، وتسكين الطلبة الجدد في المباني والغرف المتاحة.</p>
        </div>
        {canModify && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition shadow-md shadow-blue-600/10"
          >
            <UserPlus size="18" />
            تسكين طالب جديد
          </button>
        )}
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث باسم الطالب، رقم جوازه، جنسيته، أو الرقم الجامعي..."
            className="w-full pr-10 pl-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 transition"
          />
        </div>
        <div className="w-full md:w-64">
          <select
            value={selectedBuildingFilter}
            onChange={(e) => setSelectedBuildingFilter(e.target.value)}
            className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 transition"
          >
            <option value="all">كل مباني الأقسام الداخلية</option>
            {buildings.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Students grid */}
      {filteredStudents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
          لم يتم العثور على أي طلاب يطابقون خيارات البحث الحالية.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-right text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-600">
                  <th className="px-6 py-4 font-bold">الطالب والبيانات الشخصية</th>
                  <th className="px-6 py-4 font-bold">موقع التسكين</th>
                  <th className="px-6 py-4 font-bold">رقم وتاريخ الجواز</th>
                  <th className="px-6 py-4 font-bold">الإقامة السنوية</th>
                  <th className="px-6 py-4 font-bold">حالة السكن</th>
                  <th className="px-6 py-4 font-bold">المستمسكات (Drive)</th>
                  {canModify && <th className="px-6 py-4 font-bold text-center">العمليات</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredStudents.map((student) => {
                  const building = buildings.find(b => b.id === student.buildingId);
                  const room = rooms.find(r => r.id === student.roomId);

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/50 transition">
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-900">{student.fullName}</div>
                        <div className="text-xs text-slate-500 mt-1 font-mono">
                          ID: {student.id} | الجنسية: <span className="text-slate-800 font-semibold">{student.nationality}</span>
                        </div>
                        {student.phone && <div className="text-[11px] text-slate-400 font-sans mt-0.5">{student.phone}</div>}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-800 text-xs">
                          {building ? building.name : student.buildingId}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          الغرفة: <span className="font-bold text-slate-800 font-sans">{room ? room.roomNumber : student.roomId}</span> | السرير: <span className="font-bold text-slate-800 font-sans">{student.bedNo}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-mono text-slate-700 text-xs">{student.passportNo}</div>
                        <div className="mt-1 flex flex-col gap-1 items-start">
                          <span className="text-[10px] text-slate-400 font-sans">انتهاء: {student.passportExpiry}</span>
                          {renderExpiryBadge(student.passportExpiry)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-mono text-slate-700 text-xs">{student.residencyNo}</div>
                        <div className="mt-1 flex flex-col gap-1 items-start">
                          <span className="text-[10px] text-slate-400 font-sans">انتهاء: {student.residencyExpiry}</span>
                          {renderExpiryBadge(student.residencyExpiry)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusLabel(student.status)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-1.5">
                          <a
                            href={student.passportDocUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg transition"
                            title="عرض الجواز"
                          >
                            <FileText size="14" />
                          </a>
                          <a
                            href={student.residencyDocUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 bg-teal-50 hover:bg-teal-100 text-teal-600 rounded-lg transition"
                            title="عرض الإقامة"
                          >
                            <Eye size="14" />
                          </a>
                        </div>
                      </td>
                      {canModify && (
                        <td className="px-6 py-4">
                          <div className="flex justify-center gap-1.5">
                            <button
                              onClick={() => handleOpenEdit(student)}
                              className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                              title="تعديل البيانات"
                            >
                              <Edit2 size="14" />
                            </button>
                            {role === 'admin' && (
                              <button
                                onClick={() => handleDelete(student.id, student.fullName)}
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition"
                                title="حذف الطالب نهائياً"
                              >
                                <Trash2 size="14" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Dynamic Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h4 className="font-bold text-slate-800 text-base">
                {modalMode === 'add' ? 'تسجيل وتسكين طالب وافد جديد' : `تعديل بيانات الطالب (${fullName})`}
              </h4>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X size="18" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 text-right">
              {errorMsg && <div className="p-3 bg-red-50 text-red-800 border border-red-200 rounded-xl text-xs font-bold">{errorMsg}</div>}
              {successMsg && <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold">{successMsg}</div>}

              {/* Grid 1: Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">الاسم الكامل للطالب *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="الاسم الرباعي واللقب"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">الجنسية *</label>
                  <input
                    type="text"
                    required
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                    placeholder="مثال: يمني، سوري، تركي..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Grid 2: Passport and residency info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">رقم جواز السفر *</label>
                  <input
                    type="text"
                    required
                    value={passportNo}
                    onChange={(e) => setPassportNo(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono text-left focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">تاريخ انتهاء الجواز *</label>
                  <input
                    type="date"
                    required
                    value={passportExpiry}
                    onChange={(e) => setPassportExpiry(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">رقم الإقامة السنوية *</label>
                  <input
                    type="text"
                    required
                    value={residencyNo}
                    onChange={(e) => setResidencyNo(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono text-left focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">تاريخ انتهاء الإقامة *</label>
                  <input
                    type="date"
                    required
                    value={residencyExpiry}
                    onChange={(e) => setResidencyExpiry(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Grid 3: Settle building and room */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">مبنى السكن *</label>
                  <select
                    value={buildingId}
                    onChange={(e) => {
                      setBuildingId(e.target.value);
                      const matchingRooms = rooms.filter(r => r.buildingId === e.target.value);
                      if (matchingRooms.length > 0) setRoomId(matchingRooms[0].id);
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  >
                    {buildings.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">الغرفة المتاحة *</label>
                  <select
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  >
                    {availableRoomsInForm.map(r => (
                      <option key={r.id} value={r.id}>
                        غرفة {r.roomNumber} (مشغول {r.occupiedBeds}/{r.capacity})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">رقم السرير المختار *</label>
                  <select
                    value={bedNo}
                    onChange={(e) => setBedNo(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  >
                    {[1, 2, 3, 4].slice(0, selectedRoomDetails?.capacity || 4).map(num => (
                      <option key={num} value={num}>سرير رقم {num}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Grid 4: Contact */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">رقم الهاتف</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+964..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono text-left focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">البريد الإلكتروني</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@university.edu"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono text-left focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Status and simulated docs URLs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">الحالة الإدارية للسكن</label>
                  <select
                    value={status}
                    onChange={(e: any) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  >
                    <option value="active">بالسكن حالياً</option>
                    <option value="leave">مجاز / مغادر</option>
                    <option value="transferred">منقول خارجياً</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">روابط المستمسكات الفنية</label>
                  <div className="p-2 bg-slate-50 border border-dashed rounded-xl text-[10px] text-slate-500 leading-normal">
                    يتم تخزين الملفات الأصلية تلقائياً في مجلد السحابة الخاص بـ <strong>Google Drive</strong>، ويقوم النظام بإدخال الروابط الفنية المشفرة لضمان سرعة تصفح الواجهات.
                  </div>
                </div>
              </div>

              {/* Footer inside modal */}
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50 transition"
                >
                  إلغاء الأمر
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition"
                >
                  {modalMode === 'add' ? 'تسكين الطالب وحفظ البيانات' : 'حفظ التحديثات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
