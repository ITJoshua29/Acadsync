import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { Subject, Task } from '../../../core/models';

interface SubjectGroup {
  id: string; code: string; name: string;
  total: number; open: number; done: number; overdue: number; pct: number;
}
interface TaskGroup { label: string; items: Task[]; }

@Component({
  selector: 'app-student-deadlines',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
  <div class="board">
    <div class="board-bar">
      <p class="bb-meta">
        <strong>{{groups().length}}</strong><span>subjects</span>
        <span class="bb-dot" aria-hidden="true"></span>
        <strong>{{tasks().length}}</strong><span>tasks</span>
      </p>
      <div class="bb-stats" aria-label="Task summary">
        <span class="stat open"><b>{{openTotal()}}</b><span>open</span></span>
        <span class="stat late" [class.muted]="!overdueTotal()"><b>{{overdueTotal()}}</b><span>overdue</span></span>
        <span class="stat done"><b>{{doneTotal()}}</b><span>done</span></span>
      </div>
    </div>

    <div class="board-body">
      <aside class="rail" aria-label="Subjects">
        <div class="rail-head">Subjects</div>
        <div class="rail-list" *ngIf="groups().length; else noSubjects">
          <button
            type="button"
            class="subject"
            *ngFor="let g of groups()"
            [class.on]="g.id === selectedId()"
            (click)="selectedId.set(g.id)">
            <span class="subj-text">
              <strong>{{g.code}}</strong>
              <span>{{g.name}}</span>
            </span>
            <span class="badge hot" *ngIf="g.overdue" [title]="g.overdue + ' overdue'">{{g.overdue}}</span>
            <span class="badge" *ngIf="!g.overdue && g.open" [title]="g.open + ' open'">{{g.open}}</span>
            <span class="badge quiet" *ngIf="!g.overdue && !g.open" [title]="g.total ? 'All done' : 'No tasks'">{{g.total ? '✓' : '–'}}</span>
          </button>
        </div>
        <ng-template #noSubjects>
          <div class="rail-empty">No subjects in your curriculum yet.</div>
        </ng-template>
      </aside>

      <section class="detail">
        <ng-container *ngIf="activeGroup() as g; else noSelection">
          <div class="detail-head">
            <div class="detail-title">
              <p class="eyebrow">{{g.code}}</p>
              <h2>{{g.name}}</h2>
              <p class="muted">{{g.open}} open · {{g.done}} completed</p>
            </div>
            <div class="progress" *ngIf="g.total">
              <span>{{g.pct}}%</span>
              <div class="track"><i [style.width.%]="g.pct" [style.background]="progressColor(g.pct)"></i></div>
            </div>
          </div>

          <div class="detail-scroll">
            <ng-container *ngIf="activeTasks().length; else noTasks">
              <div class="task-group" *ngFor="let group of activeTasks()">
                <p class="group-title">{{group.label}}<span>{{group.items.length}}</span></p>
                <div class="task" *ngFor="let t of group.items">
                  <label class="check">
                    <input type="checkbox" [checked]="t.completed" (change)="toggle(t)" [attr.aria-label]="'Mark ' + t.title + (t.completed ? ' as not done' : ' as done')" />
                    <span class="box"></span>
                  </label>
                  <div class="task-main">
                    <strong [class.done]="t.completed">{{t.title}}</strong>
                    <small *ngIf="t.description">{{t.description}}</small>
                    <span>Due {{dueLabel(t.dueDate)}}</span>
                  </div>
                  <span class="chip" [class.late]="isOverdue(t)" [class.soon]="isSoon(t)" [class.done]="t.completed">{{statusText(t)}}</span>
                </div>
              </div>
            </ng-container>
            <ng-template #noTasks>
              <div class="empty">No tasks for this subject yet. Add one from the dashboard and it will show up here.</div>
            </ng-template>
          </div>

          <div class="detail-foot">
            <a class="foot-link" routerLink="/student/dashboard">Add or manage tasks on the dashboard</a>
          </div>
        </ng-container>

        <ng-template #noSelection>
          <div class="detail-empty">
            <div class="empty">No subjects are mapped to {{course()}} {{year()}} yet. Ask an admin to add them in Subjects &amp; Curriculum.</div>
          </div>
        </ng-template>
      </section>
    </div>
  </div>
  `,
  styles: [`
    :host { display:flex; flex-direction:column; height:100%; min-height:0; }

    .board { flex:1 1 auto; min-height:0; display:flex; flex-direction:column; background:#fff; border:1px solid #e3ebf6; border-radius:16px; overflow:hidden; box-shadow:0 1px 2px rgba(15,23,42,.03); }

    .board-bar { flex:0 0 auto; display:flex; align-items:center; justify-content:space-between; gap:.6rem 1rem; flex-wrap:wrap; padding:.48rem 1rem .48rem 1.3rem; border-bottom:1px solid #eef2f8; background:linear-gradient(180deg,#f9fbff 0%,#fdfeff 100%); }
    .bb-meta { display:flex; align-items:center; margin:0; font-size:.74rem; color:#7d8da3; }
    .bb-meta strong { margin-right:.24rem; color:#10233d; font-weight:800; font-variant-numeric:tabular-nums; }
    .bb-dot { width:3px; height:3px; margin:0 .45rem; border-radius:50%; background:#c9d6e6; }
    .bb-stats { display:flex; align-items:center; gap:.32rem; flex-wrap:wrap; }
    .stat { display:inline-flex; align-items:baseline; gap:.28rem; padding:.14rem .48rem; border-radius:999px; font-size:.66rem; font-weight:600; background:#f1f5fa; color:#5b708c; white-space:nowrap; }
    .stat b { font-size:.8rem; font-weight:800; font-variant-numeric:tabular-nums; }
    .stat.open { background:#eef5ff; color:#2457a4; }
    .stat.late { background:#fdeeec; color:#b3261e; }
    .stat.late.muted { background:#f1f5fa; color:#8a98ac; }
    .stat.done { background:#eefaf3; color:#0f7a4f; }

    .board-body { flex:1 1 auto; min-height:0; display:grid; grid-template-columns:280px 1fr; }

    .rail { display:flex; flex-direction:column; min-height:0; min-width:0; background:#fbfcfe; border-right:1px solid #edf2f8; }
    .rail-head { flex:0 0 auto; padding:.68rem 1rem .5rem; border-bottom:1px solid #f1f5fa; font-size:.62rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:#93a1b5; }
    .rail-list { flex:1 1 auto; min-height:0; overflow-y:auto; overscroll-behavior:contain; }
    .subject { position:relative; display:flex; align-items:center; gap:.7rem; width:100%; padding:.62rem 1rem; border:0; border-bottom:1px solid #f0f4fa; background:none; text-align:left; cursor:pointer; transition:background .15s ease; }
    .subject:last-child { border-bottom:0; }
    .subject:hover { background:#f5f9ff; }
    .subject::before { content:""; position:absolute; left:0; top:.5rem; bottom:.5rem; width:2px; border-radius:0 2px 2px 0; background:transparent; }
    .subject.on { background:#f3f8ff; }
    .subject.on::before { background:#2563eb; }
    .subj-text { display:flex; flex-direction:column; min-width:0; flex:1; }
    .subj-text strong { font-size:.66rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#3563a8; }
    .subj-text span { font-size:.8rem; color:#334c6b; margin-top:.08rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .subject.on .subj-text span { color:#10233d; font-weight:600; }
    .badge { flex:0 0 auto; min-width:20px; height:20px; padding:0 .3rem; border-radius:6px; display:grid; place-items:center; font-size:.66rem; font-weight:700; background:#eef3fb; color:#5b708c; }
    .badge.hot { background:#fdeeec; color:#b3261e; }
    .badge.quiet { background:transparent; color:#b3c0d1; }
    .rail-empty { padding:1.5rem 1rem; font-size:.8rem; line-height:1.5; color:#8a98ac; }

    .detail { display:flex; flex-direction:column; min-height:0; min-width:0; }
    .detail-head { flex:0 0 auto; display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; padding:.9rem 1.35rem .8rem; border-bottom:1px solid #eef2f8; }
    .detail-title { min-width:0; }
    .eyebrow { margin:0 0 .2rem; font-size:.64rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:#3563a8; }
    .detail-head h2 { margin:0; font-size:1.12rem; letter-spacing:-.02em; color:#10233d; }
    .detail-head .muted { margin:.22rem 0 0; font-size:.78rem; color:#7d8da3; }
    .progress { width:120px; flex:0 0 auto; text-align:right; }
    .progress span { font-size:.7rem; font-weight:700; color:#5b708c; font-variant-numeric:tabular-nums; }
    .track { margin-top:.35rem; height:5px; border-radius:99px; background:#e9eff8; overflow:hidden; }
    .track i { display:block; height:100%; border-radius:99px; transition:width .3s ease, background .3s ease; }

    .detail-scroll { flex:1 1 auto; min-height:0; overflow-y:auto; overscroll-behavior:contain; padding:.2rem 1.35rem .7rem; }
    .task-group { margin-top:.85rem; }
    .group-title { display:flex; align-items:center; gap:.45rem; margin:0 0 .25rem; font-size:.62rem; font-weight:700; letter-spacing:.09em; text-transform:uppercase; color:#93a1b5; }
    .group-title span { font-size:.6rem; font-weight:700; letter-spacing:0; color:#a9b5c6; background:#f1f5fa; border-radius:5px; padding:.02rem .3rem; }
    .task { display:flex; align-items:flex-start; gap:.7rem; padding:.6rem 0; border-bottom:1px solid #f2f6fb; }
    .task:last-child { border-bottom:0; }
    .check { display:inline-flex; flex:0 0 auto; cursor:pointer; }
    .check input { position:absolute; opacity:0; width:0; height:0; }
    .check .box { width:17px; height:17px; margin-top:.12rem; border:1.5px solid #c3d2e6; border-radius:5px; background:#fff; display:grid; place-items:center; transition:background .15s ease, border-color .15s ease; }
    .check:hover .box { border-color:#93b8e8; }
    .check input:focus-visible + .box { outline:2px solid #93c5fd; outline-offset:2px; }
    .check input:checked + .box { background:#2563eb; border-color:#2563eb; }
    .check input:checked + .box::after { content:""; width:8px; height:4px; border-left:1.8px solid #fff; border-bottom:1.8px solid #fff; transform:rotate(-45deg) translate(1px,-1px); }
    .task-main { flex:1; min-width:0; display:flex; flex-direction:column; gap:.1rem; }
    .task-main strong { font-size:.86rem; font-weight:600; color:#182f4c; }
    .task-main strong.done { text-decoration:line-through; color:#93a1b5; font-weight:500; }
    .task-main small { font-size:.75rem; color:#7d8da3; line-height:1.45; }
    .task-main span { font-size:.71rem; color:#93a1b5; }
    .chip { flex:0 0 auto; margin-top:.08rem; padding:.16rem .42rem; border-radius:5px; font-size:.64rem; font-weight:700; letter-spacing:.02em; background:#f1f5fa; color:#5b708c; white-space:nowrap; }
    .chip.soon { background:#fdf6e6; color:#96650d; }
    .chip.late { background:#fdeeec; color:#b3261e; }
    .chip.done { background:transparent; color:#9aa9bd; font-weight:600; }

    .detail-foot { flex:0 0 auto; padding:.55rem 1.35rem; border-top:1px solid #eef2f8; background:#fcfdff; }
    .foot-link { font-size:.76rem; font-weight:600; color:#3563a8; text-decoration:none; }
    .foot-link:hover { color:#1d4ed8; text-decoration:underline; }

    .empty { margin:.9rem 0 0; padding:1.4rem 1.2rem; text-align:center; font-size:.82rem; line-height:1.55; color:#8a98ac; border:1px dashed #d3e0f2; border-radius:12px; background:#fbfdff; }
    .detail-empty { flex:1 1 auto; display:grid; place-items:center; padding:1.5rem; }
    .detail-empty .empty { margin:0; max-width:440px; }

    @media (max-width:1100px){ .board-body{grid-template-columns:240px 1fr;} }
    @media (max-width:900px){
      :host { height:auto; }
      .board { flex:none; }
      .board-body { display:block; }
      .rail { border-right:0; border-bottom:1px solid #edf2f8; }
      .rail-list { max-height:260px; }
      .detail { display:block; }
      .detail-scroll { overflow:visible; }
      .detail-empty { min-height:220px; }
    }
    @media (max-width:700px){
      .board-bar { padding:.5rem .8rem; }
      .bb-stats { width:100%; justify-content:flex-start; }
      .detail-head { flex-direction:column; }
      .progress { width:100%; text-align:left; }
    }
  `]
})
export class StudentDeadlinesComponent implements OnInit {
  subjects = signal<Subject[]>([]);
  allSubjects = signal<Subject[]>([]);
  tasks = signal<Task[]>([]);
  selectedId = signal('');
  course = computed(() => this.auth.studentProfile()?.course || '');
  year = computed(() => this.auth.studentProfile()?.yearLevel || '');

  groups = computed<SubjectGroup[]>(() => {
    const tasks = this.tasks();
    const matched = this.subjects();
    const matchedIds = new Set(matched.map(s => s.id));
    const extraIds = [...new Set(tasks.map(t => t.subjectId))].filter(id => !matchedIds.has(id));
    const extras: Subject[] = extraIds.map(id =>
      this.allSubjects().find(s => s.id === id) || ({ id, code: 'Other', name: 'Other subject' } as Subject));
    return [...matched, ...extras].map(s => {
      const ts = tasks.filter(t => t.subjectId === s.id);
      const done = ts.filter(t => t.completed).length;
      const overdue = ts.filter(t => this.isOverdue(t)).length;
      const total = ts.length;
      return {
        id: s.id, code: s.code, name: s.name,
        total, open: total - done, done, overdue,
        pct: total ? Math.round((done / total) * 100) : 0,
      };
    }).sort((a, b) => b.overdue - a.overdue || b.open - a.open || a.code.localeCompare(b.code));
  });

  activeGroup = computed(() => this.groups().find(g => g.id === this.selectedId()) || null);
  openTotal = computed(() => this.groups().reduce((n, g) => n + g.open, 0));
  overdueTotal = computed(() => this.groups().reduce((n, g) => n + g.overdue, 0));
  doneTotal = computed(() => this.tasks().filter(t => t.completed).length);

  activeTasks = computed<TaskGroup[]>(() => {
    const ts = this.tasks().filter(t => t.subjectId === this.selectedId());
    const byDate = (a: Task, b: Task) => a.dueDate.localeCompare(b.dueDate);
    const overdue = ts.filter(t => this.isOverdue(t)).sort(byDate);
    const soon = ts.filter(t => this.isSoon(t)).sort(byDate);
    const later = ts.filter(t => !t.completed && !this.isOverdue(t) && !this.isSoon(t)).sort(byDate);
    const done = ts.filter(t => t.completed).sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
    return [
      { label: 'Overdue', items: overdue },
      { label: 'Next 48 hours', items: soon },
      { label: 'Later', items: later },
      { label: 'Completed', items: done },
    ].filter(g => g.items.length);
  });

  constructor(public auth: AuthService, private data: DataService) {}
  async ngOnInit() { await this.load(); }
  async load() {
    const profile = this.auth.studentProfile();
    const uid = this.auth.profile()?.uid;
    if (!profile || !uid) return;
    const [matched, all, tasks] = await Promise.all([
      this.data.getSubjectsFor(profile.course, profile.yearLevel, profile.semester || '1st Semester'),
      this.data.getSubjects(),
      this.data.getTasks(uid),
    ]);
    this.subjects.set(matched); this.allSubjects.set(all); this.tasks.set(tasks);
    if (!this.groups().some(g => g.id === this.selectedId())) {
      this.selectedId.set(this.groups()[0]?.id || '');
    }
  }
  isOverdue(t: Task) { return !t.completed && new Date(t.dueDate + 'T23:59:59') < new Date(); }
  isSoon(t: Task) {
    if (t.completed) return false;
    const due = new Date(t.dueDate + 'T23:59:59');
    const now = new Date();
    return due >= now && due <= new Date(now.getTime() + 48 * 60 * 60 * 1000);
  }
  private daysUntil(iso: string) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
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
  statusText(t: Task) {
    if (t.completed) return 'Done';
    const days = this.daysUntil(t.dueDate);
    if (days < 0) return days === -1 ? '1 day late' : `${-days} days late`;
    if (days === 0) return 'Due today';
    if (days === 1) return 'Due tomorrow';
    return `${days} days left`;
  }
  progressColor(pct: number): string {
    if (pct >= 100) return '#2563eb';
    if (pct >= 75) return '#3b82f6';
    if (pct >= 50) return '#eab308';
    if (pct >= 25) return '#ea580c';
    return '#dc2626';
  }
  async toggle(t: Task) {
    await this.data.updateTask(t.id, { completed: !t.completed, completedAt: !t.completed ? Date.now() : undefined } as any);
    await this.load();
  }
}
