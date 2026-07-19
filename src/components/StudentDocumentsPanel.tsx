import React, { useState, useEffect } from 'react';
import { Search, FileText, Upload, CheckCircle2, AlertCircle, Trash2, User, Eye, ArrowLeft, ShieldAlert } from 'lucide-react';

interface RequiredDoc {
  id: string;
  name: string;
  isRequired: boolean;
}

interface Student {
  id: string;
  fullName: string;
  nationality: string;
  passportNo: string;
  phone: string;
  college: string;
  department: string;
  buildingId: string;
  roomId: string;
  personalPhoto?: string;
  uploadedDocs?: Record<string, { url: string; fileName: string; uploadedAt: string }>;
}

export default function StudentDocumentsPanel({ username, role }: { username: string; role: string }) {
  const [students, setStudents] = useState<Student[]>([]);
  const [requiredDocs, setRequiredDocs] = useState<RequiredDoc[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [previewDoc, setPreviewDoc] = useState<{ name: string; url: string } | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const studentRes = await fetch('/api/students');
      const studentData = await studentRes.json();
      setStudents(studentData || []);

      const lookupRes = await fetch('/api/lookups');
      const lookupData = await lookupRes.json();
      setRequiredDocs(lookupData.requiredDocuments || []);

      // Refresh currently selected student details
      if (selectedStudent) {
        const refreshed = (studentData || []).find((s: Student) => s.id === selectedStudent.id);
        if (refreshed) {
          setSelectedStudent(refreshed);
        }
      }
    } catch (e) {
      console.error('Error fetching student documents data:', e);
    } finally {
      setLoading(false);
    }
  };

  const showMsg = (text: string, type: 'success' | 'error' = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 4000);
  };

  // Convert files to base64 for local data persistence
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'photo' | string) => {
    if (!selectedStudent) return;
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit: keep it under ~1MB to avoid bloating json
    if (file.size > 1.5 * 1024 * 1024) {
      showMsg('حجم الملف كبير جداً. يرجى اختيار ملف أقل من 1.5 ميغابايت.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      if (type === 'photo') {
        await saveStudentProperty({ personalPhoto: base64 }, 'تم تحديث الصورة الشخصية للطالب بنجاح.');
      } else {
        const currentDocs = selectedStudent.uploadedDocs || {};
        const updatedDocs = {
          ...currentDocs,
          [type]: {
            url: base64,
            fileName: file.name,
            uploadedAt: new Date().toISOString(),
          },
        };
        await saveStudentProperty({ uploadedDocs: updatedDocs }, `تم رفع وثيقة (${type}) بنجاح.`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, type: 'photo' | string) => {
    e.preventDefault();
    if (!selectedStudent) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (file.size > 1.5 * 1024 * 1024) {
      showMsg('حجم الملف كبير جداً. يرجى اختيار ملف أقل من 1.5 ميغابايت.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      if (type === 'photo') {
        await saveStudentProperty({ personalPhoto: base64 }, 'تم تحديث الصورة الشخصية للطالب بنجاح.');
      } else {
        const currentDocs = selectedStudent.uploadedDocs || {};
        const updatedDocs = {
          ...currentDocs,
          [type]: {
            url: base64,
            fileName: file.name,
            uploadedAt: new Date().toISOString(),
          },
        };
        await saveStudentProperty({ uploadedDocs: updatedDocs }, `تم رفع وثيقة (${type}) بنجاح.`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteDoc = async (docId: string) => {
    if (!selectedStudent) return;
    if (!window.confirm('هل أنت متأكد من رغبتك في حذف هذا المستند؟')) return;

    const currentDocs = { ...(selectedStudent.uploadedDocs || {}) };
    delete currentDocs[docId];

    await saveStudentProperty({ uploadedDocs: currentDocs }, 'تم حذف المستند بنجاح.');
  };

  const handleDeletePhoto = async () => {
    if (!selectedStudent) return;
    if (!window.confirm('هل أنت متأكد من رغبتك في حذف الصورة الشخصية؟')) return;

    await saveStudentProperty({ personalPhoto: '' }, 'تم إزالة الصورة الشخصية للطالب.');
  };

  const saveStudentProperty = async (payload: Partial<Student>, successMsg: string) => {
    if (!selectedStudent) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/students/${selectedStudent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...selectedStudent,
          ...payload,
          requesterUsername: username,
          requesterRole: role,
        }),
      });

      if (res.ok) {
        const updated = await res.json();
        setSelectedStudent(updated);
        showMsg(successMsg, 'success');
        await fetchData();
      } else {
        const err = await res.json();
        showMsg(err.error || 'فشل حفظ البيانات', 'error');
      }
    } catch (e) {
      console.error(e);
      showMsg('حدث خطأ أثناء الاتصال بالخادم', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Helper to check if a student has completed all mandatory documents
  const getDocumentStatus = (student: Student) => {
    const missingMandatory: string[] = [];
    requiredDocs.forEach(doc => {
      if (doc.isRequired) {
        const uploaded = student.uploadedDocs?.[doc.id];
        if (!uploaded) {
          missingMandatory.push(doc.name);
        }
      }
    });

    return {
      isComplete: missingMandatory.length === 0,
      missingCount: missingMandatory.length,
      missingList: missingMandatory,
    };
  };

  const filteredStudents = students.filter(s => {
    const q = searchQuery.toLowerCase();
    return (
      s.fullName.toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q) ||
      s.passportNo.toLowerCase().includes(q) ||
      s.nationality.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6" id="student-documents-panel">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div>
          <h2 className="text-xl font-bold text-white font-sans flex items-center gap-3">
            <FileText className="h-6 w-6 text-blue-500" />
            <span>إدارة مستمسكات ووثائق الطلبة الوافدين</span>
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            مساحة عمل مخصصة لشعبة الإسكان لمراجعة ورفع المستندات الرسمية وإرفاق الصور الشخصية لملفات الطلبة.
          </p>
        </div>
        
        {message.text && (
          <div className={`flex items-center gap-2 border px-4 py-2.5 rounded-xl text-sm font-sans animate-fade-in ${
            message.type === 'success' 
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}>
            {message.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            <span>{message.text}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: Student search list */}
        <div className="lg:col-span-1 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
          <h3 className="text-md font-bold text-slate-200">قائمة الطلبة الوافدين</h3>
          
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute right-3 top-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              id="student-doc-search"
              placeholder="ابحث باسم الطالب، الرقم، الجواز..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-850 rounded-xl pr-10 pl-4 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-blue-500 transition"
            />
          </div>

          <div className="space-y-2 overflow-y-auto max-h-[520px] pr-1">
            {filteredStudents.map(student => {
              const status = getDocumentStatus(student);
              const isSelected = selectedStudent?.id === student.id;

              return (
                <button
                  key={student.id}
                  id={`student-doc-item-${student.id}`}
                  onClick={() => setSelectedStudent(student)}
                  className={`w-full text-right p-4 rounded-xl border transition flex items-start gap-3 ${
                    isSelected
                      ? 'bg-blue-600/10 border-blue-500/50 text-white shadow-md shadow-blue-500/5'
                      : 'bg-slate-950 border-slate-850 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="shrink-0 mt-0.5">
                    {student.personalPhoto ? (
                      <img 
                        src={student.personalPhoto} 
                        alt="" 
                        className="w-10 h-10 rounded-full object-cover border border-slate-700"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
                        <User className="h-5 w-5 text-slate-400" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-1 min-w-0">
                    <p className="font-bold text-sm truncate leading-snug">{student.fullName}</p>
                    <div className="flex justify-between items-center text-xs text-slate-400">
                      <span className="font-mono">{student.id}</span>
                      <span>{student.nationality}</span>
                    </div>

                    {/* Integrity Badge */}
                    <div className="pt-1 flex items-center gap-1.5">
                      {status.isComplete ? (
                        <span className="text-[10px] flex items-center gap-1 bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full font-medium">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>الوثائق مكتملة</span>
                        </span>
                      ) : (
                        <span className="text-[10px] flex items-center gap-1 bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full font-medium">
                          <AlertCircle className="h-3 w-3" />
                          <span>ناقص ({status.missingCount}) وثائق إلزامية</span>
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}

            {filteredStudents.length === 0 && (
              <p className="text-center text-slate-500 text-sm py-8">لا يوجد نتائج تطابق بحثك</p>
            )}
          </div>
        </div>

        {/* Right column: Selected Student's Document Details */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl min-h-[500px]">
          {selectedStudent ? (
            <div className="space-y-6 animate-fade-in" id="selected-student-doc-workspace">
              
              {/* Selected student meta summary */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-850 pb-6 gap-4">
                <div className="flex items-center gap-4">
                  {selectedStudent.personalPhoto ? (
                    <img 
                      src={selectedStudent.personalPhoto} 
                      alt="" 
                      className="w-16 h-16 rounded-xl object-cover border-2 border-slate-700 shadow-md"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-slate-800 border-2 border-slate-700 flex items-center justify-center shadow-md">
                      <User className="h-8 w-8 text-slate-400" />
                    </div>
                  )}
                  <div>
                    <h3 className="text-lg font-bold text-white">{selectedStudent.fullName}</h3>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-slate-400 text-xs mt-1">
                      <span className="font-mono bg-slate-950 px-2 py-0.5 rounded text-blue-400">{selectedStudent.id}</span>
                      <span>•</span>
                      <span>جواز سفر: <strong className="font-mono text-slate-300 font-medium">{selectedStudent.passportNo}</strong></span>
                      <span>•</span>
                      <span>{selectedStudent.college} / {selectedStudent.department}</span>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => setSelectedStudent(null)}
                  className="text-slate-400 hover:text-white hover:bg-slate-800 p-2 rounded-xl transition flex items-center gap-1 text-xs self-end sm:self-auto"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>إغلاق الملف</span>
                </button>
              </div>

              {/* Photo & Integrity warning block */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Personal Photo Drag & Drop / Upload Box */}
                <div className="md:col-span-1 space-y-3">
                  <span className="block text-xs font-semibold text-slate-300">الصورة الشخصية للطالب (4x6)</span>
                  
                  <div
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, 'photo')}
                    className="relative border-2 border-dashed border-slate-800 hover:border-blue-500 rounded-2xl bg-slate-950 flex flex-col items-center justify-center text-center p-6 h-48 group transition cursor-pointer"
                  >
                    {selectedStudent.personalPhoto ? (
                      <div className="absolute inset-0 p-1">
                        <img 
                          src={selectedStudent.personalPhoto} 
                          alt="صورة شخصية" 
                          className="w-full h-full object-cover rounded-xl"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition rounded-xl flex items-center justify-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewDoc({ name: 'الصورة الشخصية للطالب', url: selectedStudent.personalPhoto! });
                            }}
                            className="bg-slate-800 text-white p-2 rounded-lg hover:bg-slate-700"
                            title="تكبير ومعاينة"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeletePhoto();
                            }}
                            className="bg-red-600 text-white p-2 rounded-lg hover:bg-red-500"
                            title="إزالة الصورة"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="p-3 rounded-full bg-slate-900 border border-slate-800 mb-2 group-hover:bg-blue-500/10 group-hover:border-blue-500/20 transition">
                          <Upload className="h-5 w-5 text-slate-400 group-hover:text-blue-400" />
                        </div>
                        <p className="text-xs text-slate-400 leading-normal">اسحب وأسقط الصورة الشخصية هنا</p>
                        <p className="text-[10px] text-slate-500 mt-1">أو انقر للاختيار من جهازك</p>
                        <input
                          type="file"
                          id="personal-photo-uploader"
                          accept="image/*"
                          onChange={(e) => handleFileChange(e, 'photo')}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                      </>
                    )}
                  </div>
                </div>

                {/* Document Status Checkbox Summary and alert */}
                <div className="md:col-span-2 bg-slate-950 p-5 rounded-2xl border border-slate-850 flex flex-col justify-between">
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-blue-500" />
                      <span>تدقيق اكتمال الوثائق القانونية</span>
                    </h4>
                    
                    {getDocumentStatus(selectedStudent).isComplete ? (
                      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 flex items-start gap-3">
                        <CheckCircle2 className="h-5 w-5 text-emerald-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-emerald-400">ملف المستندات مكتمل بالكامل</p>
                          <p className="text-[11px] text-slate-400 mt-1">
                            لقد تم توفير كافة الوثائق الإلزامية التي يطلبها النظام لهذا الطالب. يمكن طباعة التقارير وبطاقات السكن الخاصة به بشكل قانوني كامل.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex items-start gap-3">
                        <AlertCircle className="h-5 w-5 text-amber-400 mt-0.5 shrink-0" />
                        <div className="space-y-1.5">
                          <p className="text-xs font-bold text-amber-400">ملف المستندات ناقص وغير مكتمل</p>
                          <p className="text-[11px] text-slate-300">
                            يجب عليك رفع المستندات الإلزامية التالية لتفادي المساءلة القانونية:
                          </p>
                          <ul className="list-disc list-inside text-[11px] text-amber-400/90 font-medium space-y-1">
                            {getDocumentStatus(selectedStudent).missingList.map((m, i) => (
                              <li key={i}>{m}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-500 mt-4 leading-normal">
                    * ملاحظة: مدير النظام يقوم بتحديد ما إذا كانت هذه الملفات إلزامية أم اختيارية. يرجى التنسيق مع مدير النظام لإضافة أو تعديل أنواع الملفات الرسمية.
                  </p>
                </div>

              </div>

              {/* Required Documents Upload List */}
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-200">الوثائق والمستندات الرسمية المطلوبة</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {requiredDocs.map(doc => {
                    const uploaded = selectedStudent.uploadedDocs?.[doc.id];

                    return (
                      <div 
                        key={doc.id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition ${
                          uploaded 
                            ? 'bg-slate-950 border-slate-800' 
                            : doc.isRequired 
                              ? 'bg-slate-950 border-red-500/20 hover:border-red-500/30' 
                              : 'bg-slate-950 border-slate-850'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div className="space-y-1 min-w-0">
                            <p className="font-bold text-sm text-slate-200 flex items-center gap-2">
                              <span className="truncate">{doc.name}</span>
                              <span className={`px-2 py-0.5 text-[9px] rounded-full shrink-0 ${
                                doc.isRequired 
                                  ? 'bg-red-500/10 text-red-400 border border-red-500/15' 
                                  : 'bg-slate-800 text-slate-400'
                              }`}>
                                {doc.isRequired ? 'إلزامي' : 'اختياري'}
                              </span>
                            </p>
                            
                            {uploaded ? (
                              <p className="text-[10px] text-slate-400 truncate">
                                اسم الملف: <span className="font-mono font-medium">{uploaded.fileName}</span>
                              </p>
                            ) : (
                              <p className="text-[10px] text-slate-500">مستند معلق لم يتم رفعه بعد</p>
                            )}
                          </div>

                          <div className="shrink-0">
                            {uploaded ? (
                              <span className="bg-emerald-500/15 text-emerald-400 p-1.5 rounded-lg inline-block border border-emerald-500/20">
                                <CheckCircle2 className="h-4 w-4" />
                              </span>
                            ) : doc.isRequired ? (
                              <span className="bg-red-500/10 text-red-400 p-1.5 rounded-lg inline-block border border-red-500/20 animate-pulse">
                                <AlertCircle className="h-4 w-4" />
                              </span>
                            ) : (
                              <span className="bg-slate-800 text-slate-500 p-1.5 rounded-lg inline-block">
                                <FileText className="h-4 w-4" />
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Document upload actions */}
                        <div className="flex items-center justify-between border-t border-slate-900 pt-3 mt-1">
                          {uploaded ? (
                            <div className="text-[10px] text-slate-500">
                              رُفع بتاريخ: <span className="font-mono">{new Date(uploaded.uploadedAt).toLocaleDateString('ar-IQ')}</span>
                            </div>
                          ) : (
                            <div className="text-[10px] text-amber-500/80 font-medium">
                              {doc.isRequired ? 'يرجى الرفع فوراً' : 'غير مرفوع'}
                            </div>
                          )}

                          <div className="flex gap-2">
                            {uploaded ? (
                              <>
                                <button
                                  onClick={() => setPreviewDoc({ name: doc.name, url: uploaded.url })}
                                  className="text-xs bg-slate-900 border border-slate-800 hover:border-slate-700 hover:bg-slate-850 px-3 py-1.5 rounded-lg text-slate-300 flex items-center gap-1 transition"
                                >
                                  <Eye className="h-3.5 w-3.5 text-blue-400" />
                                  <span>معاينة</span>
                                </button>
                                <button
                                  onClick={() => handleDeleteDoc(doc.id)}
                                  className="text-xs bg-slate-900 border border-slate-800 hover:border-red-500/30 hover:bg-red-500/5 px-2.5 py-1.5 rounded-lg text-red-400 transition"
                                  title="إزالة المستند"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            ) : (
                              <div className="relative bg-blue-600 hover:bg-blue-500 text-white text-xs px-4 py-1.5 rounded-lg font-medium transition flex items-center gap-1 cursor-pointer">
                                <Upload className="h-3.5 w-3.5" />
                                <span>رفع مستند</span>
                                <input
                                  type="file"
                                  id={`file-uploader-${doc.id}`}
                                  accept="image/*,application/pdf"
                                  onChange={(e) => handleFileChange(e, doc.id)}
                                  className="absolute inset-0 opacity-0 cursor-pointer"
                                />
                              </div>
                            )}
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8">
              <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-slate-850 flex items-center justify-center mb-4">
                <FileText className="h-8 w-8 text-slate-500" />
              </div>
              <h3 className="text-md font-bold text-slate-300">لم يتم اختيار طالب بعد</h3>
              <p className="text-xs text-slate-500 mt-2 max-w-sm leading-normal">
                يرجى تحديد طالب وافد من قائمة البحث على اليمين للبدء بمراجعة المستندات والوثائق الرسمية ورفع الصورة الشخصية الخاصة به.
              </p>
            </div>
          )}
        </div>

      </div>

      {/* Lightbox / Preview Modal */}
      {previewDoc && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm transition"
          onClick={() => setPreviewDoc(null)}
        >
          <div 
            className="relative bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-800">
              <h4 className="text-md font-bold text-white">{previewDoc.name}</h4>
              <button 
                onClick={() => setPreviewDoc(null)}
                className="text-slate-400 hover:text-white bg-slate-800/80 px-3 py-1 rounded-xl text-xs transition"
              >
                إغلاق المعاينة
              </button>
            </div>

            <div className="flex items-center justify-center bg-slate-950 rounded-xl overflow-hidden p-2 min-h-[300px] max-h-[500px]">
              {previewDoc.url.startsWith('data:image/') ? (
                <img 
                  src={previewDoc.url} 
                  alt={previewDoc.name} 
                  className="max-w-full max-h-[450px] object-contain rounded"
                  referrerPolicy="no-referrer"
                />
              ) : previewDoc.url.startsWith('data:application/pdf') ? (
                <iframe 
                  src={previewDoc.url} 
                  title={previewDoc.name} 
                  className="w-full h-[450px] border-0"
                />
              ) : (
                <div className="text-center p-8">
                  <FileText className="h-12 w-12 text-slate-600 mx-auto mb-2" />
                  <p className="text-sm text-slate-400">معاينة المستند غير متاحة، ولكن تم حفظ الملف بنجاح في النظام.</p>
                  <a 
                    href={previewDoc.url} 
                    download={previewDoc.name}
                    className="mt-4 inline-block bg-blue-600 hover:bg-blue-500 text-white text-xs px-4 py-2 rounded-lg font-medium transition"
                  >
                    تنزيل الملف
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
