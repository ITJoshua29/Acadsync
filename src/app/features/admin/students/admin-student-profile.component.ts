import { Component, HostListener, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DataService } from '../../../core/services/data.service';
import { StudentProfile, Task, Note, Subject, calculateTaskStats, isTaskOverdue, COURSES, YEAR_LEVELS, SECTIONS } from '../../../core/models';

@Component({
  selector: 'app-admin-student-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <a class="back" routerLink="/admin/directory">← Back to Student Directory</a>

  <section class="profile-hero" *ngIf="student() as s">
    <div class="hero-main">
      <div class="hero-avatar">
        <div class="avatar">
          <img *ngIf="s.photoURL" [src]="s.photoURL" [alt]="s.displayName" />
          <ng-container *ngIf="!s.photoURL">{{initials(s.displayName)}}</ng-container>
        </div>
      </div>
      <div class="hero-copy">
        <p class="eyebrow">Student Profile</p>
        <h1>{{s.displayName}}</h1>
        <div class="hero-meta">
          <span class="id-chip"><span class="id-label">Student ID</span>{{s.studentId || '—'}}</span>
          <span class="meta-pill">{{s.course}}</span>
          <span class="meta-pill">{{s.yearLevel}}</span>
          <span class="meta-pill">Section {{s.section}}</span>
        </div>
        <p class="hero-email">{{s.email}}</p>
      </div>
    </div>
    <div class="hero-side">
      <span class="status-chip" [ngClass]="s.status">{{statusLabel(s.status)}}</span>
      <span class="member">Joined {{joined(s.createdAt)}}</span>
    </div>
  </section>

  <div class="card" *ngIf="loading()"><div class="empty">Loading student profile...</div></div>

  <ng-container *ngIf="student() as s">
    <div class="grid">
      <section class="card panel">
        <header class="panel-head">
          <span class="panel-icon blue" aria-hidden="true">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c0-3.4 3.1-5.6 7-5.6s7 2.2 7 5.6"/></svg>
          </span>
          <div class="panel-copy">
            <h2>Personal Information</h2>
            <p>Identity and academic details of this student.</p>
          </div>
          <div class="panel-actions">
            <button class="btn btn-outline btn-sm" type="button" (click)="openEdit(s)">Edit academic details</button>
            <button class="btn btn-danger btn-sm" *ngIf="s.status!=='suspended'" (click)="openSuspend()">Suspend</button>
            <button class="btn btn-outline btn-sm" *ngIf="s.status==='suspended'" (click)="openLift()">Lift Suspension</button>
            <button class="btn btn-danger btn-sm" type="button" (click)="openDelete()">Delete account</button>
          </div>
        </header>
        <div class="detail-grid">
          <div class="detail-item highlight"><span class="k">Student ID</span><strong class="uid">{{s.studentId || '—'}}</strong></div>
          <div class="detail-item"><span class="k">Course</span><strong>{{s.course}}</strong></div>
          <div class="detail-item"><span class="k">Year Level</span><strong>{{s.yearLevel}}</strong></div>
          <div class="detail-item"><span class="k">Section</span><strong>{{s.section}}</strong></div>
          <div class="detail-item"><span class="k">Role</span><strong>{{s.role}}</strong></div>
          <div class="detail-item" *ngIf="s.studentEmail"><span class="k">Student Email</span><strong>{{s.studentEmail}}</strong></div>
          <div class="detail-item"><span class="k">Joined</span><strong>{{joined(s.createdAt)}}</strong></div>
        </div>
        <div class="bio-block" *ngIf="s.suspensionReason">
          <span class="k">Suspension Reason</span>
          <p class="error-text">{{s.suspensionReason}}</p>
        </div>
      </section>

      <section class="card panel">
        <header class="panel-head">
          <span class="panel-icon emerald" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 20V9"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg>
          </span>
          <div class="panel-copy">
            <h2>Progress Overview</h2>
            <p>Task completion across enrolled subjects.</p>
          </div>
        </header>
        <div class="analytics" *ngIf="subjectProgress().length; else noAnalytics">
          <div class="overall-card">
            <span class="overall-label">Overall completion</span>
            <span class="overall-pct">{{overallPct()}}%</span>
            <div class="overall-track"><div class="overall-fill" [style.width.%]="overallPct()"></div></div>
          </div>
          <div class="subject-cards">
            <div class="subject-card" *ngFor="let p of subjectProgress()">
              <div class="sub-head"><span class="sub-code">{{p.code}}</span><span class="sub-pct">{{p.pct}}%</span></div>
              <div class="sub-bar"><div class="sub-fill" [style.width.%]="p.pct" [style.background]="progressColor(p.pct)"></div></div>
              <div class="sub-meta">{{p.done}} of {{p.total}} tasks done</div>
            </div>
          </div>
        </div>
        <ng-template #noAnalytics><div class="empty">No subjects or tasks yet.</div></ng-template>
      </section>

      <section class="card panel full">
        <header class="panel-head">
          <span class="panel-icon amber" aria-hidden="true">
            <svg viewBox="0 0 24 24"><rect x="4" y="4.5" width="16" height="15" rx="2.4"/><path d="M8 9h8"/><path d="M8 13h8"/><path d="M8 16.5h5"/></svg>
          </span>
          <div class="panel-copy">
            <h2>Tasks <span class="count-pill">{{tasks().length}}</span></h2>
            <p>Coursework this student is tracking.</p>
          </div>
        </header>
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
        <header class="panel-head">
          <span class="panel-icon violet" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M5 4.5h11l3 3V21H5z"/><path d="M9 9h6"/><path d="M9 13h6"/><path d="M9 17h4"/></svg>
          </span>
          <div class="panel-copy">
            <h2>Notes <span class="count-pill">{{notes().length}}</span></h2>
            <p>Notes and reviewers saved by this student.</p>
          </div>
        </header>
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

  <div class="modal-backdrop" *ngIf="editTarget()" (click)="closeEdit()">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="editTitle" (click)="$event.stopPropagation()">
      <div class="modal-header"><div><h3 id="editTitle">Edit Academic Details</h3></div><button class="icon-btn" type="button" (click)="closeEdit()" [disabled]="acting()">✕</button></div>
      <div class="modal-body">
        <p><strong>{{student()?.displayName}}</strong> · Student ID {{student()?.studentId || '—'}}</p>
        <div class="field"><label>Course</label><select [(ngModel)]="editForm.course" name="editCourse"><option *ngFor="let c of courses()" [value]="c">{{c}}</option></select></div>
        <div class="field-grid">
          <div class="field"><label>Year Level</label><select [(ngModel)]="editForm.yearLevel" name="editYearLevel"><option *ngFor="let y of years" [value]="y">{{y}}</option></select></div>
          <div class="field"><label>Section</label><select [(ngModel)]="editForm.section" name="editSection"><option *ngFor="let s of sections" [value]="s">{{s}}</option></select></div>
        </div>
        <p class="error" *ngIf="editError()">{{editError()}}</p>
      </div>
      <div class="modal-footer"><button class="btn btn-outline" type="button" (click)="closeEdit()" [disabled]="acting()">Cancel</button><button class="btn btn-primary" type="button" (click)="saveEdit()" [disabled]="acting()">{{acting() ? 'Saving...' : 'Save Changes'}}</button></div>
    </div>
  </div>

  <div class="modal-backdrop" *ngIf="suspendTarget()" (click)="suspendTarget.set(false)">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="suspendTitle" (click)="$event.stopPropagation()">
      <div class="modal-header"><div><h3 id="suspendTitle">Suspend Student</h3></div><button class="icon-btn" (click)="suspendTarget.set(false)">✕</button></div>
      <div class="modal-body">
        <p><strong>{{student()?.displayName}}</strong> · Student ID {{student()?.studentId || '—'}}</p>
        <div class="field"><label>Suspension Reason <span class="muted">(minimum 10 characters)</span></label><textarea [(ngModel)]="suspendReason" rows="4" placeholder="Describe the reason..."></textarea></div>
        <p class="error" *ngIf="actionError()">{{actionError()}}</p>
      </div>
      <div class="modal-footer"><button class="btn btn-outline" (click)="suspendTarget.set(false)">Cancel</button><button class="btn btn-danger" (click)="confirmSuspend()" [disabled]="acting()">{{acting()?'Suspending...':'Suspend Student'}}</button></div>
    </div>
  </div>

  <div class="modal-backdrop" *ngIf="liftTarget()" (click)="closeLift()">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="liftTitle" (click)="$event.stopPropagation()">
      <div class="modal-header"><div><h3 id="liftTitle">Lift Suspension</h3></div><button class="icon-btn" (click)="closeLift()" [disabled]="acting()">✕</button></div>
      <div class="modal-body">
        <p>Are you sure you want to lift the suspension for <strong>{{student()?.displayName}}</strong> · Student ID {{student()?.studentId || '—'}}?</p>
        <p class="muted">They will be able to use the student portal again.</p>
        <p class="error" *ngIf="actionError()">{{actionError()}}</p>
      </div>
      <div class="modal-footer"><button class="btn btn-outline" (click)="closeLift()" [disabled]="acting()">Cancel</button><button class="btn btn-primary" (click)="confirmLift()" [disabled]="acting()">{{acting() ? 'Lifting...' : 'Lift Suspension'}}</button></div>
    </div>
  </div>

  <div class="modal-backdrop" *ngIf="deleteTarget() as s" (click)="deleteTarget.set(null)">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="deleteTitle" (click)="$event.stopPropagation()">
      <div class="modal-header"><div><h3 id="deleteTitle">Delete Student Account</h3></div><button class="icon-btn" type="button" (click)="deleteTarget.set(null)">✕</button></div>
      <div class="modal-body">
        <p><strong>{{s.displayName}}</strong> · Student ID {{s.studentId || '—'}}</p>
        <p class="muted">Delete this account and all related data (tasks, notes, enrollments, calendar highlights, study posts, notifications, Gmail lookup). The Firebase Auth account itself cannot be removed from the browser.</p>
        <p class="error" *ngIf="actionError()">{{actionError()}}</p>
      </div>
      <div class="modal-footer"><button class="btn btn-outline" (click)="deleteTarget.set(null)" [disabled]="acting()">Cancel</button><button class="btn btn-danger" (click)="confirmDelete()" [disabled]="acting()">{{acting() ? 'Deleting...' : 'Delete Account'}}</button></div>
    </div>
  </div>

  <!-- Success -->
  <div class="modal-backdrop" *ngIf="successDialog()" (click)="successDialog.set(null)">
    <div class="modal modal-confirm" (click)="$event.stopPropagation()">
      <div class="modal-body success-body">
        <span class="success-ico" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="m5 12 4 4 10-10"/></svg>
        </span>
        <h3>{{successDialog()!.title}}</h3>
        <p class="confirm-sub">{{successDialog()!.message}}</p>
      </div>
      <div class="modal-footer center"><button class="btn btn-primary" (click)="successDialog.set(null)">OK</button></div>
    </div>
  </div>
  `,
  styles: [`
    .back { display:inline-flex; align-items:center; gap:.3rem; margin-bottom:.85rem; font-size:.82rem; font-weight:600; color:#3563a8; text-decoration:none; }
    .back:hover { color:#1d4ed8; text-decoration:underline; }

    /* Hero */
    .profile-hero { position:relative; overflow:hidden; display:flex; justify-content:space-between; align-items:flex-start; gap:1.4rem; padding:1.6rem 1.75rem; margin-bottom:1.25rem; border-radius:18px; color:#fff; background:linear-gradient(135deg,#0f2a6b,#1d4ed8 55%,#2563eb); box-shadow:0 18px 42px rgba(15,42,107,.24); }
    .profile-hero::after { content:""; position:absolute; width:260px; height:260px; right:-80px; top:-120px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.18),transparent 70%); pointer-events:none; }
    .profile-hero::before { content:""; position:absolute; width:200px; height:200px; left:-70px; bottom:-130px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.1),transparent 70%); pointer-events:none; }
    .hero-main { position:relative; z-index:1; display:flex; align-items:center; gap:1.15rem; min-width:0; }
    .hero-avatar { position:relative; flex:0 0 auto; }
    .avatar { width:84px; height:84px; border-radius:50%; display:grid; place-items:center; font-size:1.35rem; font-weight:800; letter-spacing:.02em; color:#1d4ed8; background:#e8f0ff; overflow:hidden; border:3px solid rgba(255,255,255,.92); box-shadow:0 8px 22px rgba(5,20,60,.28); }
    .avatar img { width:100%; height:100%; object-fit:cover; display:block; }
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
    .status-chip.suspended { color:#b91c1c; background:#fee2e2; }
    .status-chip.pending { color:#92400e; background:#fef3c7; }
    .member { font-size:.72rem; font-weight:600; color:rgba(219,234,254,.72); }

    /* Layout */
    .grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1.1rem; align-items:start; }
    .full { grid-column:1 / -1; }
    .card { background:#fff; border:1px solid #e3ebf6; border-radius:16px; padding:1.25rem 1.4rem; box-shadow:0 1px 2px rgba(15,23,42,.03); }
    .panel:hover { transform:none; }
    .panel-head { display:flex; align-items:flex-start; gap:.75rem; margin-bottom:1.1rem; }
    .panel-icon { flex:0 0 38px; width:38px; height:38px; border-radius:11px; display:grid; place-items:center; border:1px solid transparent; }
    .panel-icon svg { width:19px; height:19px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
    .panel-icon.blue { color:#2563eb; background:#eef4ff; border-color:#dbe7fa; }
    .panel-icon.emerald { color:#047857; background:#ecfdf5; border-color:#c7f0dd; }
    .panel-icon.amber { color:#b45309; background:#fffbeb; border-color:#fde9b8; }
    .panel-icon.violet { color:#7c3aed; background:#f5f0ff; border-color:#e7dcff; }
    .panel-copy { min-width:0; flex:1; }
    .panel-copy h2 { margin:0 0 .14rem; font-size:1.04rem; letter-spacing:-.01em; color:#10233d; display:flex; align-items:center; gap:.45rem; }
    .panel-copy p { margin:0; font-size:.79rem; line-height:1.45; color:#7c8ba1; }
    .count-pill { display:inline-flex; align-items:center; justify-content:center; min-width:24px; height:20px; padding:0 .45rem; border-radius:999px; font-size:.68rem; font-weight:800; color:#3563a8; background:#eef4ff; border:1px solid #dbe7fa; }
    .panel-actions { display:flex; gap:.5rem; flex-wrap:wrap; margin-left:auto; }
    .btn-sm { padding:.45rem .7rem; font-size:.82rem; border-radius:9px; }

    /* Details */
    .detail-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.6rem .8rem; }
    .detail-item { display:flex; flex-direction:column; gap:.12rem; padding:.62rem .78rem; border:1px solid #e3ebf6; border-radius:10px; background:#fbfdff; }
    .detail-item .k { font-size:.58rem; font-weight:800; letter-spacing:.09em; text-transform:uppercase; color:#8a98ac; }
    .detail-item strong { font-size:.88rem; color:#182f4c; word-break:break-word; }
    .detail-item.highlight { border:1.5px solid #2563eb; background:#eff6ff; }
    .detail-item.highlight .k { color:#3b82f6; }
    .detail-item strong.uid { color:#1d4ed8; letter-spacing:.02em; }
    .bio-block { margin-top:.85rem; padding:.75rem .85rem; border:1px solid #fecaca; border-radius:10px; background:#fff7f7; }
    .bio-block .k { display:block; font-size:.58rem; font-weight:800; letter-spacing:.09em; text-transform:uppercase; color:#b91c1c; margin-bottom:.35rem; }
    .bio-block p { margin:0; font-size:.85rem; line-height:1.55; color:#182f4c; }
    .error-text { color:#b3261e; }

    /* Progress */
    .analytics { display:flex; flex-direction:column; gap:1rem; }
    .overall-card { border:1px solid #e3ebf6; border-radius:14px; padding:1rem 1.25rem; background:linear-gradient(180deg,#f8fbff,#eef4ff); }
    .overall-label { font-size:.7rem; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:#8a98ac; }
    .overall-pct { display:block; font-size:2rem; font-weight:900; letter-spacing:-.04em; color:#10233d; }
    .overall-track { height:8px; background:#e8eef6; border-radius:999px; overflow:hidden; margin-top:.6rem; }
    .overall-fill { height:100%; background:linear-gradient(90deg,#3b82f6,#1d4ed8); transition:width .5s ease; }
    .subject-cards { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:.75rem; }
    .subject-card { border:1px solid #e3ebf6; border-radius:12px; padding:.75rem .9rem; background:#fff; }
    .sub-head { display:flex; justify-content:space-between; margin-bottom:.4rem; }
    .sub-code { font-size:.72rem; font-weight:800; letter-spacing:.06em; text-transform:uppercase; color:#3563a8; }
    .sub-pct { font-size:.9rem; font-weight:800; color:#1d4ed8; }
    .sub-bar { height:7px; background:#e8eef6; border-radius:999px; overflow:hidden; margin-bottom:.35rem; }
    .sub-fill { height:100%; border-radius:999px; transition:width .5s ease; }
    .sub-meta { font-size:.7rem; color:#8a98ac; }

    /* Tasks & notes */
    .task-list, .notes-list { display:flex; flex-direction:column; }
    .task-row { display:flex; align-items:center; gap:.7rem; padding:.6rem 0; border-bottom:1px solid #f2f6fb; }
    .task-row:last-child { border-bottom:0; }
    .check-dot { width:10px; height:10px; border-radius:50%; background:#c3d2e6; flex:0 0 10px; }
    .check-dot.done { background:#2563eb; }
    .task-main { flex:1; min-width:0; display:flex; flex-direction:column; gap:.15rem; }
    .task-main strong { font-size:.88rem; color:#182f4c; } .task-main strong.done { text-decoration:line-through; color:#93a1b5; }
    .task-main small { font-size:.76rem; color:#8a98ac; }
    .chip { padding:.18rem .45rem; border-radius:5px; font-size:.66rem; font-weight:700; background:#f1f5fa; color:#5b708c; }
    .chip.late { background:#fdeeec; color:#b3261e; } .chip.done { background:#eafaf0; color:#18794e; }
    .note-row { display:flex; align-items:center; gap:.6rem; padding:.55rem 0; border-bottom:1px solid #f2f6fb; font-size:.85rem; }
    .note-row:last-child { border-bottom:0; }
    .note-subject { font-size:.62rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#3563a8; background:#eef3fb; padding:.15rem .4rem; border-radius:5px; }
    .note-row strong { flex:1; color:#182f4c; }
    .empty { padding:1.5rem 1rem; text-align:center; font-size:.82rem; color:#8a98ac; border:1px dashed #d3e0f2; border-radius:12px; background:#fbfdff; }

    .modal .error { margin:.85rem 0 0; }
    .field-grid { display:grid; grid-template-columns:1fr 1fr; gap:.75rem; }
    @media (max-width: 980px) {
      .grid { grid-template-columns:1fr; }
      .profile-hero { flex-direction:column; }
      .hero-side { align-items:flex-start; text-align:left; }
    }
    @media (max-width: 600px) {
      .profile-hero { padding:1.35rem 1.15rem; }
      .hero-main { flex-direction:column; align-items:flex-start; }
      .hero-copy h1 { font-size:1.4rem; }
      .panel-head { flex-wrap:wrap; }
      .panel-actions { width:100%; margin-left:0; }
      .detail-grid { grid-template-columns:1fr; }
    }
  `]
})
export class AdminStudentProfileComponent implements OnInit, OnDestroy {
  uid = '';
  private taskUnsub?: () => void;
  student = signal<StudentProfile | null>(null);
  tasks = signal<Task[]>([]);
  notes = signal<Note[]>([]);
  subjects = signal<Subject[]>([]);
  allSubjects = signal<Subject[]>([]);
  loading = signal(true);
  acting = signal(false);
  actionError = signal('');
  editTarget = signal(false);
  editError = signal('');
  courses = signal<string[]>([...COURSES]);
  years = [...YEAR_LEVELS];
  sections = [...SECTIONS];
  editForm = { course: COURSES[0], yearLevel: YEAR_LEVELS[0], section: SECTIONS[0] };
  suspendTarget = signal(false);
  suspendReason = '';
  liftTarget = signal(false);
  deleteTarget = signal<StudentProfile | null>(null);

  constructor(private route: ActivatedRoute, private data: DataService) {}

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
      const [notes, matched, all] = await Promise.all([
        this.data.getNotes(this.uid),
        s ? this.data.getSubjectsFor(s.course, s.yearLevel) : Promise.resolve([]),
        this.data.getSubjects(),
      ]);
      this.notes.set(notes);
      this.subjects.set(matched);
      this.allSubjects.set(all);
      this.watchTasks();
    } finally {
      this.loading.set(false);
    }
  }

  private watchTasks() {
    if (!this.uid) return;
    this.taskUnsub?.();
    this.taskUnsub = this.data.watchTasks(this.uid, tasks => this.tasks.set(tasks), () => { /* keep the last loaded tasks */ });
  }
  ngOnDestroy() { this.taskUnsub?.(); }
  subjectName(id: string) { return this.allSubjects().find(s => s.id === id)?.name || 'Subject'; }
  subjectCode(id: string) { return this.allSubjects().find(s => s.id === id)?.code || '—'; }

  subjectProgress = computed(() => {
    const base = this.subjects();
    const baseIds = new Set(base.map(s => s.id));
    const extras = [...new Set(this.tasks().map(t => t.subjectId))]
      .filter(id => id && !baseIds.has(id))
      .map(id => this.allSubjects().find(s => s.id === id) || ({ id, code: 'Other', name: 'Other subject' } as Subject));
    return [...base, ...extras].map(s => {
      const stats = calculateTaskStats(this.tasks().filter(t => t.subjectId === s.id));
      return { id: s.id, code: s.code, done: stats.done, total: stats.total, pct: stats.pct };
    });
  });
  overallPct = computed(() => calculateTaskStats(this.tasks()).pct);
  progressColor(pct: number): string {
    if (pct >= 100) return '#2563eb';
    if (pct >= 75) return '#3b82f6';
    if (pct >= 50) return '#eab308';
    if (pct >= 25) return '#ea580c';
    return '#dc2626';
  }
  isOverdue(t: Task) { return isTaskOverdue(t); }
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
  statusLabel(status?: string) {
    if (status === 'suspended') return 'Suspended';
    if (status === 'pending') return 'Pending approval';
    return 'Active account';
  }
  initials(name: string) { const parts = (name || '').trim().split(/\s+/).filter(Boolean); if (!parts.length) return '?'; if (parts.length === 1) return parts[0].slice(0,2).toUpperCase(); return (parts[0][0] + parts[parts.length-1][0]).toUpperCase(); }

  openEdit(s: StudentProfile) {
    this.editError.set('');
    this.editForm = {
      course: s.course || COURSES[0],
      yearLevel: s.yearLevel || YEAR_LEVELS[0],
      section: s.section || SECTIONS[0],
    };
    this.editTarget.set(true);
    void this.loadCourseOptions(this.editForm.course);
  }
  private async loadCourseOptions(current: string) {
    try {
      const list = await this.data.getCourses();
      if (list.length) {
        const names = list.map(c => c.name);
        if (current && !names.includes(current)) names.unshift(current);
        this.courses.set(names);
      }
    } catch { /* keep fallback options */ }
  }
  closeEdit() { if (!this.acting()) { this.editTarget.set(false); this.editError.set(''); } }
  async saveEdit() {
    const s = this.student();
    if (!s || this.acting()) return;
    this.acting.set(true);
    this.editError.set('');
    try {
      await this.data.updateStudent(s.uid, {
        course: this.editForm.course,
        yearLevel: this.editForm.yearLevel,
        section: this.editForm.section,
      });
      this.editTarget.set(false);
      await this.load();
      this.successDialog.set({ title: 'Academic details updated', message: `${s.displayName}'s course, year level, and section have been updated.` });
    } catch (e: any) {
      this.editError.set(e?.message || 'Failed to update academic details.');
    } finally {
      this.acting.set(false);
    }
  }

  openSuspend() { this.actionError.set(''); this.suspendReason = ''; this.suspendTarget.set(true); }
  openDelete() { this.actionError.set(''); this.deleteTarget.set(this.student()); }
  async confirmSuspend() { const s = this.student(); if (!s) return; const reason = this.suspendReason.trim(); if (reason.length < 10) { this.actionError.set('Suspension reason must be at least 10 characters.'); return; } this.acting.set(true); this.actionError.set(''); try { await this.data.suspendStudent(s.uid, reason); this.suspendTarget.set(false); await this.load(); } catch (e:any) { this.actionError.set(e?.message || 'Failed to suspend student.'); } finally { this.acting.set(false); } }
  openLift() { this.actionError.set(''); this.liftTarget.set(true); }
  closeLift() { if (!this.acting()) { this.liftTarget.set(false); this.actionError.set(''); } }
  async confirmLift() {
    const s = this.student();
    if (!s || this.acting()) return;
    this.acting.set(true);
    this.actionError.set('');
    try {
      await this.data.liftSuspension(s.uid);
      this.liftTarget.set(false);
      await this.load();
    } catch (e: any) {
      this.actionError.set(e?.message || 'Failed to lift suspension.');
    } finally {
      this.acting.set(false);
    }
  }
  async confirmDelete() {
    const s = this.student();
    if (!s || this.acting()) return;
    this.acting.set(true);
    this.actionError.set('');
    try {
      await this.data.deleteStudentAccount(s);
      this.deleteTarget.set(null);
      this.successDialog.set({ title: 'Student account deleted', message: `${s.displayName} and all related data have been removed.` });
      await this.load();
    } catch (e: any) {
      this.actionError.set(e?.message || 'Failed to delete student account.');
    } finally {
      this.acting.set(false);
    }
  }

  successDialog = signal<{ title: string; message: string } | null>(null);

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.editTarget()) this.closeEdit();
    else if (this.liftTarget()) this.closeLift();
    else if (this.suspendTarget()) this.suspendTarget.set(false);
  }
}
