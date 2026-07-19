export type UserRole = 'admin' | 'housing_manager' | 'student_affairs' | 'supervisor';

export interface User {
  id: string;
  username: string;
  fullName: string;
  passwordHash: string; // SHA-256 Simulated Hash
  role: UserRole;
  buildingId?: string; // If housing_manager or supervisor is assigned to a specific building
  buildingIds?: string[]; // Multiple buildings assignment
  isActive?: boolean; // هل الحساب نشط أم موقوف
  permissions?: string[]; // مصفوفة الصلاحيات المخصصة
}

export interface Student {
  id: string; // StudentID (e.g. 'ST-1011')
  fullName: string;
  nationality: string;
  passportNo: string;
  passportExpiry: string; // YYYY-MM-DD
  residencyNo: string;
  residencyExpiry: string; // YYYY-MM-DD
  status: 'active' | 'leave' | 'transferred'; // active = بالسكن, leave = مجاز/مغادر, transferred = منقول
  buildingId: string;
  roomId: string;
  bedNo?: number;
  phone: string;
  email: string;
  passportDocUrl: string; // Google Drive simulated link
  residencyDocUrl: string; // Google Drive simulated link
  createdAt: string;
  personalPhoto?: string; // Base64 image
  uploadedDocs?: { [docTypeId: string]: { fileName: string; fileUrl: string; uploadedAt: string } };
  // New specific fields:
  college?: string; // الكلية
  department?: string; // القسم العلمي
  province?: string; // المحافظة
  apartment?: string; // الشقة
  studyStage?: string; // المرحلة الدراسية
  studyType?: string; // نوع الدراسة
  grantType?: string; // نوع المنحة
  gender?: 'male' | 'female'; // جنس الطالب
}

export interface Building {
  id: string;
  name: string;
  gender: 'male' | 'female';
  totalRooms: number;
}

export interface Room {
  id: string;
  buildingId: string;
  roomNumber: string;
  capacity: number; // Max beds
  occupiedBeds: number; // Number of assigned students
  apartment?: string; // الشقة
}

export interface LeaveRequest {
  id: string;
  studentId: string;
  studentName: string;
  buildingId: string;
  type: 'weekend' | 'emergency' | 'sick' | 'other';
  startDate: string;
  endDate: string;
  status: 'pending' | 'approved' | 'rejected';
  reason: string;
  approvedBy?: string; // User who approved/rejected
  createdAt: string;
  // Specific departure fields:
  departureType?: 'inside' | 'outside'; // داخل العراق أو خارجه
  passportDelivered?: boolean; // تم تسليم جواز السفر
  approvalLetter?: string; // بيانات كتاب الموافقة (للداخلي)
  destination?: string; // تفاصيل الوجهة المغادر لها (للداخلي)
  hostName?: string; // اسم الشخص المغادر إليه ثلاثي (للداخلي)
  hostProvince?: string; // محافظة الشخص المغادر إليه (للداخلي)
  hostAddress?: string; // عنوان الشخص المغادر إليه (للداخلي)
  hostPhone?: string; // رقم هاتف الشخص المغادر إليه (للداخلي)
  durationDays?: number; // مدة المغادرة باليوم
  actualReturnDate?: string; // تاريخ العودة الفعلي
}

export interface AttendanceLog {
  id: string;
  studentId: string;
  studentName: string;
  buildingId: string;
  roomId: string;
  date: string; // YYYY-MM-DD
  status: 'present' | 'absent' | 'leave'; // حاضر, غائب, مجاز
  notes?: string;
  recordedBy: string; // Username of Supervisor
  createdAt: string;
}

export interface AuditLog {
  id: string;
  action: string;
  user: string;
  role: UserRole;
  timestamp: string;
  deviceInfo: string;
  details?: string;
}
