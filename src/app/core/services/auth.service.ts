import { Injectable, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  getRedirectResult,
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
import { httpsCallable } from 'firebase/functions';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, functions } from '../firebase';
import { AdminProfile, AppUser, StudentProfile } from '../models';
import { environment } from '../../../environments/environment';
import { generateStudentId, isStudentId, studentLoginEmail } from '../utils/student-id';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly firebaseUser = signal<User | null>(null);
  readonly profile = signal<AppUser | StudentProfile | AdminProfile | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly needsGoogleProfile = signal(false);

  readonly isLoggedIn = computed(() => !!this.profile());
  readonly isAdmin = computed(() => this.profile()?.role === 'admin');
  readonly isStudent = computed(() => this.profile()?.role === 'student');
  readonly studentProfile = computed(() => {
    const p = this.profile();
    return p?.role === 'student' ? (p as StudentProfile) : null;
  });

  constructor(private router: Router) {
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
        if (!this.profile()) this.needsGoogleProfile.set(true);
      }
    }).catch(() => { /* ignore redirect errors; user can retry */ });
  }

  async loadProfile(uid: string) {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      this.profile.set(snap.data() as AppUser);
    } else if (this.profile()?.uid !== uid) {
      // Avoid a race where a profile just created during login is overwritten by null.
      this.profile.set(null);
    }
  }

  async registerStudent(data: {
    displayName: string;
    email: string;
    password: string;
    course: string;
    yearLevel: string;
    section: string;
  }) {
    this.error.set(null);
    // Firebase Auth needs an email, so the generated Student ID is expanded
    // into a private synthetic address. The real Gmail is kept only in the
    // Firestore profile, which is readable by the owner and admins.
    let cred: UserCredential | null = null;
    let studentId = '';
    for (let attempt = 0; attempt < 10 && !cred; attempt++) {
      studentId = generateStudentId();
      try {
        cred = await createUserWithEmailAndPassword(auth, studentLoginEmail(studentId), data.password);
      } catch (e: any) {
        if (e?.code === 'auth/email-already-in-use') continue;
        throw e;
      }
    }
    if (!cred) throw new Error('Could not generate a unique Student ID. Please try again.');
    await updateProfile(cred.user, { displayName: data.displayName });
    const profile: StudentProfile = {
      uid: cred.user.uid,
      email: data.email,
      studentId,
      role: 'student',
      displayName: data.displayName,
      course: data.course,
      yearLevel: data.yearLevel,
      semester: '1st Semester',
      section: data.section,
      status: 'pending',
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
    // Notify admins of new registration
    try {
      await setDoc(doc(db, 'adminNotifications', `reg_${cred.user.uid}`), {
        taskId: cred.user.uid,
        title: data.displayName,
        subjectName: 'New student registration',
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
    // Do not keep the pending student signed in; they must wait for admin approval.
    await signOut(auth);
    this.profile.set(null);
    return profile;
  }

  async login(identifier: string, password: string) {
    this.error.set(null);
    // Students sign in with their 8-digit Student ID. Existing accounts and
    // administrators can still use their email address.
    const trimmed = identifier.trim();
    if (/^\d+$/.test(trimmed) && !isStudentId(trimmed)) {
      throw new Error('Student ID must be exactly 8 digits.');
    }
    const email = isStudentId(trimmed) ? studentLoginEmail(trimmed) : trimmed;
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
      if (sp.status === 'pending') {
        await signOut(auth);
        this.profile.set(null);
        throw new Error('Your account is pending admin approval.');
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
        return 'Invalid Student ID/email or password. Students sign in with their 8-digit Student ID; administrators use their email.';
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
        return 'Enter an 8-digit Student ID or a valid email address.';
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
    } else {
      const profile: StudentProfile = {
        uid: cred.user.uid, email, role: 'student', displayName: name,
        course: 'BS Computer Science', yearLevel: '3rd Year', semester: '1st Semester', section: 'A', status: 'approved', createdAt: Date.now(),
      };
      await setDoc(doc(db, 'users', cred.user.uid), profile);
    }
    await signOut(auth);
  }

  async loginWithGoogle(): Promise<{ needsProfile: boolean }> {
    this.error.set(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    await this.loadProfile(cred.user.uid);
    const p = this.profile();
    if (!p) {
      return { needsProfile: true };
    }
    if (p.role === 'student') {
      const sp = p as StudentProfile;
      if (sp.status === 'suspended') {
        await signOut(auth);
        this.profile.set(null);
        throw new Error(sp.suspensionReason ? `Your account is suspended. Reason: ${sp.suspensionReason}` : 'Your account is suspended. Please contact the administrator.');
      }
      if (sp.status === 'pending') {
        await signOut(auth);
        this.profile.set(null);
        throw new Error('Your account is pending admin approval.');
      }
    }
    return { needsProfile: false };
  }

  async loginWithGoogleRedirect() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithRedirect(auth, provider);
  }

  async completeGoogleRegistration(data: { displayName: string; course: string; yearLevel: string; section: string }) {
    const user = auth.currentUser;
    if (!user) throw new Error('No authenticated Google user found. Please sign in with Google again.');
    const profile: StudentProfile = {
      uid: user.uid,
      email: user.email || '',
      role: 'student',
      displayName: data.displayName || user.displayName || 'Student',
      photoURL: user.photoURL || '',
      course: data.course,
      yearLevel: data.yearLevel,
      semester: '1st Semester',
      section: data.section,
      status: 'pending',
      createdAt: Date.now(),
    };
    await setDoc(doc(db, 'users', user.uid), { ...profile, _created: serverTimestamp() });
    await updateProfile(user, { displayName: profile.displayName });
    this.profile.set(profile);
    this.needsGoogleProfile.set(false);
    await signOut(auth);
    this.profile.set(null);
    return profile;
  }

  async resetPassword(email: string) {
    this.error.set(null);
    await sendPasswordResetEmail(auth, email);
  }

  async adminSetStudentPassword(uid: string, password: string) {
    const callable = httpsCallable<{ uid: string; password: string }, { ok: boolean; uid: string }>(
      functions,
      'adminSetStudentPassword'
    );
    await callable({ uid, password });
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
