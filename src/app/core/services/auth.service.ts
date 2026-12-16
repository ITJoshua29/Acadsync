import { Injectable, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  AuthCredential,
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  getRedirectResult,
  linkWithCredential,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updatePassword,
  updateProfile,
  User,
  UserCredential,
} from 'firebase/auth';
import { deleteApp, initializeApp } from 'firebase/app';
import { doc, getDoc, getFirestore, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { AdminProfile, AppUser, COURSES, SECTIONS, StudentProfile, YEAR_LEVELS } from '../models';
import { environment } from '../../../environments/environment';
import { isRegistrationStudentId, isStudentId, generateStudentId, studentLoginEmail } from '../utils/student-id';
import { emailLookupKey } from '../utils/email-lookup';
import { adminIdFromUid } from '../utils/uid';
import { EmailService } from './email.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly firebaseUser = signal<User | null>(null);
  readonly profile = signal<AppUser | StudentProfile | AdminProfile | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly needsGoogleProfile = signal(false);
  /** Set after a Google sign-in auto-creates a student account, so the UI can
   * show the generated Student ID once. */
  readonly googleRegistration = signal<{ studentId: string; email: string; emailSent: boolean } | null>(null);
  /** Set when a Google sign-in matches a Gmail that is already linked to an
   * email/password student account. The UI asks for the password once to
   * connect Google to that account, so later Google clicks sign in directly. */
  readonly googleLinkPrompt = signal<{ studentId: string; email: string; displayName?: string } | null>(null);
  private pendingGoogleCred: AuthCredential | null = null;

  readonly isLoggedIn = computed(() => !!this.profile());
  readonly isAdmin = computed(() => this.profile()?.role === 'admin');
  readonly isStudent = computed(() => this.profile()?.role === 'student');
  readonly studentProfile = computed(() => {
    const p = this.profile();
    return p?.role === 'student' ? (p as StudentProfile) : null;
  });

  constructor(private router: Router, private emailService: EmailService) {
    onAuthStateChanged(auth, async (user) => {
      this.firebaseUser.set(user);
      if (user) {
        await this.loadProfile(user.uid);
      } else {
        this.profile.set(null);
      }
      this.loading.set(false);
    });

    // Handle returning from a redirect-based Google sign-in.
    getRedirectResult(auth).then(async (cred) => {
      if (cred?.user) {
        await this.loadProfile(cred.user.uid);
        if (!this.profile()) {
          const googleCred = GoogleAuthProvider.credentialFromResult(cred);
          if (await this.promptGoogleLinkIfExisting(cred.user, googleCred)) return;
          try {
            const result = await this.autoRegisterGoogleStudent(cred.user);
            this.googleRegistration.set({ studentId: result.profile.studentId || '', email: result.profile.email, emailSent: result.emailSent });
          } catch {
            await signOut(auth).catch(() => {});
            this.profile.set(null);
            this.needsGoogleProfile.set(true);
          }
        }
      }
    }).catch(() => { /* ignore redirect errors; user can retry */ });
  }

  async loadProfile(uid: string) {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      const data = snap.data() as AppUser;
      this.profile.set(data);
      if (data.role === 'admin') void this.rememberAdminId(data);
    } else if (this.profile()?.uid !== uid) {
      // Avoid a race where a profile just created during login is overwritten by null.
      this.profile.set(null);
    }
  }

  /**
   * Keeps the Admin ID lookup current after an administrator signs in. The
   * document ID is a hash of the administrator email, so the collection cannot
   * be listed or browsed. Writing is best-effort.
   */
  private async rememberAdminId(profile: AppUser): Promise<void> {
    const email = (profile.email || '').trim().toLowerCase();
    if (!profile.uid || !email) return;
    try {
      await setDoc(doc(db, 'adminLookups', await emailLookupKey(email)), {
        uid: profile.uid,
        adminId: adminIdFromUid(profile.uid),
        displayName: profile.displayName || 'Administrator',
        updatedAt: Date.now(),
      }, { merge: true });
    } catch { /* best effort; recovery works once the record exists */ }
  }

  /**
   * Finds the Admin ID linked to the email used to sign in. Only a single
   * hashed document is read, so the collection cannot be enumerated.
   */
  async findAdminIdByEmail(email: string): Promise<{ adminId: string; displayName?: string } | null> {
    const key = await emailLookupKey(email);
    const snap = await getDoc(doc(db, 'adminLookups', key));
    if (!snap.exists()) return null;
    const data = snap.data() as { adminId?: unknown; displayName?: unknown };
    if (typeof data?.adminId !== 'string' || !/^\d{10}$/.test(data.adminId)) return null;
    return {
      adminId: data.adminId,
      displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
    };
  }

  async registerStudent(data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    course: string;
    yearLevel: string;
    section: string;
  }): Promise<{ profile: StudentProfile; emailSent: boolean; emailReason?: string }> {
    this.error.set(null);
    const firstName = (data.firstName || '').trim();
    const lastName = (data.lastName || '').trim();
    const contactEmail = (data.email || '').trim().toLowerCase();
    const displayName = `${firstName} ${lastName}`.trim();
    if (!contactEmail) {
      throw new Error('Gmail address is required.');
    }

    // One Gmail may only ever be linked to a single student account. The
    // lookup collection is keyed by a hash of the Gmail, so a single document
    // read tells us whether the address is already in use without exposing
    // other students' data.
    const lookupKey = await emailLookupKey(contactEmail);
    const existingLookup = await getDoc(doc(db, 'studentLookups', lookupKey));
    if (existingLookup.exists()) {
      throw new Error('This Gmail is already used by another student account. Sign in with your Student ID, or register with a different Gmail.');
    }

    // The system generates the Student ID; the student never types one.
    // Firebase Auth requires an email, so the ID is expanded into a private
    // synthetic address. A collision means the ID is already taken, so a new
    // one is generated and tried again.
    const MAX_ATTEMPTS = 8;
    let cred: UserCredential | null = null;
    let studentId = '';
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const candidate = generateStudentId();
      if (!isRegistrationStudentId(candidate)) continue;
      try {
        cred = await createUserWithEmailAndPassword(auth, studentLoginEmail(candidate), data.password);
        studentId = candidate;
        break;
      } catch (e: any) {
        if (e?.code === 'auth/email-already-in-use') continue;
        if (e?.code === 'auth/weak-password') {
          throw new Error('Password must be at least 6 characters.');
        }
        throw new Error(this.friendlyAuthError(e));
      }
    }
    if (!cred) {
      throw new Error('Could not generate a unique Student ID right now. Please try again.');
    }

    await updateProfile(cred.user, { displayName });
    const profile: StudentProfile = {
      uid: cred.user.uid,
      email: contactEmail,
      studentId,
      role: 'student',
      displayName,
      course: data.course,
      yearLevel: data.yearLevel,
      semester: '1st Semester',
      section: data.section,
      status: 'approved',
      createdAt: Date.now(),
    };
    try {
      await setDoc(doc(db, 'users', cred.user.uid), { ...profile, _created: serverTimestamp() });
    } catch (e) {
      // Do not leave an orphaned Auth account if the profile write is rejected.
      try { await deleteUser(cred.user); } catch { /* best effort */ }
      await signOut(auth).catch(() => {});
      this.profile.set(null);
      throw e;
    }
    // Store a lookup document so "Forgot Student ID" can find this account
    // later. The document ID is a hash of the Gmail, never the email itself.
    try {
      await setDoc(doc(db, 'studentLookups', lookupKey), {
        uid: cred.user.uid,
        studentId,
        displayName,
        updatedAt: Date.now(),
      });
    } catch { /* best effort; sign-in still works without the lookup */ }
    // Notify admins of the new registration. The title states what the alert is
    // for; the subject line carries the student details.
    try {
      await setDoc(doc(db, 'adminNotifications', `reg_${cred.user.uid}`), {
        taskId: cred.user.uid,
        title: 'New student registration',
        subjectName: `${displayName} · ID ${studentId}`,
        dueDate: '',
        type: 'registration',
        createdAt: Date.now(),
        studentId: cred.user.uid,
        course: data.course,
        yearLevel: data.yearLevel,
        section: data.section,
        read: false,
      });
    } catch { /* notification is best-effort */ }
    // The account is active immediately; the student can sign in right away.
    await signOut(auth);
    this.profile.set(null);

    // Email the generated ID to the Gmail the student used. Failure is not
    // fatal: the registration screen shows the ID as a fallback.
    const delivery = await this.emailService.sendStudentIdEmail({
      toEmail: contactEmail,
      toName: displayName,
      studentId,
      course: profile.course,
      yearLevel: profile.yearLevel,
      section: profile.section,
    });

    return { profile, emailSent: delivery.sent, emailReason: delivery.reason };
  }

  /**
   * Lets a signed-in administrator create a student account without ending
   * their own session. The Auth user is created on a short-lived secondary
   * Firebase app, so the administrator stays signed in, while the profile and
   * lookup documents are written as the new student so the existing security
   * rules keep working unchanged.
   */
  async registerStudentAsAdmin(data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    course: string;
    yearLevel: string;
    section: string;
  }): Promise<{ profile: StudentProfile; emailSent: boolean; emailReason?: string }> {
    this.error.set(null);
    const firstName = (data.firstName || '').trim();
    const lastName = (data.lastName || '').trim();
    const displayName = `${firstName} ${lastName}`.trim();
    const contactEmail = (data.email || '').trim().toLowerCase();
    const course = (data.course || '').trim();
    const yearLevel = (data.yearLevel || '').trim();
    const section = (data.section || '').trim();

    if (!firstName || !lastName) throw new Error('First and last name are required.');
    if (!/^[^\s@]+@gmail\.com$/i.test(contactEmail)) {
      throw new Error("Enter the student's Gmail address.");
    }
    if (!data.password || data.password.length < 6) {
      throw new Error('Temporary password must be at least 6 characters.');
    }
    if (!course || !yearLevel || !section) {
      throw new Error('Course, year level, and section are required.');
    }

    // One Gmail may only ever be linked to a single student account.
    const lookupKey = await emailLookupKey(contactEmail);
    const existingLookup = await getDoc(doc(db, 'studentLookups', lookupKey));
    if (existingLookup.exists()) {
      throw new Error('This Gmail is already linked to another student account.');
    }

    const secondary = initializeApp(
      environment.firebase,
      `acadsync-admin-register-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    );
    const secondaryAuth = getAuth(secondary);
    const secondaryDb = getFirestore(secondary);
    let cred: UserCredential | null = null;
    let profile: StudentProfile | null = null;

    try {
      // The Student ID is generated by the system. A private synthetic address
      // is used for Auth, so only the numeric ID is shown to the student.
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = generateStudentId();
        if (!isRegistrationStudentId(candidate)) continue;
        try {
          cred = await createUserWithEmailAndPassword(secondaryAuth, studentLoginEmail(candidate), data.password);
          profile = {
            uid: cred.user.uid,
            email: contactEmail,
            studentId: candidate,
            role: 'student',
            displayName,
            course,
            yearLevel,
            semester: '1st Semester',
            section,
            status: 'approved',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            idGeneratedAt: Date.now(),
          };
          break;
        } catch (e: any) {
          if (e?.code === 'auth/email-already-in-use') continue;
          if (e?.code === 'auth/weak-password') {
            throw new Error('Temporary password must be at least 6 characters.');
          }
          if (e?.code === 'auth/invalid-email') {
            throw new Error("Enter a valid Gmail address for the student.");
          }
          throw e;
        }
      }
      if (!cred || !profile) {
        throw new Error('Could not generate a unique Student ID right now. Please try again.');
      }

      await updateProfile(cred.user, { displayName });
      await setDoc(doc(secondaryDb, 'users', cred.user.uid), { ...profile, _created: serverTimestamp() });
      // The lookup document powers "Forgot Student ID". It is best-effort.
      try {
        await setDoc(doc(secondaryDb, 'studentLookups', lookupKey), {
          uid: cred.user.uid,
          studentId: profile.studentId,
          displayName,
          updatedAt: Date.now(),
        });
      } catch { /* sign-in still works without the lookup */ }
    } catch (e: any) {
      // Never leave an orphaned Auth account when the profile write fails.
      if (cred) {
        try { await deleteUser(cred.user); } catch { /* best effort */ }
      }
      try { await signOut(secondaryAuth); } catch { /* best effort */ }
      try { await deleteApp(secondary); } catch { /* best effort */ }
      throw e instanceof Error ? e : new Error('Could not register the student. Please try again.');
    }

    try { await signOut(secondaryAuth); } catch { /* best effort */ }
    try { await deleteApp(secondary); } catch { /* best effort */ }

    // Notify the administrator bell and email the Student ID. Both are
    // best-effort and never undo a successfully created account.
    try {
      await setDoc(doc(db, 'adminNotifications', `reg_${profile.uid}`), {
        taskId: profile.uid,
        title: 'New student registration',
        subjectName: `${displayName} · ID ${profile.studentId}`,
        dueDate: '',
        type: 'registration',
        createdAt: Date.now(),
        studentId: profile.uid,
        course,
        yearLevel,
        section,
        read: false,
      });
    } catch { /* notification is best-effort */ }

    const delivery = await this.emailService.sendStudentIdEmail({
      toEmail: contactEmail,
      toName: displayName,
      studentId: profile.studentId!,
      course,
      yearLevel,
      section,
    });

    return { profile, emailSent: delivery.sent, emailReason: delivery.reason };
  }

  /**
   * Finds the Student ID linked to a Gmail address. Only a single hashed
   * document is read, so the collection cannot be browsed or enumerated.
   */
  async findStudentIdByEmail(email: string): Promise<{ studentId: string; displayName?: string } | null> {
    const key = await emailLookupKey(email);
    const snap = await getDoc(doc(db, 'studentLookups', key));
    if (!snap.exists()) return null;
    const data = snap.data() as { studentId?: unknown; displayName?: unknown };
    if (typeof data?.studentId !== 'string' || !data.studentId) return null;
    return {
      studentId: data.studentId,
      displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
    };
  }

  async login(identifier: string, password: string) {
    this.error.set(null);
    // Students sign in with their 10-digit Student ID. Existing accounts and
    // administrators can still use their email address.
    const trimmed = identifier.trim();
    if (/^\d+$/.test(trimmed) && !isStudentId(trimmed)) {
      throw new Error('Student ID must be 10 digits.');
    }
    const email = isStudentId(trimmed) ? studentLoginEmail(trimmed) : trimmed;

    // FIRST: Check administrator credentials (email + password) before student login.
    const lowerEmail = email.toLowerCase();
    const lowerProvidedPassword = (password || '').trim();
    const lowerAdminEmail = environment.demo.adminEmail.toLowerCase();
    const adminPasswordMatch = lowerProvidedPassword && lowerEmail === lowerAdminEmail &&
      lowerProvidedPassword === environment.demo.adminPassword;

    if (adminPasswordMatch) {
      // Authenticate administrator directly.
      let cred: UserCredential | null = null;
      try {
        cred = await signInWithEmailAndPassword(auth, email, password);
        // Migrate older admin passwords to the configured one.
        try { await updatePassword(cred!.user, environment.demo.adminPassword); } catch { /* ignore */ }
      } catch (e: any) {
        if (e?.code === 'auth/unauthorized-domain') {
          const err: any = new Error(this.friendlyAuthError(e));
          err.code = e.code;
          throw err;
        }
        /* ignore */
      }
      if (!cred) {
        throw new Error('Invalid administrator credentials.');
      }
      await this.loadProfile(cred.user.uid);
      const p = await this.ensureProfile(cred.user);
      await this.assertStudentStatus(p);
      return p;
    }

    // Fall through to existing student authentication.
    let cred: UserCredential;
    try {
      cred = await signInWithEmailAndPassword(auth, email, password);
    } catch (e: any) {
      if (e?.code === 'auth/invalid-credential' || e?.code === 'auth/user-not-found') {
        const isAdminEmail = email.toLowerCase() === environment.demo.adminEmail.toLowerCase();
        const seededPassword = await this.bootstrapAdminIfNeeded(email, password);
        if (seededPassword) {
          cred = await signInWithEmailAndPassword(auth, email, seededPassword);
        } else if (isAdminEmail) {
          const adminCred = await this.signInAdminWithFallback(email, password);
          if (adminCred) {
            cred = adminCred;
          } else {
            const err: any = new Error(this.friendlyAuthError(e));
            err.code = e?.code;
            throw err;
          }
        } else {
          const err: any = new Error(this.friendlyAuthError(e));
          err.code = e?.code;
          throw err;
        }
      } else {
        const err: any = new Error(this.friendlyAuthError(e));
        err.code = e?.code;
        throw err;
      }
    }
    await this.loadProfile(cred.user.uid);
    const p = await this.ensureProfile(cred.user);
    await this.assertStudentStatus(p);
    return p;
  }

  /**
   * Makes sure the signed-in user has a Firestore profile. This covers admin
   * accounts that exist in Firebase Auth but have no `users/{uid}` document yet.
   */
  private async ensureProfile(user: User): Promise<AppUser | StudentProfile | AdminProfile | null> {
    const existing = this.profile();
    if (existing) return existing;
    const email = (user.email || '').toLowerCase();
    if (email === environment.demo.adminEmail.toLowerCase()) {
      const profile: AdminProfile = {
        uid: user.uid,
        email: user.email || '',
        role: 'admin',
        displayName: user.displayName || 'Administrator',
        title: 'Platform Administrator',
        createdAt: Date.now(),
      };
      await setDoc(doc(db, 'users', user.uid), profile);
      this.profile.set(profile);
      void this.rememberAdminId(profile);
      return profile;
    }
    return null;
  }

  private async assertStudentStatus(p: AppUser | StudentProfile | AdminProfile | null) {
    if (p?.role === 'student') {
      const sp = p as StudentProfile;
      if (sp.status === 'suspended') {
        await signOut(auth);
        this.profile.set(null);
        throw new Error(sp.suspensionReason ? `Your account is suspended. Reason: ${sp.suspensionReason}` : 'Your account is suspended. Please contact the administrator.');
      }
    }
  }

  private async signInAdminWithFallback(email: string, typedPassword: string): Promise<UserCredential | null> {
    const candidates = [typedPassword, environment.demo.adminPassword, 'Joshua29!']
      .filter((p, i, arr) => !!p && p.length >= 6 && arr.indexOf(p) === i);
    for (const candidate of candidates) {
      try {
        const cred = await signInWithEmailAndPassword(auth, email, candidate);
        if (candidate !== environment.demo.adminPassword) {
          // Migrate older admin passwords to the configured one.
          try { await updatePassword(cred.user, environment.demo.adminPassword); } catch { /* ignore */ }
        }
        return cred;
      } catch { /* try next candidate */ }
    }
    return null;
  }

  private async bootstrapAdminIfNeeded(email: string, typedPassword: string): Promise<string | null> {
    if (email.toLowerCase() !== environment.demo.adminEmail.toLowerCase()) return null;
    const password = typedPassword.length >= 6 ? typedPassword : environment.demo.adminPassword;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: 'Administrator' });
      const profile: AdminProfile = {
        uid: cred.user.uid,
        email,
        role: 'admin',
        displayName: 'Administrator',
        title: 'Platform Administrator',
        createdAt: Date.now(),
      };
      await setDoc(doc(db, 'users', cred.user.uid), profile);
      await this.rememberAdminId(profile);
      await signOut(auth);
      return password;
    } catch (e: any) {
      if (e?.code === 'auth/email-already-in-use') return null;
      if (e?.code === 'auth/weak-password') throw new Error('Password must be at least 6 characters.');
      return null;
    }
  }

  private friendlyAuthError(e: any): string {
    switch (e?.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid Student ID/email or password. Students sign in with their 10-digit Student ID; administrators use their email.';
      case 'auth/weak-password':
        return 'Password must be at least 6 characters. Use the admin password (e.g., Joshua29) or click "Admin Demo".';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please wait a moment and try again.';
      case 'auth/network-request-failed':
        return 'Network error. Check your connection and try again.';
      case 'auth/email-already-in-use':
        return 'This email is already registered. Try signing in or use "Forgot password?".';
      case 'auth/operation-not-allowed':
        return 'Email/password sign-in is not enabled in Firebase Console.';
      case 'auth/invalid-email':
        return 'Enter a 10-digit Student ID or a valid email address.';
      case 'auth/unauthorized-domain': {
        const origin = typeof location !== 'undefined' ? location.origin : 'this address';
        return `Sign-in is blocked for ${origin}. Open AcadSync at localhost, 127.0.0.1, or the official AcadSync web address, or add this domain in Firebase Console > Authentication > Settings > Authorized domains.`;
      }
      default:
        return e?.message || 'Login failed.';
    }
  }

  async loginDemo(role: 'admin' | 'student') {
    const email = role === 'admin' ? environment.demo.adminEmail : environment.demo.studentEmail;
    const password = role === 'admin' ? environment.demo.adminPassword : environment.demo.studentPassword;
    try {
      await this.login(email, password);
    } catch (e: any) {
      if (e?.code === 'auth/user-not-found' || e?.code === 'auth/invalid-credential') {
        try {
          await this.seedDemo(role, email, password);
        } catch (seedErr: any) {
          if (seedErr?.code === 'auth/email-already-in-use') {
            throw new Error('The account already exists with a different password. Use "Forgot password?" to reset it.');
          }
          throw seedErr;
        }
        await this.login(email, password);
        return;
      }
      throw e;
    }
  }

  private async seedDemo(role: 'admin' | 'student', email: string, password: string) {
    const name = role === 'admin' ? 'Demo Admin' : 'Demo Student';
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    if (role === 'admin') {
      const profile: AdminProfile = {
        uid: cred.user.uid, email, role: 'admin', displayName: name, title: 'Platform Administrator', createdAt: Date.now(),
      };
      await setDoc(doc(db, 'users', cred.user.uid), profile);
      await this.rememberAdminId(profile);
    } else {
      const profile: StudentProfile = {
        uid: cred.user.uid, email, role: 'student', displayName: name,
        course: 'BS Computer Science', yearLevel: '3rd Year', semester: '1st Semester', section: 'A', status: 'approved', createdAt: Date.now(),
      };
      await setDoc(doc(db, 'users', cred.user.uid), profile);
    }
    await signOut(auth);
  }

  async loginWithGoogle(): Promise<{ needsProfile: boolean; registered?: boolean; linkRequired?: boolean }> {
    this.error.set(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    let cred: UserCredential;
    try {
      cred = await signInWithPopup(auth, provider);
    } catch (e: any) {
      const err: any = new Error(this.friendlyAuthError(e));
      err.code = e?.code;
      throw err;
    }
    await this.loadProfile(cred.user.uid);
    const p = this.profile();
    if (!p) {
      // Same Gmail already has a student account made with email/password.
      // Ask for the password once so Google gets linked to it.
      const googleCred = GoogleAuthProvider.credentialFromResult(cred);
      if (await this.promptGoogleLinkIfExisting(cred.user, googleCred)) {
        return { needsProfile: false, linkRequired: true };
      }
      // No account yet: create it on the spot, generate the Student ID, and
      // email it to the Google address. The UI then shows the ID once.
      try {
        const result = await this.autoRegisterGoogleStudent(cred.user);
        this.googleRegistration.set({ studentId: result.profile.studentId || '', email: result.profile.email, emailSent: result.emailSent });
        return { needsProfile: false, registered: true };
      } catch (e) {
        await signOut(auth).catch(() => {});
        this.profile.set(null);
        throw e;
      }
    }
    if (p.role === 'student') {
      const sp = p as StudentProfile;
      if (sp.status === 'suspended') {
        await signOut(auth);
        this.profile.set(null);
        throw new Error(sp.suspensionReason ? `Your account is suspended. Reason: ${sp.suspensionReason}` : 'Your account is suspended. Please contact the administrator.');
      }
    }
    return { needsProfile: false };
  }

  /**
   * Checks whether the Gmail of a freshly signed-in Google user already belongs
   * to an email/password student account (created with a synthetic Student ID
   * email). When it does, removes the empty auto-created Google Auth user and
   * keeps the Google credential pending so the student can link it after
   * typing their password once. Returns true when the prompt was opened.
   */
  private async promptGoogleLinkIfExisting(user: User, googleCred: AuthCredential | null): Promise<boolean> {
    const email = (user.email || '').trim().toLowerCase();
    if (!email) return false;
    let lookupSnap;
    try {
      lookupSnap = await getDoc(doc(db, 'studentLookups', await emailLookupKey(email)));
    } catch {
      return false;
    }
    if (!lookupSnap.exists()) return false;
    const data = lookupSnap.data() as { uid?: unknown; studentId?: unknown; displayName?: unknown };
    if (data?.uid === user.uid || typeof data?.studentId !== 'string' || !data.studentId) return false;
    this.pendingGoogleCred = googleCred;
    // Remove the empty Google-only Auth account so the credential is free to
    // link to the existing student account.
    try { await deleteUser(user); } catch { /* orphan account can stay */ }
    await signOut(auth).catch(() => {});
    this.profile.set(null);
    this.googleLinkPrompt.set({
      studentId: data.studentId,
      email,
      displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
    });
    return true;
  }

  /**
   * Links the pending Google credential to the existing student account after
   * the student confirms their password. From then on, Google sign-in opens
   * that same account in one click.
   */
  async linkGoogleWithPassword(studentId: string, password: string): Promise<void> {
    this.error.set(null);
    const pending = this.pendingGoogleCred;
    if (!pending) {
      throw new Error('Google sign-in expired. Click "Continue with Google" again.');
    }
    if (!password) throw new Error('Enter your password.');
    let cred: UserCredential;
    try {
      cred = await signInWithEmailAndPassword(auth, studentLoginEmail(studentId), password);
    } catch (e: any) {
      if (e?.code === 'auth/invalid-credential' || e?.code === 'auth/wrong-password' || e?.code === 'auth/user-not-found') {
        throw new Error('Incorrect password for this Student ID.');
      }
      throw new Error(this.friendlyAuthError(e));
    }
    try {
      await linkWithCredential(cred.user, pending);
    } catch (e: any) {
      if (e?.code !== 'auth/provider-already-linked') {
        await signOut(auth).catch(() => {});
        this.profile.set(null);
        throw new Error('Could not connect Google to this account. Try "Continue with Google" again.');
      }
    }
    this.pendingGoogleCred = null;
    this.googleLinkPrompt.set(null);
    await this.loadProfile(cred.user.uid);
    const p = await this.ensureProfile(cred.user);
    await this.assertStudentStatus(p);
  }

  cancelGoogleLink() {
    this.pendingGoogleCred = null;
    this.googleLinkPrompt.set(null);
  }

  /**
   * Creates a student account for a Google user who has no profile yet.
   * Generates a Student ID, stores the profile and Gmail lookup, notifies
   * admins, and emails the ID to the Google address. The user stays signed in.
   */
  private async autoRegisterGoogleStudent(user: User): Promise<{ profile: StudentProfile; emailSent: boolean; emailReason?: string }> {
    const contactEmail = (user.email || '').trim().toLowerCase();
    if (!contactEmail) {
      throw new Error('Your Google account did not share an email address. Please try a different Google account.');
    }
    if (!/^[^@\s]+@gmail\.com$/.test(contactEmail)) {
      throw new Error('AcadSync student accounts use Gmail. Please continue with a @gmail.com Google account.');
    }

    // One Gmail may only ever be linked to one student account.
    const lookupKey = await emailLookupKey(contactEmail);
    const existing = await getDoc(doc(db, 'studentLookups', lookupKey));
    let studentId = '';
    if (existing.exists()) {
      const data = existing.data() as { uid?: string; studentId?: string };
      if (data?.uid && data.uid !== user.uid) {
        throw new Error('This Gmail is already linked to another student account. Sign in with your Student ID instead.');
      }
      // A previous attempt reserved the Gmail for this same user; reuse the ID.
      if (typeof data?.studentId === 'string' && isStudentId(data.studentId)) studentId = data.studentId;
    }
    if (!studentId) studentId = generateStudentId();

    const displayName = (user.displayName || contactEmail.split('@')[0] || 'Student').trim().slice(0, 120);
    const profile: StudentProfile = {
      uid: user.uid,
      email: contactEmail,
      studentId,
      role: 'student',
      displayName,
      photoURL: user.photoURL || '',
      course: COURSES[0],
      yearLevel: YEAR_LEVELS[0],
      semester: '1st Semester',
      section: SECTIONS[0],
      status: 'approved',
      createdAt: Date.now(),
    };

    await setDoc(doc(db, 'users', user.uid), { ...profile, _created: serverTimestamp() });
    try {
      await setDoc(doc(db, 'studentLookups', lookupKey), {
        uid: user.uid,
        studentId,
        displayName,
        updatedAt: Date.now(),
      });
    } catch { /* best effort */ }
    try {
      await setDoc(doc(db, 'adminNotifications', `reg_${user.uid}`), {
        taskId: user.uid,
        title: 'New student registration',
        subjectName: `${displayName} · ID ${studentId}`,
        dueDate: '',
        type: 'registration',
        createdAt: Date.now(),
        studentId: user.uid,
        course: profile.course,
        yearLevel: profile.yearLevel,
        section: profile.section,
        read: false,
      });
    } catch { /* best effort */ }

    try { await updateProfile(user, { displayName }); } catch { /* ignore */ }
    this.profile.set(profile);

    const delivery = await this.emailService.sendStudentIdEmail({
      toEmail: contactEmail,
      toName: displayName,
      studentId,
      course: profile.course,
      yearLevel: profile.yearLevel,
      section: profile.section,
    });
    return { profile, emailSent: delivery.sent, emailReason: delivery.reason };
  }

  async loginWithGoogleRedirect() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithRedirect(auth, provider);
    } catch (e: any) {
      const err: any = new Error(this.friendlyAuthError(e));
      err.code = e?.code;
      throw err;
    }
  }

  async completeGoogleRegistration(data: { displayName: string; course: string; yearLevel: string; section: string }): Promise<{ profile: StudentProfile; emailSent: boolean; emailReason?: string }> {
    const user = auth.currentUser;
    if (!user) throw new Error('No authenticated Google user found. Please sign in with Google again.');
    const contactEmail = (user.email || '').trim().toLowerCase();
    // Enforce one Gmail per student account for Google sign-ups too. The
    // Google address doubles as the contact Gmail, so it must not already
    // belong to another student.
    const lookupKey = contactEmail ? await emailLookupKey(contactEmail) : '';
    if (lookupKey) {
      const existingLookup = await getDoc(doc(db, 'studentLookups', lookupKey));
      if (existingLookup.exists()) {
        throw new Error('This Gmail is already linked to a student account. Sign in with your Student ID instead, or contact the administrator.');
      }
    }

    // Generate a Student ID for the Google account too, so every student has
    // one (for records/recovery) and receives it by email.
    let studentId = '';
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = generateStudentId();
      if (isRegistrationStudentId(candidate)) { studentId = candidate; break; }
    }
    if (!studentId) studentId = generateStudentId();

    const profile: StudentProfile = {
      uid: user.uid,
      email: contactEmail,
      studentId,
      role: 'student',
      displayName: data.displayName || user.displayName || 'Student',
      photoURL: user.photoURL || '',
      course: data.course,
      yearLevel: data.yearLevel,
      semester: '1st Semester',
      section: data.section,
      status: 'approved',
      createdAt: Date.now(),
    };
    await setDoc(doc(db, 'users', user.uid), { ...profile, _created: serverTimestamp() });

    // Reserve the Gmail and store the generated Student ID for recovery.
    if (lookupKey) {
      try {
        await setDoc(doc(db, 'studentLookups', lookupKey), {
          uid: user.uid,
          studentId,
          displayName: profile.displayName,
          updatedAt: Date.now(),
        });
      } catch { /* best effort */ }
    }

    // Notify admins of the new registration (same as email/password flow).
    try {
      await setDoc(doc(db, 'adminNotifications', `reg_${user.uid}`), {
        taskId: user.uid,
        title: 'New student registration',
        subjectName: `${profile.displayName} · ID ${studentId}`,
        dueDate: '',
        type: 'registration',
        createdAt: Date.now(),
        studentId: user.uid,
        course: data.course,
        yearLevel: data.yearLevel,
        section: data.section,
        read: false,
      });
    } catch { /* notification is best-effort */ }

    await updateProfile(user, { displayName: profile.displayName });

    // Email the generated Student ID to the student's Gmail.
    const delivery = contactEmail
      ? await this.emailService.sendStudentIdEmail({
          toEmail: contactEmail,
          toName: profile.displayName,
          studentId,
          course: profile.course,
          yearLevel: profile.yearLevel,
          section: profile.section,
        })
      : { sent: false, reason: 'No Gmail address found on the Google account.' };

    this.profile.set(profile);
    this.needsGoogleProfile.set(false);
    await signOut(auth);
    this.profile.set(null);
    return { profile, emailSent: delivery.sent, emailReason: delivery.reason };
  }

  async resetPassword(email: string) {
    this.error.set(null);
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (e: any) {
      const err: any = new Error(this.friendlyAuthError(e));
      err.code = e?.code;
      throw err;
    }
  }

  async changePassword(currentPassword: string, newPassword: string) {
    const user = auth.currentUser;
    if (!user || !user.email) throw new Error('No authenticated email/password user found.');
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
  }

  async logout() {
    await signOut(auth);
    this.profile.set(null);
    await this.router.navigateByUrl('/');
  }

  async logoutSilent() {
    await signOut(auth);
    this.profile.set(null);
  }

  async updateOwnProfile(data: Partial<AppUser>) {
    const p = this.profile();
    if (!p) return;
    await updateDoc(doc(db, 'users', p.uid), data as any);
    this.profile.set({ ...p, ...data } as any);
  }
}
