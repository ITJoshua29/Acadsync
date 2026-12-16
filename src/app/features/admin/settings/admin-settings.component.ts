import { Component, HostListener, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { NoticeService } from '../../../core/services/notice.service';
import { adminIdFromUid } from '../../../core/utils/uid';

@Component({
  selector: 'app-admin-settings',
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
        <p class="eyebrow">Admin Profile &amp; Settings</p>
        <h1>{{form.displayName || 'Administrator'}}</h1>
        <div class="hero-meta">
          <span class="id-chip"><span class="id-label">Admin ID</span>{{adminIdFromUid(auth.profile()?.uid)}}</span>
          <span class="meta-pill">Administrator</span>
          <span class="meta-pill" *ngIf="form.title">{{form.title}}</span>
        </div>
        <p class="hero-email">{{auth.profile()?.email}}</p>
      </div>
    </div>
    <div class="hero-side">
      <span class="status-chip approved">Active account</span>
      <span class="member">Member since {{memberSince(auth.profile()?.createdAt)}}</span>
    </div>
  </section>

  <div class="settings-grid">
    <section class="card panel">
      <header class="panel-head">
        <span class="panel-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c0-3.4 3.1-5.6 7-5.6s7 2.2 7 5.6"/></svg>
        </span>
        <div class="panel-copy">
          <h2>Profile</h2>
          <p>Update how your name, photo, and title appear in the admin portal.</p>
        </div>
      </header>
      <form (ngSubmit)="save()" class="form">
        <div class="field"><label>Display Name</label><input [(ngModel)]="form.displayName" name="displayName" required /></div>
        <div class="field"><label>Title</label><input [(ngModel)]="form.title" name="title" placeholder="Platform Administrator" /></div>
        <p class="error" *ngIf="error()">{{error()}}</p>
        <div class="form-actions">
          <button class="btn btn-primary" type="submit" [disabled]="saving()">{{saving() ? 'Saving...' : 'Save Settings'}}</button>
        </div>
      </form>
    </section>

    <div class="side-col">
      <section class="card panel">
        <header class="panel-head">
          <span class="panel-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.5 2.9 8.2 7 9.5 4.1-1.3 7-5 7-9.5V6z"/><path d="m9.2 12 2 2 3.8-4"/></svg>
          </span>
          <div class="panel-copy">
            <h2>Account Info</h2>
            <p>Details linked to your administrator account.</p>
          </div>
        </header>
        <div class="detail-grid">
          <div class="detail-item highlight"><span class="k">Admin ID</span><strong class="uid">{{adminIdFromUid(auth.profile()?.uid)}}</strong></div>
          <div class="detail-item"><span class="k">Display Name</span><strong>{{auth.profile()?.displayName}}</strong></div>
          <div class="detail-item"><span class="k">Email</span><strong>{{auth.profile()?.email}}</strong></div>
          <div class="detail-item"><span class="k">Role</span><strong>Administrator</strong></div>
          <div class="detail-item" *ngIf="form.title"><span class="k">Title</span><strong>{{form.title}}</strong></div>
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
    .status-chip::before { content:""; width:7px; height:7px; border-radius:50%; background:currentColor; box-shadow:0 0 0 3px rgba(255,255,255,.22); }
    .status-chip.approved { color:#166534; background:#dcfce7; }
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
    .form-actions { display:flex; justify-content:flex-end; margin-top:.15rem; }
    .form-actions .btn { width:auto; }
    .error { margin:0; padding:.6rem .75rem; font-size:.8rem; color:#b3261e; background:#fdf3f2; border:1px solid #f6d5d0; border-radius:9px; }

    /* Account details */
    .detail-grid { display:flex; flex-direction:column; gap:.55rem; }
    .detail-item { display:flex; flex-direction:column; gap:.12rem; padding:.62rem .78rem; border:1px solid #e3ebf6; border-radius:10px; background:#fbfdff; }
    .detail-item .k { font-size:.58rem; font-weight:800; letter-spacing:.09em; text-transform:uppercase; color:#8a98ac; }
    .detail-item strong { font-size:.86rem; color:#182f4c; word-break:break-word; }
    .detail-item.highlight { border:1.5px solid #2563eb; background:#eff6ff; }
    .detail-item.highlight .k { color:#3b82f6; }
    .detail-item strong.uid { color:#1d4ed8; letter-spacing:.02em; }

    /* Saved dialog */
    .modal-backdrop { z-index:200; }
    .modal { width:min(360px,100%); padding:22px 24px 20px; text-align:center; border-radius:12px; background:#fff; border:1px solid #dbe3ee; box-shadow:0 24px 56px -16px rgba(15,23,42,.32); animation:pop-in .16s ease; }
    .modal-check { width:36px; height:36px; margin:0 auto 12px; display:grid; place-items:center; border-radius:50%; background:#ecfdf3; color:#15803d; }
    .modal-check svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }
    .modal h3 { margin:0 0 4px; font-size:1rem; font-weight:650; letter-spacing:-.012em; color:#15283f; }
    .modal p { margin:0 0 18px; font-size:.83rem; line-height:1.5; color:#64748b; }
    .modal .btn { width:100%; }
    @keyframes pop-in { from { opacity:0; transform:translateY(4px) } to { opacity:1; transform:none } }

    @media (max-width: 920px) {
      .settings-grid { grid-template-columns:1fr; }
      .profile-hero { flex-direction:column; }
      .hero-side { align-items:flex-start; text-align:left; }
    }
    @media (max-width: 600px) {
      .profile-hero { padding:1.35rem 1.15rem; }
      .hero-main { flex-direction:column; align-items:flex-start; }
      .hero-copy h1 { font-size:1.4rem; }
      .panel { padding:1.15rem 1.1rem; }
      .form-actions { justify-content:stretch; }
      .form-actions .btn { width:100%; }
    }
  `]
})
export class AdminSettingsComponent implements OnInit {
  saving = signal(false); error = signal('');
  saved = signal(false);
  pwSaving = signal(false); pwError = signal('');
  showPw = signal({ current: false, next: false, confirm: false });
  file: File | null = null;
  photoPreview = signal('');
  form = { displayName: '', title: '', photoURL: '' };
  pw = { current: '', next: '', confirm: '' };
  togglePw(key: 'current' | 'next' | 'confirm') { this.showPw.update(s => ({ ...s, [key]: !s[key] })); }
  readonly adminIdFromUid = adminIdFromUid;
  memberSince(ts?: number) {
    if (!ts) return '—';
    const d = new Date(ts);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }
  constructor(public auth: AuthService, private data: DataService, private notice: NoticeService) {}
  ngOnInit() {
    const p: any = this.auth.profile();
    this.form = { displayName: p?.displayName || '', title: p?.title || '', photoURL: p?.photoURL || '' };
  }
  initials() {
    const parts = (this.form.displayName || this.auth.profile()?.displayName || 'Admin').trim().split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] || 'A';
    const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (first + last).toUpperCase();
  }
  avatarImage() { return this.photoPreview() || this.form.photoURL; }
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
      let photoURL = this.form.photoURL;
      if (this.file) {
        const uid = this.auth.profile()!.uid;
        photoURL = await this.data.uploadProfilePhoto(uid, this.file);
      }
      this.form.photoURL = photoURL;
      if (this.photoPreview()) { URL.revokeObjectURL(this.photoPreview()); this.photoPreview.set(''); }
      await this.auth.updateOwnProfile({ displayName: this.form.displayName.trim(), photoURL } as any);
      // title is on admin profile
      const p: any = this.auth.profile();
      if (p) await this.data.updateStudent(p.uid, { title: this.form.title.trim() } as any);
      await this.auth.loadProfile(this.auth.profile()!.uid);
      this.saved.set(true);
    } catch (e:any) { this.error.set(e?.message || 'Failed to save settings.'); }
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
