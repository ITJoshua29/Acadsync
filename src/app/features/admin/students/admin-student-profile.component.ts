import { Component, HostListener, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DataService } from '../../../core/services/data.service';
import { AuthService } from '../../../core/services/auth.service';
import { NoticeService } from '../../../core/services/notice.service';
import { StudentProfile, Task, Note, Subject } from '../../../core/models';

@Component({
  selector: 'app-admin-student-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="head">
    <a class="back" routerLink="/admin/directory">← Back to Student Directory</a>
    <div class="title-row">
      <span class="avatar lg"><img *ngIf="student()?.photoURL" [src]="student()?.photoURL" [alt]="student()?.displayName" /><span *ngIf="!student()?.photoURL">{{initials(student()?.displayName || '')}}</span></span>
      <div>
        <h1>{{student()?.displayName || 'Loading...'}}</h1>
        <p class="muted">{{student()?.email}}</p>
      </div>
      <div class="status-wrap" *ngIf="student()">
        <span class="badge" [ngClass]="student()?.status">{{student()?.status}}</span>
      </div>
    </div>
  </div>

  <div class="card" *ngIf="loading()"><div class="empty">Loading student profile...</div></div>

  <ng-container *ngIf="student() as s">
    <div class="grid">
      <section class="card panel">
        <div class="panel-head"><h3>Personal Information</h3></div>
        <div class="detail-grid">
          <div class="detail-item"><span class="k">Student ID</span><strong>{{s.studentId || '—'}}</strong></div>
          <div class="detail-item"><span class="k">Course</span><strong>{{s.course}}</strong></div>
          <div class="detail-item"><span class="k">Year Level</span><strong>{{s.yearLevel}}</strong></div>
          <div class="detail-item"><span class="k">Section</span><strong>{{s.section}}</strong></div>
          <div class="detail-item"><span class="k">Role</span><strong>{{s.role}}</strong></div>
          <div class="detail-item"><span class="k">Joined</span><strong>{{joined(s.createdAt)}}</strong></div>
          <div class="detail-item"><span class="k">Status</span><span class="badge" [ngClass]="s.status">{{s.status}}</span></div>
        </div>
        <div class="bio-block" *ngIf="s.bio">
          <span class="k">Bio</span>
          <p>{{s.bio}}</p>
        </div>
        <div class="bio-block" *ngIf="s.suspensionReason">
          <span class="k">Suspension Reason</span>
          <p class="error-text">{{s.suspensionReason}}</p>
        </div>
        <div class="actions">
          <button class="btn btn-outline btn-sm" *ngIf="s.status==='pending'" (click)="approve()">Approve</button>
          <button class="btn btn-danger btn-sm" *ngIf="s.status!=='suspended'" (click)="openSuspend()">Suspend</button>
          <button class="btn btn-outline btn-sm" *ngIf="s.status==='suspended'" (click)="lift()">Lift Suspension</button>
        </div>
      </section>

      <section class="card panel">
        <div class="panel-head"><div><h3>Progress Analytics</h3></div></div>
        <div class="analytics" *ngIf="subjectProgress().length; else noAnalytics">
          <div class="donut-wrap">
            <svg viewBox="0 0 120 120" class="donut">
              <circle cx="60" cy="60" r="46" class="donut-bg"/>
              <circle cx="60" cy="60" r="46" class="donut-fg" [attr.stroke]="progressColor(overallPct())" [attr.stroke-dashoffset]="donutOffset()"/>
              <text x="60" y="58" text-anchor="middle" class="donut-text">{{overallPct()}}%</text>
              <text x="60" y="72" text-anchor="middle" class="donut-sub">Overall</text>
            </svg>
          </div>
          <div class="bars">
            <div class="bar" *ngFor="let p of subjectProgress()">
              <div class="bar-top"><span>{{p.code}}</span><span>{{p.pct}}% ({{p.done}}/{{p.total}})</span></div>
              <div class="track"><div class="fill" [style.width.%]="p.pct" [style.background]="progressColor(p.pct)"></div></div>
            </div>
          </div>
        </div>
        <ng-template #noAnalytics><div class="empty">No subjects or tasks yet.</div></ng-template>
      </section>

      <section class="card panel full security-panel">
        <div class="panel-head">
          <div class="sec-title">
            <span class="sec-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v2"/></svg>
            </span>
            <div>
              <h3>Account Security</h3>
            </div>
          </div>
        </div>

        <div class="security-grid">
          <div class="detail-item">
            <span class="k">Contact Email</span>
            <strong class="break">{{s.email || '—'}}</strong>
          </div>
          <div class="detail-item">
            <span class="k">Password</span>
            <strong class="mask">••••••••</strong>
          </div>
        </div>

        <div class="security-actions">
          <button class="btn btn-primary btn-sm" type="button" (click)="openSetPassword()">Set new password</button>
          <button class="btn btn-outline btn-sm" type="button" (click)="sendReset()" [disabled]="resetBusy()" *ngIf="!s.studentId">
            {{resetBusy() ? 'Sending...' : 'Send password reset link'}}
          </button>
        </div>
        <p class="sec-error" *ngIf="resetError()">{{resetError()}}</p>
      </section>

      <section class="card panel full">
        <div class="panel-head"><div><h3>Tasks ({{tasks().length}})</h3></div></div>
        <div class="task-list" *ngIf="tasks().length; else noTasks">
          <div class="task-row" *ngFor="let t of tasks()">
            <span class="check-dot" [class.done]="t.completed"></span>
            <div class="task-main">
              <strong [class.done]="t.completed">{{t.title}}</strong>
              <small>{{subjectName(t.subjectId)}} · Due {{dueLabel(t.dueDate)}}</small>
            </div>
            <span class="chip" [class.late]="isOverdue(t)" [class.done]="t.completed">{{t.completed ? 'Done' : (isOverdue(t) ? 'Late' : 'Open')}}</span>
          </div>
        </div>
        <ng-template #noTasks><div class="empty">No tasks yet.</div></ng-template>
      </section>

      <section class="card panel full">
        <div class="panel-head"><div><h3>Notes ({{notes().length}})</h3></div></div>
        <div class="notes-list" *ngIf="notes().length; else noNotes">
          <div class="note-row" *ngFor="let n of notes()">
            <span class="note-subject">{{subjectCode(n.subjectId)}}</span>
            <strong>{{n.title}}</strong>
            <span class="muted">{{joined(n.updatedAt || n.createdAt)}}</span>
          </div>
        </div>
        <ng-template #noNotes><div class="empty">No notes yet.</div></ng-template>
      </section>
    </div>
  </ng-container>

  <div class="modal-backdrop" *ngIf="suspendTarget()" (click)="suspendTarget.set(false)">
    <div class="modal" (click)="$event.stopPropagation()">
      <div class="modal-header"><div><h3>Suspend Student</h3></div><button class="icon-btn" (click)="suspendTarget.set(false)">✕</button></div>
      <div class="modal-body">
        <p><strong>{{student()?.displayName}}</strong> — {{student()?.email}}</p>
        <div class="field"><label>Suspension Reason</label><textarea [(ngModel)]="suspendReason" rows="4" placeholder="Describe the reason..."></textarea></div>
        <p class="error" *ngIf="actionError()">{{actionError()}}</p>
      </div>
      <div class="modal-footer"><button class="btn btn-outline" (click)="suspendTarget.set(false)">Cancel</button><button class="btn btn-danger" (click)="confirmSuspend()" [disabled]="acting()">{{acting()?'Suspending...':'Suspend Student'}}</button></div>
    </div>
  </div>
  <div class="modal-backdrop" *ngIf="pwTarget()" (click)="closeSetPassword()">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="setPasswordTitle" (click)="$event.stopPropagation()">
      <div class="modal-header">
        <div><h3 id="setPasswordTitle">Set new password</h3></div>
        <button class="icon-btn" type="button" aria-label="Close" (click)="closeSetPassword()" [disabled]="pwBusy()">✕</button>
      </div>
      <form (ngSubmit)="savePassword()">
        <div class="modal-body">
          <p class="modal-target"><strong>{{student()?.displayName}}</strong> — {{student()?.email}}</p>
          <div class="field">
            <label for="newStudentPassword">New Password</label>
            <div class="pw-field">
              <input id="newStudentPassword" [(ngModel)]="pwForm.password" name="newStudentPassword" [type]="showPw().password ? 'text' : 'password'" minlength="8" maxlength="128" required autocomplete="new-password" />
              <button class="pw-toggle" type="button" (click)="togglePw('password')" [attr.aria-label]="showPw().password ? 'Hide password' : 'Show password'" [attr.aria-pressed]="!showPw().password" [disabled]="pwBusy()">
                <svg *ngIf="!showPw().password" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
                <svg *ngIf="showPw().password" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              </button>
            </div>
          </div>
          <div class="field">
            <label for="confirmStudentPassword">Confirm New Password</label>
            <div class="pw-field">
              <input id="confirmStudentPassword" [(ngModel)]="pwForm.confirm" name="confirmStudentPassword" [type]="showPw().confirm ? 'text' : 'password'" minlength="8" maxlength="128" required autocomplete="new-password" />
              <button class="pw-toggle" type="button" (click)="togglePw('confirm')" [attr.aria-label]="showPw().confirm ? 'Hide password' : 'Show password'" [attr.aria-pressed]="!showPw().confirm" [disabled]="pwBusy()">
                <svg *ngIf="!showPw().confirm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
                <svg *ngIf="showPw().confirm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              </button>
            </div>
          </div>
          <p class="error" *ngIf="pwError()">{{pwError()}}</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" type="button" (click)="closeSetPassword()" [disabled]="pwBusy()">Cancel</button>
          <button class="btn btn-primary" type="submit" [disabled]="pwBusy()">{{pwBusy() ? 'Setting...' : 'Set password'}}</button>
        </div>
      </form>
    </div>
  </div>
  `,
  styles: [`
    .head { margin-bottom:1.5rem; }
    .back { display:inline-block; margin-bottom:.85rem; font-size:.82rem; font-weight:600; color:#3563a8; text-decoration:none; }
    .back:hover { color:#1d4ed8; text-decoration:underline; }
    .title-row { display:flex; align-items:center; gap:1rem; flex-wrap:wrap; }
    .title-row .avatar { width:64px; height:64px; flex:0 0 64px; border-radius:50%; overflow:hidden; display:grid; place-items:center; background:linear-gradient(135deg,#60a5fa,#2563eb); color:#fff; font-size:1.1rem; font-weight:800; }
    .title-row .avatar img { width:100%; height:100%; object-fit:cover; display:block; }
    .eyebrow { margin:0 0 .25rem; font-size:.68rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:#7c8ba1; }
    h1 { margin:0; font-size:1.7rem; letter-spacing:-.03em; color:#10233d; }
    .head p { margin:.25rem 0 0; }
    .status-wrap { margin-left:auto; }
    .badge { padding:.3rem .6rem; border-radius:6px; font-size:.72rem; font-weight:700; text-transform:capitalize; }
    .badge.pending { background:#fff7e6; color:#96650d; }
    .badge.approved { background:#eafaf0; color:#18794e; }
    .badge.suspended { background:#fdeeec; color:#b3261e; }
    .grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; }
    .full { grid-column:1 / -1; }
    .card { background:#fff; border:1px solid #e3ebf6; border-radius:16px; padding:1.25rem 1.4rem; box-shadow:0 1px 2px rgba(15,23,42,.03); }
    .panel-head { margin-bottom:.85rem; } .panel-head h3 { margin:0; font-size:1.05rem; letter-spacing:-.01em; color:#10233d; } .panel-head p { margin:.25rem 0 0; font-size:.8rem; color:#8a98ac; }
    .detail-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.6rem .8rem; }
    .detail-item { display:flex; flex-direction:column; gap:.15rem; padding:.6rem .75rem; border:1px solid #e3ebf6; border-radius:10px; background:#fbfdff; }
    .detail-item .k { font-size:.62rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#8a98ac; }
    .detail-item strong { font-size:.88rem; color:#182f4c; }
    .bio-block { margin-top:.85rem; padding:.75rem .85rem; border:1px solid #e3ebf6; border-radius:10px; background:#fbfdff; }
    .bio-block .k { display:block; font-size:.62rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#8a98ac; margin-bottom:.35rem; }
    .bio-block p { margin:0; font-size:.85rem; line-height:1.55; color:#182f4c; }
    .error-text { color:#b3261e; }
    .actions { display:flex; gap:.5rem; flex-wrap:wrap; margin-top:1rem; }
    .btn-sm { padding:.45rem .7rem; font-size:.82rem; border-radius:9px; }
    .analytics { display:grid; grid-template-columns:140px 1fr; gap:1rem; align-items:center; }
    .donut { width:140px; height:140px; } .donut-bg{fill:none;stroke:#e8eef6;stroke-width:12;} .donut-fg{fill:none;stroke:var(--primary);stroke-width:12;stroke-linecap:round;stroke-dasharray:289;transform:rotate(-90deg);transform-origin:60px 60px;transition:stroke-dashoffset .4s;}
    .donut-text{font-size:20px;font-weight:800;fill:var(--text);} .donut-sub{font-size:10px;fill:var(--muted);}
    .bar{margin-bottom:.65rem;} .bar-top{display:flex;justify-content:space-between;font-size:.78rem;color:var(--muted);margin-bottom:.25rem;} .track{height:8px;background:#e8eef6;border-radius:999px;overflow:hidden;} .fill{height:100%;transition:width .4s ease, background .3s ease;}
    .task-list, .notes-list { display:flex; flex-direction:column; }
    .task-row { display:flex; align-items:center; gap:.7rem; padding:.6rem 0; border-bottom:1px solid #f2f6fb; }
    .task-row:last-child { border-bottom:0; }
    .check-dot { width:10px; height:10px; border-radius:50%; background:#c3d2e6; flex:0 0 10px; }
    .check-dot.done { background:#2563eb; }
    .task-main { flex:1; min-width:0; display:flex; flex-direction:column; gap:.15rem; }
    .task-main strong { font-size:.88rem; color:#182f4c; } .task-main strong.done { text-decoration:line-through; color:#93a1b5; }
    .task-main small { font-size:.76rem; color:#8a98ac; }
    .chip { padding:.18rem .45rem; border-radius:5px; font-size:.66rem; font-weight:700; background:#f1f5fa; color:#5b708c; }
    .chip.late { background:#fdeeec; color:#b3261e; } .chip.done { background:transparent; color:#9aa9bd; }
    .note-row { display:flex; align-items:center; gap:.6rem; padding:.55rem 0; border-bottom:1px solid #f2f6fb; font-size:.85rem; }
    .note-row:last-child { border-bottom:0; }
    .note-subject { font-size:.62rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#3563a8; background:#eef3fb; padding:.15rem .4rem; border-radius:5px; }
    .note-row strong { flex:1; color:#182f4c; }
    .error-text { color:#b3261e; }
    .empty { padding:1.5rem 1rem; text-align:center; font-size:.82rem; color:#8a98ac; border:1px dashed #d3e0f2; border-radius:12px; background:#fbfdff; }
    .security-panel { border-color:#d7e4f5; background:linear-gradient(180deg,#fbfdff,#f5f9ff); }
    .sec-title { display:flex; align-items:center; gap:.7rem; }
    .sec-icon { width:38px; height:38px; flex:0 0 38px; display:grid; place-items:center; border-radius:10px; background:#e8f1ff; color:#2563eb; }
    .sec-icon svg { width:19px; height:19px; }
    .security-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.6rem .8rem; }
    .security-grid .detail-item { background:#fff; }
    .mask { letter-spacing:.15em; font-size:1rem !important; color:#475569 !important; }
    .break { word-break:break-all; }
    .security-actions { display:flex; align-items:center; gap:.85rem; flex-wrap:wrap; margin-top:.9rem; }
    .sec-error { margin:.7rem 0 0; padding:.55rem .75rem; border-radius:8px; background:#fdeeec; color:#b3261e; font-size:.8rem; font-weight:600; }
    .modal-target { margin:0 0 1rem; font-size:.88rem; color:#475569; }
    .modal-target strong { color:#182f4c; }
    .modal-body .field + .field { margin-top:.9rem; }
    .modal .error { margin:.85rem 0 0; }
    @media (max-width:900px){ .grid{grid-template-columns:1fr;} .analytics{grid-template-columns:1fr;} }
    @media (max-width:640px){ .security-grid{grid-template-columns:1fr;} }
  `]
})
export class AdminStudentProfileComponent implements OnInit {
  uid = '';
  student = signal<StudentProfile | null>(null);
  tasks = signal<Task[]>([]);
  notes = signal<Note[]>([]);
  subjects = signal<Subject[]>([]);
  allSubjects = signal<Subject[]>([]);
  loading = signal(true);
  acting = signal(false);
  actionError = signal('');
  suspendTarget = signal(false);
  suspendReason = '';
  resetBusy = signal(false);
  resetError = signal('');
  pwTarget = signal(false);
  pwBusy = signal(false);
  pwError = signal('');
  showPw = signal({ password: false, confirm: false });
  pwForm = { password: '', confirm: '' };

  constructor(private route: ActivatedRoute, private data: DataService, public auth: AuthService, private notice: NoticeService) {}

  async ngOnInit() {
    this.uid = this.route.snapshot.paramMap.get('uid') || '';
    await this.load();
  }

  async load() {
    this.loading.set(true);
    try {
      const students = await this.data.getStudents();
      const s = students.find(x => x.uid === this.uid) || null;
      this.student.set(s);
      const [tasks, notes, matched, all] = await Promise.all([
        this.data.getTasks(this.uid),
        this.data.getNotes(this.uid),
        s ? this.data.getSubjectsFor(s.course, s.yearLevel) : Promise.resolve([]),
        this.data.getSubjects(),
      ]);
      this.tasks.set(tasks);
      this.notes.set(notes);
      this.subjects.set(matched);
      this.allSubjects.set(all);
    } finally {
      this.loading.set(false);
    }
  }

  subjectName(id: string) { return this.allSubjects().find(s => s.id === id)?.name || 'Subject'; }
  subjectCode(id: string) { return this.allSubjects().find(s => s.id === id)?.code || '—'; }

  subjectProgress = computed(() => this.subjects().map(s => {
    const ts = this.tasks().filter(t => t.subjectId === s.id);
    const done = ts.filter(t => t.completed).length;
    const total = ts.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { id: s.id, code: s.code, done, total, pct };
  }));
  overallPct = computed(() => {
    const ts = this.tasks(); if (!ts.length) return 0;
    return Math.round((ts.filter(t => t.completed).length / ts.length) * 100);
  });
  donutOffset = computed(() => 289 - (289 * this.overallPct()) / 100);
  progressColor(pct: number): string {
    if (pct >= 100) return '#2563eb';
    if (pct >= 75) return '#3b82f6';
    if (pct >= 50) return '#eab308';
    if (pct >= 25) return '#ea580c';
    return '#dc2626';
  }

  isOverdue(t: Task) { return !t.completed && new Date(t.dueDate + 'T23:59:59') < new Date(); }
  private daysUntil(iso: string) {
    const today = new Date(); today.setHours(0,0,0,0);
    const due = new Date(iso + 'T00:00:00');
    return Math.round((due.getTime() - today.getTime()) / 86400000);
  }
  dueLabel(iso: string) {
    const d = new Date(iso + 'T00:00:00');
    const sameYear = d.getFullYear() === new Date().getFullYear();
    const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    if (!sameYear) opts.year = 'numeric';
    return d.toLocaleDateString(undefined, opts);
  }
  joined(ts?: number) { if (!ts) return '—'; return new Date(ts).toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' }); }
  initials(name: string) { const parts = (name || '').trim().split(/\s+/).filter(Boolean); if (!parts.length) return '?'; if (parts.length === 1) return parts[0].slice(0,2).toUpperCase(); return (parts[0][0] + parts[parts.length-1][0]).toUpperCase(); }

  async approve() { const s = this.student(); if (!s) return; this.acting.set(true); await this.data.approveStudent(s.uid); await this.load(); this.acting.set(false); }
  openSuspend() { this.actionError.set(''); this.suspendReason = ''; this.suspendTarget.set(true); }
  async confirmSuspend() { const s = this.student(); if (!s) return; if (!this.suspendReason.trim()) { this.actionError.set('Suspension reason is required.'); return; } this.acting.set(true); this.actionError.set(''); try { await this.data.suspendStudent(s.uid, this.suspendReason.trim()); this.suspendTarget.set(false); await this.load(); } catch (e:any) { this.actionError.set(e?.message || 'Failed to suspend student.'); } finally { this.acting.set(false); } }
  async lift() { const s = this.student(); if (!s) return; this.acting.set(true); await this.data.liftSuspension(s.uid); await this.load(); this.acting.set(false); }

  openSetPassword() {
    this.pwError.set('');
    this.pwForm = { password: '', confirm: '' };
    this.showPw.set({ password: false, confirm: false });
    this.pwTarget.set(true);
  }

  closeSetPassword() { if (!this.pwBusy()) this.pwTarget.set(false); }

  togglePw(key: 'password' | 'confirm') { this.showPw.update(s => ({ ...s, [key]: !s[key] })); }

  async savePassword() {
    const s = this.student();
    if (!s) return;
    const password = this.pwForm.password;
    if (password.length < 8) { this.pwError.set('Password must be at least 8 characters.'); return; }
    if (password.length > 128) { this.pwError.set('Password must be 128 characters or fewer.'); return; }
    if (password !== this.pwForm.confirm) { this.pwError.set('Passwords do not match.'); return; }

    this.pwBusy.set(true);
    this.pwError.set('');
    this.resetError.set('');
    try {
      await this.auth.adminSetStudentPassword(s.uid, password);
      this.pwTarget.set(false);
      this.pwForm = { password: '', confirm: '' };
      this.notice.success(`Password updated. ${s.displayName || s.email} must sign in again.`);
    } catch (e: any) {
      this.pwError.set(this.passwordError(e));
    } finally {
      this.pwBusy.set(false);
    }
  }

  private passwordError(e: any): string {
    switch (e?.code) {
      case 'functions/unavailable':
        return 'The password reset service is unavailable. Deploy the Cloud Function, then try again.';
      case 'functions/permission-denied':
        return 'Only an administrator can reset a student password.';
      case 'functions/not-found':
        return 'Student account not found.';
      case 'functions/invalid-argument':
        return 'Password must be between 8 and 128 characters.';
      case 'functions/unauthenticated':
        return 'Your admin session expired. Sign in again.';
      case 'functions/internal':
        return 'Unable to update the password. Please try again.';
      default:
        return e?.message || 'Failed to update the student password.';
    }
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.pwTarget()) this.closeSetPassword();
    if (this.suspendTarget()) this.suspendTarget.set(false);
  }

  async sendReset() {
    const s = this.student();
    if (!s?.email) return;
    this.resetBusy.set(true);
    this.resetError.set('');
    try {
      await this.auth.resetPassword(s.email);
      this.notice.success(`Password reset link sent to ${s.email}.`);
    } catch (e: any) {
      const code = e?.code;
      if (code === 'auth/too-many-requests') this.resetError.set('Too many reset requests. Please try again later.');
      else if (code === 'auth/invalid-email') this.resetError.set('This student has an invalid email address.');
      else this.resetError.set(e?.message || 'Failed to send the password reset email.');
    } finally {
      this.resetBusy.set(false);
    }
  }
}
