import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface StudentRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  class: string;
  rollNumber: string;
  dateOfBirth: string;
  address: string;
  parentName: string;
  parentPhone: string;
  admissionDate: string;
  status: 'active' | 'inactive';
  gender: 'Female' | 'Male' | 'Other';
  bloodGroup?: string;
}

export interface TeacherRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  subject: string; // Single assigned subject per teacher
  homeroomClass?: string; // Single class assigned as Class Teacher
  assignedClasses: string[];
  experienceYears: number;
  qualification: string;
  joiningDate: string;
  salary: number;
  status: 'active' | 'on-leave' | 'inactive';
}

export interface ClassRecord {
  id: string;
  name: string;
  section: string;
  classKey: string; // e.g. 'Class 10A'
  subject: string;
  teacher: string;
  capacity: number;
  room: string;
  status: 'active' | 'inactive';
  description?: string;
}

export type AttendanceStatus = 'present' | 'late' | 'half-day' | 'absent';

export interface AttendanceEntry {
  studentId: string;
  classKey: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  markedBy: string; // Class Teacher or Admin name
  remarks?: string;
}

export interface ExamRecord {
  id: string;
  title: string;
  term: string;
  grade?: number; // Grade-level scheduling (e.g., 10, 9, 8)
  classKey: string; // e.g., 'Grade 10'
  subject: string;
  date: string;
  maxMarks: number;
  passingMarks: number;
  status: 'upcoming' | 'completed';
  marksLocked?: boolean;
  marksSavedBy?: string;
}

export interface MarksUnlockRequest {
  id: string;
  examId: string;
  examTitle: string;
  gradeLabel: string;
  subject: string;
  requestedBy: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  respondedAt?: string;
}

export interface MarkEntry {
  examId: string;
  studentId: string;
  marks: number;
  remarks?: string;
}

export interface TimetableSlot {
  id: string;
  classKey: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  period: number; // 1..6
  startTime: string;
  endTime: string;
  subject: string;
  teacher: string;
  room: string;
  tone: 'sage' | 'blue' | 'amber' | 'violet' | 'rose' | 'teal';
}

export interface FeeInvoice {
  id: string;
  invoiceNo: string;
  studentId: string;
  category: 'Tuition' | 'Transport' | 'Lab & Library' | 'Examination' | 'Sports & Activity';
  term: string;
  amount: number;
  dueDate: string;
  paidDate?: string;
  paymentMethod?: 'UPI' | 'Card' | 'Bank Transfer' | 'Cash';
  status: 'paid' | 'pending' | 'overdue';
}

export interface NoticeRecord {
  id: string;
  title: string;
  content: string;
  category: 'Academic' | 'Event' | 'Exam' | 'Holiday' | 'Urgent';
  audience: 'All' | 'Teachers' | 'Students' | 'Parents';
  date: string;
  eventDate?: string;
  pinned: boolean;
  author: string;
}

export interface ActivityItem {
  id: string;
  initials: string;
  tone: 'sage' | 'blue' | 'peach' | 'violet';
  title: string;
  detail: string;
  timestamp: string;
  read: boolean;
}

export interface SchoolProfile {
  name: string;
  code: string;
  academicYear: string;
  term: string;
  email: string;
  phone: string;
  website: string;
  principal: string;
  address: string;
  established: string;
}

export interface SubstitutionRequest {
  id: string;
  requestType?: 'cover' | 'borrow' | 'broadcast'; // 'cover' = give my lecture, 'borrow' = ask for colleague's lecture to finish portion, 'broadcast' = admin notice to all free class teachers
  classKey: string;
  date: string; // YYYY-MM-DD
  period: number;
  subject: string; // period's original subject (or 'Free Period')
  requestedSubject?: string; // requester's subject when borrowing/claiming for portion
  fromTeacher: string; // requester (or absent teacher name for broadcast)
  toTeacher: string; // target teacher, or 'Broadcast (Free Teachers)' until claimed
  eligibleTeachers?: string[]; // free teachers who teach in that class (for broadcast)
  declinedBy?: string[]; // teachers who declined a broadcast notice
  initiatedByAdmin?: boolean;
  note?: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
  respondedAt?: string;
}

export interface TeacherAttendanceEntry {
  teacherId: string;
  date: string; // YYYY-MM-DD
  status: 'present' | 'late' | 'on-leave' | 'absent';
  checkIn?: string;
  remarks?: string;
}

export interface HolidayRecord {
  date: string; // YYYY-MM-DD
  title: string;
  markedBy: string;
}

export interface BusRoute {
  id: string;
  routeName: string;
  busNo: string;
  driverName: string;
  driverPhone: string;
  capacity: number;
  studentsCount: number;
  stops: string[];
  departureTime: string;
  status: 'on-route' | 'at-campus' | 'delayed' | 'parked';
}

export interface LibraryBook {
  id: string;
  isbn: string;
  title: string;
  author: string;
  category: string;
  copies: number;
  issuedToStudentId?: string;
  issuedToName?: string;
  dueDate?: string;
  status: 'available' | 'issued';
}

export interface SchoolState {
  profile: SchoolProfile;
  students: StudentRecord[];
  teachers: TeacherRecord[];
  teacherAttendance: TeacherAttendanceEntry[];
  classes: ClassRecord[];
  attendance: AttendanceEntry[];
  exams: ExamRecord[];
  marks: MarkEntry[];
  timetable: TimetableSlot[];
  fees: FeeInvoice[];
  notices: NoticeRecord[];
  activities: ActivityItem[];
  substitutions: SubstitutionRequest[];
  marksUnlockRequests: MarksUnlockRequest[];
  holidays: HolidayRecord[];
  busRoutes: BusRoute[];
  libraryBooks: LibraryBook[];
}

const STORAGE_KEY = 'nalanda_vidya_state_v12';

function localISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function todayISO(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return localISO(d);
}

function createInitialState(): SchoolState {
  const students: StudentRecord[] = [
    { id: 's1', name: 'Aarav Kulkarni', email: 'aarav.k@northstar.edu', phone: '+91 98230 11001', class: 'Class 10A', rollNumber: '10A-01', dateOfBirth: '2010-04-14', address: '14 Paud Road, Kothrud, Pune', parentName: 'Rajesh Kulkarni', parentPhone: '+91 98230 11002', admissionDate: '2022-06-10', status: 'active', gender: 'Male', bloodGroup: 'O+' },
    { id: 's2', name: 'Ananya Sharma', email: 'ananya.s@northstar.edu', phone: '+91 98230 11003', class: 'Class 10A', rollNumber: '10A-02', dateOfBirth: '2010-08-22', address: '22 Baner High St, Pune', parentName: 'Priya Sharma', parentPhone: '+91 98230 11004', admissionDate: '2022-06-10', status: 'active', gender: 'Female', bloodGroup: 'A+' },
    { id: 's3', name: 'Vihaan Deshmukh', email: 'vihaan.d@northstar.edu', phone: '+91 98230 11005', class: 'Class 10A', rollNumber: '10A-03', dateOfBirth: '2010-01-19', address: '8 Prabhat Road, Pune', parentName: 'Nitin Deshmukh', parentPhone: '+91 98230 11006', admissionDate: '2022-06-12', status: 'active', gender: 'Male', bloodGroup: 'B+' },
    { id: 's4', name: 'Diya Patel', email: 'diya.p@northstar.edu', phone: '+91 98230 11007', class: 'Class 10A', rollNumber: '10A-04', dateOfBirth: '2010-11-05', address: '45 Aundh Road, Pune', parentName: 'Kiran Patel', parentPhone: '+91 98230 11008', admissionDate: '2022-06-14', status: 'active', gender: 'Female', bloodGroup: 'AB+' },
    { id: 's5', name: 'Rohan Joshi', email: 'rohan.j@northstar.edu', phone: '+91 98230 11009', class: 'Class 10A', rollNumber: '10A-05', dateOfBirth: '2010-03-30', address: '19 Model Colony, Pune', parentName: 'Deepa Joshi', parentPhone: '+91 98230 11010', admissionDate: '2022-06-15', status: 'active', gender: 'Male', bloodGroup: 'O-' },
    { id: 's6', name: 'Meera Nair', email: 'meera.n@northstar.edu', phone: '+91 98230 11011', class: 'Class 10B', rollNumber: '10B-01', dateOfBirth: '2010-06-11', address: '7 Viman Nagar, Pune', parentName: 'Suresh Nair', parentPhone: '+91 98230 11012', admissionDate: '2022-06-18', status: 'active', gender: 'Female', bloodGroup: 'A+' },
    { id: 's7', name: 'Kabir Verma', email: 'kabir.v@northstar.edu', phone: '+91 98230 11013', class: 'Class 10B', rollNumber: '10B-02', dateOfBirth: '2010-09-17', address: '12 Kharadi Bypass, Pune', parentName: 'Neha Verma', parentPhone: '+91 98230 11014', admissionDate: '2022-06-20', status: 'active', gender: 'Male', bloodGroup: 'B+' },
    { id: 's8', name: 'Isha Mehta', email: 'isha.m@northstar.edu', phone: '+91 98230 11015', class: 'Class 10B', rollNumber: '10B-03', dateOfBirth: '2010-02-28', address: '31 Koregaon Park, Pune', parentName: 'Amit Mehta', parentPhone: '+91 98230 11016', admissionDate: '2022-06-22', status: 'active', gender: 'Female', bloodGroup: 'O+' },
    { id: 's9', name: 'Arjun Rao', email: 'arjun.r@northstar.edu', phone: '+91 98230 11017', class: 'Class 9A', rollNumber: '9A-01', dateOfBirth: '2011-05-03', address: '54 Shivajinagar, Pune', parentName: 'Sunita Rao', parentPhone: '+91 98230 11018', admissionDate: '2023-06-10', status: 'active', gender: 'Male', bloodGroup: 'A-' },
    { id: 's10', name: 'Saanvi Gupta', email: 'saanvi.g@northstar.edu', phone: '+91 98230 11019', class: 'Class 9A', rollNumber: '9A-02', dateOfBirth: '2011-07-12', address: '3 Deccan Gymkhana, Pune', parentName: 'Vivek Gupta', parentPhone: '+91 98230 11020', admissionDate: '2023-06-11', status: 'active', gender: 'Female', bloodGroup: 'O+' },
    { id: 's11', name: 'Reyansh Kapoor', email: 'reyansh.k@northstar.edu', phone: '+91 98230 11021', class: 'Class 9B', rollNumber: '9B-01', dateOfBirth: '2011-10-21', address: '88 Wakad Main Rd, Pune', parentName: 'Pooja Kapoor', parentPhone: '+91 98230 11022', admissionDate: '2023-06-14', status: 'active', gender: 'Male', bloodGroup: 'B+' },
    { id: 's12', name: 'Myra Iyer', email: 'myra.i@northstar.edu', phone: '+91 98230 11023', class: 'Class 9B', rollNumber: '9B-02', dateOfBirth: '2011-12-09', address: '26 Bavdhan Hill, Pune', parentName: 'Karthik Iyer', parentPhone: '+91 98230 11024', admissionDate: '2023-06-16', status: 'active', gender: 'Female', bloodGroup: 'AB-' },
    { id: 's13', name: 'Advait Singh', email: 'advait.s@northstar.edu', phone: '+91 98230 11025', class: 'Class 8A', rollNumber: '8A-01', dateOfBirth: '2012-04-02', address: '90 Magarpatta City, Pune', parentName: 'Vikram Singh', parentPhone: '+91 98230 11026', admissionDate: '2024-06-08', status: 'active', gender: 'Male', bloodGroup: 'O+' },
    { id: 's14', name: 'Tara Malhotra', email: 'tara.m@northstar.edu', phone: '+91 98230 11027', class: 'Class 8A', rollNumber: '8A-02', dateOfBirth: '2012-06-25', address: '17 Pashan Sus Rd, Pune', parentName: 'Ritu Malhotra', parentPhone: '+91 98230 11028', admissionDate: '2024-06-09', status: 'inactive', gender: 'Female', bloodGroup: 'A+' },
    { id: 's15', name: 'Devansh Joshi', email: 'devansh.j@northstar.edu', phone: '+91 98230 11029', class: 'Class 8B', rollNumber: '8B-01', dateOfBirth: '2012-09-14', address: '42 Hadapsar, Pune', parentName: 'Manish Joshi', parentPhone: '+91 98230 11030', admissionDate: '2024-06-11', status: 'active', gender: 'Male', bloodGroup: 'B-' },
  ];

  const teachers: TeacherRecord[] = [
    { id: 't1', name: 'Dr. Arvind Smith', email: 'arvind.smith@northstar.edu', phone: '+91 98111 20001', department: 'Mathematics', subject: 'Mathematics', homeroomClass: 'Class 10B', assignedClasses: ['Class 10A', 'Class 10B', 'Class 9A'], experienceYears: 14, qualification: 'Ph.D. Mathematics', joiningDate: '2017-07-01', salary: 88000, status: 'active' },
    { id: 't2', name: 'Sarah Chen', email: 'teacher@school.com', phone: '+91 98111 20002', department: 'Languages', subject: 'English', homeroomClass: 'Class 10A', assignedClasses: ['Class 10A', 'Class 10B', 'Class 9A'], experienceYears: 8, qualification: 'M.A. English, B.Ed', joiningDate: '2020-06-15', salary: 68000, status: 'active' },
    { id: 't3', name: 'Prof. Rajesh Patel', email: 'rajesh.patel@northstar.edu', phone: '+91 98111 20003', department: 'Sciences', subject: 'Physics', homeroomClass: 'Class 9B', assignedClasses: ['Class 10A', 'Class 9B'], experienceYears: 11, qualification: 'M.Sc. Physics', joiningDate: '2018-06-01', salary: 76000, status: 'active' },
    { id: 't4', name: 'Ms. Kavita Menon', email: 'kavita.menon@northstar.edu', phone: '+91 98111 20004', department: 'Sciences', subject: 'Chemistry', homeroomClass: 'Class 9A', assignedClasses: ['Class 10A', 'Class 10B', 'Class 9A'], experienceYears: 9, qualification: 'M.Sc. Chemistry', joiningDate: '2019-07-10', salary: 72000, status: 'active' },
    { id: 't5', name: 'Mr. Daniel Brooks', email: 'daniel.brooks@northstar.edu', phone: '+91 98111 20005', department: 'Technology', subject: 'Computer Science', homeroomClass: 'Class 8A', assignedClasses: ['Class 10A', 'Class 8A', 'Class 8B'], experienceYears: 6, qualification: 'M.Tech CS', joiningDate: '2021-08-01', salary: 74000, status: 'active' },
    { id: 't6', name: 'Ms. Neha Deshpande', email: 'neha.d@northstar.edu', phone: '+91 98111 20006', department: 'Humanities', subject: 'History & Civics', homeroomClass: '', assignedClasses: ['Class 9A', 'Class 9B'], experienceYears: 7, qualification: 'M.A. History', joiningDate: '2020-07-01', salary: 62000, status: 'on-leave' },
    { id: 't7', name: 'Dr. Priya Kulkarni', email: 'priya.k@northstar.edu', phone: '+91 98111 20007', department: 'Sciences', subject: 'Biology', homeroomClass: 'Class 8B', assignedClasses: ['Class 8A', 'Class 8B'], experienceYears: 12, qualification: 'Ph.D. Botany', joiningDate: '2016-06-20', salary: 82000, status: 'active' },
    { id: 't8', name: 'Coach Vikram Rana', email: 'vikram.rana@northstar.edu', phone: '+91 98111 20008', department: 'Athletics', subject: 'Physical Education', homeroomClass: '', assignedClasses: ['Class 10A', 'Class 10B', 'Class 9A'], experienceYears: 10, qualification: 'M.P.Ed', joiningDate: '2019-04-01', salary: 58000, status: 'active' },
  ];

  const classes: ClassRecord[] = [
    { id: 'c1', name: 'Grade 10', section: 'A', classKey: 'Class 10A', subject: 'Mathematics & Science', teacher: 'Sarah Chen', capacity: 32, room: 'Room 101', status: 'active', description: 'Senior secondary board-prep section focusing on STEM.' },
    { id: 'c2', name: 'Grade 10', section: 'B', classKey: 'Class 10B', subject: 'English & Humanities', teacher: 'Dr. Arvind Smith', capacity: 32, room: 'Room 102', status: 'active', description: 'Board-prep section with strong language & lab curriculum.' },
    { id: 'c3', name: 'Grade 9', section: 'A', classKey: 'Class 9A', subject: 'General Science', teacher: 'Ms. Kavita Menon', capacity: 30, room: 'Room 201', status: 'active', description: 'Foundation year for secondary sciences and literature.' },
    { id: 'c4', name: 'Grade 9', section: 'B', classKey: 'Class 9B', subject: 'Physics & History', teacher: 'Prof. Rajesh Patel', capacity: 30, room: 'Room 202', status: 'active', description: 'Project-based learning with lab & debate emphasis.' },
    { id: 'c5', name: 'Grade 8', section: 'A', classKey: 'Class 8A', subject: 'Computer Science', teacher: 'Mr. Daniel Brooks', capacity: 28, room: 'Lab 301', status: 'active', description: 'Middle school cohort integrating coding & biology labs.' },
    { id: 'c6', name: 'Grade 8', section: 'B', classKey: 'Class 8B', subject: 'Biology & Maths', teacher: 'Dr. Priya Kulkarni', capacity: 28, room: 'Room 302', status: 'active', description: 'Hands-on middle school science and quantitative reasoning.' },
  ];

  // Rich weekly timetable where each teacher teaches 1 subject across multiple classes
  const timetable: TimetableSlot[] = [
    // Class 10A (Homeroom: Sarah Chen)
    { id: 'tt1', classKey: 'Class 10A', day: 'Mon', period: 1, startTime: '08:30', endTime: '09:20', subject: 'Mathematics', teacher: 'Dr. Arvind Smith', room: 'Room 101', tone: 'sage' },
    { id: 'tt2', classKey: 'Class 10A', day: 'Mon', period: 2, startTime: '09:25', endTime: '10:15', subject: 'Physics', teacher: 'Prof. Rajesh Patel', room: 'Lab 201', tone: 'blue' },
    { id: 'tt3', classKey: 'Class 10A', day: 'Mon', period: 3, startTime: '10:35', endTime: '11:25', subject: 'English', teacher: 'Sarah Chen', room: 'Room 101', tone: 'amber' },
    { id: 'tt4', classKey: 'Class 10A', day: 'Mon', period: 4, startTime: '11:30', endTime: '12:20', subject: 'Computer Science', teacher: 'Mr. Daniel Brooks', room: 'Lab 301', tone: 'violet' },
    { id: 'tt5', classKey: 'Class 10A', day: 'Tue', period: 1, startTime: '08:30', endTime: '09:20', subject: 'English', teacher: 'Sarah Chen', room: 'Room 101', tone: 'amber' },
    { id: 'tt6', classKey: 'Class 10A', day: 'Tue', period: 2, startTime: '09:25', endTime: '10:15', subject: 'Mathematics', teacher: 'Dr. Arvind Smith', room: 'Room 101', tone: 'sage' },
    { id: 'tt7', classKey: 'Class 10A', day: 'Tue', period: 3, startTime: '10:35', endTime: '11:25', subject: 'Chemistry', teacher: 'Ms. Kavita Menon', room: 'Lab 202', tone: 'teal' },
    { id: 'tt8', classKey: 'Class 10A', day: 'Tue', period: 4, startTime: '11:30', endTime: '12:20', subject: 'Physical Education', teacher: 'Coach Vikram Rana', room: 'Ground', tone: 'rose' },
    { id: 'tt9', classKey: 'Class 10A', day: 'Wed', period: 1, startTime: '08:30', endTime: '09:20', subject: 'Physics', teacher: 'Prof. Rajesh Patel', room: 'Lab 201', tone: 'blue' },
    { id: 'tt10', classKey: 'Class 10A', day: 'Wed', period: 2, startTime: '09:25', endTime: '10:15', subject: 'Computer Science', teacher: 'Mr. Daniel Brooks', room: 'Lab 301', tone: 'violet' },
    { id: 'tt11', classKey: 'Class 10A', day: 'Wed', period: 3, startTime: '10:35', endTime: '11:25', subject: 'English', teacher: 'Sarah Chen', room: 'Room 101', tone: 'amber' },
    { id: 'tt12', classKey: 'Class 10A', day: 'Wed', period: 4, startTime: '11:30', endTime: '12:20', subject: 'Mathematics', teacher: 'Dr. Arvind Smith', room: 'Room 101', tone: 'sage' },
    { id: 'tt13', classKey: 'Class 10A', day: 'Thu', period: 1, startTime: '08:30', endTime: '09:20', subject: 'Chemistry', teacher: 'Ms. Kavita Menon', room: 'Lab 202', tone: 'teal' },
    { id: 'tt14', classKey: 'Class 10A', day: 'Thu', period: 2, startTime: '09:25', endTime: '10:15', subject: 'English', teacher: 'Sarah Chen', room: 'Room 101', tone: 'amber' },
    { id: 'tt15', classKey: 'Class 10A', day: 'Thu', period: 3, startTime: '10:35', endTime: '11:25', subject: 'Mathematics', teacher: 'Dr. Arvind Smith', room: 'Room 101', tone: 'sage' },
    { id: 'tt16', classKey: 'Class 10A', day: 'Fri', period: 1, startTime: '08:30', endTime: '09:20', subject: 'Computer Science', teacher: 'Mr. Daniel Brooks', room: 'Lab 301', tone: 'violet' },
    { id: 'tt17', classKey: 'Class 10A', day: 'Fri', period: 2, startTime: '09:25', endTime: '10:15', subject: 'Physics', teacher: 'Prof. Rajesh Patel', room: 'Lab 201', tone: 'blue' },
    { id: 'tt18', classKey: 'Class 10A', day: 'Fri', period: 3, startTime: '10:35', endTime: '11:25', subject: 'English', teacher: 'Sarah Chen', room: 'Room 101', tone: 'amber' },
    { id: 'tt19', classKey: 'Class 10A', day: 'Fri', period: 4, startTime: '11:30', endTime: '12:20', subject: 'Physical Education', teacher: 'Coach Vikram Rana', room: 'Ground', tone: 'rose' },
    { id: 'tt20', classKey: 'Class 10A', day: 'Sat', period: 1, startTime: '09:00', endTime: '09:50', subject: 'Mathematics', teacher: 'Dr. Arvind Smith', room: 'Room 101', tone: 'sage' },
    { id: 'tt21', classKey: 'Class 10A', day: 'Sat', period: 2, startTime: '09:55', endTime: '10:45', subject: 'English', teacher: 'Sarah Chen', room: 'Room 101', tone: 'amber' },
    // Class 10B (Homeroom: Dr. Arvind Smith; Sarah Chen also teaches English here!)
    { id: 'tt22', classKey: 'Class 10B', day: 'Mon', period: 1, startTime: '08:30', endTime: '09:20', subject: 'English', teacher: 'Sarah Chen', room: 'Room 102', tone: 'amber' },
    { id: 'tt23', classKey: 'Class 10B', day: 'Mon', period: 2, startTime: '09:25', endTime: '10:15', subject: 'Chemistry', teacher: 'Ms. Kavita Menon', room: 'Lab 202', tone: 'teal' },
    { id: 'tt24', classKey: 'Class 10B', day: 'Mon', period: 3, startTime: '10:35', endTime: '11:25', subject: 'Mathematics', teacher: 'Dr. Arvind Smith', room: 'Room 102', tone: 'sage' },
    { id: 'tt25', classKey: 'Class 10B', day: 'Tue', period: 2, startTime: '09:25', endTime: '10:15', subject: 'English', teacher: 'Sarah Chen', room: 'Room 102', tone: 'amber' },
    { id: 'tt26', classKey: 'Class 10B', day: 'Wed', period: 1, startTime: '08:30', endTime: '09:20', subject: 'Mathematics', teacher: 'Dr. Arvind Smith', room: 'Room 102', tone: 'sage' },
    { id: 'tt27', classKey: 'Class 10B', day: 'Thu', period: 1, startTime: '08:30', endTime: '09:20', subject: 'English', teacher: 'Sarah Chen', room: 'Room 102', tone: 'amber' },
    { id: 'tt28', classKey: 'Class 10B', day: 'Fri', period: 1, startTime: '08:30', endTime: '09:20', subject: 'Mathematics', teacher: 'Dr. Arvind Smith', room: 'Room 102', tone: 'sage' },
    // Class 9A (Homeroom: Ms. Kavita Menon; Sarah Chen also teaches English here!)
    { id: 'tt29', classKey: 'Class 9A', day: 'Mon', period: 2, startTime: '09:25', endTime: '10:15', subject: 'English', teacher: 'Sarah Chen', room: 'Room 201', tone: 'amber' },
    { id: 'tt30', classKey: 'Class 9A', day: 'Tue', period: 3, startTime: '10:35', endTime: '11:25', subject: 'Mathematics', teacher: 'Dr. Arvind Smith', room: 'Room 201', tone: 'sage' },
    { id: 'tt31', classKey: 'Class 9A', day: 'Wed', period: 2, startTime: '09:25', endTime: '10:15', subject: 'English', teacher: 'Sarah Chen', room: 'Room 201', tone: 'amber' },
    { id: 'tt32', classKey: 'Class 9A', day: 'Thu', period: 3, startTime: '10:35', endTime: '11:25', subject: 'Chemistry', teacher: 'Ms. Kavita Menon', room: 'Lab 202', tone: 'teal' },
    // Class 9B (Homeroom: Prof. Rajesh Patel)
    { id: 'tt33', classKey: 'Class 9B', day: 'Mon', period: 1, startTime: '08:30', endTime: '09:20', subject: 'Physics', teacher: 'Prof. Rajesh Patel', room: 'Room 202', tone: 'blue' },
    { id: 'tt34', classKey: 'Class 9B', day: 'Wed', period: 2, startTime: '09:25', endTime: '10:15', subject: 'Physics', teacher: 'Prof. Rajesh Patel', room: 'Room 202', tone: 'blue' },
  ];

  // Seed current month-to-date whole-day attendance (Class Teacher marks 1 entry/student/day, skipping Sat & Sun holidays)
  const attendance: AttendanceEntry[] = [];
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const seedDates: string[] = [];
  for (let d = new Date(monthStart); d <= now; d.setDate(d.getDate() + 1)) {
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) seedDates.push(localISO(d));
  }
  // Ensure at least 10 working days even on the very first days of a month
  if (seedDates.length < 10) {
    for (let d = new Date(monthStart.getFullYear(), monthStart.getMonth(), 0); seedDates.length < 10; d.setDate(d.getDate() - 1)) {
      const dow = d.getDay();
      if (dow !== 0 && dow !== 6) seedDates.unshift(localISO(d));
    }
  }

  seedDates.forEach((dt, offset) => {
    students.forEach((st, idx) => {
      if (st.status === 'inactive') return;
      const classTeacher = classes.find((c) => c.classKey === st.class)?.teacher || 'Class Teacher';
      const roll = (idx * 7 + offset * 5) % 24;
      const status: AttendanceStatus =
        roll === 0 || (idx === 2 && offset % 4 === 1)
          ? 'absent'
          : roll === 5 || roll === 17
            ? 'half-day'
            : roll === 11
              ? 'late'
              : 'present';
      attendance.push({
        studentId: st.id,
        classKey: st.class,
        date: dt,
        status,
        markedBy: classTeacher,
        remarks:
          status === 'absent'
            ? 'Family leave'
            : status === 'half-day'
              ? 'Left at recess (parent note)'
              : status === 'late'
                ? 'Bus delay'
                : '',
      });
    });
  });

  const exams: ExamRecord[] = [
    { id: 'e1', title: 'Midterm Mathematics', term: 'Term 1', grade: 10, classKey: 'Grade 10', subject: 'Mathematics', date: todayISO(-10), maxMarks: 100, passingMarks: 35, status: 'completed', marksLocked: true, marksSavedBy: 'Dr. Arvind Smith' },
    { id: 'e2', title: 'Midterm Physics', term: 'Term 1', grade: 10, classKey: 'Grade 10', subject: 'Physics', date: todayISO(-8), maxMarks: 100, passingMarks: 35, status: 'completed', marksLocked: true, marksSavedBy: 'Prof. Rajesh Patel' },
    { id: 'e3', title: 'Midterm English', term: 'Term 1', grade: 10, classKey: 'Grade 10', subject: 'English', date: todayISO(-6), maxMarks: 100, passingMarks: 35, status: 'completed', marksLocked: true, marksSavedBy: 'Sarah Chen' },
    { id: 'e4', title: 'Unit Test Chemistry', term: 'Term 1', grade: 10, classKey: 'Grade 10', subject: 'Chemistry', date: todayISO(-5), maxMarks: 100, passingMarks: 35, status: 'completed', marksLocked: true, marksSavedBy: 'Ms. Kavita Menon' },
    { id: 'e5', title: 'Term 2 Science Final', term: 'Term 2', grade: 9, classKey: 'Grade 9', subject: 'Science', date: todayISO(14), maxMarks: 100, passingMarks: 35, status: 'upcoming', marksLocked: false },
    { id: 'e6', title: 'Coding Practical Assessment', term: 'Term 2', grade: 8, classKey: 'Grade 8', subject: 'Computer Science', date: todayISO(18), maxMarks: 100, passingMarks: 35, status: 'upcoming', marksLocked: false },
    { id: 'e7', title: 'Annual Final Examination', term: 'Annual', grade: 9, classKey: 'Grade 9', subject: 'General Science', date: todayISO(-3), maxMarks: 100, passingMarks: 35, status: 'completed', marksLocked: true, marksSavedBy: 'Ms. Kavita Menon' },
  ];

  const marks: MarkEntry[] = [
    { examId: 'e1', studentId: 's1', marks: 94, remarks: 'Outstanding problem solving' },
    { examId: 'e1', studentId: 's2', marks: 88, remarks: 'Strong analytical work' },
    { examId: 'e1', studentId: 's3', marks: 76, remarks: 'Good effort' },
    { examId: 'e1', studentId: 's4', marks: 91, remarks: 'Consistent excellence' },
    { examId: 'e1', studentId: 's5', marks: 69, remarks: 'Review trigonometry' },
    { examId: 'e2', studentId: 's1', marks: 89, remarks: 'Great lab scores' },
    { examId: 'e2', studentId: 's2', marks: 93, remarks: 'Top in optics' },
    { examId: 'e2', studentId: 's3', marks: 81 },
    { examId: 'e2', studentId: 's4', marks: 86 },
    { examId: 'e2', studentId: 's5', marks: 74 },
    { examId: 'e3', studentId: 's1', marks: 85 },
    { examId: 'e3', studentId: 's2', marks: 95, remarks: 'Exceptional essay' },
    { examId: 'e3', studentId: 's3', marks: 79 },
    { examId: 'e3', studentId: 's4', marks: 90 },
    { examId: 'e3', studentId: 's5', marks: 82 },
    { examId: 'e4', studentId: 's6', marks: 92 },
    { examId: 'e4', studentId: 's7', marks: 78 },
    { examId: 'e4', studentId: 's8', marks: 87 },
    { examId: 'e7', studentId: 's9', marks: 84, remarks: 'Strong final exam' },
    { examId: 'e7', studentId: 's10', marks: 91, remarks: 'Promoted with distinction' },
    { examId: 'e7', studentId: 's11', marks: 73, remarks: 'Passed' },
    { examId: 'e7', studentId: 's12', marks: 29, remarks: 'Needs re-test' },
  ];

  // Remove duplicate old timetable definition below exams/marks

  const fees: FeeInvoice[] = [
    { id: 'f1', invoiceNo: 'INV-2026-001', studentId: 's1', category: 'Tuition', term: 'Term 2', amount: 24500, dueDate: todayISO(-12), paidDate: todayISO(-15), paymentMethod: 'UPI', status: 'paid' },
    { id: 'f2', invoiceNo: 'INV-2026-002', studentId: 's2', category: 'Tuition', term: 'Term 2', amount: 24500, dueDate: todayISO(-12), paidDate: todayISO(-13), paymentMethod: 'Card', status: 'paid' },
    { id: 'f3', invoiceNo: 'INV-2026-003', studentId: 's3', category: 'Transport', term: 'Term 2', amount: 6500, dueDate: todayISO(-4), status: 'overdue' },
    { id: 'f4', invoiceNo: 'INV-2026-004', studentId: 's4', category: 'Tuition', term: 'Term 2', amount: 24500, dueDate: todayISO(10), status: 'pending' },
    { id: 'f5', invoiceNo: 'INV-2026-005', studentId: 's5', category: 'Lab & Library', term: 'Term 2', amount: 4200, dueDate: todayISO(-8), paidDate: todayISO(-9), paymentMethod: 'Bank Transfer', status: 'paid' },
    { id: 'f6', invoiceNo: 'INV-2026-006', studentId: 's6', category: 'Tuition', term: 'Term 2', amount: 24500, dueDate: todayISO(-2), status: 'overdue' },
    { id: 'f7', invoiceNo: 'INV-2026-007', studentId: 's7', category: 'Examination', term: 'Term 2', amount: 3000, dueDate: todayISO(6), status: 'pending' },
    { id: 'f8', invoiceNo: 'INV-2026-008', studentId: 's8', category: 'Tuition', term: 'Term 2', amount: 24500, dueDate: todayISO(-18), paidDate: todayISO(-20), paymentMethod: 'UPI', status: 'paid' },
    { id: 'f9', invoiceNo: 'INV-2026-009', studentId: 's9', category: 'Sports & Activity', term: 'Term 2', amount: 3500, dueDate: todayISO(12), status: 'pending' },
    { id: 'f10', invoiceNo: 'INV-2026-010', studentId: 's10', category: 'Tuition', term: 'Term 2', amount: 22000, dueDate: todayISO(-11), paidDate: todayISO(-14), paymentMethod: 'Card', status: 'paid' },
  ];

  const notices: NoticeRecord[] = [
    { id: 'n1', title: 'Annual Science & Robotics Showcase', content: 'All Grade 8–10 teams should finalize lab project boards by Friday. Parents and guests are invited to Innovation Hall from 10:00 AM.', category: 'Event', audience: 'All', date: todayISO(-2), eventDate: todayISO(6), pinned: true, author: 'Alex Morgan' },
    { id: 'n2', title: 'Term 2 Examination Schedule Released', content: 'Final assessment timetables for Grades 8 to 10 have been published. Please check the Exams module for subject-wise dates and max marks.', category: 'Exam', audience: 'Students', date: todayISO(-4), eventDate: todayISO(14), pinned: true, author: 'Dr. Arvind Smith' },
    { id: 'n3', title: 'Parent–Teacher Conference', content: 'One-on-one consultations will run from 09:00 AM to 02:30 PM across respective homerooms. Midterm report cards will be discussed.', category: 'Academic', audience: 'Parents', date: todayISO(-5), eventDate: todayISO(9), pinned: false, author: 'Sarah Chen' },
    { id: 'n4', title: 'Winter Break Campus Closure', content: 'School offices and classrooms will remain closed for winter break. Emergency contact remains available through the administration desk.', category: 'Holiday', audience: 'All', date: todayISO(-7), eventDate: todayISO(21), pinned: false, author: 'Alex Morgan' },
    { id: 'n5', title: 'Fee Reminder: Overdue Term 2 Dues', content: 'Two invoices are currently past due date. Please coordinate with guardians via the Fees & Billing module before month-end.', category: 'Urgent', audience: 'Parents', date: todayISO(-1), pinned: false, author: 'Accounts Desk' },
  ];

  const activities: ActivityItem[] = [
    { id: 'a1', initials: 'AK', tone: 'sage', title: 'Midterm marks published', detail: 'Grade 10A · Mathematics & Physics', timestamp: '14 min ago', read: false },
    { id: 'a2', initials: 'SC', tone: 'blue', title: 'Attendance submitted', detail: 'Sarah Chen · Class 10A marked present', timestamp: '42 min ago', read: false },
    { id: 'a3', initials: 'INV', tone: 'peach', title: 'Fee payment received', detail: 'Ananya Sharma · ₹24,500 via Card', timestamp: '2 hours ago', read: false },
    { id: 'a4', initials: 'PT', tone: 'violet', title: 'New notice pinned', detail: 'Annual Science & Robotics Showcase', timestamp: 'Yesterday', read: true },
  ];

  const substitutions: SubstitutionRequest[] = [
    {
      id: 'sub-1',
      requestType: 'cover',
      classKey: 'Class 10A',
      date: todayISO(0),
      period: 2,
      subject: 'Physics',
      fromTeacher: 'Prof. Rajesh Patel',
      toTeacher: 'Sarah Chen',
      note: 'Quick dental appointment — Ch. 5 optics worksheet is on my desk.',
      status: 'pending',
      createdAt: todayISO(0),
    },
  ];

  const teacherAttendance: TeacherAttendanceEntry[] = [];
  seedDates.forEach((dt, offset) => {
    teachers.forEach((t, idx) => {
      const r = (idx * 5 + offset * 3) % 21;
      const status: TeacherAttendanceEntry['status'] =
        t.status === 'on-leave'
          ? 'on-leave'
          : r === 0
            ? 'absent'
            : r === 7
              ? 'on-leave'
              : r === 4 || r === 12
                ? 'late'
                : 'present';
      teacherAttendance.push({
        teacherId: t.id,
        date: dt,
        status,
        checkIn: status === 'present' ? `08:0${(idx + offset) % 9}` : status === 'late' ? `08:3${5 + (offset % 5)}` : '',
        remarks:
          status === 'on-leave'
            ? 'Approved leave'
            : status === 'late'
              ? 'Traffic delay'
              : status === 'absent'
                ? 'Personal emergency'
                : '',
      });
    });
  });

  return {
    profile: {
      name: 'Nalanda Vidya Mandir',
      code: 'NVM-CBSE-1130482',
      academicYear: '2026–27',
      term: 'Term 2',
      email: 'admin@nalandavidya.edu.in',
      phone: '+91 20 2729 4400',
      website: 'www.nalandavidya.edu.in',
      principal: 'Dr. Meera Deshmukh',
      address: '42 Baner Road, Pune, Maharashtra 411045',
      established: '2004',
    },
    students,
    teachers,
    teacherAttendance,
    classes,
    attendance,
    exams,
    marks,
    timetable,
    fees,
    notices,
    activities,
    substitutions,
    marksUnlockRequests: [],
    holidays: [
      {
        date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-25`,
        title: 'Christmas Holiday',
        markedBy: 'Dr. Meera Deshmukh',
      },
    ],
    busRoutes: [
      {
        id: 'br1',
        routeName: 'Route 1 · Baner – Aundh',
        busNo: 'MH-12-PQ-4012',
        driverName: 'Ramesh Shinde',
        driverPhone: '+91 98221 55101',
        capacity: 40,
        studentsCount: 34,
        stops: ['Baner High St', 'Balewadi Phata', 'Aundh ITI', 'University Circle', 'School Gate'],
        departureTime: '07:20 AM',
        status: 'at-campus',
      },
      {
        id: 'br2',
        routeName: 'Route 2 · Kothrud – Deccan',
        busNo: 'MH-12-PQ-4018',
        driverName: 'Suresh Pawar',
        driverPhone: '+91 98221 55102',
        capacity: 42,
        studentsCount: 38,
        stops: ['Paud Road', 'Karve Statue', 'Deccan Gymkhana', 'Law College Rd', 'School Gate'],
        departureTime: '07:10 AM',
        status: 'on-route',
      },
      {
        id: 'br3',
        routeName: 'Route 3 · Wakad – Hinjewadi',
        busNo: 'MH-12-PQ-4025',
        driverName: 'Mahesh Jadhav',
        driverPhone: '+91 98221 55103',
        capacity: 36,
        studentsCount: 29,
        stops: ['Hinjewadi Ph 1', 'Wakad Chowk', 'Bhumkar Nagar', 'Sus Road', 'School Gate'],
        departureTime: '07:05 AM',
        status: 'delayed',
      },
      {
        id: 'br4',
        routeName: 'Route 4 · Viman Nagar – Kharadi',
        busNo: 'MH-12-PQ-4031',
        driverName: 'Dinesh Gaikwad',
        driverPhone: '+91 98221 55104',
        capacity: 40,
        studentsCount: 31,
        stops: ['Kharadi Bypass', 'Viman Nagar', 'Kalyani Nagar', 'Koregaon Park', 'School Gate'],
        departureTime: '07:00 AM',
        status: 'parked',
      },
    ],
    libraryBooks: [
      { id: 'lb1', isbn: '978-81-7450-634', title: 'NCERT Physics Part I (Class X)', author: 'NCERT Editorial', category: 'Textbooks', copies: 24, status: 'issued', issuedToStudentId: 's1', issuedToName: 'Aarav Kulkarni', dueDate: todayISO(5) },
      { id: 'lb2', isbn: '978-81-9366-308', title: 'Mathematics for Class X', author: 'R.D. Sharma', category: 'Reference', copies: 18, status: 'available' },
      { id: 'lb3', isbn: '978-81-7371-146', title: 'Wings of Fire', author: 'A.P.J. Abdul Kalam', category: 'Biography', copies: 10, status: 'issued', issuedToStudentId: 's2', issuedToName: 'Ananya Sharma', dueDate: todayISO(-2) },
      { id: 'lb4', isbn: '978-01-4303-103', title: 'The Discovery of India', author: 'Jawaharlal Nehru', category: 'History', copies: 8, status: 'available' },
      { id: 'lb5', isbn: '978-81-7450-641', title: 'First Flight — English Reader', author: 'NCERT Editorial', category: 'Languages', copies: 30, status: 'available' },
      { id: 'lb6', isbn: '978-93-5283-421', title: 'Computer Science with Python', author: 'Sumita Arora', category: 'Technology', copies: 14, status: 'issued', issuedToStudentId: 's4', issuedToName: 'Diya Patel', dueDate: todayISO(9) },
      { id: 'lb7', isbn: '978-81-8598-617', title: 'Malgudi Days', author: 'R.K. Narayan', category: 'Fiction', copies: 12, status: 'available' },
      { id: 'lb8', isbn: '978-93-8994-821', title: 'Concepts of Physics (Vol 1)', author: 'H.C. Verma', category: 'Reference', copies: 16, status: 'available' },
    ],
  };
}

@Injectable({ providedIn: 'root' })
export class SchoolStoreService {
  private stateSubject = new BehaviorSubject<SchoolState>(this.loadState());
  readonly state$ = this.stateSubject.asObservable();

  get snapshot(): SchoolState {
    return this.stateSubject.value;
  }

  private loadState(): SchoolState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SchoolState;
        if (parsed && Array.isArray(parsed.students) && Array.isArray(parsed.teachers)) {
          if (!Array.isArray(parsed.substitutions)) parsed.substitutions = [];
          if (!Array.isArray(parsed.teacherAttendance)) parsed.teacherAttendance = [];
          if (!Array.isArray(parsed.marksUnlockRequests)) parsed.marksUnlockRequests = [];
          if (!Array.isArray(parsed.holidays)) parsed.holidays = [];
          if (!Array.isArray(parsed.busRoutes)) parsed.busRoutes = createInitialState().busRoutes;
          if (!Array.isArray(parsed.libraryBooks)) parsed.libraryBooks = createInitialState().libraryBooks;
          return parsed;
        }
      }
    } catch {
      // fall through to fresh seed
    }
    const fresh = createInitialState();
    this.persist(fresh);
    return fresh;
  }

  private persist(state: SchoolState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage quota fallback
    }
  }

  private commit(next: SchoolState): void {
    this.persist(next);
    this.stateSubject.next(next);
  }

  private logActivity(state: SchoolState, initials: string, tone: ActivityItem['tone'], title: string, detail: string): ActivityItem[] {
    const entry: ActivityItem = {
      id: 'act-' + Date.now(),
      initials: initials.slice(0, 2).toUpperCase(),
      tone,
      title,
      detail,
      timestamp: 'Just now',
      read: false,
    };
    return [entry, ...state.activities].slice(0, 20);
  }

  resetDemoData(): void {
    this.commit(createInitialState());
  }

  markAllActivitiesRead(): void {
    const s = this.snapshot;
    this.commit({ ...s, activities: s.activities.map((a) => ({ ...a, read: true })) });
  }

  updateProfile(profile: Partial<SchoolProfile>): void {
    const s = this.snapshot;
    this.commit({
      ...s,
      profile: { ...s.profile, ...profile },
      activities: this.logActivity(s, 'SP', 'sage', 'School profile updated', profile.name || s.profile.name),
    });
  }

  // Students
  addStudent(data: Omit<StudentRecord, 'id'>): StudentRecord {
    const s = this.snapshot;
    const item: StudentRecord = { ...data, id: 's-' + Date.now() };
    this.commit({
      ...s,
      students: [item, ...s.students],
      activities: this.logActivity(s, item.name, 'sage', 'New student enrolled', `${item.name} · ${item.class}`),
    });
    return item;
  }

  updateStudent(id: string, patch: Partial<StudentRecord>): void {
    const s = this.snapshot;
    this.commit({
      ...s,
      students: s.students.map((st) => (st.id === id ? { ...st, ...patch } : st)),
    });
  }

  deleteStudent(id: string): void {
    const s = this.snapshot;
    const st = s.students.find((x) => x.id === id);
    this.commit({
      ...s,
      students: s.students.filter((x) => x.id !== id),
      attendance: s.attendance.filter((a) => a.studentId !== id),
      marks: s.marks.filter((m) => m.studentId !== id),
      fees: s.fees.filter((f) => f.studentId !== id),
      activities: st ? this.logActivity(s, st.name, 'peach', 'Student removed', `${st.name} · ${st.class}`) : s.activities,
    });
  }

  // Teachers
  addTeacher(data: Omit<TeacherRecord, 'id'>): TeacherRecord {
    const s = this.snapshot;
    const item: TeacherRecord = { ...data, id: 't-' + Date.now() };
    this.commit({
      ...s,
      teachers: [item, ...s.teachers],
      activities: this.logActivity(s, item.name, 'blue', 'Faculty member added', `${item.name} · ${item.subject}`),
    });
    return item;
  }

  updateTeacher(id: string, patch: Partial<TeacherRecord>): void {
    const s = this.snapshot;
    const prevTeacher = s.teachers.find((t) => t.id === id);
    const updatedName = patch.name || prevTeacher?.name || '';
    const newHomeroom = patch.homeroomClass !== undefined ? patch.homeroomClass : prevTeacher?.homeroomClass;

    // Enforce 1 homeroom class per teacher & keep ClassRecord.teacher in sync
    const teachers = s.teachers.map((t) => {
      if (t.id === id) return { ...t, ...patch };
      if (newHomeroom && t.homeroomClass === newHomeroom) return { ...t, homeroomClass: '' };
      return t;
    });

    const classes = s.classes.map((c) => {
      if (newHomeroom && c.classKey === newHomeroom) return { ...c, teacher: updatedName };
      return c;
    });

    this.commit({ ...s, teachers, classes });
  }

  deleteTeacher(id: string): void {
    const s = this.snapshot;
    this.commit({ ...s, teachers: s.teachers.filter((t) => t.id !== id) });
  }

  // Classes
  addClass(data: Omit<ClassRecord, 'id'>): ClassRecord {
    const s = this.snapshot;
    const item: ClassRecord = { ...data, id: 'c-' + Date.now() };
    this.commit({
      ...s,
      classes: [item, ...s.classes],
      activities: this.logActivity(s, 'CL', 'sage', 'Class created', `${item.classKey} · ${item.teacher}`),
    });
    return item;
  }

  updateClass(id: string, patch: Partial<ClassRecord>): void {
    const s = this.snapshot;
    const target = s.classes.find((c) => c.id === id);
    const newTeacherName = patch.teacher;
    const classKey = patch.classKey || target?.classKey || '';

    const classes = s.classes.map((c) => (c.id === id ? { ...c, ...patch } : c));
    const teachers = newTeacherName
      ? s.teachers.map((t) => {
          if (t.name === newTeacherName) return { ...t, homeroomClass: classKey };
          if (t.homeroomClass === classKey) return { ...t, homeroomClass: '' };
          return t;
        })
      : s.teachers;

    this.commit({ ...s, classes, teachers });
  }

  deleteClass(id: string): void {
    const s = this.snapshot;
    this.commit({ ...s, classes: s.classes.filter((c) => c.id !== id) });
  }

  // Whole-day Attendance Register (Class Teacher & Admin only)
  saveAttendanceBatch(
    classKey: string,
    date: string,
    markedBy: string,
    entries: Array<{ studentId: string; status: AttendanceStatus; remarks?: string }>
  ): void {
    const s = this.snapshot;
    const remaining = s.attendance.filter(
      (a) => !(a.classKey === classKey && a.date === date)
    );
    const added: AttendanceEntry[] = entries.map((e) => ({
      studentId: e.studentId,
      classKey,
      date,
      status: e.status,
      markedBy,
      remarks: e.remarks || '',
    }));
    const present = entries.filter((e) => e.status === 'present' || e.status === 'late').length;
    const half = entries.filter((e) => e.status === 'half-day').length;
    this.commit({
      ...s,
      attendance: [...remaining, ...added],
      activities: this.logActivity(
        s,
        markedBy.split(' ').filter((w) => !w.endsWith('.'))[0] || 'AT',
        'blue',
        `Attendance register saved`,
        `${classKey} · ${date} · ${present} full${half ? `, ${half} half` : ''} / ${entries.length}`
      ),
    });
  }

  setStudentAttendanceEntry(
    studentId: string,
    classKey: string,
    date: string,
    status: AttendanceStatus,
    markedBy: string,
    remarks?: string
  ): void {
    const s = this.snapshot;
    const remaining = s.attendance.filter(
      (a) => !(a.studentId === studentId && a.classKey === classKey && a.date === date)
    );
    this.commit({
      ...s,
      attendance: [
        ...remaining,
        { studentId, classKey, date, status, markedBy, remarks: remarks || '' },
      ],
    });
  }

  // Period Substitution, Borrow & Free-Period Broadcast Requests
  getDayNameFromISO(date: string): TimetableSlot['day'] {
    const names: TimetableSlot['day'][] = ['Mon', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const idx = new Date(date + 'T00:00:00').getDay();
    return names[idx] || 'Mon';
  }

  getTeacherDayStatus(teacherName: string, date: string): TeacherAttendanceEntry['status'] | 'unmarked' {
    const t = this.snapshot.teachers.find((x) => x.name === teacherName);
    if (!t) return 'unmarked';
    const hit = this.snapshot.teacherAttendance.find((a) => a.teacherId === t.id && a.date === date);
    if (hit) return hit.status;
    return t.status === 'on-leave' ? 'on-leave' : 'unmarked';
  }

  getFreeTeachersForSlot(
    classKey: string,
    date: string,
    period: number,
    excludeTeacher?: string
  ): Array<{ teacher: TeacherRecord; teachesInClass: boolean; isBusy: boolean; busyWith?: string; dayStatus: TeacherAttendanceEntry['status'] | 'unmarked'; isFree: boolean }> {
    const day = this.getDayNameFromISO(date);
    const s = this.snapshot;
    return s.teachers
      .filter((t) => t.status !== 'inactive' && t.name !== excludeTeacher)
      .map((teacher) => {
        const dayStatus = this.getTeacherDayStatus(teacher.name, date);
        const conflict = s.timetable.find(
          (slot) => slot.day === day && slot.period === period && slot.teacher === teacher.name
        );
        const isBusy = Boolean(conflict);
        const isAbsent = dayStatus === 'absent' || dayStatus === 'on-leave';
        const teachesInClass = Boolean(
          teacher.homeroomClass === classKey ||
          teacher.assignedClasses.includes(classKey) ||
          s.timetable.some((slot) => slot.classKey === classKey && slot.teacher === teacher.name)
        );
        return {
          teacher,
          teachesInClass,
          isBusy,
          busyWith: conflict ? `${conflict.classKey} (${conflict.subject})` : undefined,
          dayStatus,
          isFree: !isBusy && !isAbsent,
        };
      })
      .sort((a, b) => {
        if (a.isFree !== b.isFree) return a.isFree ? -1 : 1;
        if (a.teachesInClass !== b.teachesInClass) return a.teachesInClass ? -1 : 1;
        return a.teacher.name.localeCompare(b.teacher.name);
      });
  }

  isTeacherAssignedToSub(req: SubstitutionRequest, teacherName: string): boolean {
    if (req.status !== 'accepted') return false;
    return (req.requestType || 'cover') === 'borrow'
      ? req.fromTeacher === teacherName
      : req.toTeacher === teacherName;
  }

  isSubVisibleToTeacher(req: SubstitutionRequest, teacherName: string): boolean {
    if (req.status !== 'pending') return false;
    if ((req.requestType || 'cover') === 'broadcast') {
      const eligible = req.eligibleTeachers || [];
      const declined = req.declinedBy || [];
      return eligible.includes(teacherName) && !declined.includes(teacherName);
    }
    return req.toTeacher === teacherName;
  }

  getPendingBroadcast(classKey: string, date: string, period: number): SubstitutionRequest | undefined {
    return this.snapshot.substitutions.find(
      (x) =>
        x.classKey === classKey &&
        x.date === date &&
        x.period === period &&
        x.requestType === 'broadcast' &&
        x.status === 'pending'
    );
  }

  requestSubstitution(data: Omit<SubstitutionRequest, 'id' | 'status' | 'createdAt'>): SubstitutionRequest {
    const s = this.snapshot;
    const rType = data.requestType || 'cover';
    const item: SubstitutionRequest = {
      ...data,
      requestType: rType,
      id: 'sub-' + Date.now(),
      status: 'pending',
      createdAt: todayISO(0),
    };
    const title = rType === 'borrow' ? `Portion request for ${item.toTeacher}` : `Cover request for ${item.toTeacher}`;
    const detail = rType === 'borrow'
      ? `${item.fromTeacher} asked to take ${item.toTeacher}'s ${item.classKey} P${item.period} (${item.subject}) to complete ${item.requestedSubject || 'syllabus'} portion on ${item.date}`
      : `${item.fromTeacher} asked ${item.toTeacher} to cover ${item.classKey} P${item.period} (${item.subject}) on ${item.date}`;
    this.commit({
      ...s,
      substitutions: [item, ...s.substitutions],
      activities: this.logActivity(s, rType === 'borrow' ? 'PT' : 'SR', rType === 'borrow' ? 'blue' : 'violet', title, detail),
    });
    return item;
  }

  claimFreePeriod(data: {
    classKey: string;
    date: string;
    period: number;
    subject: string;
    requestedSubject?: string;
    fromTeacher: string;
    absentTeacher?: string;
    note?: string;
  }): SubstitutionRequest {
    const s = this.snapshot;
    // Close any open broadcast for the same slot so nobody double-claims it
    const remaining = s.substitutions.map((x) =>
      x.classKey === data.classKey &&
      x.date === data.date &&
      x.period === data.period &&
      x.status === 'pending' &&
      x.requestType === 'broadcast'
        ? { ...x, status: 'accepted' as const, toTeacher: data.fromTeacher, respondedAt: todayISO(0) }
        : x
    );
    const item: SubstitutionRequest = {
      id: 'sub-' + Date.now(),
      requestType: 'borrow',
      classKey: data.classKey,
      date: data.date,
      period: data.period,
      subject: data.subject || 'Free Period',
      requestedSubject: data.requestedSubject,
      fromTeacher: data.fromTeacher,
      toTeacher: data.absentTeacher || 'Free Slot',
      note: data.note || 'Claimed free period to complete syllabus portion',
      status: 'accepted',
      createdAt: todayISO(0),
      respondedAt: todayISO(0),
    };
    this.commit({
      ...s,
      substitutions: [item, ...remaining],
      activities: this.logActivity(
        s,
        'FP',
        'sage',
        `Free period claimed by ${item.fromTeacher}`,
        `${item.classKey} P${item.period} (${item.requestedSubject || item.subject}) on ${item.date}`
      ),
    });
    return item;
  }

  broadcastFreePeriod(data: {
    classKey: string;
    date: string;
    period: number;
    subject: string;
    absentTeacher: string;
    eligibleTeachers: string[];
    note?: string;
  }): SubstitutionRequest {
    const s = this.snapshot;
    // Cancel any previous pending broadcast for this exact slot to prevent duplicates
    const cleaned = s.substitutions.filter(
      (x) =>
        !(
          x.classKey === data.classKey &&
          x.date === data.date &&
          x.period === data.period &&
          x.requestType === 'broadcast' &&
          x.status === 'pending'
        )
    );
    const item: SubstitutionRequest = {
      id: 'sub-' + Date.now(),
      requestType: 'broadcast',
      classKey: data.classKey,
      date: data.date,
      period: data.period,
      subject: data.subject || 'Free Period',
      fromTeacher: data.absentTeacher || 'Admin',
      toTeacher: 'All Free Class Teachers',
      eligibleTeachers: data.eligibleTeachers,
      declinedBy: [],
      initiatedByAdmin: true,
      note: data.note || `${data.absentTeacher} is unavailable. First teacher to accept gets this period; otherwise it remains FREE.`,
      status: 'pending',
      createdAt: todayISO(0),
    };
    this.commit({
      ...s,
      substitutions: [item, ...cleaned],
      activities: this.logActivity(
        s,
        'FP',
        'peach',
        `Free-period notice sent (${data.classKey} P${data.period})`,
        `Sent to ${data.eligibleTeachers.length} free teacher(s): ${data.eligibleTeachers.join(', ')}`
      ),
    });
    return item;
  }

  respondSubstitution(id: string, decision: 'accepted' | 'rejected', respondingTeacher?: string): void {
    const s = this.snapshot;
    const target = s.substitutions.find((x) => x.id === id);
    if (!target) return;
    const rType = target.requestType || 'cover';

    if (rType === 'broadcast') {
      const actor = respondingTeacher || target.eligibleTeachers?.[0] || 'Teacher';
      if (decision === 'accepted') {
        const updated = s.substitutions.map((x) =>
          x.id === id ? { ...x, status: 'accepted' as const, toTeacher: actor, respondedAt: todayISO(0) } : x
        );
        this.commit({
          ...s,
          substitutions: updated,
          activities: this.logActivity(
            s,
            'OK',
            'sage',
            `${actor} accepted ${target.classKey} P${target.period}`,
            `Covering free period on ${target.date} (formerly ${target.fromTeacher} · ${target.subject})`
          ),
        });
      } else {
        const declinedBy = Array.from(new Set([...(target.declinedBy || []), actor]));
        const eligible = target.eligibleTeachers || [];
        const allDeclined = eligible.length > 0 && eligible.every((name) => declinedBy.includes(name));
        const updated = s.substitutions.map((x) =>
          x.id === id
            ? {
                ...x,
                declinedBy,
                status: allDeclined ? ('rejected' as const) : ('pending' as const),
                respondedAt: allDeclined ? todayISO(0) : x.respondedAt,
              }
            : x
        );
        this.commit({
          ...s,
          substitutions: updated,
          activities: allDeclined
            ? this.logActivity(
                s,
                'FR',
                'peach',
                `${target.classKey} P${target.period} remains FREE`,
                `No free teacher accepted coverage on ${target.date}`
              )
            : s.activities,
        });
      }
      return;
    }

    const updated = s.substitutions.map((x) =>
      x.id === id ? { ...x, status: decision, respondedAt: todayISO(0) } : x
    );
    this.commit({
      ...s,
      substitutions: updated,
      activities: this.logActivity(
        s,
        decision === 'accepted' ? 'OK' : 'NO',
        decision === 'accepted' ? 'sage' : 'peach',
        `${rType === 'borrow' ? 'Portion' : 'Cover'} request ${decision} by ${target.toTeacher}`,
        `${target.fromTeacher} · ${target.classKey} P${target.period} (${target.subject}) on ${target.date}`
      ),
    });
  }

  getAcceptedSub(classKey: string, date: string, period: number): SubstitutionRequest | undefined {
    return this.snapshot.substitutions.find(
      (x) => x.classKey === classKey && x.date === date && x.period === period && x.status === 'accepted'
    );
  }

  saveTeacherAttendanceBatch(
    date: string,
    entries: Array<{ teacherId: string; status: TeacherAttendanceEntry['status']; checkIn?: string; remarks?: string }>
  ): void {
    const s = this.snapshot;
    const remaining = s.teacherAttendance.filter((a) => a.date !== date);
    const added: TeacherAttendanceEntry[] = entries.map((e) => ({
      teacherId: e.teacherId,
      date,
      status: e.status,
      checkIn: e.checkIn || '',
      remarks: e.remarks || '',
    }));
    const present = entries.filter((e) => e.status === 'present' || e.status === 'late').length;
    this.commit({
      ...s,
      teacherAttendance: [...remaining, ...added],
      activities: this.logActivity(
        s,
        'FA',
        'sage',
        'Faculty attendance updated',
        `${date} · ${present}/${entries.length} teachers present`
      ),
    });
  }

  setTeacherAttendanceEntry(
    teacherId: string,
    date: string,
    status: TeacherAttendanceEntry['status'],
    checkIn?: string,
    remarks?: string
  ): void {
    const s = this.snapshot;
    const filtered = s.teacherAttendance.filter((a) => !(a.teacherId === teacherId && a.date === date));
    const entry: TeacherAttendanceEntry = {
      teacherId,
      date,
      status,
      checkIn: status === 'absent' || status === 'on-leave' ? '' : (checkIn ?? (status === 'late' ? '08:45' : '08:15')),
      remarks: remarks ?? '',
    };
    this.commit({
      ...s,
      teacherAttendance: [...filtered, entry],
    });
  }

  // Transport / Bus Routes
  addBusRoute(data: Omit<BusRoute, 'id'>): void {
    const s = this.snapshot;
    const item: BusRoute = { ...data, id: 'br-' + Date.now() };
    this.commit({
      ...s,
      busRoutes: [item, ...s.busRoutes],
      activities: this.logActivity(s, 'TR', 'blue', 'Bus route added', `${item.routeName} (${item.busNo})`),
    });
  }

  updateBusStatus(id: string, status: BusRoute['status']): void {
    const s = this.snapshot;
    const target = s.busRoutes.find((b) => b.id === id);
    this.commit({
      ...s,
      busRoutes: s.busRoutes.map((b) => (b.id === id ? { ...b, status } : b)),
      activities: target
        ? this.logActivity(s, 'TR', status === 'delayed' ? 'peach' : 'sage', `Bus ${status.replace('-', ' ')}`, `${target.routeName} · ${target.busNo}`)
        : s.activities,
    });
  }

  deleteBusRoute(id: string): void {
    const s = this.snapshot;
    this.commit({ ...s, busRoutes: s.busRoutes.filter((b) => b.id !== id) });
  }

  // Library Desk
  addLibraryBook(data: Omit<LibraryBook, 'id' | 'status'>): void {
    const s = this.snapshot;
    const item: LibraryBook = { ...data, id: 'lb-' + Date.now(), status: 'available' };
    this.commit({
      ...s,
      libraryBooks: [item, ...s.libraryBooks],
      activities: this.logActivity(s, 'LB', 'sage', 'Book added to library', `${item.title} · ${item.author}`),
    });
  }

  issueLibraryBook(bookId: string, studentId: string, dueDate: string): void {
    const s = this.snapshot;
    const st = s.students.find((x) => x.id === studentId);
    const bk = s.libraryBooks.find((x) => x.id === bookId);
    if (!st || !bk) return;
    this.commit({
      ...s,
      libraryBooks: s.libraryBooks.map((b) =>
        b.id === bookId
          ? { ...b, status: 'issued' as const, issuedToStudentId: st.id, issuedToName: st.name, dueDate }
          : b
      ),
      activities: this.logActivity(s, 'LB', 'blue', 'Library book issued', `${bk.title} → ${st.name} (Due ${dueDate})`),
    });
  }

  returnLibraryBook(bookId: string): void {
    const s = this.snapshot;
    const bk = s.libraryBooks.find((x) => x.id === bookId);
    this.commit({
      ...s,
      libraryBooks: s.libraryBooks.map((b) =>
        b.id === bookId
          ? { ...b, status: 'available' as const, issuedToStudentId: undefined, issuedToName: undefined, dueDate: undefined }
          : b
      ),
      activities: bk ? this.logActivity(s, 'LB', 'sage', 'Library book returned', `${bk.title} returned to shelf`) : s.activities,
    });
  }

  deleteLibraryBook(id: string): void {
    const s = this.snapshot;
    this.commit({ ...s, libraryBooks: s.libraryBooks.filter((b) => b.id !== id) });
  }

  // Whole-day Holidays (Sat/Sun weekly off + custom declared holidays)
  isWeekend(date: string): boolean {
    const dow = new Date(date + 'T00:00:00').getDay();
    return dow === 0 || dow === 6;
  }

  getHoliday(date: string): HolidayRecord | undefined {
    return this.snapshot.holidays.find((h) => h.date === date);
  }

  markHoliday(date: string, title: string, markedBy: string): void {
    const s = this.snapshot;
    const cleanTitle = title.trim() || 'School Holiday';
    const remaining = s.holidays.filter((h) => h.date !== date);
    this.commit({
      ...s,
      holidays: [{ date, title: cleanTitle, markedBy }, ...remaining].sort((a, b) => a.date.localeCompare(b.date)),
      activities: this.logActivity(
        s,
        'HO',
        'violet',
        `Holiday declared: ${cleanTitle}`,
        `${date} · Whole-day holiday marked by ${markedBy}`
      ),
    });
  }

  removeHoliday(date: string): void {
    const s = this.snapshot;
    const existing = s.holidays.find((h) => h.date === date);
    this.commit({
      ...s,
      holidays: s.holidays.filter((h) => h.date !== date),
      activities: existing
        ? this.logActivity(s, 'HO', 'blue', `Holiday removed: ${existing.title}`, `${date} is now a working day`)
        : s.activities,
    });
  }

  getTeacherAttendanceRate(teacherId: string): number {
    const holidaySet = new Set(this.snapshot.holidays.map((h) => h.date));
    const rows = this.snapshot.teacherAttendance.filter(
      (a) => a.teacherId === teacherId && !this.isWeekend(a.date) && !holidaySet.has(a.date)
    );
    if (!rows.length) return 100;
    const ok = rows.filter((a) => a.status === 'present' || a.status === 'late').length;
    return Math.round((ok / rows.length) * 100);
  }

  getTeacherByEmailOrName(email?: string, name?: string): TeacherRecord | undefined {
    const s = this.snapshot;
    if (email) {
      const byEmail = s.teachers.find((t) => t.email.toLowerCase() === email.toLowerCase());
      if (byEmail) return byEmail;
    }
    if (name) {
      return s.teachers.find((t) => t.name.toLowerCase() === name.toLowerCase());
    }
    return undefined;
  }

  // Exams & Marks
  addExam(data: Omit<ExamRecord, 'id'>): ExamRecord {
    const s = this.snapshot;
    const item: ExamRecord = { ...data, id: 'e-' + Date.now() };
    this.commit({
      ...s,
      exams: [item, ...s.exams],
      activities: this.logActivity(s, 'EX', 'violet', 'Exam scheduled', `${item.title} · ${item.classKey}`),
    });
    return item;
  }

  updateExam(id: string, patch: Partial<ExamRecord>): void {
    const s = this.snapshot;
    this.commit({ ...s, exams: s.exams.map((e) => (e.id === id ? { ...e, ...patch } : e)) });
  }

  deleteExam(id: string): void {
    const s = this.snapshot;
    this.commit({
      ...s,
      exams: s.exams.filter((e) => e.id !== id),
      marks: s.marks.filter((m) => m.examId !== id),
    });
  }

  saveMarks(
    examId: string,
    batch: Array<{ studentId: string; marks: number; remarks?: string }>,
    savedBy = 'Admin',
    lockAfterSave = false
  ): void {
    const s = this.snapshot;
    const remaining = s.marks.filter((m) => m.examId !== examId);
    const updated: MarkEntry[] = batch.map((b) => ({ examId, studentId: b.studentId, marks: b.marks, remarks: b.remarks || '' }));
    const exam = s.exams.find((e) => e.id === examId);
    this.commit({
      ...s,
      marks: [...remaining, ...updated],
      exams: s.exams.map((e) =>
        e.id === examId
          ? { ...e, status: 'completed', marksLocked: lockAfterSave ? true : e.marksLocked, marksSavedBy: savedBy }
          : e
      ),
      activities: this.logActivity(
        s,
        'GR',
        'violet',
        lockAfterSave ? 'Marks saved & locked' : 'Marks updated',
        exam ? `${exam.title} · ${savedBy} (${batch.length} graded)` : 'Exam marks saved'
      ),
    });
  }

  requestMarksUnlock(examId: string, requestedBy: string, reason: string): MarksUnlockRequest | undefined {
    const s = this.snapshot;
    const exam = s.exams.find((e) => e.id === examId);
    if (!exam) return undefined;
    const req: MarksUnlockRequest = {
      id: 'mul-' + Date.now(),
      examId,
      examTitle: exam.title,
      gradeLabel: exam.classKey,
      subject: exam.subject,
      requestedBy,
      reason: reason.trim() || 'Correction needed after review',
      status: 'pending',
      createdAt: todayISO(0),
    };
    this.commit({
      ...s,
      marksUnlockRequests: [req, ...s.marksUnlockRequests],
      activities: this.logActivity(
        s,
        'AP',
        'peach',
        'Marks edit approval requested',
        `${requestedBy} · ${exam.title} (${exam.classKey})`
      ),
    });
    return req;
  }

  respondMarksUnlock(id: string, decision: 'approved' | 'rejected'): void {
    const s = this.snapshot;
    const target = s.marksUnlockRequests.find((r) => r.id === id);
    if (!target) return;
    const marksUnlockRequests = s.marksUnlockRequests.map((r) =>
      r.id === id ? { ...r, status: decision, respondedAt: todayISO(0) } : r
    );
    const exams = decision === 'approved'
      ? s.exams.map((e) => (e.id === target.examId ? { ...e, marksLocked: false } : e))
      : s.exams;
    this.commit({
      ...s,
      exams,
      marksUnlockRequests,
      activities: this.logActivity(
        s,
        decision === 'approved' ? 'OK' : 'NO',
        decision === 'approved' ? 'sage' : 'peach',
        `Marks edit ${decision} for ${target.requestedBy}`,
        `${target.examTitle} (${target.gradeLabel}) ${decision === 'approved' ? '— unlocked for editing' : ''}`
      ),
    });
  }

  setExamMarksLock(examId: string, locked: boolean): void {
    const s = this.snapshot;
    this.commit({
      ...s,
      exams: s.exams.map((e) => (e.id === examId ? { ...e, marksLocked: locked } : e)),
    });
  }

  // Timetable
  addTimetableSlot(data: Omit<TimetableSlot, 'id'>): TimetableSlot {
    const s = this.snapshot;
    const item: TimetableSlot = { ...data, id: 'tt-' + Date.now() };
    this.commit({
      ...s,
      timetable: [...s.timetable, item],
      activities: this.logActivity(s, 'TT', 'blue', 'Timetable updated', `${item.classKey} · ${item.day} P${item.period} ${item.subject}`),
    });
    return item;
  }

  deleteTimetableSlot(id: string): void {
    const s = this.snapshot;
    this.commit({ ...s, timetable: s.timetable.filter((t) => t.id !== id) });
  }

  // Fees
  addInvoice(data: Omit<FeeInvoice, 'id' | 'invoiceNo'>): FeeInvoice {
    const s = this.snapshot;
    const seq = String(s.fees.length + 1).padStart(3, '0');
    const item: FeeInvoice = { ...data, id: 'f-' + Date.now(), invoiceNo: `INV-2026-${seq}` };
    const st = s.students.find((x) => x.id === data.studentId);
    this.commit({
      ...s,
      fees: [item, ...s.fees],
      activities: this.logActivity(s, 'IN', 'peach', 'Fee invoice issued', `${item.invoiceNo} · ${st?.name || 'Student'} · ₹${item.amount.toLocaleString('en-IN')}`),
    });
    return item;
  }

  markInvoicePaid(id: string, method: FeeInvoice['paymentMethod']): void {
    const s = this.snapshot;
    const inv = s.fees.find((f) => f.id === id);
    const st = inv ? s.students.find((x) => x.id === inv.studentId) : undefined;
    this.commit({
      ...s,
      fees: s.fees.map((f) =>
        f.id === id ? { ...f, status: 'paid', paidDate: todayISO(0), paymentMethod: method || 'UPI' } : f
      ),
      activities: inv
        ? this.logActivity(s, 'PD', 'sage', 'Fee payment recorded', `${st?.name || 'Student'} · ₹${inv.amount.toLocaleString('en-IN')} via ${method || 'UPI'}`)
        : s.activities,
    });
  }

  deleteInvoice(id: string): void {
    const s = this.snapshot;
    this.commit({ ...s, fees: s.fees.filter((f) => f.id !== id) });
  }

  // Notices
  addNotice(data: Omit<NoticeRecord, 'id'>): NoticeRecord {
    const s = this.snapshot;
    const item: NoticeRecord = { ...data, id: 'n-' + Date.now() };
    this.commit({
      ...s,
      notices: [item, ...s.notices],
      activities: this.logActivity(s, 'NT', 'violet', 'Announcement published', item.title),
    });
    return item;
  }

  togglePinNotice(id: string): void {
    const s = this.snapshot;
    this.commit({
      ...s,
      notices: s.notices.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)),
    });
  }

  deleteNotice(id: string): void {
    const s = this.snapshot;
    this.commit({ ...s, notices: s.notices.filter((n) => n.id !== id) });
  }

  // Helpers
  getStudentName(id: string): string {
    return this.snapshot.students.find((s) => s.id === id)?.name || 'Unknown';
  }

  getStudentClass(id: string): string {
    return this.snapshot.students.find((s) => s.id === id)?.class || 'Unassigned';
  }

  promoteStudentsBatch(
    targetGradeNum: number,
    assignments: Array<{ studentId: string; newClassKey: string; newRoll: string }>
  ): { promoted: number; newClassesCreated: string[] } {
    const s = this.snapshot;
    const assignMap = new Map(assignments.map((a) => [a.studentId, a]));

    // Ensure every target class section exists
    const existingKeys = new Set(s.classes.map((c) => c.classKey));
    const newClasses: ClassRecord[] = [];
    const newClassesCreated: string[] = [];

    assignments.forEach((a) => {
      if (a.newClassKey === 'Graduated') return;
      if (!existingKeys.has(a.newClassKey)) {
        existingKeys.add(a.newClassKey);
        newClassesCreated.push(a.newClassKey);
        const sec = a.newClassKey.slice(-1);
        newClasses.push({
          id: 'c-' + Date.now() + '-' + sec,
          name: `Grade ${targetGradeNum}`,
          section: sec,
          classKey: a.newClassKey,
          subject: 'Core Curriculum',
          teacher: s.teachers[0]?.name || 'TBD',
          capacity: 30,
          room: `Room ${targetGradeNum}0${newClasses.length + 1}`,
          status: 'active',
          description: `Promoted cohort section ${a.newClassKey}`,
        });
      }
    });

    const students = s.students.map((st) => {
      const hit = assignMap.get(st.id);
      if (!hit) return st;
      if (hit.newClassKey === 'Graduated') {
        return { ...st, status: 'inactive' as const, rollNumber: hit.newRoll };
      }
      return { ...st, class: hit.newClassKey, rollNumber: hit.newRoll };
    });

    this.commit({
      ...s,
      classes: [...s.classes, ...newClasses],
      students,
      activities: this.logActivity(
        s,
        'PR',
        'sage',
        'Annual student promotion completed',
        `${assignments.length} passed students promoted to Grade ${targetGradeNum}${newClassesCreated.length ? ' (' + newClassesCreated.join(', ') + ')' : ''}`
      ),
    });

    return { promoted: assignments.length, newClassesCreated };
  }

  getActivitiesForUser(user: { role: string; email?: string; name?: string } | null): ActivityItem[] {
    const s = this.snapshot;
    if (!user || user.role !== 'teacher') {
      return s.activities;
    }

    const teacher = this.getTeacherByEmailOrName(user.email, user.name);
    if (!teacher) {
      return s.activities.filter((a) =>
        /notice|announcement|event|holiday|showcase|exam/i.test(`${a.title} ${a.detail}`)
      );
    }

    const homeroom = teacher.homeroomClass || '';
    const myClasses = this.getTeacherScopeClasses(user);
    const homeroomStudents = homeroom
      ? s.students.filter((st) => st.class === homeroom).map((st) => st.name.toLowerCase())
      : [];
    const teacherNameLower = teacher.name.toLowerCase();
    const subjectLower = teacher.subject.toLowerCase();

    return s.activities.filter((act) => {
      const hay = `${act.title} ${act.detail}`.toLowerCase();
      if (/notice|announcement|event|holiday|showcase|conference/.test(hay)) return true;
      if (hay.includes(teacherNameLower)) return true;
      if (/fee|invoice|payment|payroll|salary|school profile/.test(hay)) return false;
      for (const ck of myClasses) {
        if (hay.includes(ck.toLowerCase())) {
          if (ck === homeroom) return true;
          if (hay.includes(subjectLower)) return true;
        }
      }
      if (homeroomStudents.some((nm) => hay.includes(nm))) return true;
      return false;
    });
  }

  getTeacherScopeClasses(user: { role: string; email?: string; name?: string } | null): string[] {
    const s = this.snapshot;
    if (!user || user.role !== 'teacher') {
      return s.classes.map((c) => c.classKey);
    }
    const teacher = this.getTeacherByEmailOrName(user.email, user.name);
    if (!teacher) return [];
    const taught = s.timetable.filter((slot) => slot.teacher === teacher.name).map((slot) => slot.classKey);
    return Array.from(new Set([...(teacher.homeroomClass ? [teacher.homeroomClass] : []), ...taught]));
  }

  getStudentAttendanceRate(studentId: string): number {
    const holidaySet = new Set(this.snapshot.holidays.map((h) => h.date));
    const rows = this.snapshot.attendance.filter(
      (a) => a.studentId === studentId && !this.isWeekend(a.date) && !holidaySet.has(a.date)
    );
    if (!rows.length) return 100;
    const score = rows.reduce((sum, a) => {
      if (a.status === 'present' || a.status === 'late') return sum + 1;
      if (a.status === 'half-day') return sum + 0.5;
      return sum;
    }, 0);
    return Math.round((score / rows.length) * 100);
  }

  computeGrade(percent: number): { letter: string; gpa: number; tone: string } {
    if (percent >= 90) return { letter: 'A+', gpa: 4.0, tone: 'sage' };
    if (percent >= 80) return { letter: 'A', gpa: 3.7, tone: 'sage' };
    if (percent >= 70) return { letter: 'B+', gpa: 3.3, tone: 'blue' };
    if (percent >= 60) return { letter: 'B', gpa: 3.0, tone: 'blue' };
    if (percent >= 50) return { letter: 'C', gpa: 2.3, tone: 'amber' };
    if (percent >= 35) return { letter: 'D', gpa: 1.5, tone: 'amber' };
    return { letter: 'F', gpa: 0.0, tone: 'rose' };
  }

  exportCSV(filename: string, headers: string[], rows: Array<Array<string | number | undefined>>): void {
    const escape = (v: string | number | undefined) => {
      const str = String(v ?? '');
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
