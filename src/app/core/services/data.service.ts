import { Injectable, signal } from '@angular/core';
import {
  addDoc, collection, deleteDoc, deleteField, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, storage } from '../firebase';
import { Announcement, AnnouncementComment, CalendarHighlight, Course, Enrollment, InboxItem, Note, NotificationRecord, Semester, StudentProfile, StudyPost, Subject, Task, normalizeTask, sortTasksByDueDate } from '../models';
import { environment } from '../../../environments/environment';
import { emailLookupKey } from '../utils/email-lookup';

@Injectable({ providedIn: 'root' })
export class DataService {
  // Students
  async getStudents(): Promise<StudentProfile[]> {
    const snap = await getDocs(query(collection(db, 'users'), where('role', '==', 'student')));
    return snap.docs.map(d => d.data() as StudentProfile);
  }

  /**
   * Live student records for the admin dashboard and directory. Returns an
   * unsubscribe function so callers can stop listening when they are destroyed.
   */
  watchStudents(
    onChange: (students: StudentProfile[]) => void,
    onError?: (error: Error) => void,
  ): () => void {
    return onSnapshot(
      query(collection(db, 'users'), where('role', '==', 'student')),
      snap => onChange(snap.docs.map(d => d.data() as StudentProfile)),
      error => onError?.(error),
    );
  }

  async updateStudent(uid: string, data: Partial<StudentProfile>) {
    await updateDoc(doc(db, 'users', uid), { ...data, updatedAt: Date.now() } as any);
  }

  async suspendStudent(uid: string, reason: string) { await this.updateStudent(uid, { status: 'suspended', suspensionReason: reason, suspendedAt: Date.now() }); }
  async liftSuspension(uid: string) { await this.updateStudent(uid, { status: 'approved', suspensionReason: '' } as any); }

  /**
   * Permanently removes a student account and all of its data from Firestore:
   * profile, Gmail lookup, tasks, notes, enrollments, calendar highlights,
   * study posts, user notifications, and admin registration notifications.
   * The Firebase Auth user cannot be deleted from the client (requires admin
   * credentials), so the Auth account is left intact but orphaned.
   */
  async deleteStudentAccount(student: StudentProfile) {
    const uid = student.uid;
    const batch = writeBatch(db);

    // Collect all docs to delete across collections.
    const [tasksSnap, notesSnap, enrollmentsSnap, highlightsSnap, postsSnap, adminNotifsSnap] = await Promise.all([
      getDocs(query(collection(db, 'tasks'), where('studentId', '==', uid))),
      getDocs(query(collection(db, 'notes'), where('studentId', '==', uid))),
      getDocs(query(collection(db, 'enrollments'), where('studentId', '==', uid))),
      getDocs(query(collection(db, 'calendarHighlights'), where('studentId', '==', uid))),
      getDocs(query(collection(db, 'studyPosts'), where('studentId', '==', uid))),
      getDocs(query(collection(db, 'adminNotifications'), where('studentId', '==', uid))),
    ]);
    for (const snap of [tasksSnap, notesSnap, enrollmentsSnap, highlightsSnap, postsSnap, adminNotifsSnap]) {
      snap.docs.forEach(d => batch.delete(d.ref));
    }

    // User notifications subcollection.
    const notifsSnap = await getDocs(collection(db, 'users', uid, 'notifications'));
    notifsSnap.docs.forEach(d => batch.delete(d.ref));

    // Gmail lookup: the document ID is the SHA-256 hash of the lowercased
    // Gmail, so it can be deleted by computing the key.
    if (student.email) {
      const lookupKey = await emailLookupKey(student.email);
      const lookupRef = doc(db, 'studentLookups', lookupKey);
      const lookupSnap = await getDoc(lookupRef);
      if (lookupSnap.exists()) batch.delete(lookupSnap.ref);
    }

    await batch.commit();

    // The profile document is not part of the batch (it is not listed above);
    // delete it separately.
    await deleteDoc(doc(db, 'users', uid));
  }

  // Courses
  async getCourses(): Promise<Course[]> {
    const snap = await getDocs(query(collection(db, 'courses'), orderBy('createdAt', 'asc')));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Course));
  }

  /** Live course catalog, used by the admin dashboard analytics. */
  watchCourses(
    onChange: (courses: Course[]) => void,
    onError?: (error: Error) => void,
  ): () => void {
    return onSnapshot(
      query(collection(db, 'courses'), orderBy('createdAt', 'asc')),
      snap => onChange(snap.docs.map(d => ({ id: d.id, ...d.data() } as Course))),
      error => onError?.(error),
    );
  }

  async createCourse(data: Omit<Course, 'id'>) { return addDoc(collection(db, 'courses'), data); }

  /**
   * Updates a course. When the name changes, every student profile and subject
   * that references the old name is migrated in the same batch so records stay
   * consistent (Integrity).
   */
  async updateCourse(id: string, data: Partial<Course>, previousName?: string) {
    const nextName = (data.name || '').trim();
    const oldName = (previousName || '').trim();
    const batch = writeBatch(db);
    batch.update(doc(db, 'courses', id), data as any);
    if (nextName && oldName && nextName !== oldName) {
      const [subjectsSnap, studentsSnap] = await Promise.all([
        getDocs(query(collection(db, 'subjects'), where('course', '==', oldName))),
        getDocs(query(collection(db, 'users'), where('course', '==', oldName))),
      ]);
      subjectsSnap.docs.forEach(d => batch.update(d.ref, { course: nextName }));
      studentsSnap.docs.forEach(d => batch.update(d.ref, { course: nextName }));
    }
    await batch.commit();
  }

  async deleteCourse(id: string) { await deleteDoc(doc(db, 'courses', id)); }

  async isCoursesInitialized(): Promise<boolean> {
    const snap = await getDoc(doc(db, 'settings', 'coursesInitialized'));
    return snap.exists();
  }

  async markCoursesInitialized() {
    await setDoc(doc(db, 'settings', 'coursesInitialized'), { at: Date.now() });
  }

  // Subjects
  async getSubjects(): Promise<Subject[]> {
    const snap = await getDocs(query(collection(db, 'subjects'), orderBy('createdAt', 'desc')));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Subject));
  }

  async getSubjectsFor(course: string, yearLevel: string, semester?: string): Promise<Subject[]> {
    const snap = await getDocs(query(collection(db, 'subjects'), where('course', '==', course), where('yearLevel', '==', yearLevel)));
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Subject)).sort((a, b) => b.createdAt - a.createdAt);
    return semester ? list.filter(s => (s.semester || '1st Semester') === semester) : list;
  }

  async createSubject(data: Omit<Subject, 'id'>) {
    return addDoc(collection(db, 'subjects'), data);
  }

  async updateSubject(id: string, data: Partial<Subject>) {
    await updateDoc(doc(db, 'subjects', id), data as any);
  }

  async deleteSubject(id: string) { await deleteDoc(doc(db, 'subjects', id)); }

  // Enrollment — only what the student chose, never automatic
  /** Bumped whenever an enrollment changes so the sidebar can refresh. */
  readonly enrollmentRevision = signal(0);

  async getEnrollments(studentId: string): Promise<Enrollment[]> {
    const snap = await getDocs(query(collection(db, 'enrollments'), where('studentId', '==', studentId)));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Enrollment));
  }

  /** Live enrollment records so the dashboard activity updates in real time. */
  watchEnrollments(
    onChange: (enrollments: Enrollment[]) => void,
    onError?: (error: Error) => void,
  ): () => void {
    return onSnapshot(
      collection(db, 'enrollments'),
      snap => onChange(snap.docs.map(d => ({ id: d.id, ...d.data() } as Enrollment))),
      error => onError?.(error),
    );
  }

  /** Student enrolls in a subject directly. No admin approval is needed. */
  async enrollSubject(student: StudentProfile, subject: Subject, semester: Semester) {
    const now = Date.now();
    const enrollmentId = `${student.uid}_${subject.id}`;
    await setDoc(doc(db, 'enrollments', enrollmentId), {
      studentId: student.uid,
      subjectId: subject.id,
      course: subject.course,
      yearLevel: subject.yearLevel,
      semester,
      status: 'approved',
      approvedAt: now,
      createdAt: now,
    } as any);
    this.enrollmentRevision.update(v => v + 1);
  }

  async unenrollSubject(studentId: string, subjectId: string) {
    await deleteDoc(doc(db, 'enrollments', `${studentId}_${subjectId}`));
    this.enrollmentRevision.update(v => v + 1);
  }

  // Tasks
  private mapTask(d: { id: string; data: () => any }): Task {
    return normalizeTask({ ...(d.data() as Partial<Task>), id: d.id });
  }
  async getTasks(studentId: string): Promise<Task[]> {
    const snap = await getDocs(query(collection(db, 'tasks'), where('studentId', '==', studentId)));
    return sortTasksByDueDate(snap.docs.map(d => this.mapTask(d)));
  }
  /** Live task list for one student. Respects the owner-scoped rules. */
  watchTasks(
    studentId: string,
    onChange: (tasks: Task[]) => void,
    onError?: (error: Error) => void,
  ): () => void {
    return onSnapshot(
      query(collection(db, 'tasks'), where('studentId', '==', studentId)),
      snap => onChange(sortTasksByDueDate(snap.docs.map(d => this.mapTask(d)))),
      error => onError?.(error),
    );
  }
  /** Live task list across all students. Only admins can read every task. */
  watchAllTasks(
    onChange: (tasks: Task[]) => void,
    onError?: (error: Error) => void,
  ): () => void {
    return onSnapshot(
      collection(db, 'tasks'),
      snap => onChange(snap.docs.map(d => this.mapTask(d))),
      error => onError?.(error),
    );
  }
  async getAllTasks(): Promise<Task[]> {
    const snap = await getDocs(collection(db, 'tasks'));
    return snap.docs.map(d => this.mapTask(d));
  }

  async createTask(data: Omit<Task, 'id'>) { return addDoc(collection(db, 'tasks'), data); }
  async updateTask(id: string, data: Partial<Task>) { await updateDoc(doc(db, 'tasks', id), data as any); }
  /** Sets completion state and clears `completedAt` cleanly when unchecked. */
  async setTaskCompleted(id: string, completed: boolean) {
    const patch = completed
      ? { completed: true, completedAt: Date.now() }
      : { completed: false, completedAt: deleteField() };
    await updateDoc(doc(db, 'tasks', id), patch as any);
  }
  async deleteTask(id: string) { await deleteDoc(doc(db, 'tasks', id)); }

  // Notification history (per student)
  async getNotificationHistory(uid: string): Promise<NotificationRecord[]> {
    const snap = await getDocs(query(
      collection(db, 'users', uid, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(80),
    ));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as NotificationRecord));
  }

  async saveNotification(uid: string, record: NotificationRecord) {
    const { id, ...data } = record;
    await setDoc(doc(db, 'users', uid, 'notifications', id), data as any);
  }

  /** Admin notifications - top-level collection */
  async getAdminNotifications(): Promise<NotificationRecord[]> {
    const snap = await getDocs(query(
      collection(db, 'adminNotifications'),
      orderBy('createdAt', 'desc'),
      limit(80),
    ));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as NotificationRecord));
  }

  async createAdminNotification(record: NotificationRecord) {
    const { id, ...data } = record;
    const payload: Record<string, any> = { ...data, read: data.read ?? false };
    // Firestore rejects undefined values, so keep only fields that have data.
    Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key]);
    await setDoc(doc(db, 'adminNotifications', id), payload);
  }

  async markAdminNotificationRead(notifId: string) {
    await updateDoc(doc(db, 'adminNotifications', notifId), { read: true } as any);
  }

  async clearAdminNotification(notifId: string) {
    await deleteDoc(doc(db, 'adminNotifications', notifId));
  }

  // Notes
  async getNotes(studentId: string): Promise<Note[]> {
    const snap = await getDocs(query(collection(db, 'notes'), where('studentId', '==', studentId)));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Note)).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  // Calendar highlights (one document per student per day)
  async getCalendarHighlights(studentId: string): Promise<CalendarHighlight[]> {
    const snap = await getDocs(query(collection(db, 'calendarHighlights'), where('studentId', '==', studentId)));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as CalendarHighlight));
  }

  async setCalendarHighlight(studentId: string, date: string, color: string) {
    await setDoc(doc(db, 'calendarHighlights', `${studentId}_${date}`), {
      studentId, date, color, updatedAt: Date.now(),
    } as any);
  }

  async clearCalendarHighlight(studentId: string, date: string) {
    await deleteDoc(doc(db, 'calendarHighlights', `${studentId}_${date}`));
  }

  async createNote(data: Omit<Note, 'id'>) { return addDoc(collection(db, 'notes'), data); }
  async updateNote(id: string, data: Partial<Note>) { await updateDoc(doc(db, 'notes', id), data as any); }
  async deleteNote(id: string) { await deleteDoc(doc(db, 'notes', id)); }

  // Study buddy board
  async getStudyPosts(): Promise<StudyPost[]> {
    const snap = await getDocs(query(collection(db, 'studyPosts'), orderBy('createdAt', 'desc')));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as StudyPost));
  }

  async getStudyPostsByStudent(studentId: string): Promise<StudyPost[]> {
    const snap = await getDocs(query(collection(db, 'studyPosts'), where('studentId', '==', studentId)));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as StudyPost)).sort((a, b) => b.createdAt - a.createdAt);
  }

  async createStudyPost(data: Omit<StudyPost, 'id'>) { return addDoc(collection(db, 'studyPosts'), data); }
  async updateStudyPost(id: string, data: Partial<StudyPost>) { await updateDoc(doc(db, 'studyPosts', id), data as any); }
  async deleteStudyPost(id: string) { await deleteDoc(doc(db, 'studyPosts', id)); }

  async uploadFile(path: string, file: File): Promise<string> {
    const r = ref(storage, path);
    await uploadBytes(r, file);
    return getDownloadURL(r);
  }

  /**
   * Firebase Storage needs an enabled bucket (which currently requires a
   * billing account on this project). Profile photos fall back to a small
   * inline data URL so avatars keep working without it.
   */
  async isStorageAvailable(): Promise<boolean> {
    if (!this.storageCheck) {
      this.storageCheck = (async () => {
        try {
          const res = await fetch(
            `https://firebasestorage.googleapis.com/v0/b/${environment.firebase.storageBucket}/o`,
            { method: 'GET' }
          );
          // A missing bucket returns 404; an existing bucket returns 401/403/200.
          return res.status !== 404;
        } catch {
          return false;
        }
      })();
    }
    return this.storageCheck;
  }

  /** Uploads a profile photo, falling back to a small inline data URL. */
  async uploadProfilePhoto(uid: string, file: File): Promise<string> {
    if (!file.type.startsWith('image/')) {
      throw new Error('Please choose an image file for your profile photo.');
    }
    if (file.size > 2 * 1024 * 1024) {
      throw new Error('Profile photo must be 2 MB or smaller.');
    }
    if (await this.isStorageAvailable()) {
      try {
        // Randomised filename: never expose the original filename, which can
        // leak personal details, in a shareable download URL.
        const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}_${Math.random().toString(36).slice(2)}`;
        return await this.withTimeout(
          this.uploadFile(`profiles/${uid}/${id}.${this.imageExtension(file)}`, file),
          15000
        );
      } catch {
        // Fall through to the inline fallback.
      }
    }
    if (file.size > 250 * 1024) {
      throw new Error('Photo is too large. Firebase Storage is not enabled, so the current limit is 250 KB.');
    }
    return `data:${file.type || 'image/jpeg'};base64,${await this.fileToBase64(file)}`;
  }

  private imageExtension(file: File): string {
    const byType: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
    };
    return byType[file.type] || 'img';
  }

  // Announcements
  async getAnnouncements(): Promise<Announcement[]> {
    const snap = await getDocs(query(collection(db, 'announcements'), orderBy('createdAt', 'desc')));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Announcement));
  }
  async createAnnouncement(data: Omit<Announcement, 'id'>) {
    return addDoc(collection(db, 'announcements'), data);
  }
  async updateAnnouncement(id: string, data: Partial<Announcement>) {
    await updateDoc(doc(db, 'announcements', id), data as any);
  }
  async deleteAnnouncement(id: string) { await deleteDoc(doc(db, 'announcements', id)); }

  // Announcement comments
  async getAnnouncementComments(announcementId: string): Promise<AnnouncementComment[]> {
    const snap = await getDocs(query(collection(db, 'announcementComments'), where('announcementId', '==', announcementId)));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as AnnouncementComment)).sort((a, b) => a.createdAt - b.createdAt);
  }
  async createAnnouncementComment(data: Omit<AnnouncementComment, 'id'>) {
    return addDoc(collection(db, 'announcementComments'), data);
  }
  async updateAnnouncementComment(id: string, data: Partial<AnnouncementComment>) {
    await updateDoc(doc(db, 'announcementComments', id), data as any);
  }
  async deleteAnnouncementComment(id: string) { await deleteDoc(doc(db, 'announcementComments', id)); }

  // Inbox (per-user notifications)
  async getInbox(uid: string): Promise<InboxItem[]> {
    const snap = await getDocs(query(collection(db, 'inbox'), where('recipientUid', '==', uid)));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as InboxItem)).sort((a, b) => b.createdAt - a.createdAt);
  }
  async createInboxItem(data: Omit<InboxItem, 'id'>) { return addDoc(collection(db, 'inbox'), data); }
  async markInboxRead(id: string) { await updateDoc(doc(db, 'inbox', id), { read: true } as any); }
  async markAllInboxRead(uid: string) {
    const items = await this.getInbox(uid);
    await Promise.all(items.filter(i => !i.read).map(i => this.markInboxRead(i.id)));
  }

  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const comma = result.indexOf(',');
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.onerror = () => reject(reader.error || new Error('Could not read the selected file.'));
      reader.readAsDataURL(file);
    });
  }

  private withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Storage upload timed out.')), ms);
      promise.then(
        value => { clearTimeout(timer); resolve(value); },
        error => { clearTimeout(timer); reject(error); }
      );
    });
  }

  private storageCheck?: Promise<boolean>;
}
