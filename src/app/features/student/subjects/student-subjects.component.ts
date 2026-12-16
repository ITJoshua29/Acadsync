import { Component, HostListener, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../../core/firebase';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { NoticeService } from '../../../core/services/notice.service';
import { Enrollment, SEMESTERS, Semester, Subject, isApprovedEnrollment } from '../../../core/models';

/**
 * Subjects page. Shows only the subjects that match the course and year level
 * on the student's profile. Enrolling is instant: the subject is added right
 * away with no admin approval.
 */
@Component({
  selector: 'app-student-subjects',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="intro card">
    <div>
      <p class="eyebrow">Enrollment</p>
      <h1>Subjects</h1>
      <p class="muted">{{course()}} • {{yearLevel()}} • {{semester()}}</p>
      <p class="semester-hint">Your selected semester sets the subjects shown in the sidebar and available for notes. Enroll in a subject to add it right away.</p>
    </div>
    <div class="intro-side">
      <div class="semester-picker" (click)="$event.stopPropagation()">
        <span class="semester-label" id="semesterLabel">Semester</span>
        <button type="button" class="semester-select"
          [class.open]="semMenuOpen()"
          [class.switching]="switching()"
          [disabled]="loading() || switching()"
          aria-haspopup="listbox"
          aria-labelledby="semesterLabel semesterValue"
          aria-controls="semesterMenu"
          [attr.aria-expanded]="semMenuOpen()"
          (click)="toggleSemMenu()">
          <span class="semester-value" id="semesterValue">{{semester()}}</span>
          <svg class="semester-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        <div class="semester-menu" id="semesterMenu" role="listbox" aria-labelledby="semesterLabel" [class.open]="semMenuOpen()">
          <div class="semester-menu-inner">
            <div class="semester-list">
              <button type="button" class="semester-option" *ngFor="let sem of semesters" role="option"
                [class.on]="semester() === sem"
                [attr.aria-selected]="semester() === sem"
                (click)="pickSemester(sem)">
                <span>{{sem}}</span>
                <svg *ngIf="semester() === sem" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="count">
        <strong>{{enrolledCount()}}</strong>
        <span>of {{subjects().length}} enrolled</span>
      </div>
    </div>
  </section>

  <div class="empty loading-state" *ngIf="loading()">
    <span class="spinner" aria-hidden="true"></span>
    Loading subjects...
  </div>
  <div class="empty" *ngIf="!loading() && !subjects().length">
    No subjects are mapped to {{course()}} {{yearLevel()}} {{semester()}} yet. Ask an admin to add them in Subjects &amp; Curriculum.
  </div>

  <div class="grid" *ngIf="!loading() && subjects().length">
    <article class="subject" *ngFor="let s of subjects(); let i = index" [class.on]="isEnrolled(s.id)"
      [style.animation-delay.ms]="i * 45"
      (click)="openSubject(s)" role="button" tabindex="0" (keydown.enter)="openSubject(s)"
      [attr.aria-label]="'Open tasks for ' + s.code + ' — ' + s.name">
      <div class="subject-top">
        <span class="code">{{s.code}}</span>
        <span class="state" [class.enrolled]="isEnrolled(s.id)">
          {{isEnrolled(s.id) ? 'Enrolled' : 'Not enrolled'}}
        </span>
      </div>
      <h3>{{s.name}}</h3>
      <p class="muted" *ngIf="s.description">{{s.description}}</p>
      <div class="subject-foot">
        <span class="meta">{{s.yearLevel}}<ng-container *ngIf="s.semester"> • {{s.semester}}</ng-container></span>
        <button class="btn" type="button"
          [class.btn-primary]="!isEnrolled(s.id)"
          [class.btn-outline]="isEnrolled(s.id)"
          [disabled]="busy() === s.id"
          (click)="toggleEnroll(s, $event)">
          {{busy() === s.id ? 'Saving...' : isEnrolled(s.id) ? 'Unenroll' : 'Enroll'}}
        </button>
      </div>
    </article>
  </div>

  <div class="modal-backdrop" *ngIf="error()" (click)="dismissError()">
    <div class="app-dialog" role="alertdialog" aria-modal="true" aria-labelledby="enrollErrorTitle" (click)="$event.stopPropagation()">
      <header class="dialog-head">
        <div class="dialog-heading">
          <h3 id="enrollErrorTitle">Something went wrong</h3>
        </div>
        <button class="dialog-close" type="button" (click)="dismissError()" aria-label="Close">
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </header>
      <div class="dialog-body">
        <p class="dialog-text">{{error()}}</p>
      </div>
      <footer class="dialog-foot">
        <button class="dialog-btn primary" type="button" (click)="dismissError()">Close</button>
      </footer>
    </div>
  </div>

  <div class="modal-backdrop" *ngIf="confirmTarget() as s" (click)="cancelUnenroll()">
    <div class="app-dialog" role="dialog" aria-modal="true" aria-labelledby="unenrollTitle" (click)="$event.stopPropagation()">
      <header class="dialog-head">
        <div class="dialog-heading">
          <h3 id="unenrollTitle">Unenroll from {{s.code}}?</h3>
          <p>{{s.name}}</p>
        </div>
        <button class="dialog-close" type="button" (click)="cancelUnenroll()" aria-label="Close" [disabled]="busy() === s.id">
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </header>
      <footer class="dialog-foot">
        <button class="dialog-btn" type="button" (click)="cancelUnenroll()" [disabled]="busy() === s.id">Cancel</button>
        <button class="dialog-btn danger" type="button" (click)="confirmUnenroll()" [disabled]="busy() === s.id">{{busy() === s.id ? 'Unenrolling…' : 'Unenroll'}}</button>
      </footer>
    </div>
  </div>
  `,
  styles: [`
    .intro { display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap; padding:1.25rem; margin-bottom:1rem; }
    .eyebrow { margin:0 0 .25rem; font-size:.68rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:#3563a8; }
    .intro h1 { margin:0; font-size:1.45rem; letter-spacing:-.03em; color:#10233d; }
    .intro .muted { margin:.3rem 0 0; font-size:.85rem; }
    .semester-hint { margin:.35rem 0 0; font-size:.74rem; color:#8a98ac; }
    .intro-side { display:flex; align-items:center; gap:1rem; flex-wrap:wrap; }
    .semester-picker { position:relative; display:flex; flex-direction:column; gap:.22rem; }
    .semester-label { font-size:.58rem; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:#8a98ac; }
    .semester-select { display:inline-flex; align-items:center; justify-content:space-between; gap:.55rem; min-width:158px; padding:.55rem .7rem .55rem .8rem; border:1px solid #d7e2f0; border-radius:10px; background:#fff; font:inherit; font-size:.82rem; font-weight:700; color:#1e334a; cursor:pointer; box-shadow:0 1px 2px rgba(15,35,70,.04); transition:border-color .18s ease, box-shadow .18s ease, background .18s ease; }
    .semester-select:hover:not(:disabled) { border-color:#bfd7f5; background:#fbfdff; }
    .semester-select:focus-visible { outline:0; border-color:#93c5fd; box-shadow:0 0 0 3px rgba(37,99,235,.14); }
    .semester-select:disabled { opacity:.6; cursor:default; }
    .semester-select.open { border-color:#93c5fd; box-shadow:0 0 0 3px rgba(37,99,235,.12); }
    .semester-value { display:inline-block; transition:opacity .2s ease, transform .2s ease; }
    .semester-select.switching .semester-value { opacity:.45; transform:translateY(1px); }
    .semester-caret { width:16px; height:16px; flex:0 0 auto; fill:none; stroke:#7b8da5; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; transition:transform .28s cubic-bezier(.4,0,.2,1), stroke .18s ease; }
    .semester-select.open .semester-caret { transform:rotate(180deg); stroke:#1d4ed8; }
    .semester-menu { position:absolute; left:0; top:calc(100% + .4rem); z-index:60; width:100%; min-width:176px; display:grid; grid-template-rows:0fr; opacity:0; visibility:hidden; transform:translateY(-6px) scale(.98); transform-origin:top left; border:1px solid #e3ebf6; border-radius:12px; background:#fff; box-shadow:0 18px 40px rgba(15,35,70,.16); overflow:hidden; transition:grid-template-rows .3s cubic-bezier(.4,0,.2,1), opacity .2s ease, transform .3s cubic-bezier(.4,0,.2,1), visibility .3s; }
    .semester-menu.open { grid-template-rows:1fr; opacity:1; visibility:visible; transform:none; }
    .semester-menu-inner { min-height:0; overflow:hidden; }
    .semester-list { display:flex; flex-direction:column; gap:.15rem; padding:.3rem; }
    .semester-option { display:flex; align-items:center; justify-content:space-between; gap:.5rem; width:100%; padding:.5rem .6rem; border:1px solid transparent; border-radius:8px; background:none; font:inherit; font-size:.8rem; font-weight:600; color:#334c6b; cursor:pointer; text-align:left; transition:background .15s ease, border-color .15s ease, color .15s ease; }
    .semester-option:hover { background:#f3f8ff; }
    .semester-option:focus-visible { outline:2px solid #93c5fd; outline-offset:-1px; }
    .semester-option.on { border-color:#2563eb; background:linear-gradient(180deg,#f2f7ff,#e8f1ff); color:#152b47; font-weight:700; }
    .semester-option svg { width:14px; height:14px; flex:0 0 auto; fill:none; stroke:#2563eb; stroke-width:2.4; stroke-linecap:round; stroke-linejoin:round; }
    .count { display:flex; flex-direction:column; align-items:flex-end; }
    .count strong { font-size:1.5rem; line-height:1; color:#1d4ed8; font-variant-numeric:tabular-nums; }
    .count span { font-size:.74rem; color:#7d8da3; margin-top:.2rem; }
    .grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(250px, 1fr)); gap:.85rem; }
    .subject { display:flex; flex-direction:column; padding:1rem 1.05rem; background:#fff; border:1px solid #e3ebf6; border-radius:14px; cursor:pointer; transition:border-color .15s ease, box-shadow .15s ease; animation:card-in .34s cubic-bezier(.2,.9,.3,1) both; }
    .subject:hover { border-color:#bfd7f5; box-shadow:0 8px 20px rgba(15,35,70,.06); }
    .subject:focus-visible { outline:2px solid #93c5fd; outline-offset:2px; }
    .subject.on { border-color:#93c5fd; background:linear-gradient(180deg,#f8fbff,#eef6ff); }
    .subject-top { display:flex; align-items:center; justify-content:space-between; gap:.6rem; margin-bottom:.45rem; }
    .code { font-size:.68rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#3563a8; background:#eef4fe; padding:.2rem .45rem; border-radius:5px; }
    .state { font-size:.64rem; font-weight:700; letter-spacing:.04em; text-transform:uppercase; padding:.2rem .45rem; border-radius:5px; background:#f1f5fa; color:#7b8ba0; }
    .state.enrolled { background:#e9f7ef; color:#0f7a45; }
    .state.pending { background:#fff7e6; color:#96650d; }
    .state.rejected { background:#fdeeec; color:#b3261e; }
    .subject.pending { border-color:#f2d79a; background:linear-gradient(180deg,#fffdf7,#fff8e8); }
    .subject.rejected { border-color:#f3c9c4; background:linear-gradient(180deg,#fffafa,#fff3f2); }
    .app-dialog { width:min(420px,100%); max-height:90vh; overflow-y:auto; background:#fff; border:1px solid #dbe3ee; border-radius:12px; box-shadow:0 24px 56px -16px rgba(15,23,42,.32); animation:dialog-pop .16s ease-out; }
    .app-dialog.wide { width:min(480px,100%); }
    .dialog-head { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; padding:20px 24px 0; }
    .dialog-heading { min-width:0; }
    .dialog-heading h3 { margin:0; font-size:1rem; font-weight:650; letter-spacing:-.012em; line-height:1.4; color:#15283f; }
    .dialog-heading p { margin:4px 0 0; font-size:.8rem; line-height:1.45; color:#738398; }
    .dialog-close { flex:0 0 auto; width:28px; height:28px; margin:-2px -4px 0 0; display:grid; place-items:center; border:0; border-radius:6px; background:transparent; color:#8796aa; cursor:pointer; }
    .dialog-close:hover:not(:disabled) { background:#f1f5f9; color:#334155; }
    .dialog-close:disabled { opacity:.5; cursor:not-allowed; }
    .dialog-close svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; }
    .dialog-body { padding:16px 24px 4px; }
    .dialog-text { margin:0; font-size:.85rem; line-height:1.6; color:#4b5f77; }
    .dialog-foot { display:flex; justify-content:flex-end; gap:8px; padding:18px 24px 20px; }
    .dialog-btn { min-width:84px; height:36px; padding:0 14px; border:1px solid #d6dfeb; border-radius:8px; background:#fff; color:#3a4e66; font:inherit; font-size:.82rem; font-weight:600; cursor:pointer; transition:background .14s ease, border-color .14s ease; }
    .dialog-btn:hover:not(:disabled) { background:#f6f8fb; border-color:#c4d2e4; }
    .dialog-btn.primary { background:#2563eb; border-color:#2563eb; color:#fff; }
    .dialog-btn.primary:hover:not(:disabled) { background:#1d4ed8; border-color:#1d4ed8; }
    .dialog-btn.danger { background:#dc2626; border-color:#dc2626; color:#fff; }
    .dialog-btn.danger:hover:not(:disabled) { background:#b91c1c; border-color:#b91c1c; }
    .dialog-btn:disabled { opacity:.55; cursor:not-allowed; }
    .pending-list { list-style:none; margin:0; padding:0; border:1px solid #e3eaf3; border-radius:8px; overflow:hidden auto; max-height:240px; background:#fff; }
    .pending-list li { display:flex; align-items:center; gap:10px; padding:10px 12px; border-bottom:1px solid #edf1f6; }
    .pending-list li:last-child { border-bottom:0; }
    .pl-code { flex:0 0 auto; min-width:46px; text-align:center; padding:2px 6px; border-radius:4px; background:#f1f5f9; color:#475569; font-size:.64rem; font-weight:700; letter-spacing:.02em; }
    .pl-name { flex:1; min-width:0; font-size:.82rem; font-weight:500; color:#1e334a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .pl-sem { flex:0 0 auto; font-size:.68rem; color:#8998ab; }
    .subject h3 { margin:0; font-size:1rem; letter-spacing:-.01em; color:#152b47; }
    .subject p { margin:.35rem 0 0; font-size:.8rem; line-height:1.5; }
    .subject-foot { display:flex; align-items:center; justify-content:space-between; gap:.6rem; margin-top:auto; padding-top:.9rem; }
    .meta { font-size:.72rem; color:#8a98ac; }
    .subject-foot .btn { padding:.45rem .8rem; font-size:.8rem; border-radius:9px; }
    .empty { padding:2rem 1.4rem; text-align:center; font-size:.86rem; color:#8494aa; border:1px dashed #d3e0f2; border-radius:12px; background:#fbfdff; animation:card-in .28s ease both; }
    .loading-state { display:flex; align-items:center; justify-content:center; gap:.55rem; }
    .spinner { width:15px; height:15px; border:2px solid #d6e3f5; border-top-color:#2563eb; border-radius:50%; animation:spin .7s linear infinite; }
    @keyframes card-in { from { opacity:0; transform:translateY(8px) scale(.985); } to { opacity:1; transform:none; } }
    @keyframes spin { to { transform:rotate(360deg); } }
    .error { margin:0 0 .8rem; padding:.6rem .8rem; border:1px solid #f6d5d0; background:#fdf3f2; border-radius:9px; color:#b3261e; font-size:.82rem; }
    @keyframes dialog-pop { from { opacity:0; transform:translateY(4px); } to { opacity:1; transform:none; } }
    @media (max-width:560px){ .intro-side{align-items:flex-start; flex-direction:column;} .count{align-items:flex-start;} }
    @media (prefers-reduced-motion:reduce){ .subject, .empty { animation:none; } .spinner { animation-duration:1.6s; } .semester-menu { transition:none; } }
  `]
})
export class StudentSubjectsComponent implements OnInit, OnDestroy {
  subjects = signal<Subject[]>([]);
  enrollments = signal<Enrollment[]>([]);
  enrollmentBySubject = computed(() => new Map(this.enrollments().map(e => [e.subjectId, e])));
  loading = signal(true);
  busy = signal('');
  confirmTarget = signal<Subject | null>(null);
  error = signal('');
  readonly semesters = SEMESTERS;
  semester = signal<Semester>('1st Semester');
  switching = signal(false);
  semMenuOpen = signal(false);
  course = computed(() => this.auth.studentProfile()?.course || '');
  yearLevel = computed(() => this.auth.studentProfile()?.yearLevel || '');
  enrolledCount = computed(() => this.subjects().filter(s => this.isEnrolled(s.id)).length);
  private enrollmentUnsub?: () => void;

  constructor(public auth: AuthService, private data: DataService, private notice: NoticeService, private router: Router) {}

  async ngOnInit() {
    this.semester.set(this.auth.studentProfile()?.semester || '1st Semester');
    const uid = this.auth.profile()?.uid;
    if (uid) this.listenEnrollments(uid);
    await this.load();
  }

  ngOnDestroy() {
    if (this.enrollmentUnsub) this.enrollmentUnsub();
  }

  /** Live enrollment updates so the cards and sidebar stay in sync. */
  private listenEnrollments(uid: string) {
    if (this.enrollmentUnsub) this.enrollmentUnsub();
    const q = query(collection(db, 'enrollments'), where('studentId', '==', uid));
    this.enrollmentUnsub = onSnapshot(q, (snap) => {
      this.enrollments.set(snap.docs.map(d => ({ id: d.id, ...d.data() } as Enrollment)));
    }, () => { /* keep the last loaded statuses */ });
  }

  toggleSemMenu() {
    if (this.loading() || this.switching()) return;
    this.semMenuOpen.update(v => !v);
  }

  pickSemester(sem: Semester) {
    this.semMenuOpen.set(false);
    if (sem !== this.semester()) this.selectSemester(sem);
  }

  async selectSemester(sem: Semester) {
    this.semMenuOpen.set(false);
    if (sem === this.semester() || this.switching() || this.loading()) return;
    const previous = this.semester();
    this.switching.set(true);
    this.error.set('');
    this.semester.set(sem);
    try {
      const uid = this.auth.profile()?.uid;
      if (uid) await this.auth.updateOwnProfile({ semester: sem } as any);
      await this.load();
      this.notice.success(`Showing ${sem} subjects.`);
    } catch (e: any) {
      this.semester.set(previous);
      await this.load();
      this.error.set(this.friendlyError(e, 'Could not switch semester.'));
    } finally {
      this.switching.set(false);
    }
  }

  private async load() {
    const p = this.auth.studentProfile();
    const uid = this.auth.profile()?.uid;
    if (!p || !uid) { this.loading.set(false); return; }
    this.loading.set(true); this.error.set('');
    try {
      const [subjects, enrollments] = await Promise.all([
        this.data.getSubjectsFor(p.course, p.yearLevel, this.semester()),
        this.data.getEnrollments(uid),
      ]);
      this.subjects.set(subjects);
      this.enrollments.set(enrollments);
    } catch (e: any) {
      this.error.set(this.friendlyError(e, 'Could not load subjects. Please try again.'));
    } finally {
      this.loading.set(false);
    }
  }

  private friendlyError(e: any, fallback: string) {
    const msg = e?.message || '';
    if (e?.code === 'permission-denied' || /insufficient permissions/i.test(msg)) {
      return 'We could not complete that request because access was denied. Please try again or contact the administrator.';
    }
    return msg || fallback;
  }

  dismissError() { this.error.set(''); }

  isEnrolled(subjectId: string) {
    const e = this.enrollmentBySubject().get(subjectId);
    return !!e && isApprovedEnrollment(e);
  }

  openSubject(s: Subject) {
    if (!this.isEnrolled(s.id)) return;
    this.router.navigate(['/student/tasks'], { queryParams: { subject: s.id } });
  }

  async toggleEnroll(s: Subject, event: Event) {
    event.stopPropagation();
    const uid = this.auth.profile()?.uid;
    if (!uid || this.busy()) return;
    // Unenrolling is destructive: confirm first.
    if (this.isEnrolled(s.id)) {
      this.confirmTarget.set(s);
      return;
    }
    this.busy.set(s.id);
    this.error.set('');
    try {
      const profile = this.auth.studentProfile();
      if (!profile) throw new Error('Student profile not loaded.');
      await this.data.enrollSubject(profile, s, this.semester());
      this.enrollments.update(list => [
        ...list.filter(e => e.subjectId !== s.id),
        {
          id: `${uid}_${s.id}`,
          studentId: uid,
          subjectId: s.id,
          course: s.course,
          yearLevel: s.yearLevel,
          semester: this.semester(),
          status: 'approved',
          approvedAt: Date.now(),
          createdAt: Date.now(),
        },
      ]);
      this.notice.success(`Enrolled in ${s.code}.`);
    } catch (e: any) {
      this.error.set(this.friendlyError(e, 'Could not save your enrollment.'));
    } finally {
      this.busy.set('');
    }
  }

  cancelUnenroll() {
    if (!this.busy()) this.confirmTarget.set(null);
  }

  async confirmUnenroll() {
    const s = this.confirmTarget();
    const uid = this.auth.profile()?.uid;
    if (!s || !uid || this.busy()) return;
    this.busy.set(s.id);
    this.error.set('');
    try {
      await this.data.unenrollSubject(uid, s.id);
      this.enrollments.update(list => list.filter(e => e.subjectId !== s.id));
      this.notice.success(`Unenrolled from ${s.code}.`);
      this.confirmTarget.set(null);
    } catch (e: any) {
      this.error.set(this.friendlyError(e, 'Could not save your enrollment.'));
    } finally {
      this.busy.set('');
    }
  }

  @HostListener('document:click')
  onDocumentClick() { this.semMenuOpen.set(false); }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.semMenuOpen()) this.semMenuOpen.set(false);
    else if (this.error()) this.dismissError();
    else if (this.confirmTarget()) this.cancelUnenroll();
  }
}
