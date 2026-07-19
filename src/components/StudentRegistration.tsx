import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, CheckCircle2, AlertCircle, Building, Users, GraduationCap, MapPin, ClipboardList, Printer, Eye, EyeOff } from 'lucide-react';
import { Student } from '../types';
import QRCode from 'qrcode';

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

interface StudentRegistrationProps {
  students: Student[];
  onRefreshStudents: () => void;
  role: string;
  username: string;
  currentUser?: any;
}

export default function StudentRegistration({ students, onRefreshStudents, role, username, currentUser }: StudentRegistrationProps) {
  const userBuildingIds = currentUser?.buildingIds && currentUser.buildingIds.length > 0 
    ? currentUser.buildingIds 
    : (currentUser?.buildingId ? [currentUser.buildingId] : []);
  const hasBuildingRestriction = role === 'housing_manager' && userBuildingIds.length > 0;

  const matchesUserBuildings = (bldId: string) => {
    if (!hasBuildingRestriction) return true;
    return userBuildingIds.includes(bldId);
  };

  const [lookups, setLookups] = useState<any>({
    countries: [],
    colleges: [],
    departments: [],
    provinces: [],
    apartments: [],
    buildings: [],
    rooms: [],
    stages: [],
    studyTypes: [],
    grantTypes: []
  });

  const [manualInputs, setManualInputs] = useState({
    nationality: false,
    college: false,
    department: false,
    studyStage: false,
    studyType: false,
    grantType: false
  });

  const [showFormModal, setShowFormModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [bldFilter, setBldFilter] = useState('all');

  // Form states
  const [fullName, setFullName] = useState('');
  const [nationality, setNationality] = useState('');
  const [passportNo, setPassportNo] = useState('');
  const [passportExpiry, setPassportExpiry] = useState('');
  const [residencyNo, setResidencyNo] = useState('');
  const [residencyExpiry, setResidencyExpiry] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [college, setCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [province, setProvince] = useState('');
  const [studyStage, setStudyStage] = useState('');
  const [studyType, setStudyType] = useState('');
  const [grantType, setGrantType] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | ''>('');
  const [buildingId, setBuildingId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [bedNo, setBedNo] = useState<number | ''>('');
  const [status, setStatus] = useState<'active' | 'leave' | 'transferred'>('active');
  const [apartment, setApartment] = useState('');

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteStep, setDeleteStep] = useState<1 | 2 | 0>(0); // 0 = closed, 1 = first warning, 2 = final confirmation
  const [deleteError, setDeleteError] = useState('');

  const [printingStudent, setPrintingStudent] = useState<Student | null>(null);
  const [justSavedStudent, setJustSavedStudent] = useState<Student | null>(null);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [showPrintHeader, setShowPrintHeader] = useState(true);

  // Get active logged-in employee name dynamically from localStorage
  const getLoggedInEmployeeName = () => {
    try {
      const cachedUserStr = localStorage.getItem('housing_user');
      if (cachedUserStr) {
        const user = JSON.parse(cachedUserStr);
        if (user && user.fullName) {
          return user.fullName;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return 'الموظف المختص';
  };

  // Dynamic configuration state for the report print template
  const [reportConfig, setReportConfig] = useState(() => {
    const employeeName = getLoggedInEmployeeName();
    try {
      const saved = localStorage.getItem('report_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        // If signer1Subtitle is still the old hardcoded text "التدقيق والفرز الإداري" or "شعبة إسكان الطلاب",
        // replace it with the dynamic active employee name so it is correct by default!
        if (!parsed.signer1Subtitle || parsed.signer1Subtitle === 'التدقيق والفرز الإداري') {
          parsed.signer1Subtitle = employeeName;
        }
        if (!parsed.signer1Title || parsed.signer1Title === 'شعبة إسكان الطلاب') {
          parsed.signer1Title = 'الموظف المختص (مدخل البيانات)';
        }
        if (!parsed.signer2Title || parsed.signer2Title === 'مدير شؤون الأقسام الداخلية') {
          parsed.signer2Title = 'أمين المجمع السكني';
        }
        if (!parsed.signer2Subtitle || parsed.signer2Subtitle === 'الاعتماد والختم الرسمي') {
          parsed.signer2Subtitle = 'المطابقة والتدقيق الفني';
        }
        return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return {
      country: 'جمهورية العراق',
      ministry: 'وزارة التعليم العالي والبحث العلمي',
      university: 'رئاسة جامعة كربلاء',
      department: 'قسم شؤون الأقسام الداخلية',
      logoUrl: '',
      logoText: 'جامعة كربلاء',
      documentTitle: 'بطاقة وتصريح تسكين طالب وافد رسمي',
      documentSubtitle: 'مستند تنظيمي لإثبات التوزيع السكني للطالب وتخصيص الموقع',
      undertakingText: 'أنا الطالب الموقع أدناه، أتعهد بالالتزام التام بكافة القوانين والتعليمات والضوابط السلوكية والتنظيمية المعمول بها داخل المدن الجامعية والأقسام الداخلية لرئاسة جامعة كربلاء، وأتحمل المسؤولية الكاملة عن نظافة الغرفة وسلامة الأثاث المخصص لي والأجهزة الملحقة به وبخلافه يتم اتخاذ الإجراءات الإدارية والقانونية اللازمة بحقي.',
      signer1Title: 'الموظف المختص (مدخل البيانات)',
      signer1Subtitle: employeeName,
      signer2Title: 'أمين المجمع السكني',
      signer2Subtitle: 'المطابقة والتدقيق الفني'
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem('report_config', JSON.stringify(reportConfig));
    } catch (e) {
      console.error(e);
    }
  }, [reportConfig]);

  useEffect(() => {
    fetchLookups();
  }, []);

  const fetchLookups = async () => {
    try {
      const res = await fetch('/api/lookups');
      const data = await res.json();
      setLookups(data);
    } catch (e) {
      console.error(e);
    }
  };

  // Filter departments whenever college changes
  const availableDepartments = lookups.departments.filter((d: any) => d.college === college);

  // Filter rooms based on selected building
  const availableRooms = lookups.rooms.filter((r: any) => r.buildingId === buildingId);

  // Dynamically prepare countries
  const renderedCountries = [...(lookups.countries || [])];
  if (nationality && !renderedCountries.includes(nationality)) {
    renderedCountries.push(nationality);
  }

  // Dynamically prepare colleges
  const renderedColleges = [...(lookups.colleges || [])];
  if (college && !renderedColleges.includes(college)) {
    renderedColleges.push(college);
  }

  // Dynamically prepare departments
  const renderedDepartments = [...availableDepartments];
  if (department && !renderedDepartments.some((d: any) => d.name === department)) {
    renderedDepartments.push({ college, name: department });
  }

  // Dynamically prepare stages
  const renderedStages = [...(lookups.stages || [])];
  if (studyStage && !renderedStages.includes(studyStage)) {
    renderedStages.push(studyStage);
  }

  // Dynamically prepare study types
  const renderedStudyTypes = [...(lookups.studyTypes || [])];
  if (studyType && !renderedStudyTypes.includes(studyType)) {
    renderedStudyTypes.push(studyType);
  }

  // Dynamically prepare grant types
  const renderedGrantTypes = [...(lookups.grantTypes || [])];
  if (grantType && !renderedGrantTypes.includes(grantType)) {
    renderedGrantTypes.push(grantType);
  }

  const handleCollegeChange = (c: string) => {
    setCollege(c);
    setDepartment('');
  };

  const handleBuildingChange = (bId: string) => {
    setBuildingId(bId);
    setRoomId('');
  };

  const openAddModal = () => {
    setIsEditMode(false);
    setEditingStudentId(null);
    setFullName('');
    setPassportNo('');
    setPassportExpiry('');
    setResidencyNo('');
    setResidencyExpiry('');
    setPhone('');
    setEmail('');
    setStatus('active');
    setBedNo('');
    setGender('');
    setNationality('');
    setCollege('');
    setDepartment('');
    setProvince('');
    setStudyStage('');
    setStudyType('');
    setGrantType('');
    setBuildingId('');
    setRoomId('');
    setApartment('');
    setError('');
    setMessage('');
    setJustSavedStudent(null);
    setManualInputs({
      nationality: false,
      college: false,
      department: false,
      studyStage: false,
      studyType: false,
      grantType: false
    });
    setShowFormModal(true);
  };

  const openEditModal = (s: Student) => {
    setIsEditMode(true);
    setEditingStudentId(s.id);
    setFullName(s.fullName);
    setNationality(s.nationality);
    setPassportNo(s.passportNo);
    setPassportExpiry(s.passportExpiry);
    setResidencyNo(s.residencyNo);
    setResidencyExpiry(s.residencyExpiry);
    setPhone(s.phone || '');
    setEmail(s.email || '');
    setCollege(s.college || '');
    setDepartment(s.department || '');
    setProvince(s.province || '');
    setStudyStage(s.studyStage || '');
    setStudyType(s.studyType || '');
    setGrantType(s.grantType || '');
    setGender(s.gender || 'male');
    setBuildingId(s.buildingId);
    setRoomId(s.roomId);
    setBedNo(s.bedNo);
    setStatus(s.status);
    setApartment(s.apartment || '');
    setError('');
    setMessage('');
    setJustSavedStudent(null);
    setManualInputs({
      nationality: false,
      college: false,
      department: false,
      studyStage: false,
      studyType: false,
      grantType: false
    });
    setShowFormModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (
      !fullName ||
      !nationality ||
      !passportNo ||
      !passportExpiry ||
      !residencyNo ||
      !residencyExpiry ||
      !buildingId ||
      !gender ||
      !college ||
      !department ||
      !studyStage ||
      !studyType ||
      !grantType
    ) {
      setError('يرجى ملء جميع الحقول المطلوبة بنجمة (*)');
      return;
    }

    // Prevent Duplication of student name or passport number
    const normalizedNewName = fullName.trim().toLowerCase();
    const normalizedNewPassport = passportNo.trim().toLowerCase();
    const duplicate = students.find((s: Student) => {
      if (isEditMode && s.id === editingStudentId) return false;
      return s.fullName.trim().toLowerCase() === normalizedNewName || 
             s.passportNo.trim().toLowerCase() === normalizedNewPassport;
    });

    if (duplicate) {
      const isNameDup = duplicate.fullName.trim().toLowerCase() === normalizedNewName;
      const fieldNameAr = isNameDup ? 'الاسم الكامل للطالب' : 'رقم جواز السفر';
      const duplicateVal = isNameDup ? duplicate.fullName : duplicate.passportNo;
      setError(`خطأ تكرار البيانات: يوجد طالب مسجل مسبقاً بنفس ${fieldNameAr} (${duplicateVal}) باسم الطالب (${duplicate.fullName}). يرجى التأكد من البيانات لمنع التكرار.`);
      return;
    }

    // Validate Gender vs Building Designation
    const selectedBld = lookups.buildings.find((b: any) => b.id === buildingId);
    if (selectedBld) {
      const bldGenderArabic = selectedBld.gender === 'male' ? 'ذكور' : 'إناث';
      const studentGenderArabic = gender === 'male' ? 'ذكر' : 'أنثى';
      
      if (selectedBld.gender !== gender) {
        const confirmSave = window.confirm(
          `تنبيه مخالفة قواعد البيانات:\n\nلقد قمت باختيار جنس الطالب (${studentGenderArabic}) في حين أن البناية المحددة ("${selectedBld.name}") مخصصة للـ (${bldGenderArabic}).\n\nهل أنت متأكد من رغبتك في حفظ هذا التسكين بالرغم من المخالفة؟`
        );
        if (!confirmSave) {
          return;
        }
      }
    }

    setLoading(true);
    try {
      const payload = {
        fullName,
        nationality,
        passportNo,
        passportExpiry,
        residencyNo,
        residencyExpiry,
        phone,
        email,
        college,
        department,
        province,
        studyStage,
        studyType,
        grantType,
        gender,
        buildingId,
        roomId,
        bedNo,
        status,
        apartment,
        requesterUsername: username,
        requesterRole: role
      };

      const url = isEditMode ? `/api/students/${editingStudentId}` : '/api/students';
      const method = isEditMode ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const savedStudent = await res.json();
        setJustSavedStudent(savedStudent);
        onRefreshStudents();
      } else {
        const data = await res.json();
        setError(data.error || 'حدث خطأ أثناء حفظ البيانات');
      }
    } catch (err) {
      setError('تعذر الاتصال بالخادم لحفظ بيانات الطالب');
    } finally {
      setLoading(false);
    }
  };

  const startDeleteFlow = (id: string, name: string) => {
    setDeleteTarget({ id, name });
    setDeleteStep(1);
    setDeleteError('');
  };

  const getDaysRemaining = (expiryDate: string) => {
    const exp = new Date(expiryDate);
    const now = new Date();
    const diff = exp.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const getResidencyStatusBadge = (student: Student) => {
    if (!student.residencyNo) {
      return <span className="bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded text-xs">لا تتوفر إقامة</span>;
    }
    const days = getDaysRemaining(student.residencyExpiry);
    if (days < 0) {
      return <span className="bg-red-500/10 text-red-500 border border-red-500/30 px-2 py-0.5 rounded text-xs">منتهية ({Math.abs(days)} يوم)</span>;
    } else if (days <= 30) {
      return <span className="bg-amber-500/10 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded text-xs">توشك على الانتهاء ({days} يوم)</span>;
    } else {
      return <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-xs">سارية</span>;
    }
  };

  // Filtered Students List
  const filteredStudents = students.filter(s => {
    const matchesSearch = s.fullName.toLowerCase().includes(search.toLowerCase()) ||
                          s.nationality.toLowerCase().includes(search.toLowerCase()) ||
                          s.passportNo.toLowerCase().includes(search.toLowerCase());
    const matchesBuilding = bldFilter === 'all' 
      ? matchesUserBuildings(s.buildingId) 
      : s.buildingId === bldFilter && matchesUserBuildings(s.buildingId);
    return matchesSearch && matchesBuilding;
  });

  return (
    <div className="space-y-6" id="student-registration-container">
      {/* Search & Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-white font-sans flex items-center gap-2">
              <Users className="text-blue-500 h-6 w-6" />
              إدارة وتسجيل الطلبة الوافدين
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              إدخال وتعديل بيانات الطلبة وتوزيعهم وتسكينهم بالأبنية والغرف والأسرّة المناسبة.
            </p>
          </div>
          {(role === 'admin' || role === 'student_affairs') && (
            <button
              onClick={openAddModal}
              id="register-new-student-btn"
              className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium py-2.5 px-5 rounded-xl transition flex items-center gap-2 shadow-lg shadow-blue-600/10"
            >
              <Plus className="h-4 w-4" />
              <span>تسجيل طالب وافد جديد</span>
            </button>
          )}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute right-3.5 top-3 text-slate-500 h-4 w-4" />
            <input
              type="text"
              id="student-search-input"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="البحث باسم الطالب، الجنسية، أو رقم الجواز..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-10 pl-4 py-2 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-blue-500 transition"
            />
          </div>
          <div className="w-full md:w-64">
            <select
              id="building-filter-select"
              value={bldFilter}
              onChange={e => setBldFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-blue-500 transition"
            >
              <option value="all">{hasBuildingRestriction ? 'كافة المباني المخصصة لي' : 'كل الأبنية والمجمعات'}</option>
              {lookups.buildings.filter((b: any) => matchesUserBuildings(b.id)).map((b: any) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Students List Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950 text-slate-400 text-xs font-sans">
                <th className="p-4">اسم الطالب</th>
                <th className="p-4">الجنسية والدولة</th>
                <th className="p-4">الدراسة والتخصص</th>
                <th className="p-4">مكان السكن</th>
                <th className="p-4">وضع الإقامة</th>
                <th className="p-4">رقم الهاتف</th>
                <th className="p-4 text-left">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((s, idx) => {
                const bld = lookups.buildings.find((b: any) => b.id === s.buildingId);
                const rm = lookups.rooms.find((r: any) => r.id === s.roomId);
                return (
                  <tr key={s.id} className="border-b border-slate-800/50 hover:bg-slate-950/30 text-white transition">
                    <td className="p-4">
                      <div className="font-semibold text-slate-200">{s.fullName}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">{s.id}</div>
                    </td>
                    <td className="p-4">
                      <div className="text-slate-300">{s.nationality}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">جواز: {s.passportNo}</div>
                    </td>
                    <td className="p-4">
                      <div className="text-slate-200 text-xs flex items-center gap-1 font-semibold">
                        <GraduationCap className="h-3.5 w-3.5 text-blue-500" />
                        {s.college || 'غير محدد'} {s.department ? ` - ${s.department}` : ''}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {s.studyStage && (
                          <span className="bg-slate-800 text-slate-300 text-[10px] px-1.5 py-0.5 rounded">
                            {s.studyStage}
                          </span>
                        )}
                        {s.studyType && (
                          <span className="bg-blue-900/40 text-blue-400 text-[10px] px-1.5 py-0.5 rounded border border-blue-900/30">
                            {s.studyType}
                          </span>
                        )}
                        {s.grantType && (
                          <span className="bg-amber-900/30 text-amber-400 text-[10px] px-1.5 py-0.5 rounded border border-amber-900/20">
                            {s.grantType}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="text-slate-300 text-xs flex items-center gap-1">
                        <Building className="h-3.5 w-3.5 text-cyan-500" />
                        {bld ? bld.name : 'غير معروف'}
                      </div>
                      <div className="text-xs mt-0.5 pr-4.5">
                        {s.roomId ? (
                          <span className="text-slate-400">
                            {s.apartment ? `${s.apartment} - ` : ''} غرفة {rm ? rm.roomNumber : 'مجهولة'}
                          </span>
                        ) : (
                          <span className="text-amber-500 font-semibold">⚠️ بانتظار التسكين (الشقة والغرفة)</span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 font-sans">{getResidencyStatusBadge(s)}</td>
                    <td className="p-4 font-mono text-xs text-slate-400">{s.phone || '—'}</td>
                    <td className="p-4 text-left">
                      <div className="flex justify-end items-center gap-2">
                        <button
                          onClick={() => setPrintingStudent(s)}
                          className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white py-1.5 px-3 rounded-xl text-xs font-bold transition shadow-md shadow-emerald-600/10 border border-emerald-500/10"
                          title="طباعة بطاقة التسكين والتقرير"
                          id={`print-student-btn-${s.id}`}
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>طباعة التقرير</span>
                        </button>
                        <button
                          onClick={() => openEditModal(s)}
                          className="text-blue-400 hover:text-blue-300 p-2 hover:bg-blue-500/10 rounded-xl transition border border-slate-800"
                          title="تعديل"
                          id={`edit-student-btn-${s.id}`}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        {role !== 'housing_manager' && (
                          <button
                            onClick={() => startDeleteFlow(s.id, s.fullName)}
                            className="text-red-500 hover:text-red-400 p-2 hover:bg-red-500/10 rounded-xl transition border border-slate-800"
                            title="حذف"
                            id={`delete-student-btn-${s.id}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-500">
                    لا يوجد طلاب يطابقون خيارات البحث والتصفية.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Form Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950/50">
              <h3 className="text-lg font-bold text-white font-sans">
                {justSavedStudent 
                  ? 'تم حفظ البيانات بنجاح' 
                  : isEditMode 
                    ? `تعديل ملف الطالب: ${fullName}` 
                    : 'تسجيل وتسكين طالب وافد جديد'
                }
              </h3>
              <button
                onClick={() => {
                  setShowFormModal(false);
                  setJustSavedStudent(null);
                }}
                className="text-slate-400 hover:text-white text-2xl"
                id="close-student-modal"
              >
                &times;
              </button>
            </div>

            {justSavedStudent ? (
              <div className="p-8 text-center space-y-6 animate-fade-in font-sans">
                <div className="mx-auto w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="h-10 w-10 animate-bounce" />
                </div>
                <div className="space-y-2">
                  <h4 className="text-xl font-bold text-white">تم حفظ ملف الطالب بنجاح!</h4>
                  <p className="text-slate-300 text-sm leading-relaxed max-w-md mx-auto font-sans">
                    تم تسجيل وتسكين الطالب <strong className="text-emerald-400">"{justSavedStudent.fullName}"</strong> بنجاح وتخصيص السكن له في النظام.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2 max-w-md mx-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setPrintingStudent(justSavedStudent);
                      setJustSavedStudent(null);
                      setShowFormModal(false);
                    }}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-6 rounded-xl text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20"
                  >
                    <Printer className="h-4 w-4" />
                    <span>طباعة بطاقة وتقرير التسكين</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setJustSavedStudent(null);
                      setShowFormModal(false);
                    }}
                    className="flex-1 bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold py-3 px-6 rounded-xl text-sm transition"
                  >
                    إغلاق ومتابعة العمل
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {message && (
                  <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-xl text-sm font-sans animate-fade-in">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{message}</span>
                  </div>
                )}

                {error && (
                  <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-sm font-sans animate-fade-in">
                    <AlertCircle className="h-4 w-4" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Grid 1: Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-2">اسم الطالب الوافد بالكامل (ثلاثي) *</label>
                    <input
                      type="text"
                      required
                      id="student-name-field"
                      value={fullName}
                      disabled={role === 'housing_manager'}
                      onChange={e => setFullName(e.target.value)}
                      placeholder="مثال: ذو الفقار نور الدين خان"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-600 text-sm focus:outline-none focus:border-blue-500 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-2">الجنسية والدولة *</label>
                    <select
                      id="student-nationality-field"
                      value={nationality}
                      disabled={role === 'housing_manager'}
                      onChange={e => setNationality(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <option value="">-- اختر الجنسية / الدولة --</option>
                      {renderedCountries.map((c: string, idx: number) => (
                        <option key={idx} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-2">جنس الطالب *</label>
                    <select
                      id="student-gender-field"
                      value={gender}
                      disabled={role === 'housing_manager'}
                      onChange={e => setGender(e.target.value as 'male' | 'female' | '')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <option value="">-- اختر جنس الطالب --</option>
                      <option value="male">ذكر</option>
                      <option value="female">أنثى</option>
                    </select>
                  </div>
                </div>

              {/* Grid 2: Passport and Residency */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">رقم جواز السفر *</label>
                  <input
                    type="text"
                    required
                    id="student-passport-no"
                    value={passportNo}
                    disabled={role === 'housing_manager'}
                    onChange={e => setPassportNo(e.target.value)}
                    placeholder="مثال: N0012345"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-600 text-sm focus:outline-none focus:border-blue-500 transition font-mono disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">تاريخ انتهاء جواز السفر *</label>
                  <input
                    type="date"
                    required
                    id="student-passport-expiry"
                    value={passportExpiry}
                    disabled={role === 'housing_manager'}
                    onChange={e => setPassportExpiry(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition font-mono disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">رقم الإقامة بالعراق *</label>
                  <input
                    type="text"
                    required
                    id="student-residency-no"
                    value={residencyNo}
                    disabled={role === 'housing_manager'}
                    onChange={e => setResidencyNo(e.target.value)}
                    placeholder="مثال: R-IQ-9003"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-600 text-sm focus:outline-none focus:border-blue-500 transition font-mono disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">تاريخ انتهاء الإقامة *</label>
                  <input
                    type="date"
                    required
                    id="student-residency-expiry"
                    value={residencyExpiry}
                    disabled={role === 'housing_manager'}
                    onChange={e => setResidencyExpiry(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition font-mono disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Grid 3: College, Department, Academic details, Scholarship details */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-2">الكلية *</label>
                    <select
                      id="student-college-field"
                      value={college}
                      disabled={role === 'housing_manager'}
                      onChange={e => handleCollegeChange(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <option value="">-- اختر الكلية --</option>
                      {renderedColleges.map((c: string, idx: number) => (
                        <option key={idx} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-2">القسم العلمي المرتبط بالكلية *</label>
                    <select
                      id="student-department-field"
                      value={department}
                      disabled={role === 'housing_manager'}
                      onChange={e => setDepartment(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <option value="">-- اختر القسم العلمي --</option>
                      {renderedDepartments.map((d: any, idx: number) => (
                        <option key={idx} value={d.name}>{d.name}</option>
                      ))}
                      {renderedDepartments.length === 0 && college !== "" && (
                        <option value="">لا توجد أقسام مسجلة لهذه الكلية</option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-2">نوع المنحة الدراسية للطالب *</label>
                    <select
                      id="student-grant-type-field"
                      value={grantType}
                      disabled={role === 'housing_manager'}
                      onChange={e => setGrantType(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <option value="">-- اختر نوع المنحة --</option>
                      {renderedGrantTypes.map((g: string, idx: number) => (
                        <option key={idx} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-2">المرحلة الدراسية *</label>
                    <select
                      id="student-stage-field"
                      value={studyStage}
                      disabled={role === 'housing_manager'}
                      onChange={e => setStudyStage(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <option value="">-- اختر المرحلة الدراسية --</option>
                      {renderedStages.map((st: string, idx: number) => (
                        <option key={idx} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-2">نوع الدراسة *</label>
                    <select
                      id="student-study-type-field"
                      value={studyType}
                      disabled={role === 'housing_manager'}
                      onChange={e => setStudyType(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <option value="">-- اختر نوع الدراسة --</option>
                      {renderedStudyTypes.map((t: string, idx: number) => (
                        <option key={idx} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Grid 4: Dorms Assignment */}
              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
                <h4 className="text-sm font-bold text-slate-300 flex items-center gap-1.5 font-sans">
                  <Building className="h-4 w-4 text-blue-500" />
                  تخصيص السكن الجامعي والموقع بالدقة
                </h4>

                {/* Live validation warning for gender mismatch */}
                {(() => {
                  const selectedBld = lookups.buildings.find((b: any) => b.id === buildingId);
                  if (selectedBld && selectedBld.gender !== gender) {
                    const bldGenderArabic = selectedBld.gender === 'male' ? 'ذكور' : 'إناث';
                    const studentGenderArabic = gender === 'male' ? 'ذكر' : 'أنثى';
                    return (
                      <div className="flex items-start gap-2 bg-amber-500/15 border border-amber-500/30 text-amber-300 p-4 rounded-xl text-xs leading-relaxed font-sans">
                        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-amber-400" />
                        <div>
                          <strong className="block text-sm font-bold mb-0.5">تنبيه مخالفة قواعد البيانات وتعارض الفرز:</strong>
                          لقد اخترت جنس الطالب <strong className="underline underline-offset-2">{studentGenderArabic}</strong> في حين أن البناية المحددة <strong className="underline underline-offset-2">"{selectedBld.name}"</strong> هي بناية مخصصة للـ<strong className="underline underline-offset-2">{bldGenderArabic}</strong>. حفظ هذه البيانات سيشكل مخالفة تنظيمية في الفرز السكني!
                        </div>
                      </div>
                    );
                  }
                  return null;
                })()}

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-2">المجمع السكني (المبنى) *</label>
                    <select
                      id="student-building-field"
                      value={buildingId}
                      disabled={role === 'housing_manager'}
                      onChange={e => handleBuildingChange(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <option value="">-- اختر المجمع السكني --</option>
                      {lookups.buildings.filter((b: any) => matchesUserBuildings(b.id)).map((b: any) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  {(role === 'housing_manager' || role === 'admin') && (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-2">الغرفة المحددة</label>
                        <select
                          id="student-room-field"
                          value={roomId}
                          onChange={e => {
                            const val = e.target.value;
                            setRoomId(val);
                            const rm = lookups.rooms.find((r: any) => r.id === val);
                            if (rm && rm.apartment) {
                              setApartment(rm.apartment);
                            }
                          }}
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition"
                        >
                          <option value="">-- اختر الغرفة --</option>
                          {availableRooms.map((r: any) => (
                            <option key={r.id} value={r.id}>
                              غرفة {r.roomNumber} ({r.apartment || 'بدون شقة'}) [شاغر: {r.capacity - r.occupiedBeds}]
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-2">الشقة المحددة</label>
                        <select
                          id="student-apartment-field"
                          value={apartment}
                          onChange={e => setApartment(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition"
                        >
                          <option value="">-- اختر الشقة --</option>
                          {lookups.apartments.map((apt: string, idx: number) => (
                            <option key={idx} value={apt}>{apt}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-2">حالة الطالب الحالية بالسكن</label>
                        <select
                          id="student-status-field"
                          value={status}
                          onChange={e => setStatus(e.target.value as any)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition"
                        >
                          <option value="active">حاضر ومتواجد بالسكن</option>
                          <option value="leave">خارج السكن (مغادر/مجاز)</option>
                          <option value="transferred">تم نقله خارج المدينة الجامعية</option>
                        </select>
                      </div>
                    </>
                  )}
                </div>

                {role !== 'housing_manager' ? (
                  <div className="bg-blue-950/20 border border-blue-900/30 p-4 rounded-xl text-xs text-blue-400 font-medium leading-relaxed font-sans">
                    ℹ️ يتم تخصيص الشقة والغرفة السكنية حصرياً من قبل أمين المجمع السكني (أمين المجمع). سيظهر اسم الطالب مباشرة في حسابه لتسكينه فور حفظك لبيانات الطالب وتحديد البناية السكنية الخاصة به.
                  </div>
                ) : (
                  <div className="bg-amber-950/20 border border-amber-900/30 p-4 rounded-xl text-xs text-amber-400 font-medium leading-relaxed font-sans">
                    ⚠️ تنبيه الصلاحية: بصفتك (أمين المجمع)، يُسمح لك فقط بتعديل بيانات الشقة، الغرفة، والسرير لتوزيع الطالب سكنياً. بقية البيانات الأكاديمية والشخصية مقفلة ومحفوظة حصراً لشعبة الإسكان.
                  </div>
                )}
              </div>

              {/* Grid 5: Contact details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">رقم الهاتف (مع مفتاح الدولة)</label>
                  <input
                    type="text"
                    id="student-phone"
                    value={phone}
                    disabled={role === 'housing_manager'}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="مثال: +9647700000000"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-600 text-sm focus:outline-none focus:border-blue-500 transition font-mono disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2">البريد الإلكتروني</label>
                  <input
                    type="email"
                    id="student-email"
                    value={email}
                    disabled={role === 'housing_manager'}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="student@university.edu"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-600 text-sm focus:outline-none focus:border-blue-500 transition font-mono disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Submit panel */}
              <div className="pt-4 border-t border-slate-800 flex justify-end gap-2 bg-slate-950/20 -mx-6 -mb-6 p-6">
                <button
                  type="button"
                  id="cancel-modal-btn"
                  onClick={() => setShowFormModal(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium py-2 px-5 rounded-xl transition"
                >
                  إلغاء التراجع
                </button>
                <button
                  type="submit"
                  id="save-student-btn"
                  disabled={loading}
                  className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium py-2 px-6 rounded-xl transition flex items-center gap-1.5 shadow-lg shadow-blue-600/10"
                >
                  {loading ? 'جاري الحفظ...' : 'تأكيد وحفظ البيانات'}
                </button>
              </div>
            </form>
          )}
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {deleteStep > 0 && deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full shadow-2xl p-6 space-y-6">
            <div className="flex items-center gap-3 text-red-500">
              <AlertCircle className="h-6 w-6 animate-pulse" />
              <h3 className="text-lg font-bold font-sans text-right">
                {deleteStep === 1 ? 'تحذير هام جداً' : 'تأكيد أخير للحذف النهائي'}
              </h3>
            </div>

            <div className="text-slate-300 text-sm leading-relaxed space-y-4 font-sans text-right">
              {deleteStep === 1 ? (
                <>
                  <p>
                    إن القيام بهذا الإجراء سيؤدي إلى حذف سجل الطالب الوافد <strong className="text-white font-semibold">"{deleteTarget.name}"</strong> بالكامل وبشكل نهائي وتام من قاعدة البيانات وتفريغ موقعه السكني المخصص له.
                  </p>
                  <p className="text-amber-400 font-bold bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 text-center">
                    ⚠️ لا يمكن التراجع عن هذا الإجراء بعد إتمامه!
                  </p>
                  <p>هل أنت متأكد تماماً من رغبتك في حذف السجل بالكامل؟</p>
                </>
              ) : (
                <>
                  <p className="text-red-400 font-bold bg-red-500/10 p-3 rounded-xl border border-red-500/20 text-center">
                    لقد اخترت مسح سجل الطالب <strong className="text-white">"{deleteTarget.name}"</strong> نهائياً.
                  </p>
                  <p>هل تؤكد رغبتك في مسح السجل نهائياً وتفريغ موقعه السكني؟</p>
                </>
              )}
            </div>

            {deleteError && (
              <div className="p-3 bg-red-950/50 border border-red-900 rounded-xl text-red-400 text-xs font-bold leading-relaxed font-sans text-right">
                {deleteError}
              </div>
            )}

            <div className="flex gap-3 justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteStep(0);
                  setDeleteTarget(null);
                  setDeleteError('');
                }}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-semibold transition"
              >
                إلغاء
              </button>
              <button
                type="button"
                id="confirm-delete-action-btn"
                onClick={async () => {
                  if (deleteStep === 1) {
                    setDeleteStep(2);
                  } else {
                    try {
                      const res = await fetch(`/api/students/${deleteTarget.id}?requesterUsername=${encodeURIComponent(username)}&requesterRole=${encodeURIComponent(role)}`, {
                        method: 'DELETE'
                      });
                      if (res.ok) {
                        setDeleteStep(0);
                        setDeleteTarget(null);
                        setDeleteError('');
                        onRefreshStudents();
                      } else {
                        const d = await res.json();
                        setDeleteError(d.error || 'فشل الحذف');
                      }
                    } catch (e) {
                      setDeleteError('حدث خطأ بالشبكة أثناء محاولة حذف السجل');
                    }
                  }
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold text-white transition ${
                  deleteStep === 1
                    ? 'bg-amber-600 hover:bg-amber-500'
                    : 'bg-red-600 hover:bg-red-500'
                }`}
              >
                {deleteStep === 1 ? 'متابعة' : 'تأكيد الحذف نهائياً'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Printable Report Modal */}
      {printingStudent && (
        <div className="fixed inset-0 z-50 flex flex-col lg:flex-row bg-slate-950/95 backdrop-blur-sm overflow-y-auto printable-document-modal-backdrop" dir="rtl">
          {/* Customization sidebar (Hidden during printing) */}
          {showCustomizer && (
            <div className="w-full lg:w-96 bg-slate-900 border-l border-slate-800 p-6 space-y-6 shrink-0 overflow-y-auto print-sidebar-config print:hidden font-sans">
              <div className="border-b border-slate-800 pb-4">
                <h4 className="text-sm font-black text-white flex items-center gap-2">
                  <ClipboardList className="text-blue-500 h-5 w-5" />
                  تخصيص محتويات التقرير
                </h4>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  عدّل الترويسة، الشعار والتذييل والجهات الموقعة أدناه لحفظها بشكل دائم على متصفحك.
                </p>
              </div>

              {/* Display & Visibility Settings */}
              <div className="space-y-3 p-3.5 bg-slate-950/40 rounded-xl border border-slate-800/80">
                <span className="block text-[11px] text-blue-400 font-bold">خيارات عرض التقرير واللوحة</span>
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-2.5 text-xs text-slate-300 font-medium cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showPrintHeader}
                      onChange={e => setShowPrintHeader(e.target.checked)}
                      className="rounded border-slate-800 bg-slate-950 text-blue-600 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                    />
                    <span>إظهار الترويسة العلوية في الورقة</span>
                  </label>
                </div>
              </div>

              <div className="space-y-4">
              {/* Right Header fields */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400">ترويسة الجهة اليمنى (الأعلى)</label>
                <input
                  type="text"
                  value={reportConfig.country}
                  onChange={e => setReportConfig({ ...reportConfig, country: e.target.value })}
                  placeholder="جمهورية العراق"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500 transition"
                />
                <input
                  type="text"
                  value={reportConfig.ministry}
                  onChange={e => setReportConfig({ ...reportConfig, ministry: e.target.value })}
                  placeholder="وزارة التعليم العالي والبحث العلمي"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500 transition"
                />
                <input
                  type="text"
                  value={reportConfig.university}
                  onChange={e => setReportConfig({ ...reportConfig, university: e.target.value })}
                  placeholder="رئاسة جامعة كربلاء"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500 transition"
                />
                <input
                  type="text"
                  value={reportConfig.department}
                  onChange={e => setReportConfig({ ...reportConfig, department: e.target.value })}
                  placeholder="قسم شؤون الأقسام الداخلية"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500 transition"
                />
              </div>

              {/* Logo / Center Info */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400 font-sans">الشعار الأوسط والرمز</label>
                <input
                  type="text"
                  value={reportConfig.logoText}
                  onChange={e => setReportConfig({ ...reportConfig, logoText: e.target.value })}
                  placeholder="شعار جامعة كربلاء"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500 transition"
                />
                <input
                  type="text"
                  value={reportConfig.logoUrl}
                  onChange={e => setReportConfig({ ...reportConfig, logoUrl: e.target.value })}
                  placeholder="رابط صورة الشعار (اختياري)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500 transition font-mono"
                />
              </div>

              {/* Document Banner Title */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400 font-sans">عنوان وتسمية البطاقة</label>
                <input
                  type="text"
                  value={reportConfig.documentTitle}
                  onChange={e => setReportConfig({ ...reportConfig, documentTitle: e.target.value })}
                  placeholder="عنوان التقرير الرئيسي"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500 transition"
                />
                <textarea
                  value={reportConfig.documentSubtitle}
                  onChange={e => setReportConfig({ ...reportConfig, documentSubtitle: e.target.value })}
                  placeholder="الوصف الفرعي للبطاقة"
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:border-blue-500 transition"
                />
              </div>

              {/* Legal Undertaking */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400">نص التعهد القانوني للطالب</label>
                <textarea
                  value={reportConfig.undertakingText}
                  onChange={e => setReportConfig({ ...reportConfig, undertakingText: e.target.value })}
                  placeholder="نص إقرار الطالب الوافد"
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:border-blue-500 transition leading-relaxed text-right"
                />
              </div>

              {/* Signatures Config */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-400">تسميات الاعتمادات والتواقيع</label>
                <div className="space-y-1.5 p-3 bg-slate-950/50 rounded-xl border border-slate-850">
                  <span className="block text-[10px] text-slate-500 font-bold">الموقّع الأول (يمين)</span>
                  <input
                    type="text"
                    value={reportConfig.signer1Title}
                    onChange={e => setReportConfig({ ...reportConfig, signer1Title: e.target.value })}
                    placeholder="شعبة إسكان الطلاب"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none"
                  />
                  <input
                    type="text"
                    value={reportConfig.signer1Subtitle}
                    onChange={e => setReportConfig({ ...reportConfig, signer1Subtitle: e.target.value })}
                    placeholder="التدقيق والفرز الإداري"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5 p-3 bg-slate-950/50 rounded-xl border border-slate-850">
                  <span className="block text-[10px] text-slate-500 font-bold">الموقّع الثاني (يسار)</span>
                  <input
                    type="text"
                    value={reportConfig.signer2Title}
                    onChange={e => setReportConfig({ ...reportConfig, signer2Title: e.target.value })}
                    placeholder="مدير شؤون الأقسام الداخلية"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none"
                  />
                  <input
                    type="text"
                    value={reportConfig.signer2Subtitle}
                    onChange={e => setReportConfig({ ...reportConfig, signer2Subtitle: e.target.value })}
                    placeholder="الاعتماد والختم الرسمي"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Helper notice */}
            <div className="bg-blue-950/30 border border-blue-900/30 rounded-xl p-3 text-[10px] text-blue-400 leading-relaxed font-sans">
              💡 <strong>نصيحة الطباعة:</strong> يمكنك تغيير أي قيمة وسيقوم النظام تلقائياً بتحديث المعاينة في الورقة المقابلة بالزمن الفعلي وبشكل دائم.
            </div>
          </div>
          )}

          {/* Report sheet and actions area */}
          <div className="flex-1 p-6 lg:p-8 flex flex-col items-center overflow-y-auto print:p-0 print:m-0">
            {/* Screen action panel */}
            <div className="w-full max-w-3xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 mb-4 border-b border-slate-800 print-action-bar print:hidden font-sans">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Printer className="text-emerald-500 h-5 w-5" />
                  معاينة وتخصيص بطاقة تسكين الطالب المطبوعة
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  قم بضبط الخصائص في اللوحة الجانبية ثم اطبع التقرير مباشرة
                </p>
              </div>
              <div className="flex flex-wrap gap-2 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setShowCustomizer(!showCustomizer)}
                  className="flex-1 sm:flex-none bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold px-4 py-2.5 rounded-xl transition flex items-center justify-center gap-2"
                >
                  {showCustomizer ? (
                    <>
                      <EyeOff className="h-4 w-4 text-slate-400" />
                      <span>إخفاء لوحة التخصيص</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4 text-blue-400" />
                      <span>تعديل البيانات (إظهار التخصيص)</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.focus();
                    window.print();
                  }}
                  className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 active:scale-95"
                >
                  <Printer className="h-4 w-4" />
                  <span>طباعة فورية مباشرة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintingStudent(null)}
                  className="flex-1 sm:flex-none bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold px-4 py-2.5 rounded-xl transition"
                >
                  إلغاء وإغلاق
                </button>
              </div>
            </div>

            {/* Warning for Sandbox Frame */}
            {(() => {
              const inFrame = typeof window !== 'undefined' && window.self !== window.top;
              if (inFrame) {
                return (
                  <div className="w-full max-w-3xl mb-6 p-4 bg-amber-950/45 border border-amber-850/60 rounded-2xl text-amber-300 text-xs leading-relaxed text-right font-sans print:hidden flex items-start gap-3 shadow-md shadow-amber-950/30">
                    <span className="text-lg leading-none shrink-0 mt-0.5">⚠️</span>
                    <div>
                      <strong className="block text-amber-200 mb-1">تنبيه لضمان نجاح عملية الطباعة:</strong>
                      بما أن التطبيق معروض حالياً داخل إطار مدمج (iFrame) في بيئة التطوير، فقد يقوم المتصفح بحظر أمر الطباعة المباشرة لأسباب أمنية. لطباعة البطاقة بنجاح منسق كامل، يرجى 
                      <span className="text-white font-black underline mx-1">فتح التطبيق في علامة تبويب جديدة (Open in new tab)</span> 
                      من خلال الزر الدائري الموجود في أعلى يسار شاشة المعاينة الحية، ثم اضغط على زر الطباعة من هناك ليعمل بشكل فوري وسليم.
                    </div>
                  </div>
                );
              }
              return null;
            })()}

            {/* Paper Sheet Document Preview Container */}
            <div className="printable-document-sheet bg-white text-slate-950 p-8 rounded-xl border border-slate-200 shadow-2xl space-y-6 max-w-3xl w-full print:border-0 print:shadow-none print:p-4 print:text-black">
              {/* Header */}
              {showPrintHeader && (
                <div className="flex justify-between items-center border-b-2 border-slate-950 pb-4">
                  <div className="text-right space-y-1 text-[11px] font-sans leading-relaxed">
                    <p className="font-extrabold text-sm">{reportConfig.country}</p>
                    <p className="font-semibold text-slate-800">{reportConfig.ministry}</p>
                    <p className="font-bold text-slate-800">{reportConfig.university}</p>
                    <p className="font-bold text-slate-900">{reportConfig.department}</p>
                  </div>
                  <div className="flex flex-col items-center justify-center">
                    {reportConfig.logoUrl ? (
                      <img
                        src={reportConfig.logoUrl}
                        alt="Logo"
                        referrerPolicy="no-referrer"
                        className="h-20 w-20 max-h-20 max-w-20 object-contain"
                      />
                    ) : (
                      <div className="h-20 w-20 border border-slate-400 rounded flex items-center justify-center bg-slate-50 font-extrabold text-slate-800 text-xs text-center p-2 leading-tight font-sans shadow-sm">
                        {reportConfig.logoText}
                      </div>
                    )}
                  </div>
                  <div className="text-left space-y-1 text-[10px] font-mono leading-relaxed">
                    <p>الرقم: DS-REG-{printingStudent.id.substring(0, 8).toUpperCase()}</p>
                    <p>التاريخ: {new Date().toLocaleDateString('ar-IQ')}</p>
                    <p>الصفة: طالب وافد (سكن داخلي)</p>
                  </div>
                </div>
              )}

              {/* Title banner */}
              <div className="text-center py-2.5 bg-slate-50 rounded-lg border border-slate-300">
                <h2 className="text-base font-black text-slate-900 tracking-wide font-sans">
                  {reportConfig.documentTitle}
                </h2>
                <p className="text-[10px] text-slate-500 mt-0.5 font-sans">
                  {reportConfig.documentSubtitle}
                </p>
              </div>

              {/* Basic Photo Grid */}
              <div className="grid grid-cols-4 gap-4 items-center">
                <div className="col-span-3 space-y-2.5 text-xs font-sans">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    <div>
                      <span className="font-bold text-slate-600">الاسم الكامل للطالب:</span>
                      <span className="mr-1.5 font-black text-slate-950 text-sm">{printingStudent.fullName}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600">الجنسية والدولة:</span>
                      <span className="mr-1.5 text-slate-900 font-semibold">{printingStudent.nationality || '—'}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600">رقم جواز السفر:</span>
                      <span className="mr-1.5 font-mono text-slate-950 font-extrabold">{printingStudent.passportNo}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600">تاريخ نفاد الجواز:</span>
                      <span className="mr-1.5 font-mono text-slate-900">{printingStudent.passportExpiry}</span>
                    </div>
                  </div>
                </div>

                <div className="col-span-1 flex flex-col items-center justify-center">
                  {printingStudent.personalPhoto ? (
                    <img 
                      src={printingStudent.personalPhoto} 
                      alt={printingStudent.fullName} 
                      className="w-20 h-24 object-cover border border-slate-300 rounded shadow-sm"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-20 h-24 border border-dashed border-slate-400 rounded bg-slate-50/50 flex flex-col items-center justify-center text-center p-1.5">
                      <span className="text-[9px] text-slate-400 font-bold leading-normal font-sans">صورة الطالب الشخصية</span>
                      <span className="text-[8px] text-slate-400 mt-1 font-sans">(4 × 6)</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Section 1: Personal & Academic Info */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 border-r-4 border-blue-600 pr-2 mb-2 bg-slate-50 py-1 font-sans">
                    أولاً: البيانات الأكاديمية والملف التعريفي
                  </h4>
                  <table className="w-full text-[11px] border-collapse border border-slate-300 font-sans">
                    <tbody>
                      <tr>
                        <td className="border border-slate-300 bg-slate-50 p-2 font-bold w-1/4">جنس الطالب</td>
                        <td className="border border-slate-300 p-2 w-1/4">
                          {printingStudent.gender === 'male' ? 'ذكر' : 'أنثى'}
                        </td>
                        <td className="border border-slate-300 bg-slate-50 p-2 font-bold w-1/4">الكلية المنتسب إليها</td>
                        <td className="border border-slate-300 p-2 w-1/4">{printingStudent.college || '—'}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 bg-slate-50 p-2 font-bold">القسم العلمي</td>
                        <td className="border border-slate-300 p-2">{printingStudent.department || '—'}</td>
                        <td className="border border-slate-300 bg-slate-50 p-2 font-bold">المرحلة ونوع الدراسة</td>
                        <td className="border border-slate-300 p-2">
                          {printingStudent.studyStage || '—'} / {printingStudent.studyType || '—'}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 bg-slate-50 p-2 font-bold">نوع المنحة الدراسية</td>
                        <td className="border border-slate-300 p-2">{printingStudent.grantType || 'منحة دراسية'}</td>
                        <td className="border border-slate-300 bg-slate-50 p-2 font-bold">رقم الإقامة بالعراق</td>
                        <td className="border border-slate-300 p-2 font-mono font-semibold">{printingStudent.residencyNo}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 bg-slate-50 p-2 font-bold">تاريخ انتهاء الإقامة</td>
                        <td className="border border-slate-300 p-2 font-mono">{printingStudent.residencyExpiry}</td>
                        <td className="border border-slate-300 bg-slate-50 p-2 font-bold">معلومات الاتصال الهاتفية</td>
                        <td className="border border-slate-300 p-2 font-mono text-right">{printingStudent.phone || '—'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Section 2: Housing Details */}
                <div>
                  <h4 className="text-xs font-bold text-slate-900 border-r-4 border-blue-600 pr-2 mb-2 bg-slate-50 py-1 font-sans">
                    ثانياً: معلومات التوزيع السكني الفعلي
                  </h4>
                  <table className="w-full text-[11px] border-collapse border border-slate-300 font-sans">
                    <tbody>
                      <tr>
                        <td className="border border-slate-300 bg-slate-50 p-2 font-bold w-1/4">المجمع السكني (المبنى)</td>
                        <td className="border border-slate-300 p-2 w-1/4">
                          {lookups.buildings.find((b: any) => b.id === printingStudent.buildingId)?.name || 'غير معروف'}
                        </td>
                        <td className="border border-slate-300 bg-slate-50 p-2 font-bold w-1/4">الشقة السكنية / الجناح</td>
                        <td className="border border-slate-300 p-2 w-1/4">
                          {printingStudent.apartment || 'لا يوجد'}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 bg-slate-50 p-2 font-bold">رقم الغرفة المخصصة</td>
                        <td className="border border-slate-300 p-2" colSpan={3}>
                          غرفة رقم {lookups.rooms.find((r: any) => r.id === printingStudent.roomId)?.roomNumber || 'غير مخصص بعد'}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 bg-slate-50 p-2 font-bold">تاريخ تسجيل التسكين</td>
                        <td className="border border-slate-300 p-2 font-mono">
                          {printingStudent.createdAt ? new Date(printingStudent.createdAt).toLocaleDateString('ar-IQ') : new Date().toLocaleDateString('ar-IQ')}
                        </td>
                        <td className="border border-slate-300 bg-slate-50 p-2 font-bold">الحالة الإدارية للتسجيل</td>
                        <td className="border border-slate-300 p-2 font-semibold">
                          {printingStudent.status === 'active' ? 'حاضر ومتواجد في السكن' : printingStudent.status === 'leave' ? 'خارج السكن (مغادر مؤقتاً)' : 'منقول'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Legal Undertaking */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1 text-right font-sans">
                <h5 className="text-[10px] font-black text-slate-800">تعهد وإقرار الطالب الوافد:</h5>
                <p className="text-[9px] text-slate-600 leading-normal text-justify">
                  {reportConfig.undertakingText}
                </p>
                <div className="flex justify-between items-center pt-2 text-[9px] font-bold text-slate-700">
                  <span>اسم الطالب الوافد الكامل: <span className="font-extrabold text-slate-950 text-xs px-2 py-0.5 border-b border-dashed border-slate-950">{printingStudent.fullName}</span></span>
                  <span>التوقيع والبصمة: .......................................</span>
                </div>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 text-center text-xs font-sans">
                <div className="space-y-1">
                  <p className="font-extrabold text-slate-900">{reportConfig.signer1Title}</p>
                  <p className="text-slate-500 text-[9px]">{reportConfig.signer1Subtitle}</p>
                  <div className="h-10"></div>
                  <p className="font-medium text-slate-700">التوقيع: .......................................</p>
                </div>

                <div className="flex flex-col items-center justify-center space-y-1 border-x border-slate-200 px-2">
                  <div className="w-24 h-24 flex items-center justify-center bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                    <StudentQRCode text={`DS-REG-${printingStudent.id.substring(0, 8).toUpperCase()}`} size={84} />
                  </div>
                  <p className="text-[9px] text-slate-500 font-mono font-bold">ST-ID: {printingStudent.id.substring(0,8).toUpperCase()}</p>
                </div>

                <div className="space-y-1">
                  <p className="font-extrabold text-slate-900">{reportConfig.signer2Title}</p>
                  <p className="text-slate-500 text-[9px]">{reportConfig.signer2Subtitle}</p>
                  <div className="h-10"></div>
                  <p className="font-medium text-slate-700">التوقيع والختم: .......................................</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
