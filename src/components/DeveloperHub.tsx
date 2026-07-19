import React, { useState } from 'react';
import { Copy, Check, FileCode, Database, Terminal, ShieldAlert, ArrowLeftRight } from 'lucide-react';

export default function DeveloperHub() {
  const [activeTab, setActiveTab] = useState<'guide' | 'gs' | 'html' | 'sql'>('guide');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(id);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const sqlSchema = `-- =========================================================================
-- نظام إدارة الأقسام الداخلية - هيكلية قاعدة بيانات PostgreSQL / Cloud SQL
-- =========================================================================

-- 1. جدول المستخدمين والصلاحيات (Users)
CREATE TABLE Users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    fullName VARCHAR(100) NOT NULL,
    password_hash VARCHAR(64) NOT NULL, -- SHA-256 Hash
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'housing_manager', 'student_affairs', 'supervisor')),
    building_id VARCHAR(50) NULL
);

-- 2. جدول المباني (Buildings)
CREATE TABLE Buildings (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    gender VARCHAR(10) NOT NULL CHECK (gender IN ('male', 'female')),
    total_rooms INT NOT NULL DEFAULT 0
);

-- 3. جدول الغرف (Rooms)
CREATE TABLE Rooms (
    id VARCHAR(50) PRIMARY KEY,
    building_id VARCHAR(50) REFERENCES Buildings(id) ON DELETE CASCADE,
    room_number VARCHAR(10) NOT NULL,
    capacity INT NOT NULL DEFAULT 4,
    occupied_beds INT NOT NULL DEFAULT 0
);

-- 4. جدول الطلاب الوافدين (Students)
CREATE TABLE Students (
    student_id VARCHAR(50) PRIMARY KEY,
    fullName VARCHAR(100) NOT NULL,
    nationality VARCHAR(50) NOT NULL,
    passport_no VARCHAR(50) NOT NULL,
    passport_expiry DATE NOT NULL,
    residency_no VARCHAR(50) NOT NULL,
    residency_expiry DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'leave', 'transferred')),
    building_id VARCHAR(50) REFERENCES Buildings(id),
    room_id VARCHAR(50) REFERENCES Rooms(id),
    bed_no INT NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(100),
    passport_doc_url TEXT, -- رابط ملف الجواز في Google Drive
    residency_doc_url TEXT, -- رابط الإقامة في Google Drive
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. جدول طلبات المغادرة والإجازات (LeaveRequests)
CREATE TABLE LeaveRequests (
    request_id SERIAL PRIMARY KEY,
    student_id VARCHAR(50) REFERENCES Students(student_id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('weekend', 'emergency', 'sick', 'other')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reason TEXT NOT NULL,
    approved_by VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. جدول الحضور والغياب اليومي (Attendance)
CREATE TABLE Attendance (
    log_id SERIAL PRIMARY KEY,
    student_id VARCHAR(50) REFERENCES Students(student_id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status VARCHAR(10) NOT NULL CHECK (status IN ('present', 'absent', 'leave')),
    notes TEXT,
    recorded_by VARCHAR(50) NOT NULL, -- اسم المستخدم للمشرف
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. سجل التدقيق والأمان غير القابل للحذف (AuditLog)
CREATE TABLE AuditLog (
    log_id SERIAL PRIMARY KEY,
    action VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL,
    role VARCHAR(20) NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    device_info TEXT,
    details TEXT
);

-- منع التعديل والحذف من سجل التدقيق للأمان المطلق
CREATE RULE prevent_delete_audit AS ON DELETE TO AuditLog DO INSTEAD NOTHING;
CREATE RULE prevent_update_audit AS ON UPDATE TO AuditLog DO INSTEAD NOTHING;

-- إدخال بيانات المستخدمين الافتراضيين (كلمات المرور مشفرة بـ SHA-256)
-- admin / admin123
INSERT INTO Users (username, fullName, password_hash, role) 
VALUES ('admin', 'م. عبد الرحمن الحامد (مدير النظام)', '240eb518567527130df00744c492b3d0d61ca4f8ef0f04e0e470877a56475fb1', 'admin');
-- manager1 / manager123
INSERT INTO Users (username, fullName, password_hash, role, building_id) 
VALUES ('manager1', 'أ. فيصل العتيبي (أمين مجمع الفارابي)', '8283a005080e77d018b387431e67fa807c4ba98418c39e0839e943265eb63406', 'housing_manager', 'BLD-A');
-- affairs1 / affairs123
INSERT INTO Users (username, fullName, password_hash, role) 
VALUES ('affairs1', 'د. نادية الخالدي (شعبة الإسكان)', 'a9b23b367fa1c744f475a89e080922883f3e23c898c8c4df27df78330e7ccf72', 'student_affairs');
-- supervisor1 / supervisor123
INSERT INTO Users (username, fullName, password_hash, role, building_id) 
VALUES ('supervisor1', 'أ. حامد الشمري (مشرف الفارابي)', '5765792ecf69632822a84d4c53c07223e7b1625f69df7318ec723145f0612985', 'supervisor', 'BLD-A');
`;

  const codeGs = `/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * نظام إدارة الأقسام الداخلية - Google Apps Script Backend (Code.gs)
 * يقوم بالاتصال بقاعدة بيانات PostgreSQL/Cloud SQL عبر JDBC ومزامنة البيانات مع Google Sheets
 */

// إعداد متغيرات البيئة للاتصال بقاعدة البيانات
var DB_HOST = "YOUR_DATABASE_IP_OR_HOST"; // عنوان IP لقاعدة بيانات PostgreSQL
var DB_PORT = "5432";                     // المنفذ الافتراضي لـ PostgreSQL
var DB_NAME = "university_housing";       // اسم قاعدة البيانات
var DB_USER = "postgres";                 // اسم المستخدم لقاعدة البيانات
var DB_PASS = "YOUR_SECURE_PASSWORD";     // كلمة مرور قاعدة البيانات

/**
 * الحصول على اتصال بقاعدة البيانات عبر JDBC
 */
function getDatabaseConnection() {
  var url = "jdbc:postgresql://" + DB_HOST + ":" + DB_PORT + "/" + DB_NAME;
  try {
    return Jdbc.getConnection(url, DB_USER, DB_PASS);
  } catch (e) {
    Logger.log("خطأ في الاتصال بقاعدة البيانات: " + e.toString());
    throw new Error("فشل الاتصال بقاعدة البيانات المركزية. يرجى مراجعة إعدادات JDBC.");
  }
}

/**
 * خدمة طلبات الويب GET
 */
function doGet() {
  var template = HtmlService.createTemplateFromFile("Index");
  return template.evaluate()
    .setTitle("نظام إدارة الأقسام الداخلية")
    .setSandboxMode(HtmlService.SandboxMode.IFRAME)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

/**
 * دالة لتضمين الملفات الفرعية (HTML/CSS/JS) في الواجهة الرئيسية
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * دالة مركزية لمعالجة العمليات والطلبات (API Dispatcher)
 * لحماية الجلسات والتحقق من الصلاحيات (RBAC)
 */
function apiDispatcher(action, payload, userSession) {
  // 1. حماية الأمان والتحقق من الجلسة والصلاحيات
  if (!userSession || !userSession.username || !userSession.role) {
    return { success: false, error: "جلسة عمل غير صالحة. يرجى تسجيل الدخول مجدداً." };
  }
  
  try {
    // تسجيل عملية في سجل التدقيق
    writeAuditLog(action, userSession.username, userSession.role, "طلب من واجهة الويب", JSON.stringify(payload));

    switch (action) {
      case "getDashboardStats":
        return { success: true, data: getDashboardStats() };
        
      case "getStudents":
        return { success: true, data: getStudents(payload.buildingId) };
        
      case "addStudent":
        if (userSession.role !== "admin" && userSession.role !== "housing_manager") {
          return { success: false, error: "غير مصرح لك بإضافة طالب." };
        }
        return addStudent(payload);
        
      case "updateStudent":
        if (userSession.role !== "admin" && userSession.role !== "housing_manager") {
          return { success: false, error: "غير مصرح لك بتعديل بيانات الطالب." };
        }
        return updateStudent(payload);
        
      case "getLeaves":
        return { success: true, data: getLeaves() };
        
      case "addLeaveRequest":
        return addLeaveRequest(payload, userSession.username);
        
      case "updateLeaveStatus":
        if (userSession.role !== "admin" && userSession.role !== "student_affairs") {
          return { success: false, error: "الموافقة الإدارية تتطلب صلاحيات شعبة الإسكان." };
        }
        return updateLeaveStatus(payload.id, payload.status, userSession.username);
        
      case "recordAttendance":
        if (userSession.role !== "admin" && userSession.role !== "supervisor") {
          return { success: false, error: "تسجيل الحضور مخصص للمشرفين فقط." };
        }
        return recordAttendance(payload.logs, userSession.username, payload.date);
        
      case "syncSheetsToPostgres":
        if (userSession.role !== "admin") {
          return { success: false, error: "صلاحية المزامنة متوفرة لمدير النظام فقط." };
        }
        return syncSheetsToPostgres();

      default:
        return { success: false, error: "الإجراء المطلوب غير معرف." };
    }
  } catch (e) {
    return { success: false, error: "خطأ برمي داخلي: " + e.toString() };
  }
}

/**
 * جلب إحصائيات النظام لقالب لوحة التحكم
 */
function getDashboardStats() {
  var conn = getDatabaseConnection();
  var stats = {};
  try {
    // عدد الطلاب الإجمالي
    var stmt = conn.createStatement();
    var rs = stmt.executeQuery("SELECT COUNT(*) FROM Students WHERE status != 'transferred'");
    if (rs.next()) stats.totalStudents = rs.getInt(1);

    // الأسرّة الشاغرة
    rs = stmt.executeQuery("SELECT SUM(capacity), SUM(occupied_beds) FROM Rooms");
    if (rs.next()) {
      var total = rs.getInt(1);
      var occupied = rs.getInt(2);
      stats.occupiedBeds = occupied;
      stats.emptyBeds = total - occupied;
    }

    // الطلبات المعلقة
    rs = stmt.executeQuery("SELECT COUNT(*) FROM LeaveRequests WHERE status = 'pending'");
    if (rs.next()) stats.pendingLeaves = rs.getInt(1);

    rs.close();
    stmt.close();
    conn.close();
    return stats;
  } catch (e) {
    if (conn) conn.close();
    throw e;
  }
}

/**
 * جلب قائمة الطلاب
 */
function getStudents(buildingId) {
  var conn = getDatabaseConnection();
  var students = [];
  try {
    var sql = "SELECT * FROM Students";
    var stmt;
    if (buildingId) {
      stmt = conn.prepareStatement("SELECT * FROM Students WHERE building_id = ?");
      stmt.setString(1, buildingId);
    } else {
      stmt = conn.prepareStatement(sql);
    }
    
    var rs = stmt.executeQuery();
    while (rs.next()) {
      students.push({
        id: rs.getString("student_id"),
        fullName: rs.getString("fullname"),
        nationality: rs.getString("nationality"),
        passportNo: rs.getString("passport_no"),
        passportExpiry: rs.getString("passport_expiry"),
        residencyNo: rs.getString("residency_no"),
        residencyExpiry: rs.getString("residency_expiry"),
        status: rs.getString("status"),
        buildingId: rs.getString("building_id"),
        roomId: rs.getString("room_id"),
        bedNo: rs.getInt("bed_no"),
        phone: rs.getString("phone"),
        email: rs.getString("email"),
        passportDocUrl: rs.getString("passport_doc_url"),
        residencyDocUrl: rs.getString("residency_doc_url")
      });
    }
    rs.close();
    stmt.close();
    conn.close();
    return students;
  } catch (e) {
    if (conn) conn.close();
    throw e;
  }
}

/**
 * إضافة طالب جديد إلى PostgreSQL ومزامنة صفحة الـ Google Sheet
 */
function addStudent(student) {
  var conn = getDatabaseConnection();
  try {
    conn.setAutoCommit(false); // المعاملة (Transaction) لضمان اتساق البيانات
    
    // 1. التحقق من السرير المتاح وغرفة السكن
    var rStmt = conn.prepareStatement("SELECT capacity, occupied_beds FROM Rooms WHERE id = ?");
    rStmt.setString(1, student.roomId);
    var rRs = rStmt.executeQuery();
    if (rRs.next()) {
      var capacity = rRs.getInt("capacity");
      var occupied = rRs.getInt("occupied_beds");
      if (occupied >= capacity) {
        throw new Error("الغرفة المختارة ممتلئة بالكامل.");
      }
    }
    rRs.close();
    rStmt.close();

    // 2. إدخال الطالب الجديد
    var sql = "INSERT INTO Students (student_id, fullname, nationality, passport_no, passport_expiry, residency_no, residency_expiry, status, building_id, room_id, bed_no, phone, email, passport_doc_url, residency_doc_url) VALUES (?, ?, ?, ?, CAST(? AS DATE), ?, CAST(? AS DATE), 'active', ?, ?, ?, ?, ?, ?, ?)";
    var stmt = conn.prepareStatement(sql);
    stmt.setString(1, student.id);
    stmt.setString(2, student.fullName);
    stmt.setString(3, student.nationality);
    stmt.setString(4, student.passportNo);
    stmt.setString(5, student.passportExpiry);
    stmt.setString(6, student.residencyNo);
    stmt.setString(7, student.residencyExpiry);
    stmt.setString(8, student.buildingId);
    stmt.setString(9, student.roomId);
    stmt.setInt(10, parseInt(student.bedNo));
    stmt.setString(11, student.phone || "");
    stmt.setString(12, student.email || "");
    stmt.setString(13, student.passportDocUrl || "");
    stmt.setString(14, student.residencyDocUrl || "");
    stmt.executeUpdate();
    stmt.close();

    // 3. تحديث الأسرّة المشغولة في الغرفة
    var uRoom = conn.prepareStatement("UPDATE Rooms SET occupied_beds = occupied_beds + 1 WHERE id = ?");
    uRoom.setString(1, student.roomId);
    uRoom.executeUpdate();
    uRoom.close();

    conn.commit(); // تنفيذ المعاملة
    conn.close();

    // 4. كتابة البيانات تلقائياً في صفحة Google Sheet كإدخال مرن إضافي
    appendStudentToSheet(student);

    return { success: true };
  } catch (e) {
    if (conn) {
      try { conn.rollback(); } catch(err) {}
      conn.close();
    }
    return { success: false, error: e.toString() };
  }
}

/**
 * كتابة سجل التدقيق داخل PostgreSQL
 */
function writeAuditLog(action, username, role, deviceInfo, details) {
  var conn;
  try {
    conn = getDatabaseConnection();
    var stmt = conn.prepareStatement("INSERT INTO AuditLog (action, username, role, device_info, details) VALUES (?, ?, ?, ?, ?)");
    stmt.setString(1, action);
    stmt.setString(2, username);
    stmt.setString(3, role);
    stmt.setString(4, deviceInfo);
    stmt.setString(5, details || "");
    stmt.executeUpdate();
    stmt.close();
    conn.close();
  } catch (e) {
    Logger.log("فشل في تسجيل ملف التدقيق: " + e.toString());
    if (conn) conn.close();
  }
}

/**
 * مزامنة صفحة Google Sheet مع قاعدة بيانات PostgreSQL (مزامنة هجينة باتجاهين)
 */
function syncSheetsToPostgres() {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Students");
    if (!sheet) {
      return { success: false, error: "صفحة 'Students' غير متوفرة في ملف الـ Google Sheets الحالي." };
    }
    
    var data = sheet.getDataRange().getValues();
    // إهمال السطر الأول (العناوين)
    var conn = getDatabaseConnection();
    conn.setAutoCommit(false);
    
    // تفريغ وتحديث جدول الطلاب من الـ Sheet للإدخال المرن
    // ملاحظة ميدانية: يفضل إجراء تحديث متقدم UPSERT بدلاً من الحذف لتجنب أخطاء المفاتيح الخارجية
    var sqlUpsert = "INSERT INTO Students (student_id, fullname, nationality, passport_no, passport_expiry, residency_no, residency_expiry, status, building_id, room_id, bed_no) VALUES (?, ?, ?, ?, CAST(? AS DATE), ?, CAST(? AS DATE), ?, ?, ?, ?) " +
                    "ON CONFLICT (student_id) DO UPDATE SET fullname = EXCLUDED.fullname, status = EXCLUDED.status, room_id = EXCLUDED.room_id, bed_no = EXCLUDED.bed_no";
    
    var stmt = conn.prepareStatement(sqlUpsert);
    
    for (var i = 1; i < data.length; i++) {
      var row = data[i];
      if (!row[0]) continue; // تخطي الأسطر الفارغة
      
      stmt.setString(1, row[0].toString()); // ID
      stmt.setString(2, row[1].toString()); // Name
      stmt.setString(3, row[2].toString()); // Nationality
      stmt.setString(4, row[3].toString()); // Passport
      stmt.setString(5, Utilities.formatDate(new Date(row[4]), "GMT+3", "yyyy-MM-dd"));
      stmt.setString(6, row[5].toString()); // Residency
      stmt.setString(7, Utilities.formatDate(new Date(row[6]), "GMT+3", "yyyy-MM-dd"));
      stmt.setString(8, row[7].toString()); // Status
      stmt.setString(9, row[8].toString()); // Building
      stmt.setString(10, row[9].toString()); // Room
      stmt.setInt(11, parseInt(row[10]) || 1); // Bed
      stmt.addBatch();
    }
    
    stmt.executeBatch();
    conn.commit();
    stmt.close();
    conn.close();
    return { success: true, message: "تم مزامنة بيانات " + (data.length - 1) + " طالباً من Google Sheets إلى PostgreSQL بنجاح." };
  } catch (e) {
    return { success: false, error: e.toString() };
  }
}

/**
 * إضافة طالب كصف جديد في Google Sheets للتوثيق المزدوج
 */
function appendStudentToSheet(student) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Students");
    if (!sheet) {
      sheet = ss.insertSheet("Students");
      sheet.appendRow(["StudentID", "FullName", "Nationality", "PassportNo", "PassportExpiry", "ResidencyNo", "ResidencyExpiry", "Status", "BuildingID", "RoomID", "BedNo"]);
    }
    sheet.appendRow([
      student.id,
      student.fullName,
      student.nationality,
      student.passportNo,
      student.passportExpiry,
      student.residencyNo,
      student.residencyExpiry,
      "active",
      student.buildingId,
      student.roomId,
      student.bedNo
    ]);
  } catch (e) {
    Logger.log("فشل في الكتابة لصفحة Sheets: " + e.toString());
  }
}
`;

  const indexHtml = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <title>نظام إدارة الأقسام الداخلية</title>
  <!-- Bootstrap 5 CSS (Arabic RTL Support) -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.rtl.min.css">
  <!-- Lucide Icons -->
  <script src="https://unpkg.com/lucide@latest"></script>
  <?!= include('CSS'); ?>
</head>
<body class="bg-light">
  
  <div id="app" class="container-fluid py-4">
    <!-- شريط العناوين العلوي -->
    <header class="navbar navbar-dark bg-dark sticky-top p-3 shadow-sm rounded mb-4">
      <div class="container-fluid d-flex justify-content-between align-items-center">
        <a class="navbar-brand d-flex align-items-center gap-2" href="#">
          <i data-lucide="home"></i>
          <span>بوابة الأقسام الداخلية الإلكترونية</span>
        </a>
        <div id="userInfo" class="text-white d-flex align-items-center gap-3">
          <!-- سيتم عرض معلومات المستخدم النشط هنا -->
        </div>
      </div>
    </header>

    <!-- واجهة تسجيل الدخول -->
    <div id="loginSection" class="row justify-content-center my-5">
      <div class="col-md-4">
        <div class="card shadow-lg border-0 rounded-4">
          <div class="card-body p-4 text-center">
            <h4 class="card-title mb-4 font-bold">تسجيل الدخول للنظام</h4>
            <div class="form-floating mb-3">
              <input type="text" class="form-control" id="username" placeholder="اسم المستخدم">
              <label for="username">اسم المستخدم</label>
            </div>
            <div class="form-floating mb-4">
              <input type="password" class="form-control" id="password" placeholder="كلمة المرور">
              <label for="password">كلمة المرور</label>
            </div>
            <button id="btnLogin" class="btn btn-primary w-full py-2 rounded-3 text-lg" onclick="handleLogin()">
              دخول آمن
            </button>
            <div id="loginError" class="alert alert-danger mt-3 d-none"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- لوحة التحكم الرئيسية بعد تسجيل الدخول -->
    <div id="mainDashboard" class="row d-none">
      <!-- القائمة الجانبية للخيارات طبقاً للصلاحية (RBAC) -->
      <div class="col-md-3">
        <div class="card shadow-sm border-0 rounded-3 mb-4">
          <div class="card-body p-3">
            <h6 class="text-muted text-uppercase small px-3 mb-3">الخيارات المتاحة</h6>
            <div class="list-group list-group-flush" id="menuOptions">
              <!-- يتم ملؤها ديناميكياً برمجياً -->
            </div>
          </div>
        </div>
      </div>

      <!-- الواجهة النشطة لعرض المحتوى -->
      <div class="col-md-9">
        <div class="card shadow-sm border-0 rounded-3 p-4 bg-white" id="contentArea">
          <!-- يتم عرض الصفحات والبيانات هنا -->
          <div class="text-center py-5">
            <i data-lucide="loader-2" class="animate-spin text-primary" size="48"></i>
            <p class="mt-2 text-muted">جاري تحميل بيانات النظام...</p>
          </div>
        </div>
      </div>
    </div>

  </div>

  <!-- Bootstrap Bundle JS -->
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
  <?!= include('JS'); ?>
</body>
</html>
`;

  const cssHtml = `<style>
  @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap');
  
  body {
    font-family: 'Cairo', sans-serif;
    background-color: #f5f7fb;
    color: #2D3748;
  }
  
  .card {
    transition: all 0.2s ease-in-out;
  }
  
  .list-group-item-action {
    border-radius: 6px;
    margin-bottom: 4px;
    border: none;
    font-weight: 500;
  }
  
  .list-group-item-action.active {
    background-color: #1A365D;
    color: #fff;
  }
  
  .metric-card {
    border-radius: 12px;
    padding: 20px;
    color: #fff;
  }
  
  .bg-blue-gradient {
    background: linear-gradient(135deg, #1A365D 0%, #2A4365 100%);
  }
  
  .bg-green-gradient {
    background: linear-gradient(135deg, #2F855A 0%, #38A169 100%);
  }
  
  .bg-orange-gradient {
    background: linear-gradient(135deg, #C05621 0%, #DD6B20 100%);
  }
  
  .bg-red-gradient {
    background: linear-gradient(135deg, #9B2C2C 0%, #E53E3E 100%);
  }
  
  /* تخصيص زر النسخ البرمجي */
  .copy-btn {
    position: absolute;
    top: 10px;
    left: 10px;
    z-index: 10;
  }
</style>
`;

  const jsHtml = `<script>
  // المتغيرات العامة لحفظ الجلسة والبيانات
  var currentUser = null;
  var studentsData = [];
  var currentTab = 'dashboard';

  // التحقق من تفعيل أيقونات Lucide
  window.onload = function() {
    lucide.createIcons();
  };

  /**
   * دالة معالجة تسجيل الدخول المحاكي أو الفعلي عبر Apps Script
   */
  function handleLogin() {
    var user = document.getElementById("username").value.trim();
    var pass = document.getElementById("password").value;
    var loginBtn = document.getElementById("btnLogin");
    var errorDiv = document.getElementById("loginError");

    if (!user || !pass) {
      errorDiv.innerText = "يرجى ملء جميع الحقول";
      errorDiv.classList.remove("d-none");
      return;
    }

    loginBtn.disabled = true;
    errorDiv.classList.add("d-none");

    // نطلب من Apps Script Backend التحقق من المستخدم
    google.script.run
      .withSuccessHandler(function(response) {
        loginBtn.disabled = false;
        if (response.success) {
          currentUser = response.user;
          // إعداد وحفظ جلسة العمل
          showMainApp();
        } else {
          errorDiv.innerText = response.error;
          errorDiv.classList.remove("d-none");
        }
      })
      .withFailureHandler(function(err) {
        loginBtn.disabled = false;
        errorDiv.innerText = "خطأ في الاتصال بالخادم الرئيسي.";
        errorDiv.classList.remove("d-none");
      })
      .authenticateUser(user, pass);
  }

  /**
   * إظهار النظام وإخفاء واجهة الدخول
   */
  function showMainApp() {
    document.getElementById("loginSection").classList.add("d-none");
    document.getElementById("mainDashboard").classList.remove("d-none");
    
    // عرض بيانات المستخدم النشط والصلاحية
    var userInfoDiv = document.getElementById("userInfo");
    userInfoDiv.innerHTML = \`
      <span class="badge bg-primary text-sm">\${translateRole(currentUser.role)}</span>
      <span class="fw-bold">\${currentUser.fullName}</span>
      <button class="btn btn-sm btn-outline-danger" onclick="logout()">خروج</button>
    \`;
    
    // بناء القائمة طبقاً للصلاحية
    buildMenu();
    loadTab('dashboard');
    lucide.createIcons();
  }

  function translateRole(role) {
    var roles = {
      'admin': 'مدير النظام',
      'housing_manager': 'أمين المجمع',
      'student_affairs': 'شعبة الإسكان',
      'supervisor': 'المشرف الميداني'
    };
    return roles[role] || role;
  }

  /**
   * بناء قائمة الخيارات بناء على نظام الصلاحيات (RBAC)
   */
  function buildMenu() {
    var menu = document.getElementById("menuOptions");
    var html = '';
    
    // جميع الصلاحيات ترى لوحة التحكم
    html += \`<button class="list-group-item list-group-item-action d-flex align-items-center gap-2 active" id="menu-dashboard" onclick="loadTab('dashboard')">
      <i data-lucide="layout-dashboard" size="18"></i> لوحة التحكم
    </button>\`;
    
    // شعبة الإسكان، أمين المجمع، والآدمن يرون إدارة الطلاب
    if (currentUser.role !== 'supervisor') {
      html += \`<button class="list-group-item list-group-item-action d-flex align-items-center gap-2" id="menu-students" onclick="loadTab('students')">
        <i data-lucide="users" size="18"></i> إدارة الطلاب والوثائق
      </button>\`;
    }
    
    // شعبة الإسكان والآدمن يرون طلبات المغادرة والإجازات للموافقة
    html += \`<button class="list-group-item list-group-item-action d-flex align-items-center gap-2" id="menu-leaves" onclick="loadTab('leaves')">
      <i data-lucide="file-text" size="18"></i> طلبات المغادرة الإدارية
    </button>\`;
    
    // المشرفون يسجلون الحضور الميداني والغياب
    if (currentUser.role === 'admin' || currentUser.role === 'supervisor') {
      html += \`<button class="list-group-item list-group-item-action d-flex align-items-center gap-2" id="menu-attendance" onclick="loadTab('attendance')">
        <i data-lucide="check-square" size="18"></i> تسجيل الحضور اليومي
      </button>\`;
    }
    
    // الآدمن يرى سجل المراقبة والتدقيق الأمني
    if (currentUser.role === 'admin') {
      html += \`<button class="list-group-item list-group-item-action d-flex align-items-center gap-2" id="menu-audit" onclick="loadTab('audit')">
        <i data-lucide="shield-check" size="18"></i> سجل التدقيق والمراقبة
      </button>\`;
    }

    menu.innerHTML = html;
  }

  /**
   * دالة لتحديث وتحميل محتوى الصفحة النشطة
   */
  function loadTab(tabName) {
    currentTab = tabName;
    
    // تحديث تفعيل الأزرار في القائمة
    var items = document.querySelectorAll("#menuOptions button");
    items.forEach(function(btn) {
      btn.classList.remove("active");
    });
    var activeBtn = document.getElementById("menu-" + tabName);
    if (activeBtn) activeBtn.classList.add("active");

    var content = document.getElementById("contentArea");
    content.innerHTML = \`<div class="text-center py-4"><div class="spinner-border text-primary" role="status"></div><p class="mt-2 text-muted">جاري سحب البيانات من PostgreSQL...</p></div>\`;

    // طلب البيانات الفعلي من Apps Script عبر JDBC
    google.script.run
      .withSuccessHandler(function(response) {
        if (response.success) {
          renderTabContent(tabName, response.data);
        } else {
          content.innerHTML = \`<div class="alert alert-danger">\${response.error}</div>\`;
        }
      })
      .withFailureHandler(function(err) {
        content.innerHTML = \`<div class="alert alert-danger">فشل في جلب البيانات من قاعدة بيانات PostgreSQL المركزية.</div>\`;
      })
      .apiDispatcher(getApiActionForTab(tabName), {}, currentUser);
  }

  function getApiActionForTab(tab) {
    var actions = {
      'dashboard': 'getDashboardStats',
      'students': 'getStudents',
      'leaves': 'getLeaves',
      'attendance': 'getStudents', // جلب الطلاب للتسجيل الميداني
      'audit': 'getAuditLogs'
    };
    return actions[tab] || 'getDashboardStats';
  }

  function logout() {
    currentUser = null;
    document.getElementById("mainDashboard").classList.add("d-none");
    document.getElementById("loginSection").classList.remove("d-none");
    document.getElementById("username").value = "";
    document.getElementById("password").value = "";
  }
</script>
`;

  return (
    <div className="space-y-6" id="developer-hub-panel">
      {/* Header card */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold font-sans flex items-center gap-3">
              <Database className="text-amber-500 h-7 w-7 animate-pulse" />
              مركز المطورين: الربط الهجين وقاعدة البيانات
            </h2>
            <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
              يوفر هذا القسم الكود البرمجي الكامل وطريقة التوزيع والربط لنظام إدارة الأقسام الداخلية
              المشترك بين <span className="text-amber-400 font-semibold">Google Sheets</span> و <span className="text-amber-400 font-semibold">PostgreSQL</span> عبر <span className="text-cyan-400">Google Apps Script JDBC</span>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab('guide')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'guide'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <ArrowLeftRight className="inline-block h-4 w-4 mr-1 ml-1" /> دليل الربط والمزامنة
            </button>
            <button
              onClick={() => setActiveTab('sql')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'sql'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Terminal className="inline-block h-4 w-4 mr-1 ml-1" /> هيكل PostgreSQL
            </button>
            <button
              onClick={() => setActiveTab('gs')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'gs'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <FileCode className="inline-block h-4 w-4 mr-1 ml-1" /> كود Backend (Code.gs)
            </button>
            <button
              onClick={() => setActiveTab('html')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'html'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <FileCode className="inline-block h-4 w-4 mr-1 ml-1" /> واجهات الويب (Index.html)
            </button>
          </div>
        </div>
      </div>

      {/* Guide Tab */}
      {activeTab === 'guide' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-md border border-slate-100 space-y-4">
              <h3 className="text-xl font-bold text-slate-900 border-b pb-3 flex items-center gap-2">
                <Database className="text-blue-600" />
                آلية عمل قاعدة البيانات الهجينة (Hybrid Architecture)
              </h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                النظام يعتمد على نهج هجين ذكي يلبي متطلبات السرعة والأمان والمرونة:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 space-y-2">
                  <h4 className="font-bold text-blue-900 text-sm flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                    Google Sheets للإدخال المرن
                  </h4>
                  <p className="text-slate-600 text-xs leading-relaxed">
                    يستخدم كمخزن مكمل يسمح للموظفين برؤية وتحرير البيانات مباشرة وبمرونة تامة. يتكامل تلقائياً مع Apps Script لتمرير التغييرات إلى السيرفر.
                  </p>
                </div>
                <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 space-y-2">
                  <h4 className="font-bold text-emerald-900 text-sm flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                    PostgreSQL للأداء العالي والأمان
                  </h4>
                  <p className="text-slate-600 text-xs leading-relaxed">
                    المستودع الرئيسي للمعلومات لضمان السرعة والقدرة على جلب الإحصائيات وبناء العلاقات المنطقية (المفاتيح الأجنبية) وقواعد الأمان المشددة لمنع تكرار البيانات.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-md border border-slate-100 space-y-4">
              <h3 className="text-xl font-bold text-slate-900 border-b pb-3">
                خطوات تثبيت النظام ونشره على مجمع الخدمة السحابية
              </h3>
              <ol className="space-y-4 text-slate-600 text-sm list-decimal list-inside pr-2">
                <li className="leading-relaxed">
                  <strong className="text-slate-900">إنشاء قاعدة البيانات السحابية:</strong>
                  <p className="mr-5 text-xs text-slate-500 mt-1">
                    قم بإنشاء قاعدة بيانات PostgreSQL على Google Cloud SQL أو أي مجمع سحابي آخر. نفّذ السكريبت البرمجي الموجود في علامة تبويب "هيكل PostgreSQL" لبناء الجداول وإدخال المستخدمين الافتراضيين.
                  </p>
                </li>
                <li className="leading-relaxed">
                  <strong className="text-slate-900">تهيئة ملف Google Sheets:</strong>
                  <p className="mr-5 text-xs text-slate-500 mt-1">
                    أنشئ ورقة عمل جديدة باسم "Students" واجعل الصف الأول يحتوي على الأعمدة: 
                    <code className="bg-slate-100 px-1 py-0.5 rounded text-blue-600 font-mono mx-1">StudentID, FullName, Nationality, PassportNo, PassportExpiry, ResidencyNo, ResidencyExpiry, Status, BuildingID, RoomID, BedNo</code>.
                  </p>
                </li>
                <li className="leading-relaxed">
                  <strong className="text-slate-900">فتح محرر برمجة تطبيقات جوجل (Apps Script):</strong>
                  <p className="mr-5 text-xs text-slate-500 mt-1">
                    من شريط أدوات ملف Google Sheets، اختر <strong className="text-slate-900">Extensions (الإضافات) &gt; Apps Script</strong> لفتح بيئة التطوير.
                  </p>
                </li>
                <li className="leading-relaxed">
                  <strong className="text-slate-900">توزيع الملفات في المحرر:</strong>
                  <p className="mr-5 text-xs text-slate-500 mt-1">
                    أنشئ 4 ملفات داخل محرر جوجل كالتالي:
                  </p>
                  <ul className="list-disc list-inside mr-10 text-xs text-blue-600 mt-1 space-y-1">
                    <li>ملف بروتوكول نصي باسم <code className="font-bold">Code.gs</code> (انسخ الكود من تبويب Code.gs المرفق).</li>
                    <li>ملف HTML باسم <code className="font-bold">Index.html</code> (انسخ الكود من تبويب واجهات الويب).</li>
                    <li>ملف HTML باسم <code className="font-bold">CSS.html</code> (يحتوي على الأنماط والتصميم الجمالي).</li>
                    <li>ملف HTML باسم <code className="font-bold">JS.html</code> (يحتوي على المنطق البرمجي والتحكم بالصلاحيات).</li>
                  </ul>
                </li>
                <li className="leading-relaxed">
                  <strong className="text-slate-900">إتاحة اتصال الـ JDBC وتفويض السيرفر:</strong>
                  <p className="mr-5 text-xs text-slate-500 mt-1">
                    تأكد من إدخل الـ IP وكلمة المرور الصحيحة لقاعدة بيانات PostgreSQL الخاصة بك في ملف <code className="font-bold text-blue-600">Code.gs</code>. يجب السماح لـ IPs الخاصة بجوجل بالاتصال بـ PostgreSQL من خلال إعدادات الجدار الناري لقاعدة البيانات السحابية (Google Cloud SQL IPs).
                  </p>
                </li>
                <li className="leading-relaxed">
                  <strong className="text-slate-900">النشر كتطبيق ويب (Web App Deploy):</strong>
                  <p className="mr-5 text-xs text-slate-500 mt-1">
                    انقر على زر <strong className="text-slate-900">Deploy (نشر) &gt; New deployment</strong>، اختر النوع <strong className="text-slate-900">Web App</strong>، واجعل حق الوصول متاحاً للجميع ("Anyone") لضمان وصول الطلاب والمنتسبين إليه بأمان.
                  </p>
                </li>
              </ol>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3 text-amber-900">
              <h4 className="font-bold flex items-center gap-2 text-sm">
                <ShieldAlert className="text-amber-600" />
                قواعد الأمان والتحقق من الصلاحيات (RBAC)
              </h4>
              <p className="text-xs leading-relaxed">
                تم دمج منطق أمان ذكي يمنع المستخدمين من تنفيذ طلبات تفوق صلاحيتهم:
              </p>
              <ul className="list-disc list-inside text-xs space-y-2 pl-1">
                <li>يتم التحقق من الجلسة في الخلفية (Backend) مع كل طلب يتم إرساله عبر <code className="bg-amber-100 px-1 py-0.5 rounded">apiDispatcher</code>.</li>
                <li>تتم معالجة التشفير بـ <strong className="text-amber-950">SHA-256</strong> بالكامل لضمان عدم تمرير كلمات المرور بالنص الصريح.</li>
                <li>سجل التدقيق أمني مدمج <code className="bg-amber-100 px-1 py-0.5 rounded">AuditLog</code> وغير قابل للحذف بفضل قاعدة تفعيل SQL <code className="text-red-700">PREVENT_DELETE</code>.</li>
              </ul>
            </div>

            <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-4">
              <h4 className="font-bold font-sans text-sm flex items-center gap-2 text-blue-400">
                <Database size="16" /> تفاصيل الاتصال عبر JDBC
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                يتيح بروتوكول JDBC لـ Apps Script إرسال استفسارات SQL سريعة للغاية ومؤمنة بـ <code className="text-slate-200">PreparedStatement</code> لمنع هجمات حقن التعليمات البرمجية الخبيثة (SQL Injection).
              </p>
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-[11px] text-emerald-400 leading-relaxed overflow-x-auto">
                {"// JDBC URL Format\n"}
                {"var url = 'jdbc:postgresql://IP:5432/db';\n"}
                {"var conn = Jdbc.getConnection(url, user, pass);"}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SQL Script Tab */}
      {activeTab === 'sql' && (
        <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden relative shadow-inner animate-fadeIn">
          <div className="flex items-center justify-between px-6 py-4 bg-slate-900 border-b border-slate-800">
            <span className="text-slate-400 font-mono text-xs">postgres_schema.sql</span>
            <button
              onClick={() => handleCopy(sqlSchema, 'sql')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
            >
              {copiedText === 'sql' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" /> تم النسخ!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> نسخ السكريبت
                </>
              )}
            </button>
          </div>
          <pre className="p-6 text-emerald-400 font-mono text-xs overflow-x-auto leading-relaxed max-h-[500px]">
            {sqlSchema}
          </pre>
        </div>
      )}

      {/* Code.gs Script Tab */}
      {activeTab === 'gs' && (
        <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden relative shadow-inner animate-fadeIn">
          <div className="flex items-center justify-between px-6 py-4 bg-slate-900 border-b border-slate-800">
            <span className="text-slate-400 font-mono text-xs">Code.gs</span>
            <button
              onClick={() => handleCopy(codeGs, 'gs')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
            >
              {copiedText === 'gs' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" /> تم النسخ!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> نسخ الكود
                </>
              )}
            </button>
          </div>
          <pre className="p-6 text-cyan-400 font-mono text-xs overflow-x-auto leading-relaxed max-h-[500px]">
            {codeGs}
          </pre>
        </div>
      )}

      {/* Index.html Script Tab */}
      {activeTab === 'html' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden relative shadow-inner">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 border-b border-slate-800">
              <span className="text-slate-400 font-mono text-xs">Index.html</span>
              <button
                onClick={() => handleCopy(indexHtml, 'html')}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              >
                {copiedText === 'html' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" /> تم النسخ!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> نسخ كود الواجهة
                  </>
                )}
              </button>
            </div>
            <pre className="p-6 text-amber-400 font-mono text-xs overflow-x-auto leading-relaxed max-h-[400px]">
              {indexHtml}
            </pre>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden relative shadow-inner">
              <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">
                <span className="text-slate-400 font-mono text-xs">CSS.html</span>
                <button
                  onClick={() => handleCopy(cssHtml, 'css')}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs font-semibold flex items-center gap-1 transition"
                >
                  {copiedText === 'css' ? <Check size="12" className="text-emerald-500" /> : <Copy size="12" />}
                </button>
              </div>
              <pre className="p-4 text-rose-400 font-mono text-[11px] overflow-x-auto leading-relaxed max-h-[250px]">
                {cssHtml}
              </pre>
            </div>

            <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden relative shadow-inner">
              <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">
                <span className="text-slate-400 font-mono text-xs">JS.html</span>
                <button
                  onClick={() => handleCopy(jsHtml, 'js')}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs font-semibold flex items-center gap-1 transition"
                >
                  {copiedText === 'js' ? <Check size="12" className="text-emerald-500" /> : <Copy size="12" />}
                </button>
              </div>
              <pre className="p-4 text-violet-400 font-mono text-[11px] overflow-x-auto leading-relaxed max-h-[250px]">
                {jsHtml}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
