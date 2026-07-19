import express from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { User, Student, Building, Room, LeaveRequest, AttendanceLog, AuditLog } from "./src/types";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ limit: "20mb", extended: true }));

const dbPath = path.join(process.cwd(), "src", "db_store.json");

// Cache for Dashboard Stats
let statsCache: {
  timestamp: number;
  data: any;
} | null = null;

const CACHE_TTL_MS = 1000 * 60; // Cache for 1 minute unless invalidated

// Database Access Helper Functions
function readDB() {
  try {
    if (!fs.existsSync(dbPath)) {
      throw new Error(`Database file not found at ${dbPath}`);
    }
    const raw = fs.readFileSync(dbPath, "utf-8");
    const data = JSON.parse(raw);
    
    // Ensure all required collections exist
    if (!data.users) data.users = [];
    if (!data.buildings) data.buildings = [];
    if (!data.rooms) data.rooms = [];
    if (!data.students) data.students = [];
    if (!data.leaveRequests) data.leaveRequests = [];
    if (!data.attendance) data.attendance = [];
    if (!data.auditLogs) data.auditLogs = [];
    
    // Inject custom simplified fields lookups if they are missing
    if (!data.countries) {
      data.countries = ["سوريا", "اليمن", "فلسطين", "تركيا", "عُمان", "السودان", "الأردن", "مصر", "لبنان"];
    }
    if (!data.colleges) {
      data.colleges = ["كلية الهندسة", "كلية الطب البشري", "كلية العلوم", "كلية القانون", "كلية الصيدلة", "كلية الآداب"];
    }
    if (!data.departments) {
      data.departments = [
        { college: "كلية الهندسة", name: "هندسة الحاسبات" },
        { college: "كلية الهندسة", name: "الهندسة المدنية" },
        { college: "كلية الهندسة", name: "الهندسة الكهربائية" },
        { college: "كلية الطب البشري", name: "الطب البشري والجراحة" },
        { college: "كلية العلوم", name: "علوم الحاسوب" },
        { college: "كلية القانون", name: "القانون العام" }
      ];
    }
    if (!data.provinces) {
      data.provinces = ["بغداد", "النجف الأشرف", "كربلاء المقدسة", "البصرة", "نينوى", "بابل", "الأنبار"];
    }
    if (!data.apartments) {
      data.apartments = ["شقة ١", "شقة ٢", "شقة ٣", "شقة ٤", "شقة ٥"];
    }
    if (!data.stages) {
      data.stages = ["المرحلة الأولى", "المرحلة الثانية", "المرحلة الثالثة", "المرحلة الرابعة", "المرحلة الخامسة", "المرحلة السادسة", "دراسات عليا - ماجستير", "دراسات عليا - دكتوراه"];
    }
    if (!data.studyTypes) {
      data.studyTypes = ["صباحي", "مسائي", "دراسات عليا"];
    }
    if (!data.grantTypes) {
      data.grantTypes = ["منحة مجانية كاملة", "منحة جزئية", "نفقة خاصة", "منحة التبادل الثقافي"];
    }
    if (!data.requiredDocuments) {
      data.requiredDocuments = [
        { id: "passport", name: "صورة جواز السفر", isRequired: true },
        { id: "residency", name: "بطاقة الإقامة أو الفيزا", isRequired: true },
        { id: "sponsorship", name: "التعهد والكفالة القانونية", isRequired: true },
        { id: "medical", name: "التقرير الطبي والخلو من الأمراض", isRequired: false },
        { id: "registration_proof", name: "تأييد التسجيل الجامعي", isRequired: false }
      ];
    }
    
    return data;
  } catch (error) {
    console.error("Error reading database store:", error);
    return {
      users: [],
      buildings: [],
      rooms: [],
      students: [],
      leaveRequests: [],
      attendance: [],
      auditLogs: [],
      countries: ["سوريا", "اليمن", "فلسطين", "تركيا", "عُمان", "السودان", "الأردن", "مصر", "لبنان"],
      colleges: ["كلية الهندسة", "كلية الطب البشري", "كلية العلوم", "كلية القانون", "كلية الصيدلة", "كلية الآداب"],
      departments: [
        { college: "كلية الهندسة", name: "هندسة الحاسبات" },
        { college: "كلية الهندسة", name: "الهندسة المدنية" },
        { college: "كلية الهندسة", name: "الهندسة الكهربائية" },
        { college: "كلية الطب البشري", name: "الطب البشري والجراحة" },
        { college: "كلية العلوم", name: "علوم الحاسوب" },
        { college: "كلية القانون", name: "القانون العام" }
      ],
      provinces: ["بغداد", "النجف الأشرف", "كربلاء المقدسة", "البصرة", "نينوى", "بابل", "الأنبار"],
      apartments: ["شقة ١", "شقة ٢", "شقة ٣", "شقة ٤", "شقة ٥"],
      stages: ["المرحلة الأولى", "المرحلة الثانية", "المرحلة الثالثة", "المرحلة الرابعة", "المرحلة الخامسة", "المرحلة السادسة", "دراسات عليا - ماجستير", "دراسات عليا - دكتوراه"],
      studyTypes: ["صباحي", "مسائي", "دراسات عليا"],
      grantTypes: ["منحة مجانية كاملة", "منحة جزئية", "نفقة خاصة", "منحة التبادل الثقافي"],
      requiredDocuments: [
        { id: "passport", name: "صورة جواز السفر", isRequired: true },
        { id: "residency", name: "بطاقة الإقامة أو الفيزا", isRequired: true },
        { id: "sponsorship", name: "التعهد والكفالة القانونية", isRequired: true },
        { id: "medical", name: "التقرير الطبي والخلو من الأمراض", isRequired: false },
        { id: "registration_proof", name: "تأييد التسجيل الجامعي", isRequired: false }
      ]
    };
  }
}

function writeDB(data: any) {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), "utf-8");
    statsCache = null; // Invalidate dashboard cache on any write
    return true;
  } catch (error) {
    console.error("Error writing database store:", error);
    return false;
  }
}

// Log actions helper (Audit Logs)
function logAction(action: string, username: string, role: string, details?: string, userAgent?: string) {
  const db = readDB();
  const newLog: AuditLog = {
    id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    action,
    user: username,
    role: role as any,
    timestamp: new Date().toISOString(),
    deviceInfo: userAgent || "Unknown Device",
    details: details || ""
  };
  db.auditLogs.unshift(newLog); // Put latest logs first
  writeDB(db);
}

// Check Expirations Helper
function getDaysRemaining(dateString: string): number {
  const expiry = new Date(dateString);
  const now = new Date();
  const diffTime = expiry.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Calculate Dashboard Stats with Cache implementation
function calculateStats() {
  const db = readDB();
  const students: Student[] = db.students;
  const rooms: Room[] = db.rooms;
  const leaves: LeaveRequest[] = db.leaveRequests;
  const attendance: AttendanceLog[] = db.attendance;

  const totalStudents = students.length;
  const activeStudents = students.filter(s => s.status === 'active').length;
  const leaveStudents = students.filter(s => s.status === 'leave').length;
  const transferredStudents = students.filter(s => s.status === 'transferred').length;

  // Rooms and Capacity
  let totalBeds = 0;
  let occupiedBeds = 0;
  rooms.forEach(r => {
    totalBeds += r.capacity;
    occupiedBeds += r.occupiedBeds;
  });
  const emptyBeds = totalBeds - occupiedBeds;

  // Alerts for Expirations (< 30 days)
  const passportAlerts: any[] = [];
  const residencyAlerts: any[] = [];

  students.forEach(student => {
    if (student.status !== 'transferred') {
      const passportDays = getDaysRemaining(student.passportExpiry);
      const residencyDays = getDaysRemaining(student.residencyExpiry);

      if (passportDays <= 30) {
        passportAlerts.push({
          id: student.id,
          fullName: student.fullName,
          passportNo: student.passportNo,
          expiry: student.passportExpiry,
          daysRemaining: passportDays,
          nationality: student.nationality
        });
      }

      if (residencyDays <= 30) {
        residencyAlerts.push({
          id: student.id,
          fullName: student.fullName,
          residencyNo: student.residencyNo,
          expiry: student.residencyExpiry,
          daysRemaining: residencyDays,
          nationality: student.nationality
        });
      }
    }
  });

  // Repeated Absences Alert (>= 3 absences total in attendance logs)
  const studentAbsenceCounts: { [key: string]: { name: string; count: number; nationality: string; building: string } } = {};
  attendance.forEach(log => {
    if (log.status === 'absent') {
      if (!studentAbsenceCounts[log.studentId]) {
        const student = students.find(s => s.id === log.studentId);
        const building = db.buildings.find((b: any) => b.id === log.buildingId);
        studentAbsenceCounts[log.studentId] = {
          name: log.studentName,
          count: 0,
          nationality: student?.nationality || "غير معروف",
          building: building?.name || "غير معروف"
        };
      }
      studentAbsenceCounts[log.studentId].count += 1;
    }
  });

  const highAbsenceAlerts = Object.entries(studentAbsenceCounts)
    .filter(([_, data]) => data.count >= 3)
    .map(([studentId, data]) => ({
      studentId,
      fullName: data.name,
      absenceCount: data.count,
      nationality: data.nationality,
      building: data.building
    }));

  const pendingLeavesCount = leaves.filter(l => l.status === 'pending').length;

  return {
    totalStudents,
    activeStudents,
    leaveStudents,
    transferredStudents,
    totalBeds,
    occupiedBeds,
    emptyBeds,
    passportAlertsCount: passportAlerts.length,
    residencyAlertsCount: residencyAlerts.length,
    highAbsenceAlertsCount: highAbsenceAlerts.length,
    pendingLeavesCount,
    passportAlerts,
    residencyAlerts,
    highAbsenceAlerts
  };
}

// ---------------------- API Endpoints ----------------------

// 1. Authentication
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "اسم المستخدم وكلمة المرور مطلوبة" });
  }

  const cleanUsername = username.trim().toLowerCase();
  const rawPassword = password.trim();
  const rawPasswordHash = crypto.createHash("sha256").update(password).digest("hex");
  const trimmedPasswordHash = crypto.createHash("sha256").update(password.trim()).digest("hex");

  const db = readDB();
  const user = db.users.find((u: User) => {
    const dbUser = u.username.trim().toLowerCase();
    
    // Check match by hash
    const isHashMatch = u.passwordHash === rawPasswordHash || u.passwordHash === trimmedPasswordHash;
    
    // Fallback: Check match by plaintext default passwords
    let isPlaintextMatch = false;
    if (dbUser === "admin" && rawPassword === "admin123") isPlaintextMatch = true;
    if (dbUser === "manager1" && rawPassword === "manager123") isPlaintextMatch = true;
    if (dbUser === "affairs1" && rawPassword === "affairs123") isPlaintextMatch = true;
    if (dbUser === "supervisor1" && rawPassword === "supervisor123") isPlaintextMatch = true;

    // Additional Fallback: Check if the stored passwordHash itself is exactly equal to the raw password (plaintext storage)
    const isPlaintextStoredMatch = u.passwordHash === rawPassword;

    return dbUser === cleanUsername && (isHashMatch || isPlaintextMatch || isPlaintextStoredMatch);
  });

  if (!user) {
    return res.status(401).json({ error: "خطأ في اسم المستخدم أو كلمة المرور" });
  }

  if (user.isActive === false) {
    return res.status(403).json({ error: "تم إيقاف هذا الحساب ومصادرة صلاحياته من قبل الإدارة. يرجى مراجعة شعبة الإسكان." });
  }

  // Return user details without passwordHash
  const { passwordHash: _, ...safeUser } = user;
  
  // Log the login operation
  logAction(
    "تسجيل دخول ناجح",
    user.username,
    user.role,
    `تم تسجيل دخول المستخدم ${user.fullName} بنجاح.`,
    req.headers["user-agent"]
  );

  res.json({ user: safeUser, token: `session_token_${Date.now()}` });
});

// Endpoint to retrieve users list for local db schema viewer
app.get("/api/auth/users_list_fallback_local", (req, res) => {
  const db = readDB();
  res.json(db.users || []);
});

// 2. Dashboard Statistics with Cache Control
app.get("/api/dashboard/stats", (req, res) => {
  const now = Date.now();
  if (statsCache && (now - statsCache.timestamp < CACHE_TTL_MS)) {
    return res.json({ ...statsCache.data, cached: true });
  }

  const computedStats = calculateStats();
  statsCache = {
    timestamp: now,
    data: computedStats
  };

  res.json({ ...computedStats, cached: false });
});

// 3. Students Endpoints
app.get("/api/students", (req, res) => {
  const db = readDB();
  res.json(db.students);
});

app.post("/api/students", (req, res) => {
  const {
    fullName,
    nationality,
    passportNo,
    passportExpiry,
    residencyNo,
    residencyExpiry,
    buildingId,
    roomId,
    bedNo,
    phone,
    email,
    college,
    department,
    province,
    apartment,
    studyStage,
    studyType,
    grantType,
    gender,
    personalPhoto,
    uploadedDocs,
    requesterUsername,
    requesterRole
  } = req.body;

  if (requesterRole !== "admin" && requesterRole !== "student_affairs") {
    return res.status(403).json({ error: "عذراً، صلاحية إضافة تسجيل طالب جديد محصورة حصراً بمسؤول شعبة الإسكان" });
  }
  
  if (!fullName || !nationality || !passportNo || !passportExpiry || !residencyNo || !residencyExpiry || !buildingId) {
    return res.status(400).json({ error: "يرجى تعبئة جميع الحقول المطلوبة للطالب" });
  }

  const db = readDB();

  // Prevent duplicate student name or passport number
  const isDuplicate = db.students.some((s: Student) => 
    s.fullName.trim().toLowerCase() === fullName.trim().toLowerCase() || 
    s.passportNo.trim().toLowerCase() === passportNo.trim().toLowerCase()
  );
  if (isDuplicate) {
    const existing = db.students.find((s: Student) => 
      s.fullName.trim().toLowerCase() === fullName.trim().toLowerCase() || 
      s.passportNo.trim().toLowerCase() === passportNo.trim().toLowerCase()
    );
    const reason = existing.fullName.trim().toLowerCase() === fullName.trim().toLowerCase() 
      ? `اسم الطالب مكرر ومسجل بالفعل في النظام باسم (${existing.fullName})` 
      : `رقم جواز السفر مكرر ومسجل بالفعل للطالب (${existing.fullName})`;
    return res.status(400).json({ error: `تكرار غير مسموح: ${reason}` });
  }
  
  // Validate Room Capacity and Bed if provided
  let room = null;
  if (roomId) {
    room = db.rooms.find((r: Room) => r.id === roomId);
    if (!room) {
      return res.status(404).json({ error: "الغرفة المحددة غير موجودة" });
    }

    if (room.occupiedBeds >= room.capacity) {
      return res.status(400).json({ error: "هذه الغرفة ممتلئة بالكامل ولا تتوفر بها أسرّة شاغرة" });
    }

    if (bedNo) {
      // Check if bed is already occupied in that room
      const isBedTaken = db.students.some((s: Student) => s.roomId === roomId && s.bedNo === Number(bedNo) && s.status !== 'transferred');
      if (isBedTaken) {
        return res.status(400).json({ error: `السرير رقم (${bedNo}) في هذه الغرفة محجوز بالفعل لطالب آخر` });
      }
    }
  }

  // Generate Student ID ST-100X
  const lastId = db.students.reduce((max: number, s: Student) => {
    const num = parseInt(s.id.split("-")[1]);
    return num > max ? num : max;
  }, 1000);
  const newId = `ST-${lastId + 1}`;

  const newStudent: Student = {
    id: newId,
    fullName,
    nationality,
    passportNo,
    passportExpiry,
    residencyNo,
    residencyExpiry,
    status: "active",
    buildingId,
    roomId: roomId || "",
    bedNo: bedNo ? Number(bedNo) : 0,
    phone: phone || "",
    email: email || "",
    college: college || "",
    department: department || "",
    province: province || "",
    apartment: apartment || (room ? (room.apartment || "") : ""),
    studyStage: studyStage || "",
    studyType: studyType || "",
    grantType: grantType || "",
    gender: gender || "male",
    passportDocUrl: `https://drive.google.com/file/d/1passport_${newId}_sim/view`,
    residencyDocUrl: `https://drive.google.com/file/d/1residency_${newId}_sim/view`,
    personalPhoto: personalPhoto || "",
    uploadedDocs: uploadedDocs || {},
    createdAt: new Date().toISOString()
  };

  db.students.push(newStudent);

  // Update room occupancy if room was assigned
  if (room) {
    room.occupiedBeds += 1;
  }

  writeDB(db);

  logAction(
    "إضافة طالب جديد",
    requesterUsername || "النظام",
    requesterRole || "housing_manager",
    `تم تسجيل طالب وافد جديد: ${fullName} الرقم الجامعي: ${newId} في المبنى ${buildingId}` + (room ? `، الغرفة ${room.roomNumber}، سرير رقم ${bedNo}` : " (بدون تخصيص غرفة بعد)")
  );

  res.status(201).json(newStudent);
});

app.put("/api/students/:id", (req, res) => {
  const studentId = req.params.id;
  const {
    fullName,
    nationality,
    passportNo,
    passportExpiry,
    residencyNo,
    residencyExpiry,
    status,
    buildingId,
    roomId,
    bedNo,
    phone,
    email,
    college,
    department,
    province,
    apartment,
    studyStage,
    studyType,
    grantType,
    gender,
    personalPhoto,
    uploadedDocs,
    requesterUsername,
    requesterRole
  } = req.body;

  const db = readDB();
  const studentIdx = db.students.findIndex((s: Student) => s.id === studentId);
  if (studentIdx === -1) {
    return res.status(404).json({ error: "بيانات الطالب غير موجودة" });
  }

  const oldStudent = db.students[studentIdx];

  // Prevent duplicate student name or passport number (excluding the current student being updated)
  const searchName = (fullName || oldStudent.fullName).trim().toLowerCase();
  const searchPassport = (passportNo || oldStudent.passportNo).trim().toLowerCase();
  
  const isDuplicateUpdate = db.students.some((s: Student) => 
    s.id !== studentId && (
      s.fullName.trim().toLowerCase() === searchName || 
      s.passportNo.trim().toLowerCase() === searchPassport
    )
  );
  if (isDuplicateUpdate) {
    const existing = db.students.find((s: Student) => 
      s.id !== studentId && (
        s.fullName.trim().toLowerCase() === searchName || 
        s.passportNo.trim().toLowerCase() === searchPassport
      )
    );
    const reason = existing.fullName.trim().toLowerCase() === searchName 
      ? `اسم الطالب مكرر ومسجل بالفعل في النظام باسم (${existing.fullName})` 
      : `رقم جواز السفر مكرر ومسجل بالفعل للطالب (${existing.fullName})`;
    return res.status(400).json({ error: `تكرار غير مسموح: ${reason}` });
  }

  const oldRoomId = oldStudent.roomId;
  const oldBedNo = oldStudent.bedNo;

  // If room/building/bed changed, we must validate availability
  const newRoomId = roomId !== undefined ? roomId : oldRoomId;
  const newBedNo = bedNo !== undefined ? Number(bedNo) : oldBedNo;

  if (newRoomId !== oldRoomId || newBedNo !== oldBedNo) {
    // If a new room is assigned or changed
    if (newRoomId) {
      const room = db.rooms.find((r: Room) => r.id === newRoomId);
      if (!room) {
        return res.status(404).json({ error: "الغرفة المحددة غير موجودة" });
      }

      if (newRoomId !== oldRoomId && room.occupiedBeds >= room.capacity) {
        return res.status(400).json({ error: "الغرفة الجديدة ممتلئة بالكامل" });
      }

      if (newBedNo) {
        const isBedTaken = db.students.some((s: Student) => s.id !== studentId && s.roomId === newRoomId && s.bedNo === newBedNo && s.status !== 'transferred');
        if (isBedTaken) {
          return res.status(400).json({ error: `السرير رقم (${newBedNo}) في الغرفة المحددة محجوز بالفعل لطالب آخر` });
        }
      }

      // Adjust old room occupancy if it was set
      if (oldRoomId) {
        const oldRoom = db.rooms.find((r: Room) => r.id === oldRoomId);
        if (oldRoom) {
          oldRoom.occupiedBeds = Math.max(0, oldRoom.occupiedBeds - 1);
        }
      }

      // Adjust new room occupancy
      if (newRoomId !== oldRoomId) {
        room.occupiedBeds += 1;
      }
    } else {
      // Room was cleared/unassigned
      if (oldRoomId) {
        const oldRoom = db.rooms.find((r: Room) => r.id === oldRoomId);
        if (oldRoom) {
          oldRoom.occupiedBeds = Math.max(0, oldRoom.occupiedBeds - 1);
        }
      }
    }
  }

  // If status is changed to 'transferred' (منقول)، we free up the bed
  if (status === 'transferred' && oldStudent.status !== 'transferred') {
    const rId = newRoomId || oldRoomId;
    if (rId) {
      const oldRoom = db.rooms.find((r: Room) => r.id === rId);
      if (oldRoom) {
        oldRoom.occupiedBeds = Math.max(0, oldRoom.occupiedBeds - 1);
      }
    }
  } else if (status !== 'transferred' && oldStudent.status === 'transferred') {
    // Re-occupying a bed
    const rId = newRoomId || oldRoomId;
    if (rId) {
      const currentRoom = db.rooms.find((r: Room) => r.id === rId);
      if (currentRoom) {
        currentRoom.occupiedBeds += 1;
      }
    }
  }

  let updatedStudent: Student;

  if (requesterRole === "housing_manager") {
    // housing_manager can only modify apartment, roomId, buildingId, bedNo
    updatedStudent = {
      ...oldStudent,
      buildingId: buildingId !== undefined ? buildingId : oldStudent.buildingId,
      roomId: roomId !== undefined ? roomId : oldStudent.roomId,
      apartment: apartment !== undefined ? apartment : oldStudent.apartment,
      bedNo: bedNo !== undefined ? Number(bedNo) : oldStudent.bedNo,
    };
  } else {
    // admin and student_affairs can modify everything
    updatedStudent = {
      ...oldStudent,
      fullName: fullName || oldStudent.fullName,
      nationality: nationality || oldStudent.nationality,
      passportNo: passportNo || oldStudent.passportNo,
      passportExpiry: passportExpiry || oldStudent.passportExpiry,
      residencyNo: residencyNo || oldStudent.residencyNo,
      residencyExpiry: residencyExpiry || oldStudent.residencyExpiry,
      status: status || oldStudent.status,
      buildingId: buildingId || oldStudent.buildingId,
      roomId: roomId !== undefined ? roomId : oldStudent.roomId,
      bedNo: bedNo !== undefined ? Number(bedNo) : oldStudent.bedNo,
      phone: phone !== undefined ? phone : oldStudent.phone,
      email: email !== undefined ? email : oldStudent.email,
      college: college !== undefined ? college : oldStudent.college,
      department: department !== undefined ? department : oldStudent.department,
      province: province !== undefined ? province : oldStudent.province,
      apartment: apartment !== undefined ? apartment : oldStudent.apartment,
      studyStage: studyStage !== undefined ? studyStage : oldStudent.studyStage,
      studyType: studyType !== undefined ? studyType : oldStudent.studyType,
      grantType: grantType !== undefined ? grantType : oldStudent.grantType,
      gender: gender !== undefined ? gender : oldStudent.gender,
      personalPhoto: personalPhoto !== undefined ? personalPhoto : oldStudent.personalPhoto,
      uploadedDocs: uploadedDocs !== undefined ? uploadedDocs : oldStudent.uploadedDocs
    };
  }

  db.students[studentIdx] = updatedStudent;
  writeDB(db);

  logAction(
    "تعديل بيانات طالب",
    requesterUsername || "النظام",
    requesterRole || "housing_manager",
    `تم تعديل بيانات الطالب ${updatedStudent.fullName} (${studentId}). الحالة الجديدة: ${updatedStudent.status}`
  );

  res.json(updatedStudent);
});

app.delete("/api/students/:id", (req, res) => {
  const studentId = req.params.id;
  const { requesterUsername, requesterRole } = req.query;

  // Check roles: Admin and student_affairs can delete completely
  if (requesterRole !== "admin" && requesterRole !== "student_affairs") {
    return res.status(403).json({ error: "لا تملك الصلاحية الكافية لحذف الطلاب نهائياً. هذه الصلاحية لمدير النظام أو مسؤول شعبة الإسكان فقط." });
  }

  const db = readDB();
  const studentIdx = db.students.findIndex((s: Student) => s.id === studentId);
  if (studentIdx === -1) {
    return res.status(404).json({ error: "بيانات الطالب غير موجودة" });
  }

  const student = db.students[studentIdx];
  const roomId = student.roomId;

  // Free the bed
  const room = db.rooms.find((r: Room) => r.id === roomId);
  if (room) {
    room.occupiedBeds = Math.max(0, room.occupiedBeds - 1);
  }

  db.students.splice(studentIdx, 1);
  writeDB(db);

  logAction(
    "حذف ملف طالب",
    (requesterUsername as string) || "مدير النظام",
    "admin",
    `تم حذف ملف الطالب ${student.fullName} (${studentId}) نهائياً من النظام وتفريغ السرير الخاص به.`
  );

  res.json({ success: true, message: "تم حذف ملف الطالب بنجاح" });
});

// 4. Buildings & Rooms Endpoints
app.get("/api/buildings", (req, res) => {
  const db = readDB();
  res.json(db.buildings);
});

app.get("/api/rooms", (req, res) => {
  const db = readDB();
  res.json(db.rooms);
});

// 5. Leave Requests Endpoints
app.get("/api/leaves", (req, res) => {
  const db = readDB();
  res.json(db.leaveRequests);
});

app.post("/api/leaves", (req, res) => {
  const { studentId, type, startDate, endDate, reason, requesterUsername, requesterRole } = req.body;

  if (!studentId || !type || !startDate || !endDate || !reason) {
    return res.status(400).json({ error: "جميع تفاصيل طلب الإجازة مطلوبة" });
  }

  const db = readDB();
  const student = db.students.find((s: Student) => s.id === studentId);
  if (!student) {
    return res.status(404).json({ error: "الطالب المحدد غير موجود في قاعدة البيانات" });
  }

  const newRequest: LeaveRequest = {
    id: `LR-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    studentId,
    studentName: student.fullName,
    buildingId: student.buildingId,
    type,
    startDate,
    endDate,
    status: "pending",
    reason,
    createdAt: new Date().toISOString()
  };

  db.leaveRequests.unshift(newRequest);
  writeDB(db);

  logAction(
    "تقديم طلب مغادرة جديد",
    requesterUsername || "أمين المجمع",
    requesterRole || "housing_manager",
    `تم تسجيل طلب مغادرة (${type}) بانتظار الموافقة للطالب ${student.fullName} من تاريخ ${startDate} إلى ${endDate}`
  );

  res.status(201).json(newRequest);
});

app.put("/api/leaves/:id/status", (req, res) => {
  const requestId = req.params.id;
  const { status, requesterUsername, requesterRole } = req.body;

  if (requesterRole !== "student_affairs" && requesterRole !== "admin") {
    return res.status(403).json({ error: "هذا الإجراء يتطلب صلاحيات شعبة الإسكان أو مدير النظام" });
  }

  if (status !== "approved" && status !== "rejected") {
    return res.status(400).json({ error: "حالة الطلب غير صالحة" });
  }

  const db = readDB();
  const requestIdx = db.leaveRequests.findIndex((l: LeaveRequest) => l.id === requestId);
  if (requestIdx === -1) {
    return res.status(404).json({ error: "طلب المغادرة غير موجود" });
  }

  const request = db.leaveRequests[requestIdx];
  request.status = status;
  request.approvedBy = requesterUsername;

  // Business Logic: If approved, change student status automatically to 'leave'
  if (status === "approved") {
    const studentIdx = db.students.findIndex((s: Student) => s.id === request.studentId);
    if (studentIdx !== -1) {
      db.students[studentIdx].status = "leave";
    }
  }

  writeDB(db);

  logAction(
    status === "approved" ? "الموافقة على طلب مغادرة" : "رفض طلب مغادرة",
    requesterUsername,
    requesterRole,
    `تم ${status === "approved" ? "الموافقة على" : "رفض"} طلب المغادرة رقم ${requestId} للطالب ${request.studentName} بواسطة ${requesterUsername}`
  );

  res.json(request);
});

// 6. Attendance Logs Endpoints
app.get("/api/attendance", (req, res) => {
  const db = readDB();
  res.json(db.attendance);
});

app.post("/api/attendance", (req, res) => {
  const { logs, recordedBy, date, requesterRole } = req.body;

  if (!logs || !Array.isArray(logs) || !recordedBy || !date) {
    return res.status(400).json({ error: "تفاصيل سجل الحضور والغياب غير مكتملة" });
  }

  const db = readDB();
  const savedLogs: AttendanceLog[] = [];
  const warnings: string[] = [];

  for (const logItem of logs) {
    const { studentId, status, notes } = logItem;
    const student = db.students.find((s: Student) => s.id === studentId);
    if (!student) continue;

    // RULE 1: Prevent recording "absent" or "present" if student's current status is "leave"
    if (student.status === "leave" && (status === "absent" || status === "present")) {
      return res.status(400).json({
        error: `منع تسجيل الحضور أو الغياب للطالب (${student.fullName}) لأن لديه حالة مغادرة/إجازة فعالة في النظام.`
      });
    }

    const existingLogIndex = db.attendance.findIndex((att: any) => att.studentId === studentId && att.date === date);
    if (existingLogIndex !== -1) {
      db.attendance[existingLogIndex].status = status;
      db.attendance[existingLogIndex].notes = notes || "";
      db.attendance[existingLogIndex].recordedBy = recordedBy;
      db.attendance[existingLogIndex].createdAt = new Date().toISOString();
      savedLogs.push(db.attendance[existingLogIndex]);
    } else {
      const newLog: AttendanceLog = {
        id: `ATT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        studentId,
        studentName: student.fullName,
        buildingId: student.buildingId,
        roomId: student.roomId,
        date,
        status,
        notes: notes || "",
        recordedBy,
        createdAt: new Date().toISOString()
      };
      db.attendance.push(newLog);
      savedLogs.push(newLog);
    }

    // If student is absent, check repeat absences threshold (>= 3 absences)
    if (status === "absent") {
      const studentAbsencesCount = db.attendance.filter((att: AttendanceLog) => att.studentId === studentId && att.status === "absent").length;
      if (studentAbsencesCount >= 3) {
        warnings.push(`تنبيه غياب متكرر: الطالب ${student.fullName} سجل غيابه لليوم رقم ${studentAbsencesCount}. يرجى اتخاذ الإجراء اللازم وإشعار شعبة الإسكان.`);
      }
    }
  }

  writeDB(db);

  logAction(
    "تسجيل حضور وغياب يومي",
    recordedBy,
    requesterRole || "supervisor",
    `تم تسجيل غياب وحضور لعدد ${savedLogs.length} طلاب لتاريخ ${date}. التنبيهات الصادرة: ${warnings.length}`
  );

  res.status(201).json({ logs: savedLogs, warnings });
});

// 7. Audit Logs Endpoint
app.get("/api/audit-logs", (req, res) => {
  const db = readDB();
  res.json(db.auditLogs);
});

// 8. Custom Lookups Endpoint (Configuration of dynamic options)
app.get("/api/lookups", (req, res) => {
  const db = readDB();
  res.json({
    countries: db.countries || [],
    colleges: db.colleges || [],
    departments: db.departments || [],
    provinces: db.provinces || [],
    apartments: db.apartments || [],
    buildings: db.buildings || [],
    rooms: db.rooms || [],
    stages: db.stages || [],
    studyTypes: db.studyTypes || [],
    grantTypes: db.grantTypes || [],
    requiredDocuments: db.requiredDocuments || []
  });
});

app.post("/api/lookups", (req, res) => {
  const { countries, colleges, departments, provinces, apartments, buildings, rooms, stages, studyTypes, grantTypes, requiredDocuments, requesterUsername, requesterRole } = req.body;
  const db = readDB();
  
  if (countries) db.countries = countries;
  if (colleges) db.colleges = colleges;
  if (departments) db.departments = departments;
  if (provinces) db.provinces = provinces;
  if (apartments) db.apartments = apartments;
  if (buildings) db.buildings = buildings;
  if (rooms) db.rooms = rooms;
  if (stages) db.stages = stages;
  if (studyTypes) db.studyTypes = studyTypes;
  if (grantTypes) db.grantTypes = grantTypes;
  if (requiredDocuments) db.requiredDocuments = requiredDocuments;
  
  writeDB(db);
  logAction("تحديث خيارات الحقول", requesterUsername || "مسؤول شعبة الإسكان", requesterRole || "student_affairs", "تم تحديث خيارات الحقول والمعاجم في النظام.");
  res.json({ success: true });
});

// 9. Accounts (Users) Management
app.get("/api/users", (req, res) => {
  const db = readDB();
  res.json(db.users || []);
});

app.post("/api/users", (req, res) => {
  const { username, fullName, password, role, buildingId, buildingIds, isActive, permissions, requesterUsername, requesterRole } = req.body;
  if (!username || !fullName || !password || !role) {
    return res.status(400).json({ error: "جميع تفاصيل الحساب مطلوبة" });
  }
  
  const db = readDB();
  const cleanUser = username.trim().toLowerCase();
  if (db.users.some((u: any) => u.username.toLowerCase() === cleanUser)) {
    return res.status(400).json({ error: "اسم المستخدم هذا مسجل بالفعل في النظام" });
  }
  
  const passwordHash = crypto.createHash("sha256").update(password.trim()).digest("hex");
  
  // Default permissions if none provided
  const defaultPermissions = permissions || (
    role === 'admin' ? ['manage_students', 'manage_lookups', 'manage_accounts', 'view_reports', 'view_audit_logs', 'manage_rooms', 'record_attendance', 'manage_leaves'] :
    role === 'student_affairs' ? ['manage_students', 'manage_lookups', 'manage_accounts', 'view_reports', 'view_audit_logs'] :
    role === 'housing_manager' ? ['view_students', 'manage_leaves', 'view_reports'] :
    role === 'supervisor' ? ['view_students', 'record_attendance', 'view_reports'] : []
  );

  const newUser = {
    id: `USR-${Date.now()}`,
    username: cleanUser,
    fullName,
    passwordHash,
    role,
    buildingId: buildingId || undefined,
    buildingIds: buildingIds || [],
    isActive: isActive !== undefined ? isActive : true,
    permissions: defaultPermissions
  };
  
  db.users.push(newUser);
  writeDB(db);
  
  logAction("إنشاء حساب مستخدم", requesterUsername || "مسؤول شعبة الإسكان", requesterRole || "student_affairs", `تم إنشاء حساب مستخدم جديد: ${fullName} بصلاحية ${role}`);
  res.json(newUser);
});

app.put("/api/users/:id", (req, res) => {
  const userId = req.params.id;
  const { username, fullName, password, role, buildingId, buildingIds, isActive, permissions, requesterUsername, requesterRole } = req.body;
  
  const db = readDB();
  const idx = db.users.findIndex((u: any) => u.id === userId);
  if (idx === -1) {
    return res.status(404).json({ error: "المستخدم غير موجود" });
  }
  
  const u = db.users[idx];
  
  if (username) {
    const cleanUser = username.trim().toLowerCase();
    if (cleanUser !== u.username.toLowerCase()) {
      if (db.users.some((x: any) => x.id !== userId && x.username.toLowerCase() === cleanUser)) {
        return res.status(400).json({ error: "اسم المستخدم الجديد مسجل بالفعل لمستخدم آخر" });
      }
      u.username = cleanUser;
    }
  }
  
  if (fullName) u.fullName = fullName.trim();
  if (role) u.role = role;
  
  if (buildingId !== undefined) {
    u.buildingId = buildingId || undefined;
  }
  if (buildingIds !== undefined) {
    u.buildingIds = buildingIds || [];
  }
  
  if (isActive !== undefined) {
    if (u.username === 'admin' && isActive === false) {
      return res.status(400).json({ error: "لا يمكن إيقاف حساب المدير الرئيسي للنظام" });
    }
    u.isActive = isActive;
  }
  
  if (permissions !== undefined) {
    u.permissions = permissions;
  }
  
  if (password && password.trim().length > 0) {
    u.passwordHash = crypto.createHash("sha256").update(password.trim()).digest("hex");
  }
  
  db.users[idx] = u;
  writeDB(db);
  
  logAction(
    "تعديل حساب مستخدم", 
    requesterUsername || "مسؤول شعبة الإسكان", 
    requesterRole || "student_affairs", 
    `تم تعديل حساب المستخدم: ${u.fullName} (الحالة: ${u.isActive !== false ? 'نشط' : 'موقوف'})`
  );
  
  const { passwordHash: _, ...safeUser } = u;
  res.json(safeUser);
});

app.delete("/api/users/:id", (req, res) => {
  const userId = req.params.id;
  const { requesterUsername, requesterRole } = req.query;
  const db = readDB();
  
  const idx = db.users.findIndex((u: any) => u.id === userId);
  if (idx === -1) {
    return res.status(404).json({ error: "المستخدم غير موجود" });
  }
  
  const u = db.users[idx];
  if (u.username === 'admin') {
    return res.status(400).json({ error: "لا يمكن حذف حساب المدير الرئيسي" });
  }
  
  db.users.splice(idx, 1);
  writeDB(db);
  
  logAction("حذف حساب مستخدم", (requesterUsername as string) || "مسؤول شعبة الإسكان", (requesterRole as string) || "student_affairs", `تم حذف حساب المستخدم: ${u.fullName}`);
  res.json({ success: true });
});

// 10. Student Departures and Returns Registration
app.post("/api/leaves/depart", (req, res) => {
  const {
    studentId,
    departureType, // 'inside' | 'outside'
    startDate,
    durationDays, // for inside
    passportDelivered, // for outside
    approvalLetter, // for inside
    destination, // for inside
    hostName, // for inside
    hostProvince, // for inside
    hostAddress, // for inside
    hostPhone, // for inside
    reason,
    requesterUsername,
    requesterRole
  } = req.body;

  if (!studentId || !departureType || !startDate) {
    return res.status(400).json({ error: "بيانات المغادرة الأساسية مطلوبة" });
  }

  const db = readDB();
  const studentIdx = db.students.findIndex((s: Student) => s.id === studentId);
  if (studentIdx === -1) {
    return res.status(404).json({ error: "الطالب غير موجود" });
  }

  const student = db.students[studentIdx];
  student.status = "leave"; // Set student status as leave (departed)

  // Calculate estimated end date based on duration
  let endDate = startDate;
  if (departureType === 'inside' && durationDays) {
    const start = new Date(startDate);
    start.setDate(start.getDate() + Number(durationDays));
    endDate = start.toISOString().split('T')[0];
  } else {
    // Outside Iraq, let's default to a larger duration like 30 days or custom
    const start = new Date(startDate);
    start.setDate(start.getDate() + 30);
    endDate = start.toISOString().split('T')[0];
  }

  const newDeparture: LeaveRequest = {
    id: `LR-${Date.now()}`,
    studentId,
    studentName: student.fullName,
    buildingId: student.buildingId,
    type: departureType === 'outside' ? 'other' : 'weekend',
    startDate,
    endDate,
    status: "approved",
    reason: reason || (departureType === 'outside' ? "مغادرة خارج العراق" : "مغادرة داخل العراق"),
    approvedBy: requesterUsername || "أمين المجمع",
    createdAt: new Date().toISOString(),
    departureType,
    passportDelivered: departureType === 'outside' ? !!passportDelivered : false,
    approvalLetter: departureType === 'inside' ? approvalLetter : "",
    destination: departureType === 'inside' ? destination : "",
    hostName: departureType === 'inside' ? hostName : "",
    hostProvince: departureType === 'inside' ? hostProvince : "",
    hostAddress: departureType === 'inside' ? hostAddress : "",
    hostPhone: departureType === 'inside' ? hostPhone : "",
    durationDays: departureType === 'inside' ? Number(durationDays) : 30
  };

  db.leaveRequests.unshift(newDeparture);
  writeDB(db);

  logAction(
    "تسجيل مغادرة طالب",
    requesterUsername || "أمين المجمع",
    requesterRole || "housing_manager",
    `تم تسجيل مغادرة الطالب ${student.fullName} (${departureType === 'outside' ? 'خارج العراق' : 'داخل العراق'}) من مجمع ${student.buildingId}`
  );

  res.status(201).json({ success: true, departure: newDeparture });
});

app.post("/api/leaves/return", (req, res) => {
  const { studentId, actualReturnDate, requesterUsername, requesterRole } = req.body;
  
  if (!studentId || !actualReturnDate) {
    return res.status(400).json({ error: "معلومات العودة غير مكتملة" });
  }

  const db = readDB();
  const studentIdx = db.students.findIndex((s: Student) => s.id === studentId);
  if (studentIdx === -1) {
    return res.status(404).json({ error: "الطالب غير موجود" });
  }

  const student = db.students[studentIdx];
  student.status = "active"; // Bring him back to dorms

  // Find the latest approved departure for this student that has no actualReturnDate
  const departure = db.leaveRequests.find((l: LeaveRequest) => l.studentId === studentId && l.status === 'approved' && !l.actualReturnDate);
  if (departure) {
    departure.actualReturnDate = actualReturnDate;
  }

  writeDB(db);

  logAction(
    "تسجيل عودة طالب",
    requesterUsername || "أمين المجمع",
    requesterRole || "housing_manager",
    `تم تسجيل عودة الطالب ${student.fullName} إلى مجمع ${student.buildingId} في تاريخ ${actualReturnDate}`
  );

  res.json({ success: true });
});

// ---------------------- Dev Server & Production serving ----------------------

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
