import React, { useState, useEffect } from 'react';
import { 
  UserPlus, 
  Trash2, 
  Key, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  Edit2, 
  UserMinus, 
  UserCheck, 
  ShieldAlert, 
  Lock, 
  Settings, 
  Building2, 
  Check, 
  X,
  User as UserIcon,
  Fingerprint
} from 'lucide-react';
import { User, Building, UserRole } from '../types';

interface AccountsPanelProps {
  buildings: Building[];
  currentUsername: string;
}

// Available granular permission nodes
interface PermissionNode {
  key: string;
  label: string;
  description: string;
}

const AVAILABLE_PERMISSIONS: PermissionNode[] = [
  { key: 'manage_students', label: 'إدارة الطلاب الوافدين', description: 'إضافة طلاب جدد، تعديل بياناتهم الكاملة وحذف سجلاتهم' },
  { key: 'manage_lookups', label: 'تخصيص الحقول والمعاجم', description: 'تعديل خيارات الكليات والأقسام والدول والبلدات في المنظومة' },
  { key: 'manage_accounts', label: 'إدارة الحسابات والصلاحيات', description: 'منح حسابات جديدة وتعديل تفاصيل الموظفين وإيقاف صلاحياتهم' },
  { key: 'manage_rooms', label: 'إدارة السكن وتوزيع الغرف', description: 'إعداد الأبنية والمجمعات وتوزيع غرف السكن والأسرة الشاغرة' },
  { key: 'record_attendance', label: 'تسجيل الحضور اليومي', description: 'متابعة وتسجيل الغياب اليومي للطلبة المقيمين في المجمعات' },
  { key: 'manage_leaves', label: 'إجازات المغادرة والعودة', description: 'إضافة ومتابعة إجازات مغادرة الطلبة الوافدين وتثبيت تواريخ العودة' },
  { key: 'view_reports', label: 'استعراض وطباعة التقارير', description: 'استعراض بيانات الطلبة والبطاقات الموحدة وطباعة السندات' },
  { key: 'view_audit_logs', label: 'استعراض سجل العمليات والرقابة', description: 'مراقبة حركات الإضافة والتعديل والمسح المسجلة في السيرفر' }
];

// Helper to get default permissions by role
const getDefaultPermissionsForRole = (role: UserRole): string[] => {
  switch (role) {
    case 'admin':
      return AVAILABLE_PERMISSIONS.map(p => p.key);
    case 'student_affairs':
      return ['manage_students', 'manage_lookups', 'manage_accounts', 'view_reports', 'view_audit_logs', 'manage_rooms'];
    case 'housing_manager':
      return ['view_students', 'manage_leaves', 'view_reports', 'manage_rooms'];
    case 'supervisor':
      return ['view_students', 'record_attendance', 'view_reports'];
    default:
      return [];
  }
};

export default function AccountsPanel({ buildings, currentUsername }: AccountsPanelProps) {
  const [users, setUsers] = useState<User[]>([]);
  
  // Create Form State
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('housing_manager');
  const [buildingId, setBuildingId] = useState('');
  const [selectedBuildingIds, setSelectedBuildingIds] = useState<string[]>([]);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(getDefaultPermissionsForRole('housing_manager'));
  
  // Edit Form State
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('housing_manager');
  const [editBuildingId, setEditBuildingId] = useState('');
  const [editSelectedBuildingIds, setEditSelectedBuildingIds] = useState<string[]>([]);
  const [editIsActive, setEditIsActive] = useState(true);
  const [editPermissions, setEditPermissions] = useState<string[]>([]);
  
  // General Feedback States
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'list' | 'create'>('list');

  useEffect(() => {
    fetchUsers();
    if (buildings.length > 0) {
      setBuildingId(buildings[0].id);
      setSelectedBuildingIds([buildings[0].id]);
    }
  }, [buildings]);

  // Sync default permissions when role changes in create mode
  const handleRoleChangeInCreate = (newRole: UserRole) => {
    setRole(newRole);
    setSelectedPermissions(getDefaultPermissionsForRole(newRole));
  };

  // Sync default permissions when role changes in edit mode
  const handleRoleChangeInEdit = (newRole: UserRole) => {
    setEditRole(newRole);
    setEditPermissions(getDefaultPermissionsForRole(newRole));
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!username || !fullName || !password || !role) {
      setError('يرجى تعبئة جميع حقول الحساب الأساسية');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          fullName: fullName.trim(),
          password: password,
          role: role,
          buildingId: (role === 'housing_manager' || role === 'supervisor') ? buildingId : undefined,
          buildingIds: (role === 'housing_manager' || role === 'supervisor') ? selectedBuildingIds : [],
          isActive: true,
          permissions: selectedPermissions,
          requesterUsername: currentUsername,
          requesterRole: 'student_affairs'
        })
      });

      if (res.ok) {
        setMessage(`تم إنشاء الحساب بنجاح للموظف: ${fullName}`);
        setUsername('');
        setFullName('');
        setPassword('');
        // reset permissions
        setSelectedPermissions(getDefaultPermissionsForRole('housing_manager'));
        setActiveSubTab('list');
        await fetchUsers();
      } else {
        const errData = await res.json();
        setError(errData.error || 'حدث خطأ أثناء إنشاء الحساب');
      }
    } catch (err) {
      setError('تعذر الاتصال بالخادم لإنشاء الحساب');
    } finally {
      setLoading(false);
    }
  };

  const handleStartEdit = (user: User) => {
    setEditingUser(user);
    setEditFullName(user.fullName);
    setEditUsername(user.username);
    setEditPassword('');
    setEditRole(user.role);
    setEditBuildingId(user.buildingId || (buildings.length > 0 ? buildings[0].id : ''));
    setEditSelectedBuildingIds(user.buildingIds || (user.buildingId ? [user.buildingId] : []));
    setEditIsActive(user.isActive !== false);
    setEditPermissions(user.permissions || getDefaultPermissionsForRole(user.role));
  };

  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setError('');
    setMessage('');

    setLoading(true);
    try {
      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: editUsername.trim(),
          fullName: editFullName.trim(),
          password: editPassword ? editPassword : undefined, // only send if filled
          role: editRole,
          buildingId: (editRole === 'housing_manager' || editRole === 'supervisor') ? editBuildingId : undefined,
          buildingIds: (editRole === 'housing_manager' || editRole === 'supervisor') ? editSelectedBuildingIds : [],
          isActive: editIsActive,
          permissions: editPermissions,
          requesterUsername: currentUsername,
          requesterRole: 'student_affairs'
        })
      });

      if (res.ok) {
        setMessage(`تم تحديث حساب ومسؤوليات الموظف (${editFullName}) بنجاح.`);
        setEditingUser(null);
        await fetchUsers();
      } else {
        const errData = await res.json();
        setError(errData.error || 'فشل في تحديث بيانات الحساب');
      }
    } catch (err) {
      setError('حدث خطأ أثناء محاولة الاتصال بالخادم لحفظ البيانات');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActiveQuick = async (user: User) => {
    if (user.username === 'admin') {
      setError('لا يمكن إيقاف صلاحيات الحساب الأساسي للمدير');
      return;
    }

    const newStatus = user.isActive === false ? true : false;
    const confirmMsg = newStatus 
      ? `هل تريد تنشيط حساب الموظف (${user.fullName}) وإعادة تفعيل صلاحياته للدخول؟`
      : `هل أنت متأكد من إيقاف صلاحيات حساب الموظف (${user.fullName}) مؤقتاً؟ لن يتمكن من تسجيل الدخول.`;

    if (!confirm(confirmMsg)) return;

    setError('');
    setMessage('');
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isActive: newStatus,
          requesterUsername: currentUsername,
          requesterRole: 'student_affairs'
        })
      });

      if (res.ok) {
        setMessage(newStatus ? `تم تفعيل حساب (${user.fullName}) بنجاح.` : `تم إيقاف صلاحية دخول الموظف (${user.fullName}) ومصادرة تصاريحه مؤقتاً.`);
        await fetchUsers();
      } else {
        const errData = await res.json();
        setError(errData.error || 'فشل في تغيير حالة الحساب');
      }
    } catch (err) {
      setError('حدث خطأ في الاتصال بالسيرفر أثناء تعديل حالة الحساب');
    }
  };

  const handleDeleteAccount = async (id: string, name: string) => {
    if (!confirm(`تحذير أمني: هل أنت متأكد نهائياً من حذف حساب (${name})؟ سيتم مسح بيانات الموظف من المنظومة بالكامل ولا يمكن التراجع.`)) return;

    setError('');
    setMessage('');

    try {
      const res = await fetch(`/api/users/${id}?requesterUsername=${currentUsername}&requesterRole=student_affairs`, {
        method: 'DELETE'
      });

      if (res.ok) {
        setMessage(`تم حذف حساب الموظف (${name}) وإلغاء صلاحياته من قاعدة البيانات.`);
        await fetchUsers();
      } else {
        const errData = await res.json();
        setError(errData.error || 'فشل في حذف حساب المستخدم');
      }
    } catch (err) {
      setError('حدث خطأ أثناء محاولة الاتصال بالخادم لحذف الحساب');
    }
  };

  const togglePermissionInCreate = (pKey: string) => {
    if (selectedPermissions.includes(pKey)) {
      setSelectedPermissions(selectedPermissions.filter(p => p !== pKey));
    } else {
      setSelectedPermissions([...selectedPermissions, pKey]);
    }
  };

  const togglePermissionInEdit = (pKey: string) => {
    if (editPermissions.includes(pKey)) {
      setEditPermissions(editPermissions.filter(p => p !== pKey));
    } else {
      setEditPermissions([...editPermissions, pKey]);
    }
  };

  const translateRole = (r: string) => {
    switch (r) {
      case 'admin': return 'مدير النظام (أدمن)';
      case 'student_affairs': return 'مسؤول شعبة الإسكان';
      case 'housing_manager': return 'أمين مجمع الطلاب';
      case 'supervisor': return 'المشرف الميداني';
      default: return r;
    }
  };

  return (
    <div className="space-y-6" id="accounts-management-container">
      
      {/* Header card with metrics */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full filter blur-2xl"></div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 z-10 relative">
          <div>
            <h2 className="text-xl font-black text-white font-sans flex items-center gap-2">
              <ShieldCheck className="text-blue-500 h-6 w-6" />
              صلاحيات المستخدمين والرقابة الأمنية
            </h2>
            <p className="text-slate-400 text-sm mt-1 leading-relaxed">
              تتيح لك هذه اللوحة إدارة حسابات الموظفين بالكامل، تعديل بياناتهم، تغيير كلمات المرور، أو تجميد/إيقاف الحسابات ومنح صلاحيات دقيقة ومخصصة لكل مستخدم.
            </p>
          </div>
          
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => { setActiveSubTab('list'); setEditingUser(null); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeSubTab === 'list' && !editingUser
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/15'
                  : 'bg-slate-800 hover:bg-slate-750 text-slate-300'
              }`}
            >
              <span>استعراض الحسابات</span>
              <span className="bg-slate-950/40 text-blue-400 font-mono text-[10px] px-1.5 py-0.5 rounded">
                {users.length}
              </span>
            </button>
            <button
              onClick={() => { setActiveSubTab('create'); setEditingUser(null); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeSubTab === 'create'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/15'
                  : 'bg-slate-800 hover:bg-slate-750 text-slate-300'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>إنشاء حساب جديد</span>
            </button>
          </div>
        </div>

        {/* Action Feedbacks */}
        {message && (
          <div className="flex items-center gap-2.5 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 px-4 py-3 rounded-xl text-xs font-bold mt-6 animate-fade-in font-sans">
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2.5 bg-red-500/10 border border-red-500/25 text-red-400 px-4 py-3 rounded-xl text-xs font-bold mt-6 animate-fade-in font-sans">
            <AlertCircle className="h-4.5 w-4.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6">

        {/* 1. Modal overlay for user editing */}
        {editingUser && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" dir="rtl">
            <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-fade-in font-sans">
              
              <div className="border-b border-slate-800 p-5 bg-slate-950/40 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-500/10 text-blue-400 rounded-xl">
                    <Settings className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-md font-black text-white">تعديل ملف المستخدم وتخصيص صلاحياته</h3>
                    <p className="text-xs text-slate-400 mt-0.5">الحساب: <span className="font-mono text-blue-400 font-bold">{editingUser.username}</span></p>
                  </div>
                </div>
                <button
                  onClick={() => setEditingUser(null)}
                  className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleUpdateAccount}>
                <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar text-right">
                  
                  {/* Basic fields row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-400">الاسم الثلاثي الكامل للموظف</label>
                      <input
                        type="text"
                        required
                        value={editFullName}
                        onChange={e => setEditFullName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-blue-500 transition"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-400">اسم المستخدم (Username بالإنجليزية)</label>
                      <input
                        type="text"
                        required
                        value={editUsername}
                        onChange={e => setEditUsername(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-blue-500 transition text-left"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  {/* Password reset row */}
                  <div className="p-4 bg-slate-950/40 rounded-xl border border-slate-800/80 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                      <Lock className="h-3.5 w-3.5 text-blue-500" />
                      <span>تغيير كلمة المرور للآمنة (إعادة ضبط)</span>
                    </div>
                    <input
                      type="password"
                      value={editPassword}
                      onChange={e => setEditPassword(e.target.value)}
                      placeholder="أدخل كلمة مرور جديدة هنا للموظف، أو اترك الحقل فارغاً للإبقاء على الحالية"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-blue-500 transition"
                    />
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      💡 سيقوم النظام تلقائياً بتشفير كلمة المرور الجديدة بتشفير SHA-256 لحماية خصوصية بيانات المستخدمين.
                    </p>
                  </div>

                  {/* Role and Building */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-400">الدور الوظيفي / المرتبة</label>
                      <select
                        value={editRole}
                        onChange={e => handleRoleChangeInEdit(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-blue-500 transition"
                      >
                        <option value="student_affairs">مسؤول شعبة الإسكان</option>
                        <option value="housing_manager">أمين مجمع الطلاب</option>
                        <option value="supervisor">المشرف الميداني</option>
                        <option value="admin">مدير النظام (أدمن كامل)</option>
                      </select>
                    </div>

                    {(editRole === 'housing_manager' || editRole === 'supervisor') ? (
                      <div className="space-y-1.5 md:col-span-2">
                        <label className="block text-xs font-bold text-slate-400 mb-2">المجمعات السكنية المنسوبة للموظف (يمكن اختيار أكثر من مبنى) *</label>
                        <div className="flex flex-wrap gap-2">
                          {buildings.map(b => {
                            const isSelected = editSelectedBuildingIds.includes(b.id);
                            return (
                              <button
                                type="button"
                                key={b.id}
                                onClick={() => {
                                  setEditSelectedBuildingIds(prev => {
                                    const newIds = prev.includes(b.id) ? prev.filter(id => id !== b.id) : [...prev, b.id];
                                    if (newIds.length > 0) setEditBuildingId(newIds[0]);
                                    return newIds;
                                  });
                                }}
                                className={`px-3 py-2 rounded-xl text-xs font-sans font-bold transition-all border ${
                                  isSelected 
                                    ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/15' 
                                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                                }`}
                              >
                                {b.name} {isSelected ? '✓' : ''}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5 opacity-50">
                        <label className="block text-xs font-bold text-slate-500">مبنى العمل المنسوب</label>
                        <input
                          type="text"
                          disabled
                          value="شعبة الإسكان / كافة مجمعات السكن"
                          className="w-full bg-slate-900 border border-slate-800 text-slate-500 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none cursor-not-allowed font-sans"
                        />
                      </div>
                    )}
                  </div>

                  {/* Account status: Active vs Suspended (إيقاف صلاحية) */}
                  <div className="p-4 bg-slate-950/30 rounded-xl border border-slate-800 flex justify-between items-center">
                    <div>
                      <span className="block text-xs font-bold text-slate-200">حالة صلاحيات الدخول للمنظومة</span>
                      <span className="block text-[10px] text-slate-400 mt-1">تتيح لك إيقاف صلاحية دخول الموظف فوراً دون حذف سجله التاريخي.</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditIsActive(!editIsActive)}
                      className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
                        editIsActive
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500/15'
                          : 'bg-red-500/10 text-red-400 border border-red-500/25 hover:bg-red-500/15'
                      }`}
                    >
                      {editIsActive ? (
                        <>
                          <UserCheck className="h-4 w-4" />
                          <span>نشط ومصرح له بالدخول</span>
                        </>
                      ) : (
                        <>
                          <UserMinus className="h-4 w-4" />
                          <span>موقوف الصلاحيات (مجمّد)</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Customize permissions interactively */}
                  <div className="space-y-2">
                    <div className="border-b border-slate-800 pb-2 flex justify-between items-center">
                      <span className="text-xs font-black text-slate-300">تخصيص الصلاحيات الممنوحة بدقة (إعطاء صلاحيات جديدة)</span>
                      <button
                        type="button"
                        onClick={() => setEditPermissions(AVAILABLE_PERMISSIONS.map(p => p.key))}
                        className="text-[10px] text-blue-400 hover:underline font-bold"
                      >
                        منح الكل
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {AVAILABLE_PERMISSIONS.map(node => {
                        const isGranted = editPermissions.includes(node.key);
                        return (
                          <div
                            key={node.key}
                            onClick={() => togglePermissionInEdit(node.key)}
                            className={`p-3 rounded-xl border text-right cursor-pointer select-none transition flex items-start gap-2.5 ${
                              isGranted 
                                ? 'bg-blue-600/10 border-blue-600/35 text-white' 
                                : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:bg-slate-950/70'
                            }`}
                          >
                            <div className={`mt-0.5 w-4.5 h-4.5 rounded flex items-center justify-center border transition shrink-0 ${
                              isGranted ? 'bg-blue-600 border-blue-500 text-white' : 'border-slate-700 bg-slate-900'
                            }`}>
                              {isGranted && <Check className="h-3 w-3" />}
                            </div>
                            <div>
                              <strong className="block text-xs">{node.label}</strong>
                              <span className="block text-[10px] text-slate-400 mt-0.5 leading-relaxed">{node.description}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>

                <div className="border-t border-slate-800 p-5 bg-slate-950/40 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-bold transition"
                  >
                    إلغاء التعديل
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-blue-600/10"
                  >
                    {loading ? 'جاري الحفظ...' : 'حفظ التغييرات الجديدة'}
                  </button>
                </div>
              </form>

            </div>
          </div>
        )}

        {/* 2. Main list sub-tab */}
        {activeSubTab === 'list' && !editingUser && (
          <div className="space-y-4 animate-fade-in font-sans">
            
            <div className="flex justify-between items-center bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-xs font-bold text-slate-300">قائمة الكوادر الحالية وأذوناتهم المعتمدة</span>
              <span className="text-[10px] text-slate-500">اضغط على زر التعديل أو القفل للتحكم بملف المستخدم</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-right text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950/50 text-slate-400 text-xs font-bold">
                      <th className="p-4">الاسم والملف الوظيفي</th>
                      <th className="p-4">اسم الدخول</th>
                      <th className="p-4">المرتبة والصلاحية</th>
                      <th className="p-4">مكان التنسيب</th>
                      <th className="p-4">أذونات دقيقة</th>
                      <th className="p-4">حالة الحساب</th>
                      <th className="p-4 text-left">خيارات التحكم</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const userBldIds = u.buildingIds && u.buildingIds.length > 0 
                        ? u.buildingIds 
                        : (u.buildingId ? [u.buildingId] : []);
                      const assignedBldNames = userBldIds
                        .map(bId => buildings.find(b => b.id === bId)?.name)
                        .filter(Boolean)
                        .join('، ');
                      const isSuspended = u.isActive === false;
                      const userPerms = u.permissions || getDefaultPermissionsForRole(u.role);
                      
                      return (
                        <tr 
                          key={u.id} 
                          className={`border-b border-slate-800/40 hover:bg-slate-950/30 transition text-white ${
                            isSuspended ? 'opacity-65 bg-slate-950/20' : ''
                          }`}
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-2.5">
                              <div className={`p-2 rounded-xl ${isSuspended ? 'bg-slate-800 text-slate-500' : 'bg-slate-800/80 text-blue-400'}`}>
                                <UserIcon className="h-4.5 w-4.5" />
                              </div>
                              <div>
                                <span className={`block font-bold text-xs ${isSuspended ? 'line-through text-slate-400' : ''}`}>
                                  {u.fullName}
                                </span>
                                <span className="block text-[9px] text-slate-500 mt-0.5">مستشار ومنظم بيانات</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="font-mono text-xs text-blue-400 bg-blue-500/5 px-2 py-1 rounded border border-blue-500/10">
                              {u.username}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 text-[11px] rounded-full font-medium inline-block ${
                              u.role === 'admin' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' :
                              u.role === 'student_affairs' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                              u.role === 'housing_manager' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                              'bg-teal-500/10 text-teal-400 border border-teal-500/20'
                            }`}>
                              {translateRole(u.role)}
                            </span>
                          </td>
                          <td className="p-4 text-slate-300 text-xs">
                            <div className="flex items-center gap-1">
                              <Building2 className="h-3 w-3 text-slate-500" />
                              <span className="font-sans text-[11px]">{assignedBldNames || 'شعبة الإسكان / كل المجمعات'}</span>
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {userPerms.slice(0, 3).map(pKey => {
                                const matched = AVAILABLE_PERMISSIONS.find(node => node.key === pKey);
                                return matched ? (
                                  <span key={pKey} className="text-[9px] bg-slate-950 text-slate-400 px-1.5 py-0.5 rounded border border-slate-800" title={matched.description}>
                                    {matched.label.split(' ')[0]}
                                  </span>
                                ) : null;
                              })}
                              {userPerms.length > 3 && (
                                <span className="text-[9px] bg-blue-950 text-blue-400 px-1.5 py-0.5 rounded border border-blue-900 font-bold" title="شاهد تفاصيل أكثر بالتعديل">
                                  +{userPerms.length - 3} صلاحيات أخرى
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-4">
                            <button
                              onClick={() => handleToggleActiveQuick(u)}
                              className={`px-2 py-1 text-[10px] font-black rounded-lg transition ${
                                isSuspended 
                                  ? 'bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20'
                                  : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                              }`}
                              title={isSuspended ? "اضغط للتفعيل" : "اضغط للتعطيل"}
                            >
                              {isSuspended ? 'موقوف الصلاحية 🚫' : 'نشط بالتخويل 🟢'}
                            </button>
                          </td>
                          <td className="p-4 text-left">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleStartEdit(u)}
                                className="text-blue-400 hover:text-white p-1.5 hover:bg-blue-500/10 rounded-lg transition"
                                title="تعديل حساب المستخدم وتخصيص صلاحياته"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>

                              {u.username !== 'admin' ? (
                                <button
                                  onClick={() => handleDeleteAccount(u.id, u.fullName)}
                                  className="text-red-500 hover:text-red-400 p-1.5 hover:bg-red-500/10 rounded-lg transition"
                                  title="حذف هذا المستخدم نهائياً"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              ) : (
                                <span className="text-[10px] text-slate-600 font-bold px-2">أساسي</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 3. Create Account Sub-Tab */}
        {activeSubTab === 'create' && !editingUser && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl animate-fade-in font-sans text-right">
            <h3 className="text-md font-bold text-white mb-4 flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-blue-500" />
              إنشاء حساب مستخدم جديد وتخصيص صلاحيات النظام
            </h3>

            <form onSubmit={handleCreateAccount} className="space-y-6">
              
              {/* Profile Details Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-400">اسم المستخدم لدخول المنظومة (بالأحرف الإنجليزية)</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="مثال: fadhil_murtadha"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-600 text-xs focus:outline-none focus:border-blue-500 transition text-left font-mono"
                    dir="ltr"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-400">الاسم الثلاثي الكامل للموظف</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="مثال: د. فاضل مرتضى الخفاجي"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-600 text-xs focus:outline-none focus:border-blue-500 transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-400">كلمة المرور الآمنة (Password)</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-600 text-xs focus:outline-none focus:border-blue-500 transition"
                  />
                </div>
              </div>

              {/* Position and Location Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-400">المرتبة الوظيفية (Role)</label>
                  <select
                    value={role}
                    onChange={e => handleRoleChangeInCreate(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-blue-500 transition"
                  >
                    <option value="student_affairs">مسؤول شعبة الإسكان</option>
                    <option value="housing_manager">أمين مجمع الطلاب</option>
                    <option value="supervisor">المشرف الميداني</option>
                    <option value="admin">مدير النظام (أدمن كامل)</option>
                  </select>
                </div>

                {(role === 'housing_manager' || role === 'supervisor') ? (
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="block text-xs font-medium text-slate-400 mb-2">المجمعات السكنية المنسوبة للموظف (يمكن اختيار أكثر من مبنى) *</label>
                    <div className="flex flex-wrap gap-2">
                      {buildings.map(b => {
                        const isSelected = selectedBuildingIds.includes(b.id);
                        return (
                          <button
                            type="button"
                            key={b.id}
                            onClick={() => {
                              setSelectedBuildingIds(prev => {
                                const newIds = prev.includes(b.id) ? prev.filter(id => id !== b.id) : [...prev, b.id];
                                if (newIds.length > 0) setBuildingId(newIds[0]);
                                return newIds;
                              });
                            }}
                            className={`px-3 py-2 rounded-xl text-xs font-sans font-bold transition-all border ${
                              isSelected 
                                ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/15' 
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                            }`}
                          >
                            {b.name} {isSelected ? '✓' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5 opacity-50">
                    <label className="block text-xs font-medium text-slate-500">مبنى التنسيب</label>
                    <input
                      type="text"
                      disabled
                      value="شعبة الإسكان / كافة مجمعات السكن"
                      className="w-full bg-slate-950 border border-slate-850 text-slate-500 rounded-xl px-4 py-2.5 text-xs cursor-not-allowed font-sans"
                    />
                  </div>
                )}
              </div>

              {/* Granular Permissions Toggle Section (إعطاء صلاحيات جديدة مخصصة) */}
              <div className="space-y-3 pt-2">
                <div className="border-b border-slate-800 pb-2 flex justify-between items-center">
                  <span className="text-xs font-black text-slate-300">أذونات النظام الممنوحة مسبقاً (يمكنك تغييرها وتخصيصها)</span>
                  <p className="text-[10px] text-slate-500">تم تحديد الصلاحيات المقترحة تلقائياً للمرتبة الحالية</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {AVAILABLE_PERMISSIONS.map(node => {
                    const isGranted = selectedPermissions.includes(node.key);
                    return (
                      <div
                        key={node.key}
                        onClick={() => togglePermissionInCreate(node.key)}
                        className={`p-3 rounded-xl border text-right cursor-pointer select-none transition flex items-start gap-2.5 ${
                          isGranted 
                            ? 'bg-blue-600/10 border-blue-600/30 text-white shadow-sm' 
                            : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:bg-slate-950/70'
                        }`}
                      >
                        <div className={`mt-0.5 w-4.5 h-4.5 rounded flex items-center justify-center border transition shrink-0 ${
                          isGranted ? 'bg-blue-600 border-blue-500 text-white' : 'border-slate-700 bg-slate-900'
                        }`}>
                          {isGranted && <Check className="h-3 w-3" />}
                        </div>
                        <div>
                          <strong className="block text-xs">{node.label}</strong>
                          <span className="block text-[10px] text-slate-400 mt-0.5 leading-relaxed">{node.description}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-2.5 justify-end pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveSubTab('list')}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-bold transition"
                >
                  إلغاء والعودة
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 shadow-lg shadow-blue-600/10"
                >
                  <Fingerprint className="h-4 w-4" />
                  <span>تأكيد الحساب ومنح الصلاحيات</span>
                </button>
              </div>

            </form>
          </div>
        )}

      </div>
    </div>
  );
}
