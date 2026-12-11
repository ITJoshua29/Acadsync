export type Role = 'admin' | 'student';
export type StudentStatus = 'pending' | 'approved' | 'suspended';
export type Semester = '1st Semester' | '2nd Semester';
export const SEMESTERS: Semester[] = ['1st Semester', '2nd Semester'];

export interface AppUser {
  uid: string;
  email: string;
  role: Role;
  displayName: string;
  photoURL?: string;
  createdAt: number;
}

export interface StudentProfile extends AppUser {
  role: 'student';
  /** 8-digit login ID: first four digits are the year, last four are random. */
  studentId?: string;
  course: string;
  yearLevel: string;
  semester?: Semester;
  section: string;
  status: StudentStatus;
  suspensionReason?: string;
  suspendedAt?: number;
  bio?: string;
}

export interface AdminProfile extends AppUser {
  role: 'admin';
  title?: string;
}

export interface Course {
  id: string;
  name: string;
  description?: string;
  theme?: string;
  createdBy: string;
  createdAt: number;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  description?: string;
  course: string;
  yearLevel: string;
  semester?: Semester;
  createdBy: string;
  createdAt: number;
}

export interface Task {
  id: string;
  subjectId: string;
  studentId: string;
  title: string;
  description?: string;
  dueDate: string; // ISO date
  completed: boolean;
  createdAt: number;
  completedAt?: number;
}

export interface Note {
  id: string;
  subjectId: string;
  studentId: string;
  title: string;
  content: string;
  moduleTag: string;
  createdAt: number;
  updatedAt: number;
}

export type StudyMode = 'online' | 'face-to-face' | 'either';

/** A study-buddy request posted by a student and visible to classmates. */
export interface StudyPost {
  id: string;
  studentId: string;
  studentName: string;
  course: string;
  yearLevel: string;
  section: string;
  subjectId?: string;
  subjectName: string;
  topic: string;
  details?: string;
  mode: StudyMode;
  schedule?: string;
  status: 'open' | 'closed';
  createdAt: number;
  updatedAt?: number;
}

/** A student's color-coded calendar day. */
export interface CalendarHighlight {
  id: string;
  studentId: string;
  /** Local calendar date in YYYY-MM-DD form. */
  date: string;
  color: string;
  updatedAt: number;
}

/** An announcement posted by an admin (or system) and visible to all students. */
export interface Announcement {
  id: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  authorPhotoURL?: string;
  authorRole: 'admin' | 'student';
  createdAt: number;
  updatedAt?: number;
}

/** A comment (or reply) on an announcement. Replies use parentId. */
export interface AnnouncementComment {
  id: string;
  announcementId: string;
  parentId: string | null;
  authorId: string;
  authorName: string;
  authorPhotoURL?: string;
  content: string;
  createdAt: number;
}

/** A lightweight inbox item delivered to a single user (e.g. new announcement). */
export interface InboxItem {
  id: string;
  recipientUid: string;
  type: 'announcement' | 'comment' | 'general';
  title: string;
  body?: string;
  refId?: string;
  read: boolean;
  createdAt: number;
}

export interface NotificationItem {
  id: string;
  type: 'upcoming' | 'overdue';
  task: Task;
  subjectName: string;
  dueDate: string;
}

/** A saved notification event shown on the bell menu's History tab. */
export interface NotificationRecord {
  id: string;
  taskId: string;
  title: string;
  subjectName: string;
  dueDate: string;
  type: 'upcoming' | 'overdue' | 'completed' | 'registration' | 'comment';
  createdAt: number;
  studentId?: string;
  course?: string;
  yearLevel?: string;
  section?: string;
  read?: boolean;
}

export const COURSES = ['BS Computer Science', 'BS Information Technology', 'BS Information Systems', 'BS Computer Engineering'];
export const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
export const SECTIONS = ['A', 'B', 'C', 'D'];
