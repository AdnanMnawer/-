import React, { useState, useEffect } from 'react';
import { 
  ClipboardCheck, 
  CheckCircle2, 
  AlertOctagon, 
  UserX, 
  UserCheck, 
  Calendar, 
  Info, 
  RefreshCw, 
  ShieldAlert, 
  Building, 
  Home, 
  ArrowLeft, 
  ArrowRight, 
  Save,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { Student, AttendanceLog, Building as BuildingType, Room } from '../types';

interface EveningSupervisorPanelProps {
  students: Student[];
  onRefreshStudents: () => void;
  currentUser: any;
  onRecordAttendance: (logs: any[], date: string) => Promise<{ success: boolean; warnings?: string[] }>;
  buildings: BuildingType[];
  attendanceLogs: AttendanceLog[];
  rooms: Room[];
}

export default function EveningSupervisorPanel({
  students,
  onRefreshStudents,
  currentUser,
  onRecordAttendance,
  buildings,
  attendanceLogs,
  rooms
}: EveningSupervisorPanelProps) {
  const userBuildingIds = currentUser.buildingIds && currentUser.buildingIds.length > 0 
    ? currentUser.buildingIds 
    : (currentUser.buildingId ? [currentUser.buildingId] : []);

  const [selectedBldId, setSelectedBldId] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceState, setAttendanceState] = useState<{ [key: string]: { status: 'present' | 'absent' | 'leave'; notes: string } }>({});
  const [selectedApartment, setSelectedApartment] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [successMsg, setSuccessMsg] = useState('');

  // 1. Determine active building ID
  const targetBldId = selectedBldId || userBuildingIds[0] || currentUser.buildingId;

  // 2. Filter students belonging to this building (active & on leave)
  const bldStudents = students.filter(s => s.buildingId === targetBldId && s.status !== 'transferred');

  // 3. Filter rooms belonging to this building
  const bldRooms = rooms.filter(r => r.buildingId === targetBldId);

  useEffect(() => {
    if (userBuildingIds.length > 0 && !selectedBldId) {
      setSelectedBldId(userBuildingIds[0]);
    }
  }, [currentUser]);

  // 4. Construct complete list of rooms for the selected building mapped to apartments
  const getRoomsWithApartments = () => {
    if (!targetBldId) return [];

    const roomsMap = new Map<string, { id: string; roomNumber: string; apartment: string; students: Student[] }>();

    // Add rooms from configured room database
    bldRooms.forEach(r => {
      const apt = r.apartment || 'بدون شقة مخصصة';
      roomsMap.set(r.id, {
        id: r.id,
        roomNumber: r.roomNumber,
        apartment: apt,
        students: []
      });
    });

    // Add students belonging to this building to their rooms (acts as backup for non-configured rooms)
    bldStudents.forEach(s => {
      const rId = s.roomId || 'no-room';
      const rNum = s.roomId ? s.roomId.replace('RM-', '') : 'بدون غرفة';
      const apt = s.apartment || 'بدون شقة مخصصة';

      if (!roomsMap.has(rId)) {
        roomsMap.set(rId, {
          id: rId,
          roomNumber: rNum,
          apartment: apt,
          students: []
        });
      }

      roomsMap.get(rId)!.students.push(s);
    });

    return Array.from(roomsMap.values()).sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }));
  };

  const allBuildingRooms = getRoomsWithApartments();

  // Rooms that have active students inside them and require attendance tracking
  const roomsNeedingAttendance = allBuildingRooms.filter(r => r.students.length > 0);

  // Check if a room's student attendance has been fully logged on the selected date
  const isRoomCompleted = (r: typeof allBuildingRooms[0]) => {
    if (r.students.length === 0) return true; // Empty rooms are considered completed/skipped
    return r.students.every(student => 
      attendanceLogs.some(log => log.studentId === student.id && log.date === attendanceDate)
    );
  };

  // Stats calculation
  const totalActiveRoomsCount = roomsNeedingAttendance.length;
  const completedRooms = roomsNeedingAttendance.filter(r => isRoomCompleted(r));
  const completedRoomsCount = completedRooms.length;
  const remainingRoomsCount = totalActiveRoomsCount - completedRoomsCount;

  // Group rooms by apartment
  const apartmentsMap: { [key: string]: typeof allBuildingRooms } = {};
  allBuildingRooms.forEach(r => {
    const apt = r.apartment;
    if (!apartmentsMap[apt]) {
      apartmentsMap[apt] = [];
    }
    apartmentsMap[apt].push(r);
  });

  const apartmentNames = Object.keys(apartmentsMap).sort();

  // 5. Keep navigation selection in sync with database/building changes
  useEffect(() => {
    if (apartmentNames.length > 0) {
      if (!selectedApartment || !apartmentNames.includes(selectedApartment)) {
        setSelectedApartment(apartmentNames[0]);
      }
    } else {
      setSelectedApartment('');
    }
  }, [targetBldId, students, rooms]);

  useEffect(() => {
    if (selectedApartment && apartmentsMap[selectedApartment]) {
      const apartmentRooms = apartmentsMap[selectedApartment];
      if (!selectedRoomId || !apartmentRooms.some(r => r.id === selectedRoomId)) {
        if (apartmentRooms.length > 0) {
          setSelectedRoomId(apartmentRooms[0].id);
        } else {
          setSelectedRoomId('');
        }
      }
    } else {
      setSelectedRoomId('');
    }
  }, [selectedApartment, targetBldId, students, rooms]);

  // 6. Initialize local attendance state with database logs if present, otherwise set default
  useEffect(() => {
    const initialState: typeof attendanceState = {};
    bldStudents.forEach(student => {
      const existingLog = attendanceLogs.find(log => log.studentId === student.id && log.date === attendanceDate);
      
      if (existingLog) {
        initialState[student.id] = {
          status: existingLog.status,
          notes: existingLog.notes || ''
        };
      } else if (student.status === 'leave') {
        initialState[student.id] = {
          status: 'leave',
          notes: 'الطالب مجاز ومغادر للأقسام بموافقة إدارية معتمدة'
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
  }, [students, targetBldId, attendanceDate, attendanceLogs]);

  const handleStatusChange = (studentId: string, status: 'present' | 'absent' | 'leave') => {
    const student = bldStudents.find(s => s.id === studentId);
    if (student?.status === 'leave') {
      alert('لا يمكن تعديل حالة الحضور والغياب للطالب لأنه في حالة (مغادر) رسمياً حالياً.');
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

  // 7. Save and submit attendance for a specific room
  const handleSaveRoomAttendance = async (roomIdToSave: string) => {
    const roomToSave = allBuildingRooms.find(r => r.id === roomIdToSave);
    if (!roomToSave) return;

    setIsSubmitting(true);
    setWarnings([]);
    setSuccessMsg('');

    // Prepare log array for students in this room
    const logsToSave = roomToSave.students.map(student => {
      const state = attendanceState[student.id] || { status: 'present', notes: '' };
      return {
        studentId: student.id,
        status: state.status,
        notes: state.notes
      };
    });

    if (logsToSave.length === 0) {
      setIsSubmitting(false);
      alert('لا يوجد طلاب مخصصين في هذه الغرفة لتسجيل حضورهم.');
      return;
    }

    const result = await onRecordAttendance(logsToSave, attendanceDate);
    setIsSubmitting(false);

    if (result.success) {
      setSuccessMsg(`تم حفظ غياب وحضور الغرفة (غرفة ${roomToSave.roomNumber}) بنجاح.`);
      if (result.warnings && result.warnings.length > 0) {
        setWarnings(result.warnings);
      }
    } else {
      alert('حدث خطأ أثناء رصد الحضور للغرفة. يرجى مراجعة إدارة شعبة الإسكان.');
    }
  };

  // 8. Wizard-style step-by-step navigation
  const handleNextRoom = () => {
    if (!selectedApartment) return;
    const apartmentRooms = apartmentsMap[selectedApartment] || [];
    const currentIndex = apartmentRooms.findIndex(r => r.id === selectedRoomId);
    
    if (currentIndex !== -1 && currentIndex < apartmentRooms.length - 1) {
      // Move to the next room inside the same apartment
      setSelectedRoomId(apartmentRooms[currentIndex + 1].id);
      setSuccessMsg('');
    } else {
      // Find and switch to the next apartment
      const currentAptIndex = apartmentNames.indexOf(selectedApartment);
      if (currentAptIndex !== -1 && currentAptIndex < apartmentNames.length - 1) {
        const nextApt = apartmentNames[currentAptIndex + 1];
        setSelectedApartment(nextApt);
        const nextAptRooms = apartmentsMap[nextApt] || [];
        if (nextAptRooms.length > 0) {
          setSelectedRoomId(nextAptRooms[0].id);
        }
        setSuccessMsg('');
      } else {
        alert('لقد أتممت كافة الشقق والغرف المتاحة في هذا المبنى السكني!');
      }
    }
  };

  // Find currently selected room details
  const activeRoomObj = allBuildingRooms.find(r => r.id === selectedRoomId);

  return (
    <div className="space-y-6" id="supervisor-panel-container">
      
      {/* Title block & Configuration */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            {userBuildingIds.length > 1 ? (
              <div className="flex items-center gap-2 bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-1 text-slate-300">
                <span className="text-xs font-medium text-slate-400 font-sans">المجمع السكني النشط للرصد:</span>
                <select
                  value={selectedBldId || userBuildingIds[0]}
                  onChange={(e) => {
                    setSelectedBldId(e.target.value);
                    setSuccessMsg('');
                  }}
                  className="bg-transparent border-none text-xs text-teal-400 font-bold focus:outline-none cursor-pointer font-sans"
                >
                  {userBuildingIds.map((id: string) => {
                    const bldName = buildings.find(b => b.id === id)?.name || id;
                    return (
                      <option key={id} value={id} className="bg-slate-900 text-white">
                        {bldName}
                      </option>
                    );
                  })}
                </select>
              </div>
            ) : (
              <span className="text-xs font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-3 py-1 rounded-full font-sans">
                مجمعك السكني: {buildings.find(b => b.id === targetBldId)?.name || targetBldId || 'غير محدد'}
              </span>
            )}
          </div>
          <h2 className="text-xl font-bold text-white mt-2 font-sans flex items-center gap-2">
            <ClipboardCheck className="h-6 w-6 text-teal-500" />
            منصة رصد الغياب والحضور للمشرف الميداني
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            مستكشف ذكي للرصد التفصيلي لضمان سلامة طلبة السكن الخارجي وتخصيص حضورهم حسب الشقق والغرف بشكل متتابع.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-white">
          <Calendar className="h-4 w-4 text-teal-500" />
          <input
            type="date"
            value={attendanceDate}
            onChange={e => setAttendanceDate(e.target.value)}
            className="bg-transparent text-sm font-mono focus:outline-none"
          />
        </div>
      </div>

      {/* FIELD SUPERVISOR SUMMARY: Statement of unrecorded rooms */}
      <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white font-sans flex items-center gap-2">
              <Building className="h-4 w-4 text-teal-400" />
              مؤشرات التقدم اليومي للمبنى السكني
            </h3>
            <p className="text-xs text-slate-400 font-sans">
              بيان لمستوى تغطية الرصد المسائي وإشغال الغرف. يرجى رصد الغرف المتبقية بالكامل.
            </p>
          </div>
          
          {/* Unrecorded indicator widget */}
          <div className="flex items-center gap-2">
            {remainingRoomsCount === 0 ? (
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-xl text-xs font-bold font-sans flex items-center gap-1.5 shadow-sm">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                تم إكمال رصد حضور كافة الغرف لليوم بنجاح! 🎉
              </span>
            ) : (
              <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-3 py-1.5 rounded-xl text-xs font-bold font-sans flex items-center gap-1.5 shadow-sm animate-pulse">
                <AlertOctagon className="h-4 w-4 text-amber-500" />
                تنبيه للمشرف: متبقي ({remainingRoomsCount} غرف) لم يتم أخذ حضورها اليوم!
              </span>
            )}
          </div>
        </div>

        {/* Horizontal Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-bold text-slate-400 font-sans">
            <span>نسبة إنجاز الرصد للمجمع:</span>
            <span className="text-teal-400">{completedRoomsCount} من أصل {totalActiveRoomsCount} غرفة مأهولة ({totalActiveRoomsCount > 0 ? Math.round((completedRoomsCount / totalActiveRoomsCount) * 100) : 0}%)</span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-3 overflow-hidden border border-slate-800">
            <div 
              className="bg-gradient-to-r from-teal-500 to-emerald-500 h-full rounded-full transition-all duration-500" 
              style={{ width: `${totalActiveRoomsCount > 0 ? (completedRoomsCount / totalActiveRoomsCount) * 100 : 0}%` }}
            />
          </div>
        </div>

        {/* Interactive KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 text-center">
            <span className="text-[10px] text-slate-500 font-bold block">إجمالي شقق المبنى</span>
            <span className="text-lg font-extrabold text-white font-mono mt-1 block">{apartmentNames.length}</span>
          </div>
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 text-center">
            <span className="text-[10px] text-slate-500 font-bold block">غرف مأهولة بالطلاب</span>
            <span className="text-lg font-extrabold text-white font-mono mt-1 block">{totalActiveRoomsCount}</span>
          </div>
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 text-center">
            <span className="text-[10px] text-emerald-500/80 font-bold block">غرف تم رصدها</span>
            <span className="text-lg font-extrabold text-emerald-400 font-mono mt-1 block">{completedRoomsCount}</span>
          </div>
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 text-center">
            <span className="text-[10px] text-amber-500/80 font-bold block">غرف غير منجزة (متبقية)</span>
            <span className="text-lg font-extrabold text-amber-400 font-mono mt-1 block">{remainingRoomsCount}</span>
          </div>
        </div>

        {/* Quick Jump to Unrecorded Active Rooms */}
        {roomsNeedingAttendance.filter(r => !isRoomCompleted(r)).length > 0 && (
          <div className="pt-3 border-t border-slate-800/60">
            <span className="text-[11px] text-slate-400 font-bold block mb-2 font-sans flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
              <span>انقر للانتقال المباشر ورصد الغرف غير المكتملة متبقية:</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {roomsNeedingAttendance.filter(r => !isRoomCompleted(r)).map(r => (
                <button
                  key={r.id}
                  type="button"
                  id={`quick-jump-room-${r.id}`}
                  onClick={() => {
                    setSelectedApartment(r.apartment);
                    setSelectedRoomId(r.id);
                    setSuccessMsg('');
                  }}
                  className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/15 hover:border-amber-500/35 text-[11px] px-2.5 py-1.5 rounded-lg font-sans transition flex items-center gap-1.5"
                >
                  <span>🏢 {r.apartment}</span>
                  <span className="text-amber-500/30">|</span>
                  <span className="font-mono font-bold">🚪 غرفة {r.roomNumber}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-3.5 rounded-xl text-sm font-sans flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" />
            <span className="font-semibold">{successMsg}</span>
          </div>
          <button 
            type="button"
            onClick={handleNextRoom}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-1.5 px-3 rounded-lg transition flex items-center gap-1 font-sans"
          >
            <span>انتقل للتالي</span>
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-400 p-4 rounded-xl text-sm font-sans space-y-2 shadow-lg">
          <span className="font-bold block flex items-center gap-1">
            <ShieldAlert className="h-4 w-4 text-amber-500" />
            تنبيهات غياب متكررة صدرت للتو:
          </span>
          <ul className="list-disc pr-5 space-y-1">
            {warnings.map((w, idx) => (
              <li key={idx} className="text-xs text-slate-300">{w}</li>
            ))}
          </ul>
        </div>
      )}

      {bldStudents.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-500">
          لا يوجد طلاب مسجلين في هذا المجمع حالياً لتسجيل حضورهم اليومي.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* RIGHT SIDEBAR: Apartments then Rooms Selection */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* 1. Apartments List (الشقق) */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
              <h4 className="text-xs font-extrabold text-slate-300 uppercase tracking-wider flex items-center gap-1">
                <Home className="h-3.5 w-3.5 text-blue-500" />
                تنقل بين شقق المجمع
              </h4>
              <div className="flex flex-col gap-2">
                {apartmentNames.map((aptName) => {
                  const aptRooms = apartmentsMap[aptName] || [];
                  const aptActiveRooms = aptRooms.filter(r => r.students.length > 0);
                  const aptCompletedCount = aptActiveRooms.filter(r => isRoomCompleted(r)).length;
                  const isAptDone = aptActiveRooms.length > 0 && aptCompletedCount === aptActiveRooms.length;

                  return (
                    <button
                      key={aptName}
                      type="button"
                      onClick={() => {
                        setSelectedApartment(aptName);
                        setSuccessMsg('');
                      }}
                      className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-right transition font-sans ${
                        selectedApartment === aptName
                          ? 'bg-blue-600/10 border-blue-500 text-white font-bold'
                          : 'bg-slate-950 hover:bg-slate-900 border-slate-800/80 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm">🏢 {aptName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {isAptDone ? (
                          <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-2 py-0.5 rounded font-bold font-sans">
                            مكتملة رصد الغرف
                          </span>
                        ) : (
                          <span className="bg-slate-800 text-slate-400 text-[10px] px-2 py-0.5 rounded font-mono">
                            {aptCompletedCount}/{aptActiveRooms.length} غرف
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Rooms of the Selected Apartment (الغرف) */}
            {selectedApartment && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
                <h4 className="text-xs font-extrabold text-slate-300 uppercase tracking-wider flex items-center gap-1">
                  <Building className="h-3.5 w-3.5 text-teal-500" />
                  الغرف المرتبطة بـ ({selectedApartment})
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {(apartmentsMap[selectedApartment] || []).map((roomObj) => {
                    const isDone = isRoomCompleted(roomObj);
                    const isSelected = selectedRoomId === roomObj.id;
                    const hasStudents = roomObj.students.length > 0;

                    return (
                      <button
                        key={roomObj.id}
                        type="button"
                        onClick={() => {
                          setSelectedRoomId(roomObj.id);
                          setSuccessMsg('');
                        }}
                        className={`p-3 rounded-xl border text-right transition flex flex-col justify-between h-20 ${
                          isSelected
                            ? 'bg-teal-600/10 border-teal-500 text-white font-bold ring-1 ring-teal-500/30'
                            : 'bg-slate-950 hover:bg-slate-900 border-slate-800/80 text-slate-300'
                        }`}
                      >
                        <div className="flex justify-between items-center w-full">
                          <span className="text-xs font-mono font-bold">🚪 غرفة {roomObj.roomNumber}</span>
                          {isDone ? (
                            <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                          ) : hasStudents ? (
                            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                          ) : null}
                        </div>
                        <div className="w-full flex justify-between items-end">
                          <span className="text-[10px] text-slate-500 font-sans">
                            {roomObj.students.length} طالب
                          </span>
                          {isDone && hasStudents && (
                            <span className="text-[9px] text-emerald-400 font-sans">جاهزة</span>
                          )}
                          {!isDone && hasStudents && (
                            <span className="text-[9px] text-amber-400 font-sans font-bold">لم تكتمل بعد</span>
                          )}
                          {roomObj.students.length === 0 && (
                            <span className="text-[9px] text-slate-600 font-sans">شاغرة</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          </div>

          {/* LEFT CONTENT: Active Room Attendance Editor */}
          <div className="lg:col-span-7">
            {activeRoomObj ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
                
                {/* Active Room Title and Status */}
                <div className="flex justify-between items-center border-b border-slate-800 pb-4">
                  <div>
                    <span className="text-[10px] bg-blue-600/10 text-blue-400 border border-blue-500/10 px-2.5 py-1 rounded-full font-sans font-bold uppercase">
                      🏢 شقة: {activeRoomObj.apartment}
                    </span>
                    <h3 className="text-lg font-bold text-white font-sans mt-2">
                      🚪 رصد حضور وغياب (غرفة {activeRoomObj.roomNumber})
                    </h3>
                  </div>
                  
                  <div className="text-left">
                    {isRoomCompleted(activeRoomObj) ? (
                      <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-full text-xs font-bold font-sans flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        رصد الغرفة مسجل
                      </span>
                    ) : (
                      <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-3 py-1 rounded-full text-xs font-bold font-sans flex items-center gap-1">
                        <AlertCircle className="h-3.5 w-3.5" />
                        بانتظار تأكيد الحفظ
                      </span>
                    )}
                  </div>
                </div>

                {/* Students List in Room */}
                <div className="space-y-4">
                  {activeRoomObj.students.length === 0 ? (
                    <div className="bg-slate-950 p-8 rounded-xl border border-slate-800/60 text-center text-slate-500 font-sans">
                      لا يوجد أي طالب مسكن في هذه الغرفة حالياً. الغرفة شاغرة.
                    </div>
                  ) : (
                    activeRoomObj.students.map(student => {
                      const state = attendanceState[student.id] || { status: 'present', notes: '' };
                      const isLeave = student.status === 'leave';

                      return (
                        <div key={student.id} className="bg-slate-950 border border-slate-800/80 p-4 rounded-xl space-y-3 hover:border-slate-700 transition">
                          
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                            <div>
                              <span className="text-sm font-semibold text-white block">{student.fullName}</span>
                              <span className="text-xs text-slate-400 font-sans mt-0.5 block">
                                سرير {student.bedNo || 'غير محدد'} | الجنسية: <strong className="text-slate-300">{student.nationality}</strong>
                              </span>
                            </div>

                            {/* Status Buttons */}
                            {isLeave ? (
                              <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-3 py-1.5 rounded-lg text-xs font-sans font-bold">
                                ✈️ مغادر مجاز رسمياً
                              </span>
                            ) : (
                              <div className="flex gap-1.5 bg-slate-900 border border-slate-800 p-1 rounded-xl">
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(student.id, 'present')}
                                  className={`px-4 py-1.5 rounded-lg text-xs font-bold font-sans transition ${
                                    state.status === 'present'
                                      ? 'bg-emerald-600 text-white shadow shadow-emerald-600/10'
                                      : 'text-slate-500 hover:text-slate-300'
                                  }`}
                                >
                                  حاضر
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(student.id, 'absent')}
                                  className={`px-4 py-1.5 rounded-lg text-xs font-bold font-sans transition ${
                                    state.status === 'absent'
                                      ? 'bg-red-600 text-white shadow shadow-red-600/10'
                                      : 'text-slate-500 hover:text-slate-300'
                                  }`}
                                >
                                  غائب
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Notes field */}
                          {!isLeave && (
                            <div className="space-y-1">
                              <input
                                type="text"
                                value={state.notes}
                                onChange={e => handleNoteChange(student.id, e.target.value)}
                                placeholder="إضافة ملاحظة على حالة الطالب (مثال: عذر مرضي، متأخر...)"
                                className="w-full bg-slate-900 border border-slate-850 rounded-lg px-3 py-2 text-white placeholder-slate-600 text-xs focus:outline-none focus:border-blue-500 transition"
                              />
                            </div>
                          )}

                        </div>
                      );
                    })
                  )}
                </div>

                {/* Room action controls */}
                {activeRoomObj.students.length > 0 && (
                  <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-3">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleSaveRoomAttendance(activeRoomObj.id)}
                      className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold py-3 px-6 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-blue-600/10 font-sans cursor-pointer"
                    >
                      <Save className="h-4 w-4" />
                      <span>{isSubmitting ? 'جاري التخزين...' : `حفظ وتأكيد حضور (غرفة ${activeRoomObj.roomNumber})`}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleNextRoom}
                      className="w-full sm:w-auto bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold py-3 px-6 rounded-xl transition flex items-center justify-center gap-2 font-sans"
                    >
                      <span>تخطي والذهاب للغرفة التالية</span>
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                  </div>
                )}

              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-500 font-sans">
                يرجى تحديد شقة ثم غرفة من القائمة الجانبية لبدء رصد حضور الطلاب.
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
