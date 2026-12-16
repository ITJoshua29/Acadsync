import { Component, HostListener, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { NoticeService } from '../../../core/services/notice.service';
import { LoadingService } from '../../loading/loading.service';
import { COURSES, SECTIONS, YEAR_LEVELS } from '../../../core/models';

@Component({
  selector: 'app-student-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <section class="profile-hero">
    <div class="hero-main">
      <div class="hero-avatar">
        <div class="avatar">
          <img *ngIf="avatarImage()" [src]="avatarImage()" alt="Profile photo" />
          <ng-container *ngIf="!avatarImage()">{{initials()}}</ng-container>
        </div>
        <button class="upload-btn" type="button" (click)="fileInput.click()" [disabled]="saving()" title="Upload a new photo" aria-label="Upload a new profile photo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 16V4" /><path d="M7 9l5-5 5 5" /><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
          </svg>
        </button>
        <input #fileInput type="file" accept="image/*" hidden (change)="onFile($event)" />
      </div>
      <div class="hero-copy">
        <p class="eyebrow">Profile &amp; Settings</p>
        <h1>{{form.displayName || 'Student'}}</h1>
        <div class="hero-meta">
          <span class="id-chip"><span class="id-label">Student ID</span>{{auth.studentProfile()?.studentId || '—'}}</span>
          <span class="meta-pill">{{form.course}}</span>
          <span class="meta-pill">{{form.yearLevel}}</span>
          <span class="meta-pill">Section {{form.section}}</span>
        </div>
        <p class="hero-email">{{auth.studentProfile()?.studentEmail || auth.profile()?.email}}</p>
      </div>
    </div>
    <div class="hero-side">
      <span class="status-chip" [ngClass]="auth.studentProfile()?.status"><i class="dot"></i>{{statusLabel()}}</span>
      <span class="member">Member since {{memberSince(auth.studentProfile()?.createdAt)}}</span>
    </div>
  </section>

  <div class="settings-grid">
    <section class="card panel">
      <header class="panel-head">
        <span class="panel-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c0-3.4 3.1-5.6 7-5.6s7 2.2 7 5.6"/></svg>
        </span>
        <div class="panel-copy">
          <h2>Personal Information</h2>
          <p>Update your name and photo. Academic details are locked.</p>
        </div>
      </header>
      <form (ngSubmit)="save()" class="form">
        <div class="field"><label>Display Name</label><input [(ngModel)]="form.displayName" name="displayName" required /></div>
        <h4 class="form-sub">Academic details</h4>
        <p class="lock-note">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10" width="15" height="10" rx="2.4"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/></svg>
          These details are locked to keep school records accurate. Contact your admin if something needs correcting.
        </p>
        <div class="field"><label>Course</label><input class="locked" [value]="form.course" readonly disabled aria-readonly="true" /></div>
        <div class="field-grid">
          <div class="field"><label>Year Level</label><input class="locked" [value]="form.yearLevel" readonly disabled aria-readonly="true" /></div>
          <div class="field"><label>Section</label><input class="locked" [value]="form.section" readonly disabled aria-readonly="true" /></div>
        </div>
        <p class="locked-note">Course, year level, and section can only be changed by an administrator.</p>
        <p class="error" *ngIf="error()">{{error()}}</p>
        <div class="form-actions">
          <button class="btn btn-primary" type="submit" [disabled]="saving()">{{saving() ? 'Saving...' : 'Save Changes'}}</button>
        </div>
      </form>
    </section>

    <div class="side-col">
      <section class="card panel">
        <header class="panel-head">
          <span class="panel-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2.4"/><path d="M8 10h8"/><path d="M8 14h5"/></svg>
          </span>
          <div class="panel-copy">
            <h2>Account Info</h2>
            <p>Details linked to your student account.</p>
          </div>
        </header>
        <div class="detail-grid">
          <div class="detail-item highlight"><span class="k">Student ID</span><strong class="uid">{{auth.studentProfile()?.studentId || '—'}}</strong></div>
          <div class="detail-item"><span class="k">Student Email</span><strong>{{auth.studentProfile()?.studentEmail || '—'}}</strong></div>
          <div class="detail-item"><span class="k">Gmail</span><strong>{{auth.profile()?.email}}</strong></div>
          <div class="detail-item"><span class="k">Course</span><strong>{{auth.studentProfile()?.course}}</strong></div>
          <div class="detail-item"><span class="k">Year / Section</span><strong>{{auth.studentProfile()?.yearLevel}} • {{auth.studentProfile()?.section}}</strong></div>
          <div class="detail-item"><span class="k">Semester</span><strong>{{auth.studentProfile()?.semester || '1st Semester'}}</strong></div>
          <div class="detail-item" *ngIf="auth.studentProfile()?.status === 'suspended'"><span class="k">Suspension reason</span><strong class="danger">{{auth.studentProfile()?.suspensionReason || '—'}}</strong></div>
        </div>
      </section>

      <section class="card panel">
        <header class="panel-head">
          <span class="panel-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><rect x="4.5" y="10" width="15" height="10" rx="2.4"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/><circle cx="12" cy="15" r="1.4"/></svg>
          </span>
          <div class="panel-copy">
            <h2>Change Password</h2>
            <p>Use at least 6 characters for your new password.</p>
          </div>
        </header>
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
          <div class="form-actions">
            <button class="btn btn-outline" type="submit" [disabled]="pwSaving()">{{pwSaving() ? 'Updating...' : 'Update Password'}}</button>
          </div>
        </form>
      </section>
    </div>
  </div>

  <div class="modal-backdrop" *ngIf="saved()" (click)="closeSaved()">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="savedTitle" (click)="$event.stopPropagation()">
      <span class="modal-check" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="m5 12 4 4 10-10"/></svg>
      </span>
      <h3 id="savedTitle">Profile saved</h3>
      <p class="muted">Your changes are now saved.</p>
      <button class="btn btn-primary" type="button" (click)="closeSaved()">Done</button>
    </div>
  </div>
  `,
  styles: [`
    /* Hero */
    .profile-hero { position:relative; overflow:hidden; display:flex; justify-content:space-between; align-items:flex-start; gap:1.4rem; padding:1.6rem 1.75rem; margin-bottom:1.25rem; border-radius:18px; color:#fff; background:linear-gradient(135deg,#0f2a6b,#1d4ed8 55%,#2563eb); box-shadow:0 18px 42px rgba(15,42,107,.24); }
    .profile-hero::after { content:""; position:absolute; width:260px; height:260px; right:-80px; top:-120px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.18),transparent 70%); pointer-events:none; }
    .profile-hero::before { content:""; position:absolute; width:200px; height:200px; left:-70px; bottom:-130px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.1),transparent 70%); pointer-events:none; }
    .hero-main { position:relative; z-index:1; display:flex; align-items:center; gap:1.15rem; min-width:0; }
    .hero-avatar { position:relative; flex:0 0 auto; }
    .avatar { width:84px; height:84px; border-radius:50%; display:grid; place-items:center; font-size:1.35rem; font-weight:800; letter-spacing:.02em; color:#1d4ed8; background:#e8f0ff; overflow:hidden; border:3px solid rgba(255,255,255,.92); box-shadow:0 8px 22px rgba(5,20,60,.28); }
    .avatar img { width:100%; height:100%; object-fit:cover; display:block; }
    .upload-btn { position:absolute; right:-3px; bottom:-3px; width:30px; height:30px; border-radius:50%; border:2px solid #fff; background:#fff; color:#1d4ed8; display:grid; place-items:center; cursor:pointer; box-shadow:0 4px 12px rgba(5,20,60,.28); transition:background .15s ease, transform .15s ease; }
    .upload-btn:hover:not(:disabled) { background:#eff6ff; transform:translateY(-1px); }
    .upload-btn:disabled { opacity:.55; cursor:not-allowed; }
    .upload-btn svg { width:14px; height:14px; }
    .hero-copy { min-width:0; }
    .eyebrow { margin:0 0 .3rem; font-size:.62rem; font-weight:800; letter-spacing:.14em; text-transform:uppercase; color:rgba(219,234,254,.85); }
    .hero-copy h1 { margin:0 0 .55rem; font-size:1.6rem; letter-spacing:-.03em; color:#fff; }
    .hero-meta { display:flex; flex-wrap:wrap; gap:.4rem; }
    .id-chip { display:inline-flex; align-items:center; gap:.4rem; padding:.28rem .62rem; border-radius:9px; font-size:.8rem; font-weight:800; color:#fff; background:rgba(255,255,255,.16); border:1px solid rgba(255,255,255,.42); }
    .id-chip .id-label { font-size:.56rem; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:rgba(219,234,254,.82); }
    .meta-pill { display:inline-flex; align-items:center; padding:.28rem .62rem; border-radius:999px; font-size:.72rem; font-weight:600; color:rgba(239,246,255,.92); background:rgba(255,255,255,.1); border:1px solid rgba(255,255,255,.2); }
    .hero-email { margin:.55rem 0 0; font-size:.8rem; color:rgba(219,234,254,.78); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .hero-side { position:relative; z-index:1; flex:0 0 auto; display:flex; flex-direction:column; align-items:flex-end; gap:.55rem; text-align:right; }
    .status-chip { display:inline-flex; align-items:center; gap:.4rem; padding:.32rem .72rem; border-radius:999px; font-size:.72rem; font-weight:800; letter-spacing:.01em; }
    .status-chip .dot { width:7px; height:7px; border-radius:50%; background:currentColor; box-shadow:0 0 0 3px rgba(255,255,255,.22); }
    .status-chip.approved { color:#166534; background:#dcfce7; }
    .status-chip.suspended { color:#b91c1c; background:#fee2e2; }
    .status-chip.pending { color:#92400e; background:#fef3c7; }
    .member { font-size:.72rem; font-weight:600; color:rgba(219,234,254,.72); }

    /* Layout */
    .settings-grid { display:grid; grid-template-columns:minmax(0,1.3fr) minmax(0,1fr); gap:1.1rem; align-items:start; }
    .side-col { display:flex; flex-direction:column; gap:1.1rem; }
    .panel { padding:1.35rem 1.5rem; }
    .panel:hover { transform:none; box-shadow:var(--shadow); }
    .panel-head { display:flex; align-items:flex-start; gap:.75rem; margin-bottom:1.15rem; }
    .panel-icon { flex:0 0 38px; width:38px; height:38px; border-radius:11px; display:grid; place-items:center; color:#2563eb; background:#eef4ff; border:1px solid #dbe7fa; }
    .panel-icon svg { width:19px; height:19px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
    .panel-copy { min-width:0; }
    .panel-copy h2 { margin:0 0 .14rem; font-size:1.04rem; letter-spacing:-.01em; color:#10233d; }
    .panel-copy p { margin:0; font-size:.79rem; line-height:1.45; color:#7c8ba1; }

    /* Form */
    .form { display:flex; flex-direction:column; gap:1rem; }
    .form-sub { margin:.2rem 0 -.15rem; padding-top:.9rem; border-top:1px dashed #e3ebf6; font-size:.64rem; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:#8a98ac; }
    .field-grid { display:grid; grid-template-columns:1fr 1fr; gap:.9rem; }
    .form-actions { display:flex; justify-content:flex-end; margin-top:.15rem; }
    .form-actions .btn { width:auto; }
    .field input:disabled { background:#f5f7fb; color:#51637d; cursor:not-allowed; }
    .locked-note { margin:-.25rem 0 0; font-size:.76rem; line-height:1.45; color:#7c8ba1; }
    .error { margin:0; padding:.6rem .75rem; font-size:.8rem; color:#b3261e; background:#fdf3f2; border:1px solid #f6d5d0; border-radius:9px; }

    .lock-note { display:flex; align-items:flex-start; gap:.45rem; margin:0; font-size:.74rem; line-height:1.45; color:#7c8ba1; }
    .lock-note svg { flex:0 0 14px; width:14px; height:14px; margin-top:1px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .field input.locked { background:#f1f5f9; color:#64748b; border-color:#e3ebf6; cursor:not-allowed; opacity:1; }

    /* Account details */
    .detail-grid { display:flex; flex-direction:column; gap:.55rem; }
    .detail-item { display:flex; flex-direction:column; gap:.12rem; padding:.62rem .78rem; border:1px solid #e3ebf6; border-radius:10px; background:#fbfdff; }
    .detail-item .k { font-size:.58rem; font-weight:800; letter-spacing:.09em; text-transform:uppercase; color:#8a98ac; }
    .detail-item strong { font-size:.86rem; color:#182f4c; word-break:break-word; }
    .detail-item.highlight { border:1.5px solid #2563eb; background:#eff6ff; }
    .detail-item.highlight .k { color:#3b82f6; }
    .detail-item strong.uid { color:#1d4ed8; letter-spacing:.02em; }
    .detail-item strong.danger { color:#b3261e; }

    /* Saved dialog */
    .modal-backdrop { z-index:200; }
    .modal { width:min(360px,100%); padding:22px 24px 20px; text-align:center; border-radius:12px; background:#fff; border:1px solid #dbe3ee; box-shadow:0 24px 56px -16px rgba(15,23,42,.32); animation:pop-in .16s ease; }
    .modal-check { width:36px; height:36px; margin:0 auto 12px; display:grid; place-items:center; border-radius:50%; background:#ecfdf3; color:#15803d; }
    .modal-check svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }
    .modal h3 { margin:0 0 4px; font-size:1rem; font-weight:650; letter-spacing:-.012em; color:#15283f; }
    .modal p { margin:0 0 18px; font-size:.83rem; line-height:1.5; color:#64748b; }
    .modal .btn { width:100%; }
    @keyframes fade-in { from { opacity:0 } to { opacity:1 } }
    @keyframes pop-in { from { opacity:0; transform:translateY(4px) } to { opacity:1; transform:none } }

    @media (max-width: 920px) {
      .settings-grid { grid-template-columns:1fr; }
      .hero-side { align-items:flex-start; text-align:left; }
      .profile-hero { flex-direction:column; }
    }
    @media (max-width: 600px) {
      .profile-hero { padding:1.35rem 1.15rem; }
      .hero-main { flex-direction:column; align-items:flex-start; }
      .hero-copy h1 { font-size:1.4rem; }
      .panel { padding:1.15rem 1.1rem; }
      .field-grid { grid-template-columns:1fr; }
      .form-actions { justify-content:stretch; }
      .form-actions .btn { width:100%; }
    }
  `]
})
export class StudentProfileComponent implements OnInit {
  courses = [...COURSES]; years = YEAR_LEVELS; sections = SECTIONS;
  saving = signal(false); error = signal('');
  saved = signal(false);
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
  statusLabel() {
    const s = this.auth.studentProfile()?.status;
    if (s === 'suspended') return 'Suspended';
    if (s === 'pending') return 'Pending approval';
    return 'Active account';
  }
  constructor(public auth: AuthService, private data: DataService, private notice: NoticeService, private loadingService: LoadingService) {}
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
    this.loadingService.complete();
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
      // Academic details (course, year level, section) are read-only and are never written from this page.
      await this.auth.loadProfile(uid);
      this.saved.set(true);
    } catch (e: any) { this.error.set(e?.message || 'Failed to save profile.'); }
    finally { this.saving.set(false); }
  }
  closeSaved() { this.saved.set(false); }
  @HostListener('document:keydown.escape')
  onEscape() { if (this.saved()) this.closeSaved(); }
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