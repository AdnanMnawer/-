import React, { useState } from 'react';
import { Home, Landmark, Users, Bed, Check, LogOut, ArrowLeftRight } from 'lucide-react';
import { Student, Building, Room } from '../types';

interface BuildingsRoomsProps {
  students: Student[];
  buildings: Building[];
  rooms: Room[];
}

export default function BuildingsRooms({ students, buildings, rooms }: BuildingsRoomsProps) {
  const [selectedBuildingId, setSelectedBuildingId] = useState(buildings[0]?.id || '');

  const activeBuilding = buildings.find(b => b.id === selectedBuildingId);
  const activeRooms = rooms.filter(r => r.buildingId === selectedBuildingId);

  // Helper to calculate building occupancy
  const getBuildingStats = (buildingId: string) => {
    const bRooms = rooms.filter(r => r.buildingId === buildingId);
    let totalCapacity = 0;
    let totalOccupied = 0;
    bRooms.forEach(r => {
      totalCapacity += r.capacity;
      totalOccupied += r.occupiedBeds;
    });
    const percent = totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0;
    return {
      totalCapacity,
      totalOccupied,
      emptyBeds: totalCapacity - totalOccupied,
      percent
    };
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-1">
        <h3 className="text-xl font-bold text-slate-800">إشغالات مباني السكن الداخلي والبحث عن الأسرّة</h3>
        <p className="text-slate-500 text-xs">تتبع دقيق للطاقة الاستيعابية لمجمعات السكن، والبحث عن الغرف الشاغرة وتوزيع الطلاب.</p>
      </div>

      {/* Buildings tabs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {buildings.map((b) => {
          const stats = getBuildingStats(b.id);
          const isActive = selectedBuildingId === b.id;

          return (
            <button
              key={b.id}
              onClick={() => setSelectedBuildingId(b.id)}
              className={`p-5 rounded-2xl border text-right transition-all flex justify-between items-center ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-950/10 scale-[1.01]'
                  : 'bg-white text-slate-800 border-slate-100 hover:border-slate-300'
              }`}
            >
              <div className="space-y-1">
                <h4 className="font-bold text-base">{b.name}</h4>
                <p className={`text-xs ${isActive ? 'text-slate-400' : 'text-slate-500'}`}>
                  مخصص لطلاب الأقسام: {b.gender === 'male' ? 'الذكور' : 'الإناث'} | عدد الغرف: {b.totalRooms}
                </p>
                <div className="flex gap-4 pt-2">
                  <div className="text-xs">
                    <span className="font-bold font-sans">{stats.totalOccupied}</span> مشغول
                  </div>
                  <div className="text-xs">
                    <span className="font-bold font-sans">{stats.emptyBeds}</span> شاغر
                  </div>
                </div>
              </div>
              <div className="text-right space-y-2">
                <span className={`inline-block text-2xl font-bold font-sans ${isActive ? 'text-amber-400' : 'text-blue-600'}`}>
                  {stats.percent}%
                </span>
                <p className={`text-[10px] ${isActive ? 'text-slate-400' : 'text-slate-400'}`}>نسبة الإشغال</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Rooms vacancy grid */}
      {activeRooms.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
          لا توجد تفاصيل غرف مسجلة لهذا المبنى في قاعدة البيانات السحابية حالياً.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <Landmark className="text-blue-600 h-5 w-5" />
              تفاصيل غرف ({activeBuilding?.name})
            </h4>
            <span className="text-xs text-slate-500 font-sans">عدد الغرف الإجمالي: {activeRooms.length}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeRooms.map((room) => {
              // Find students in this room
              const roomStudents = students.filter(s => s.roomId === room.id && s.status !== 'transferred');
              const isFull = room.occupiedBeds >= room.capacity;

              return (
                <div
                  key={room.id}
                  className={`bg-white rounded-2xl border p-5 shadow-sm space-y-4 transition ${
                    isFull ? 'border-blue-100 bg-blue-50/5' : 'border-slate-100'
                  }`}
                >
                  {/* Room title & capacity */}
                  <div className="flex justify-between items-center border-b pb-3">
                    <div>
                      <h5 className="font-bold text-slate-800">غرفة رقم {room.roomNumber}</h5>
                      <p className="text-[10px] text-slate-500 mt-0.5 font-sans">
                        السعة القصوى: {room.capacity} أسرّة
                      </p>
                    </div>
                    {isFull ? (
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-bold text-[10px] rounded">
                        مكتملة الإشغال
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[10px] rounded">
                        متاح {room.capacity - room.occupiedBeds} أسرّة
                      </span>
                    )}
                  </div>

                  {/* Beds map list */}
                  <div className="space-y-2.5">
                    {[...Array(room.capacity)].map((_, idx) => {
                      const bedIndex = idx + 1;
                      const studentOnBed = roomStudents.find(s => s.bedNo === bedIndex);

                      return (
                        <div
                          key={`bed-${room.id}-${bedIndex}`}
                          className={`p-2.5 rounded-xl border text-xs flex justify-between items-center ${
                            studentOnBed
                              ? 'bg-slate-50 border-slate-150'
                              : 'bg-emerald-50/20 border-emerald-100 border-dashed text-emerald-800'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Bed className={`h-4 w-4 ${studentOnBed ? 'text-slate-400' : 'text-emerald-600'}`} />
                            <span className="font-semibold font-sans">سرير {bedIndex}</span>
                          </div>
                          <div className="text-left font-bold">
                            {studentOnBed ? (
                              <div className="space-y-0.5">
                                <p className="text-slate-900 text-xs font-bold">{studentOnBed.fullName}</p>
                                <p className="text-[10px] text-slate-500 font-mono">ID: {studentOnBed.id}</p>
                              </div>
                            ) : (
                              <span className="text-emerald-700 text-[11px]">شاغر للتسكين</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
