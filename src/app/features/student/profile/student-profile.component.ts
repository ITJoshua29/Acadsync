import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { NoticeService } from '../../../core/services/notice.service';
import { COURSES, SECTIONS, YEAR_LEVELS } from '../../../core/models';

@Component({
  selector: 'app-student-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="grid">
    <div class="card panel">
      <h3>Personal Information</h3>
      <div class="avatar-preview">
        <div class="avatar-block">
          <div class="avatar">
            <img *ngIf="avatarImage()" [src]="avatarImage()" alt="Profile photo" />
            <ng-container *ngIf="!avatarImage()">{{initials()}}</ng-container>
          </div>
          <button class="upload-btn" type="button" (click)="fileInput.click()" [disabled]="saving()" title="Upload a new photo" aria-label="Upload a new profile photo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 16V4" /><path d="M7 9l5-5 5 5" /><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
            </svg>
          </button>
          <input #fileInput type="file" accept="image/*" hidden (change)="onFile($event)" />
        </div>
        <div class="preview-id">
          <strong>{{form.displayName || 'Student'}}</strong>
          <div class="muted">{{auth.profile()?.email}}</div>
          <div class="muted" style="margin-top:.25rem;">{{auth.studentProfile()?.course}} • {{auth.studentProfile()?.yearLevel}} • {{auth.studentProfile()?.semester || '1st Semester'}} • Section {{auth.studentProfile()?.section}}</div>
        </div>
      </div>
      <form (ngSubmit)="save()" class="form">
        <div class="field"><label>Display Name</label><input [(ngModel)]="form.displayName" name="displayName" required /></div>
        <h4 class="form-sub">Academic details</h4>
        <div class="field"><label>Course</label><select [(ngModel)]="form.course" name="course"><option *ngFor="let c of courses" [value]="c">{{c}}</option></select></div>
        <div class="field-grid">
          <div class="field"><label>Year Level</label><select [(ngModel)]="form.yearLevel" name="yearLevel"><option *ngFor="let y of years" [value]="y">{{y}}</option></select></div>
          <div class="field"><label>Section</label><select [(ngModel)]="form.section" name="section"><option *ngFor="let s of sections" [value]="s">{{s}}</option></select></div>
        </div>
        <p class="error" *ngIf="error()">{{error()}}</p>
        <button class="btn btn-primary" type="submit" [disabled]="saving()">{{saving()?'Saving...':'Save Profile'}}</button>
      </form>
    </div>
    <div style="display:flex;flex-direction:column;gap:1rem;">
      <div class="card panel">
        <h3>Account Info</h3>
        <div class="info">
          <div><span class="muted">Student ID</span><strong class="uid">{{auth.studentProfile()?.studentId || '—'}}</strong></div>
          <div><span class="muted">Email</span><strong>{{auth.profile()?.email}}</strong></div>
          <div><span class="muted">Course</span><strong>{{auth.studentProfile()?.course}}</strong></div>
          <div><span class="muted">Year / Section</span><strong>{{auth.studentProfile()?.yearLevel}} • {{auth.studentProfile()?.section}}</strong></div>
          <div><span class="muted">Semester</span><strong>{{auth.studentProfile()?.semester || '1st Semester'}}</strong></div>
          <div><span class="muted">Member since</span><strong>{{memberSince(auth.studentProfile()?.createdAt)}}</strong></div>
          <div><span class="muted">Status</span><strong style="text-transform:capitalize">{{auth.studentProfile()?.status}}</strong></div>
          <div *ngIf="auth.studentProfile()?.status === 'suspended'"><span class="muted">Suspension reason</span><strong>{{auth.studentProfile()?.suspensionReason || '—'}}</strong></div>
        </div>
      </div>
      <div class="card panel">
        <h3>Change Password</h3>
        <form (ngSubmit)="changePassword()" class="form">
          <div class="field"><label>Current Password</label>
            <div class="pw-field">
              <input [(ngModel)]="pw.current" name="pwCurrent" [type]="showPw().current ? 'text' : 'password'" required />
              <button class="pw-toggle" type="button" (click)="togglePw('current')" [attr.aria-label]="showPw().current ? 'Hide password' : 'Show password'" [attr.aria-pressed]="!showPw().current">
                <svg *ngIf="!showPw().current" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
                <svg *ngIf="showPw().current" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              </button>
            </div>
          </div>
          <div class="field"><label>New Password</label>
            <div class="pw-field">
              <input [(ngModel)]="pw.next" name="pwNext" [type]="showPw().next ? 'text' : 'password'" minlength="6" required />
              <button class="pw-toggle" type="button" (click)="togglePw('next')" [attr.aria-label]="showPw().next ? 'Hide password' : 'Show password'" [attr.aria-pressed]="!showPw().next">
                <svg *ngIf="!showPw().next" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
                <svg *ngIf="showPw().next" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              </button>
            </div>
          </div>
          <div class="field"><label>Confirm New Password</label>
            <div class="pw-field">
              <input [(ngModel)]="pw.confirm" name="pwConfirm" [type]="showPw().confirm ? 'text' : 'password'" minlength="6" required />
              <button class="pw-toggle" type="button" (click)="togglePw('confirm')" [attr.aria-label]="showPw().confirm ? 'Hide password' : 'Show password'" [attr.aria-pressed]="!showPw().confirm">
                <svg *ngIf="!showPw().confirm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
                <svg *ngIf="showPw().confirm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              </button>
            </div>
          </div>
          <p class="error" *ngIf="pwError()">{{pwError()}}</p>
          <button class="btn btn-outline" type="submit" [disabled]="pwSaving()">{{pwSaving()?'Updating...':'Update Password'}}</button>
        </form>
      </div>
    </div>
  </div>
  `,
  styles: [`
    .head { margin-bottom:1.5rem; } .eyebrow { color:var(--primary); font-weight:700; text-transform:uppercase; letter-spacing:.08em; font-size:.75rem; margin:0 0 .4rem; } h1{margin:0;font-size:2rem;letter-spacing:-.03em;} .head p{margin:.4rem 0 0;}
    .grid { display:grid; grid-template-columns:1fr 340px; gap:1rem; } .panel{padding:1.25rem;} h3{margin:0 0 1rem;}
    .avatar-preview { display:flex; gap:1.1rem; align-items:center; margin-bottom:1.25rem; padding:1rem; background:linear-gradient(180deg,#f8fbff,#eef4ff); border:1px solid #dbe7fa; border-radius:14px; }
    .avatar-block { display:flex; flex-direction:column; align-items:center; gap:.45rem; }
    .avatar { width:72px; height:72px; border-radius:50%; background:#dbeafe; display:grid; place-items:center; font-size:1.18rem; font-weight:800; letter-spacing:.02em; color:#1d4ed8; overflow:hidden; border:2px solid #fff; box-shadow:0 0 0 3px #dbeafe, 0 6px 14px rgba(37,99,235,.16); }
    .avatar img { width:100%; height:100%; object-fit:cover; display:block; }
    .upload-btn { width:30px; height:30px; border-radius:50%; border:1px solid #dbe7fa; background:#fff; color:var(--primary); display:grid; place-items:center; cursor:pointer; box-shadow:0 2px 6px rgba(15,23,42,.08); transition:background .15s ease, border-color .15s ease, transform .15s ease; }
    .upload-btn:hover:not(:disabled) { background:#eff6ff; border-color:var(--primary); transform:translateY(-1px); }
    .upload-btn:disabled { opacity:.55; cursor:not-allowed; }
    .upload-btn svg { width:15px; height:15px; }
    .preview-id { min-width:0; } .preview-id strong { display:block; font-size:.98rem; }
    .form { display:flex; flex-direction:column; gap:.9rem; }
    .form-sub { margin:.45rem 0 -.2rem; font-size:.72rem; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); }
    .field-grid { display:grid; grid-template-columns:1fr 1fr; gap:.9rem; }
    .info { display:flex; flex-direction:column; gap:.75rem; } .info div { display:flex; flex-direction:column; gap:.15rem; padding-bottom:.75rem; border-bottom:1px solid var(--line); }
    @media (max-width: 900px) { .grid{grid-template-columns:1fr;} }
  `]
})
export class StudentProfileComponent implements OnInit {
  courses = [...COURSES]; years = YEAR_LEVELS; sections = SECTIONS;
  saving = signal(false); error = signal('');
  pwSaving = signal(false); pwError = signal('');
  showPw = signal({ current: false, next: false, confirm: false });
  file: File | null = null;
  photoPreview = signal('');
  form = { displayName: '', photoURL: '', course: COURSES[0], yearLevel: YEAR_LEVELS[0], section: SECTIONS[0] };
  pw = { current: '', next: '', confirm: '' };
  togglePw(key: 'current' | 'next' | 'confirm') { this.showPw.update(s => ({ ...s, [key]: !s[key] })); }
  memberSince(ts?: number) {
    if (!ts) return '—';
    const d = new Date(ts);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }
  constructor(public auth: AuthService, private data: DataService, private notice: NoticeService) {}
  async ngOnInit() {
    const p = this.auth.studentProfile();
    this.form = {
      displayName: p?.displayName || '',
      photoURL: p?.photoURL || '',
      course: p?.course || COURSES[0],
      yearLevel: p?.yearLevel || YEAR_LEVELS[0],
      section: p?.section || SECTIONS[0],
    };
    await this.loadCourses();
  }
  async loadCourses() {
    try {
      const list = await this.data.getCourses();
      if (list.length) {
        this.courses = list.map(c => c.name);
        if (this.form.course && !this.courses.includes(this.form.course)) {
          this.courses = [this.form.course, ...this.courses];
        }
      }
    } catch { /* keep fallback */ }
  }
  avatarImage() { return this.photoPreview() || this.form.photoURL; }
  initials() {
    const parts = (this.form.displayName || this.auth.profile()?.displayName || 'Student').trim().split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] || 'S';
    const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (first + last).toUpperCase();
  }
  onFile(e: Event) {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    if (!f) return;
    this.file = f;
    if (this.photoPreview()) URL.revokeObjectURL(this.photoPreview());
    this.photoPreview.set(URL.createObjectURL(f));
    input.value = '';
  }
  async save() {
    this.saving.set(true); this.error.set('');
    try {
      const uid = this.auth.profile()!.uid;
      let photoURL = this.form.photoURL;
      if (this.file) { photoURL = await this.data.uploadProfilePhoto(uid, this.file); }
      this.form.photoURL = photoURL;
      if (this.photoPreview()) { URL.revokeObjectURL(this.photoPreview()); this.photoPreview.set(''); }
      await this.auth.updateOwnProfile({ displayName: this.form.displayName.trim(), photoURL } as any);
      await this.data.updateStudent(uid, {
        course: this.form.course,
        yearLevel: this.form.yearLevel,
        section: this.form.section,
      });
      await this.auth.loadProfile(uid);
      this.notice.success('Profile saved.');
    } catch (e: any) { this.error.set(e?.message || 'Failed to save profile.'); }
    finally { this.saving.set(false); }
  }
  async changePassword() {
    this.pwError.set('');
    if (this.pw.next !== this.pw.confirm) { this.pwError.set('New passwords do not match.'); return; }
    if (this.pw.next.length < 6) { this.pwError.set('New password must be at least 6 characters.'); return; }
    this.pwSaving.set(true);
    try {
      await this.auth.changePassword(this.pw.current, this.pw.next);
      this.pw = { current: '', next: '', confirm: '' };
      this.notice.success('Password updated successfully.');
    } catch (e: any) {
      this.pwError.set(e?.code === 'auth/requires-recent-login' ? 'Please sign in again, then retry changing your password.' : (e?.message || 'Failed to update password.'));
    } finally { this.pwSaving.set(false); }
  }
}
