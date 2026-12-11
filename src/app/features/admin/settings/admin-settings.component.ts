import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { NoticeService } from '../../../core/services/notice.service';
import { numericUid } from '../../../core/utils/uid';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="grid">
    <div class="card panel">
      <h3>Profile</h3>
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
          <strong>{{form.displayName || 'Admin'}}</strong>
          <div class="muted">{{auth.profile()?.email}}</div>
        </div>
      </div>
      <form (ngSubmit)="save()" class="form">
        <div class="field"><label>Display Name</label><input [(ngModel)]="form.displayName" name="displayName" required /></div>
        <div class="field"><label>Title</label><input [(ngModel)]="form.title" name="title" placeholder="Platform Administrator" /></div>

        <button class="btn btn-primary" type="submit" [disabled]="saving()">{{saving()?'Saving...':'Save Settings'}}</button>
      </form>
    </div>
    <div style="display:flex;flex-direction:column;gap:1rem;">
      <div class="card panel">
        <h3>Account Info</h3>
        <div class="info">
          <div><span class="muted">Display Name</span><strong>{{auth.profile()?.displayName}}</strong></div>
          <div><span class="muted">Member since</span><strong>{{memberSince(auth.profile()?.createdAt)}}</strong></div>
          <div><span class="muted">Role</span><strong>Administrator</strong></div>
          <div><span class="muted">Email</span><strong>{{auth.profile()?.email}}</strong></div>
          <div><span class="muted">UID</span><strong class="uid">{{numericUid(auth.profile()?.uid)}}</strong></div>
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
          <button class="btn btn-outline" type="submit" [disabled]="pwSaving()">{{pwSaving() ? 'Updating...' : 'Update Password'}}</button>
        </form>
      </div>
    </div>
  </div>
  `,
  styles: [`
    .head { margin-bottom:1.5rem; } .eyebrow { color:var(--primary); font-weight:700; text-transform:uppercase; letter-spacing:.08em; font-size:.75rem; margin:0 0 .4rem; } h1{margin:0;font-size:2rem;letter-spacing:-.03em;} .head p{margin:.4rem 0 0;}
    .grid { display:grid; grid-template-columns:1fr 340px; gap:1rem; }
    .panel { padding:1.25rem; } h3{margin:0 0 1rem;}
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
    .info { display:flex; flex-direction:column; gap:.75rem; }
    .info div { display:flex; flex-direction:column; gap:.15rem; padding-bottom:.75rem; border-bottom:1px solid var(--line); }
    .uid { font-size:.78rem; word-break:break-all; }
    @media (max-width: 900px) { .grid{grid-template-columns:1fr;} }
  `]
})
export class AdminSettingsComponent implements OnInit {
  saving = signal(false); error = signal('');
  pwSaving = signal(false); pwError = signal('');
  showPw = signal({ current: false, next: false, confirm: false });
  file: File | null = null;
  photoPreview = signal('');
  form = { displayName: '', title: '', photoURL: '' };
  pw = { current: '', next: '', confirm: '' };
  togglePw(key: 'current' | 'next' | 'confirm') { this.showPw.update(s => ({ ...s, [key]: !s[key] })); }
  readonly numericUid = numericUid;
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
      this.notice.success('Settings saved successfully.');
    } catch (e:any) { this.error.set(e?.message || 'Failed to save settings.'); }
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
