import React, { useState, useEffect } from 'react';
import { Save, Plus, Trash2, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface LookupData {
  countries: string[];
  colleges: string[];
  departments: { college: string; name: string }[];
  provinces: string[];
  apartments: string[];
  buildings: any[];
  rooms: any[];
  stages: string[];
  studyTypes: string[];
  grantTypes: string[];
  requiredDocuments?: { id: string; name: string; isRequired: boolean }[];
}

export default function FieldsConfigPanel({ username, role }: { username: string; role: string }) {
  const [lookups, setLookups] = useState<LookupData>({
    countries: [],
    colleges: [],
    departments: [],
    provinces: [],
    apartments: [],
    buildings: [],
    rooms: [],
    stages: [],
    studyTypes: [],
    grantTypes: [],
    requiredDocuments: []
  });
  const [activeSubTab, setActiveSubTab] = useState<'countries' | 'colleges' | 'departments' | 'provinces' | 'apartments' | 'buildings' | 'rooms' | 'stages' | 'studyTypes' | 'grantTypes' | 'requiredDocuments'>('countries');
  const [newItemText, setNewItemText] = useState('');
  const [isDocRequired, setIsDocRequired] = useState(false);
  const [selectedCollege, setSelectedCollege] = useState('');
  const [deptName, setDeptName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Building states
  const [bldName, setBldName] = useState('');
  const [bldGender, setBldGender] = useState<'male' | 'female'>('male');
  
  // Room states
  const [roomBldId, setRoomBldId] = useState('');
  const [roomNum, setRoomNum] = useState('');
  const [roomCap, setRoomCap] = useState(4);
  const [roomApartment, setRoomApartment] = useState('');

  useEffect(() => {
    fetchLookups();
  }, []);

  const fetchLookups = async () => {
    try {
      const res = await fetch('/api/lookups');
      const data = await res.json();
      setLookups({
        countries: data.countries || [],
        colleges: data.colleges || [],
        departments: data.departments || [],
        provinces: data.provinces || [],
        apartments: data.apartments || [],
        buildings: data.buildings || [],
        rooms: data.rooms || [],
        stages: data.stages || [],
        studyTypes: data.studyTypes || [],
        grantTypes: data.grantTypes || [],
        requiredDocuments: data.requiredDocuments || []
      });
      if (data.colleges && data.colleges.length > 0) {
        setSelectedCollege(data.colleges[0]);
      }
      if (data.buildings && data.buildings.length > 0) {
        setRoomBldId(data.buildings[0].id);
      }
      if (data.apartments && data.apartments.length > 0) {
        setRoomApartment(data.apartments[0]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const saveLookups = async (updatedLookups: LookupData) => {
    setLoading(true);
    try {
      const res = await fetch('/api/lookups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...updatedLookups,
          requesterUsername: username,
          requesterRole: role
        })
      });
      if (res.ok) {
        setMessage('تم حفظ التعديلات بنجاح في النظام');
        setTimeout(() => setMessage(''), 3000);
        await fetchLookups();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText.trim()) return;

    let updated = { ...lookups };
    if (activeSubTab === 'countries') {
      if (updated.countries.includes(newItemText.trim())) return;
      updated.countries = [...updated.countries, newItemText.trim()];
    } else if (activeSubTab === 'colleges') {
      if (updated.colleges.includes(newItemText.trim())) return;
      updated.colleges = [...updated.colleges, newItemText.trim()];
    } else if (activeSubTab === 'provinces') {
      if (updated.provinces.includes(newItemText.trim())) return;
      updated.provinces = [...updated.provinces, newItemText.trim()];
    } else if (activeSubTab === 'apartments') {
      if (updated.apartments.includes(newItemText.trim())) return;
      updated.apartments = [...updated.apartments, newItemText.trim()];
    } else if (activeSubTab === 'stages') {
      if (updated.stages.includes(newItemText.trim())) return;
      updated.stages = [...updated.stages, newItemText.trim()];
    } else if (activeSubTab === 'studyTypes') {
      if (updated.studyTypes.includes(newItemText.trim())) return;
      updated.studyTypes = [...updated.studyTypes, newItemText.trim()];
    } else if (activeSubTab === 'grantTypes') {
      if (updated.grantTypes.includes(newItemText.trim())) return;
      updated.grantTypes = [...updated.grantTypes, newItemText.trim()];
    } else if (activeSubTab === 'requiredDocuments') {
      const docs = updated.requiredDocuments || [];
      const trimmedName = newItemText.trim();
      if (docs.some(d => d.name === trimmedName)) return;
      const id = `doc-${Date.now()}`;
      updated.requiredDocuments = [...docs, { id, name: trimmedName, isRequired: isDocRequired }];
    }

    setNewItemText('');
    setLookups(updated);
    saveLookups(updated);
  };

  const handleAddDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName.trim() || !selectedCollege) return;

    let updated = { ...lookups };
    if (updated.departments.some(d => d.college === selectedCollege && d.name.toLowerCase() === deptName.trim().toLowerCase())) return;
    
    updated.departments = [...updated.departments, { college: selectedCollege, name: deptName.trim() }];
    setDeptName('');
    setLookups(updated);
    saveLookups(updated);
  };

  const handleAddBuilding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bldName.trim()) return;

    let updated = { ...lookups };
    const newId = `BLD-${Date.now().toString().slice(-4)}`;
    const newBld = {
      id: newId,
      name: bldName.trim(),
      gender: bldGender,
      totalRooms: 0
    };

    updated.buildings = [...updated.buildings, newBld];
    setBldName('');
    setLookups(updated);
    saveLookups(updated);
  };

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomNum.trim() || !roomBldId) return;

    let updated = { ...lookups };
    const newId = `RM-${Date.now().toString().slice(-4)}`;
    const newRoom = {
      id: newId,
      buildingId: roomBldId,
      roomNumber: roomNum.trim(),
      capacity: Number(roomCap),
      occupiedBeds: 0,
      apartment: roomApartment
    };

    updated.rooms = [...updated.rooms, newRoom];
    
    // Update building totalRooms
    const bldIdx = updated.buildings.findIndex(b => b.id === roomBldId);
    if (bldIdx !== -1) {
      updated.buildings[bldIdx].totalRooms += 1;
    }

    setRoomNum('');
    setLookups(updated);
    saveLookups(updated);
  };

  const handleDeleteItem = (tab: string, index: number) => {
    let updated = { ...lookups };
    if (tab === 'countries') {
      updated.countries.splice(index, 1);
    } else if (tab === 'colleges') {
      updated.colleges.splice(index, 1);
    } else if (tab === 'provinces') {
      updated.provinces.splice(index, 1);
    } else if (tab === 'apartments') {
      updated.apartments.splice(index, 1);
    } else if (tab === 'stages') {
      updated.stages.splice(index, 1);
    } else if (tab === 'studyTypes') {
      updated.studyTypes.splice(index, 1);
    } else if (tab === 'grantTypes') {
      updated.grantTypes.splice(index, 1);
    } else if (tab === 'requiredDocuments') {
      if (updated.requiredDocuments) {
        updated.requiredDocuments.splice(index, 1);
      }
    } else if (tab === 'departments') {
      updated.departments.splice(index, 1);
    } else if (tab === 'buildings') {
      const bldId = updated.buildings[index].id;
      updated.buildings.splice(index, 1);
      // Remove rooms belonging to this building
      updated.rooms = updated.rooms.filter(r => r.buildingId !== bldId);
    } else if (tab === 'rooms') {
      const room = updated.rooms[index];
      updated.rooms.splice(index, 1);
      const bldIdx = updated.buildings.findIndex(b => b.id === room.buildingId);
      if (bldIdx !== -1) {
        updated.buildings[bldIdx].totalRooms = Math.max(0, updated.buildings[bldIdx].totalRooms - 1);
      }
    }

    setLookups(updated);
    saveLookups(updated);
  };

  return (
    <div className="space-y-6" id="fields-config-container">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-white font-sans">تهيئة وتخصيص خيارات الحقول</h2>
            <p className="text-slate-400 text-sm mt-1">
              إضافة وتعديل خيارات المعاجم (الدول، الكليات، الأقسام، المحافظات، الأبنية، الشقق، الغرف) لتسهيل إدخال البيانات وتوحيدها.
            </p>
          </div>
          {message && (
            <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-2 rounded-xl text-sm font-sans animate-fade-in">
              <CheckCircle2 className="h-4 w-4" />
              <span>{message}</span>
            </div>
          )}
        </div>

        {/* Sub-tabs selection */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4 mb-6">
          {[
            { id: 'countries', label: 'الدول والجنسيات' },
            { id: 'colleges', label: 'الكليات' },
            { id: 'departments', label: 'الأقسام العلمية' },
            { id: 'provinces', label: 'المحافظات' },
            { id: 'buildings', label: 'الأبنية والمجمعات' },
            { id: 'apartments', label: 'الشقق' },
            { id: 'rooms', label: 'الغرف' },
            { id: 'stages', label: 'المراحل الدراسية' },
            { id: 'studyTypes', label: 'أنواع الدراسة' },
            { id: 'grantTypes', label: 'أنواع المنح الدراسية' },
            { id: 'requiredDocuments', label: 'المستندات المطلوبة للطالب' }
          ].map(tab => (
            <button
              key={tab.id}
              id={`subtab-btn-${tab.id}`}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`px-4 py-2 text-sm font-medium rounded-xl transition ${
                activeSubTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content & Inputs */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Add Item Form (Left column) */}
          <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 h-fit space-y-4">
            <h3 className="text-md font-bold text-slate-200">إضافة مدخل جديد</h3>

            {/* Standard single item input for countries, colleges, provinces, apartments, stages, studyTypes, grantTypes */}
            {(activeSubTab === 'countries' || activeSubTab === 'colleges' || activeSubTab === 'provinces' || activeSubTab === 'apartments' || activeSubTab === 'stages' || activeSubTab === 'studyTypes' || activeSubTab === 'grantTypes' || activeSubTab === 'requiredDocuments') && (
              <form onSubmit={handleAddItem} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">
                    {activeSubTab === 'requiredDocuments' ? 'اسم وثيقة الطالب / المستمسك المطلوب' : 'اسم المدخل باللغة العربية'}
                  </label>
                  <input
                    type="text"
                    id="new-item-text"
                    required
                    value={newItemText}
                    onChange={e => setNewItemText(e.target.value)}
                    placeholder={
                      activeSubTab === 'countries' ? 'مثال: اليمن، سوريا...' :
                      activeSubTab === 'colleges' ? 'مثال: كلية هندسة البرمجيات...' :
                      activeSubTab === 'provinces' ? 'مثال: النجف الأشرف...' :
                      activeSubTab === 'apartments' ? 'مثال: شقة ١، شقة ٢...' :
                      activeSubTab === 'stages' ? 'مثال: المرحلة الأولى، دراسات عليا...' :
                      activeSubTab === 'studyTypes' ? 'مثال: صباحي، مسائي...' :
                      activeSubTab === 'requiredDocuments' ? 'مثال: تأييد كفالة، فحص طبي...' : 'مثال: منحة مجانية كاملة...'
                    }
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-blue-500 transition"
                  />
                </div>
                {activeSubTab === 'requiredDocuments' && (
                  <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-3 rounded-xl">
                    <input
                      type="checkbox"
                      id="is-doc-required"
                      checked={isDocRequired}
                      onChange={e => setIsDocRequired(e.target.checked)}
                      className="rounded bg-slate-950 border-slate-800 text-blue-600 focus:ring-blue-500 h-4 w-4"
                    />
                    <label htmlFor="is-doc-required" className="text-xs font-medium text-slate-300 select-none cursor-pointer">
                      هل المستمسك إلزامي؟ (مطلوب لجميع الطلاب)
                    </label>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  id="add-item-btn"
                  className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium py-2.5 px-4 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-blue-600/10"
                >
                  <Plus className="h-4 w-4" />
                  <span>إضافة وتحديث</span>
                </button>
              </form>
            )}

            {/* Department input with college dropdown */}
            {activeSubTab === 'departments' && (
              <form onSubmit={handleAddDept} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">اختر الكلية المرتبطة</label>
                  <select
                    id="dept-college"
                    value={selectedCollege}
                    onChange={e => setSelectedCollege(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition"
                  >
                    {lookups.colleges.map((c, i) => (
                      <option key={i} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">اسم القسم العلمي</label>
                  <input
                    type="text"
                    id="dept-name"
                    required
                    value={deptName}
                    onChange={e => setDeptName(e.target.value)}
                    placeholder="مثال: قسم هندسة الحاسوب..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-blue-500 transition"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || !selectedCollege}
                  id="add-dept-btn"
                  className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium py-2.5 px-4 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-blue-600/10"
                >
                  <Plus className="h-4 w-4" />
                  <span>إضافة قسم</span>
                </button>
              </form>
            )}

            {/* Building input */}
            {activeSubTab === 'buildings' && (
              <form onSubmit={handleAddBuilding} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">اسم المجمع / البناية</label>
                  <input
                    type="text"
                    id="building-name-input"
                    required
                    value={bldName}
                    onChange={e => setBldName(e.target.value)}
                    placeholder="مثال: مجمع ابن سينا السكني..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-blue-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">جنس المجمع</label>
                  <select
                    id="building-gender-input"
                    value={bldGender}
                    onChange={e => setBldGender(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition"
                  >
                    <option value="male">طلاب ذكور</option>
                    <option value="female">طالبات إناث</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  id="add-building-btn"
                  className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium py-2.5 px-4 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-blue-600/10"
                >
                  <Plus className="h-4 w-4" />
                  <span>إضافة مبنى</span>
                </button>
              </form>
            )}

            {/* Room input with building & apartment choice */}
            {activeSubTab === 'rooms' && (
              <form onSubmit={handleAddRoom} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">البناية / المجمع</label>
                  <select
                    id="room-building-select"
                    value={roomBldId}
                    onChange={e => setRoomBldId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition"
                  >
                    {lookups.buildings.map((b, i) => (
                      <option key={i} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">الشقة</label>
                  <select
                    id="room-apartment-select"
                    value={roomApartment}
                    onChange={e => setRoomApartment(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition"
                  >
                    {lookups.apartments.map((apt, i) => (
                      <option key={i} value={apt}>{apt}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">رقم الغرفة</label>
                  <input
                    type="text"
                    id="room-number-input"
                    required
                    value={roomNum}
                    onChange={e => setRoomNum(e.target.value)}
                    placeholder="مثال: 101، 204..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-blue-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">السعة الاستيعابية (عدد الأسرة)</label>
                  <input
                    type="number"
                    id="room-capacity-input"
                    required
                    min={1}
                    max={10}
                    value={roomCap}
                    onChange={e => setRoomCap(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || !roomBldId}
                  id="add-room-btn"
                  className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium py-2.5 px-4 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-blue-600/10"
                >
                  <Plus className="h-4 w-4" />
                  <span>إضافة غرفة</span>
                </button>
              </form>
            )}
          </div>

          {/* List of current items (Right column - span 2) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-md font-bold text-slate-200">الخيارات الحالية المسجلة</h3>
              <span className="text-xs bg-slate-800 text-slate-400 px-3 py-1 rounded-full font-mono">
                {activeSubTab === 'countries' ? lookups.countries.length :
                 activeSubTab === 'colleges' ? lookups.colleges.length :
                 activeSubTab === 'departments' ? lookups.departments.length :
                 activeSubTab === 'provinces' ? lookups.provinces.length :
                 activeSubTab === 'apartments' ? lookups.apartments.length :
                 activeSubTab === 'buildings' ? lookups.buildings.length :
                 activeSubTab === 'rooms' ? lookups.rooms.length :
                 activeSubTab === 'stages' ? lookups.stages.length :
                 activeSubTab === 'studyTypes' ? lookups.studyTypes.length :
                 activeSubTab === 'grantTypes' ? lookups.grantTypes.length :
                 activeSubTab === 'requiredDocuments' ? (lookups.requiredDocuments || []).length : 0} عنصر
              </span>
            </div>

            {/* List renders */}
            <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden max-h-[480px] overflow-y-auto">
              
              {/* Required Documents specific table */}
              {activeSubTab === 'requiredDocuments' && (
                <table className="w-full border-collapse text-right text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/50 text-slate-400 text-xs font-sans">
                      <th className="p-4">#</th>
                      <th className="p-4">المستمسك المطلوب</th>
                      <th className="p-4 text-center">حالة الوجوب</th>
                      <th className="p-4 text-left">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(lookups.requiredDocuments || []).map((doc, index) => (
                      <tr key={doc.id || index} className="border-b border-slate-800/50 hover:bg-slate-900/30 text-white">
                        <td className="p-4 text-slate-500 font-mono text-xs">{index + 1}</td>
                        <td className="p-4 font-semibold">{doc.name}</td>
                        <td className="p-4 text-center">
                          <span className={`px-2.5 py-1 text-xs rounded-full font-sans font-medium inline-block ${
                            doc.isRequired 
                              ? 'bg-red-500/10 text-red-400 border border-red-500/20' 
                              : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                          }`}>
                            {doc.isRequired ? 'إلزامي' : 'اختياري'}
                          </span>
                        </td>
                        <td className="p-4 text-left">
                          <button
                            onClick={() => handleDeleteItem('requiredDocuments', index)}
                            className="text-red-500 hover:text-red-400 p-1.5 hover:bg-red-500/10 rounded-lg transition"
                            title="حذف"
                            id={`delete-doc-requirement-${index}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {(lookups.requiredDocuments || []).length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-slate-500">
                          لا توجد مستندات معرّفة حالياً. استخدم النموذج لإضافة مستند جديد.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}

              {/* Countries, Colleges, Provinces, Apartments, Stages, StudyTypes, GrantTypes list */}
              {(activeSubTab === 'countries' || activeSubTab === 'colleges' || activeSubTab === 'provinces' || activeSubTab === 'apartments' || activeSubTab === 'stages' || activeSubTab === 'studyTypes' || activeSubTab === 'grantTypes') && (
                <table className="w-full border-collapse text-right text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/50 text-slate-400 text-xs font-sans">
                      <th className="p-4">#</th>
                      <th className="p-4">الاسم / الخيار</th>
                      <th className="p-4 text-left">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {((lookups[activeSubTab as keyof LookupData] || []) as string[]).map((item, index) => (
                      <tr key={index} className="border-b border-slate-800/50 hover:bg-slate-900/30 text-white">
                        <td className="p-4 text-slate-500 font-mono text-xs">{index + 1}</td>
                        <td className="p-4 font-semibold">{item}</td>
                        <td className="p-4 text-left">
                          <button
                            onClick={() => handleDeleteItem(activeSubTab, index)}
                            className="text-red-500 hover:text-red-400 p-1.5 hover:bg-red-500/10 rounded-lg transition"
                            title="حذف"
                            id={`delete-${activeSubTab}-${index}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {((lookups[activeSubTab as keyof LookupData] || []) as string[]).length === 0 && (
                      <tr>
                        <td colSpan={3} className="p-8 text-center text-slate-500">
                          لا توجد بيانات مسجلة حالياً. استخدم النموذج على اليسار لإضافة عناصر جديدة.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}

              {/* Departments list */}
              {activeSubTab === 'departments' && (
                <table className="w-full border-collapse text-right text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/50 text-slate-400 text-xs font-sans">
                      <th className="p-4">القسم العلمي</th>
                      <th className="p-4">الكلية التابع لها</th>
                      <th className="p-4 text-left">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lookups.departments.map((dept, index) => (
                      <tr key={index} className="border-b border-slate-800/50 hover:bg-slate-900/30 text-white">
                        <td className="p-4 font-semibold">{dept.name}</td>
                        <td className="p-4 text-slate-400 text-xs">{dept.college}</td>
                        <td className="p-4 text-left">
                          <button
                            onClick={() => handleDeleteItem('departments', index)}
                            className="text-red-500 hover:text-red-400 p-1.5 hover:bg-red-500/10 rounded-lg transition"
                            title="حذف"
                            id={`delete-dept-${index}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {lookups.departments.length === 0 && (
                      <tr>
                        <td colSpan={3} className="p-8 text-center text-slate-500">
                          لا توجد أقسام مسجلة حالياً.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}

              {/* Buildings list */}
              {activeSubTab === 'buildings' && (
                <table className="w-full border-collapse text-right text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/50 text-slate-400 text-xs font-sans">
                      <th className="p-4">كود المبنى</th>
                      <th className="p-4">اسم المجمع</th>
                      <th className="p-4">الجنس</th>
                      <th className="p-4 text-left">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lookups.buildings.map((b, index) => (
                      <tr key={index} className="border-b border-slate-800/50 hover:bg-slate-900/30 text-white">
                        <td className="p-4 font-mono text-xs text-blue-400 font-semibold">{b.id}</td>
                        <td className="p-4 font-semibold">{b.name}</td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 text-xs rounded-full font-sans font-medium ${
                            b.gender === 'male' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-pink-500/10 text-pink-400 border border-pink-500/20'
                          }`}>
                            {b.gender === 'male' ? 'ذكور' : 'إناث'}
                          </span>
                        </td>
                        <td className="p-4 text-left">
                          <button
                            onClick={() => handleDeleteItem('buildings', index)}
                            className="text-red-500 hover:text-red-400 p-1.5 hover:bg-red-500/10 rounded-lg transition"
                            title="حذف"
                            id={`delete-building-${index}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {lookups.buildings.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-slate-500">
                          لا توجد أبنية مسجلة حالياً.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}

              {/* Rooms list */}
              {activeSubTab === 'rooms' && (
                <table className="w-full border-collapse text-right text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/50 text-slate-400 text-xs font-sans">
                      <th className="p-4">رقم الغرفة</th>
                      <th className="p-4">الشقة</th>
                      <th className="p-4">البناية</th>
                      <th className="p-4">السعة</th>
                      <th className="p-4 text-left">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lookups.rooms.map((r, index) => {
                      const bld = lookups.buildings.find(b => b.id === r.buildingId);
                      return (
                        <tr key={index} className="border-b border-slate-800/50 hover:bg-slate-900/30 text-white">
                          <td className="p-4 font-bold text-slate-200">غرفة {r.roomNumber}</td>
                          <td className="p-4 text-slate-400 text-xs">{r.apartment || 'غير محدد'}</td>
                          <td className="p-4 text-slate-400 text-xs">{bld ? bld.name : r.buildingId}</td>
                          <td className="p-4 text-xs text-slate-400 font-mono">{r.occupiedBeds} / {r.capacity} أسرة</td>
                          <td className="p-4 text-left">
                            <button
                              onClick={() => handleDeleteItem('rooms', index)}
                              className="text-red-500 hover:text-red-400 p-1.5 hover:bg-red-500/10 rounded-lg transition"
                              title="حذف"
                              id={`delete-room-${index}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {lookups.rooms.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-500">
                          لا توجد غرف مسجلة حالياً.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
