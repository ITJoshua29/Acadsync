import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { Note, SEMESTERS, Semester, Subject, Task, YEAR_LEVELS } from '../../../core/models';

interface CalendarDay {
  date: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  color: string;
}

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
  <section class="summary" aria-label="Workspace overview">
    <div class="metric">
      <div class="metric-top">
        <span class="metric-label">Matched subjects</span>
        <span class="metric-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
        </span>
      </div>
      <strong class="metric-value">{{subjects().length}}</strong>
      <span class="metric-hint">in your curriculum</span>
    </div>
    <div class="metric">
      <div class="metric-top">
        <span class="metric-label">Open tasks</span>
        <span class="metric-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
        </span>
      </div>
      <strong class="metric-value">{{openTasks()}}</strong>
      <span class="metric-hint">waiting on you</span>
    </div>
    <div class="metric" [class.alert]="overdueCount() > 0">
      <div class="metric-top">
        <span class="metric-label">Overdue</span>
        <span class="metric-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
        </span>
      </div>
      <strong class="metric-value">{{overdueCount()}}</strong>
      <span class="metric-hint">{{overdueCount() > 0 ? 'past the deadline' : 'nothing late'}}</span>
    </div>
    <div class="metric">
      <div class="metric-top">
        <span class="metric-label">Notes</span>
        <span class="metric-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>
        </span>
      </div>
      <strong class="metric-value">{{termNotes().length}}</strong>
      <span class="metric-hint">saved by subject</span>
    </div>
  </section>

  <div class="grid-main">
    <section class="card panel">
      <div class="panel-head row">
        <div><h3>Course-Matched Enrollment</h3><p class="muted">{{auth.studentProfile()?.course}} • {{auth.studentProfile()?.yearLevel}} • {{auth.studentProfile()?.semester || '1st Semester'}}</p></div>
        <a class="count-pill link" routerLink="/student/tasks">Open My Tasks</a>
      </div>
      <div class="term-controls">
        <label class="term-select">
          <span>Year level</span>
          <select [value]="currentYear()" (change)="onYearChange($event)" [disabled]="switching()">
            <option *ngFor="let y of years" [value]="y">{{y}}</option>
          </select>
        </label>
        <div class="sem-tabs" role="group" aria-label="Semester">
          <button type="button" class="sem-tab" *ngFor="let s of semesters" [class.on]="currentSemester()===s" [disabled]="switching()" (click)="changeSemester(s)">{{s}}</button>
        </div>
      </div>
      <p class="form-error" *ngIf="termError()">{{termError()}}</p>
      <div class="subjects" *ngIf="subjects().length; else noSub">
        <button class="subject-chip" *ngFor="let s of subjects()" (click)="openSubjectTasks(s.id)" [title]="'Open tasks for ' + s.code + ' — ' + s.name">
          <span class="chip-code">{{s.code}}</span>
          <span class="chip-name">{{s.name}}</span>
        </button>
      </div>
      <ng-template #noSub><div class="empty">No subjects are mapped to your course and year level yet. Ask an admin to add them in Subjects & Curriculum.</div></ng-template>
    </section>

    <section class="card panel">
      <div class="panel-head"><div><h3>Progress Analytics</h3></div></div>
      <div class="analytics" *ngIf="subjects().length; else noAnalytics">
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
      <ng-template #noAnalytics><div class="empty">Progress analytics appear when subjects and tasks are available.</div></ng-template>
    </section>
  </div>

  <div class="grid-calendar">
    <section class="card panel calendar-panel">
      <div class="panel-head row cal-head">
        <div><h3>Calendar</h3></div>
        <div class="cal-nav">
          <button class="cal-nav-btn" type="button" (click)="prevMonth()" aria-label="Previous month">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>
          </button>
          <button class="cal-month" type="button" (click)="goToday()" title="Back to today">{{monthLabel()}}</button>
          <button class="cal-nav-btn" type="button" (click)="nextMonth()" aria-label="Next month">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
          </button>
        </div>
      </div>

      <div class="cal-weekdays" aria-hidden="true">
        <span *ngFor="let w of weekdays">{{w}}</span>
      </div>
      <div class="cal-grid" aria-label="Calendar">
        <button
          *ngFor="let d of calendarDays()"
          type="button"
          class="cal-day"
          [class.out]="!d.inMonth"
          [class.today]="d.isToday"
          [class.marked]="!!d.color"
          [style.background]="d.color || null"
          [style.color]="d.color ? '#ffffff' : null"
          (click)="toggleDay(d)"
          [attr.aria-label]="d.date + (d.color ? ' highlighted' : '')">
          {{d.day}}
        </button>
      </div>

      <div class="cal-foot">
        <div class="palette" role="group" aria-label="Highlight color">
          <span class="palette-label">Highlight</span>
          <button
            *ngFor="let c of colors"
            type="button"
            class="swatch"
            [class.on]="selectedColor() === c"
            [style.background]="c"
            (click)="selectedColor.set(c)"
            [attr.aria-label]="'Select highlight color ' + c"
            [title]="'Use ' + c"></button>
        </div>
        <p class="form-error" *ngIf="calendarError()">{{calendarError()}}</p>
      </div>
    </section>

    <section class="card panel notes-panel">
      <div class="panel-head row">
        <div><h3>Recent notes</h3></div>
        <a class="count-pill link" routerLink="/student/notes">View all</a>
      </div>
      <div class="note-list" *ngIf="recentNotes().length; else noNotes">
        <a class="note-row" *ngFor="let n of recentNotes()" [routerLink]="['/student/notes', n.id]">
          <span class="note-subject">{{subjectName(n.subjectId)}}</span>
          <strong class="note-title">{{n.title}}</strong>
          <svg class="note-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </a>
      </div>
      <ng-template #noNotes><div class="empty">No notes yet. <a routerLink="/student/notes">Create your first note</a>.</div></ng-template>
    </section>
  </div>
  `,
  styles: [`
    .summary { display:grid; grid-template-columns:repeat(4,1fr); margin-bottom:1rem; background:linear-gradient(180deg,#ffffff,#f9fbff); border:1px solid #e3ebf6; border-radius:16px; overflow:hidden; box-shadow:0 1px 2px rgba(15,23,42,.03); }
    .metric { position:relative; display:flex; flex-direction:column; padding:.9rem 1.25rem 1rem 1.55rem; border-left:1px solid #eef3f9; transition:background .15s ease; }
    .metric:first-child { border-left:0; }
    .metric::before { content:""; position:absolute; left:.65rem; top:1.05rem; bottom:1.05rem; width:3px; border-radius:99px; background:linear-gradient(180deg,#2563eb,#60a5fa); }
    .metric.alert::before { background:linear-gradient(180deg,#dc2626,#f87171); }
    .metric:hover { background:rgba(37,99,235,.025); }
    .metric-top { display:flex; align-items:center; justify-content:space-between; gap:.75rem; }
    .metric-icon { width:28px; height:28px; flex:0 0 28px; border-radius:8px; display:grid; place-items:center; background:#edf3fe; color:#3563a8; }
    .metric:nth-child(2) .metric-icon { background:#ecfaf5; color:#0f766e; }
    .metric:nth-child(3) .metric-icon { background:#fff7ea; color:#b45309; }
    .metric:nth-child(4) .metric-icon { background:#f3f2fe; color:#5b21b6; }
    .metric-icon svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
    .metric-label { font-size:.73rem; font-weight:600; color:#64748b; line-height:1.3; }
    .metric-value { margin-top:.45rem; font-size:1.7rem; font-weight:700; line-height:1.15; color:#0f2748; letter-spacing:-.02em; font-variant-numeric:tabular-nums; }
    .metric-hint { margin-top:.15rem; font-size:.72rem; color:#7d8da3; }
    .metric.alert .metric-icon { background:#fef2f2; color:#c0392b; }
    .metric.alert .metric-value { color:#b91c1c; }
    .metric.alert .metric-hint { color:#b07a76; }
    .grid-main { display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem; }
    .panel { padding:1.25rem; } .panel-head{margin-bottom:1rem;} .panel-head h3{margin:0;font-size:1.15rem;} .panel-head p{margin:.3rem 0 0;font-size:.9rem;}
    .panel-head.row { display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; }
    .count-pill { flex:0 0 auto; padding:.22rem .5rem; border-radius:6px; background:#f1f6fd; color:#5b708c; font-size:.7rem; font-weight:600; white-space:nowrap; }
    .count-pill.link { text-decoration:none; color:#2563eb; }
    .count-pill.link:hover { background:#e8f1ff; }
    .term-controls { display:flex; align-items:center; gap:.75rem; flex-wrap:wrap; margin-bottom:.9rem; padding:.7rem .85rem; border:1px solid #e3ebf6; border-radius:10px; background:#f8fbff; }
    .term-select { display:flex; flex-direction:column; gap:.2rem; }
    .term-select span { font-size:.62rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#8a98ac; }
    .term-select select { border:1px solid #dbe6f5; border-radius:8px; padding:.35rem .6rem; font:inherit; font-size:.82rem; font-weight:600; color:#18325c; background:#fff; cursor:pointer; }
    .sem-tabs { display:flex; gap:.35rem; flex:1; flex-wrap:wrap; }
    .sem-tab { padding:.4rem .85rem; border:1px solid #d7e2f0; border-radius:8px; background:#fff; font:inherit; font-size:.78rem; font-weight:600; color:#4b6c96; cursor:pointer; transition:background .15s ease, border-color .15s ease, color .15s ease; }
    .sem-tab:hover:not(:disabled) { background:#f3f8ff; border-color:#93c5fd; }
    .sem-tab.on { background:#0ea5e9; border-color:#0ea5e9; color:#fff; }
    .sem-tab:disabled { opacity:.6; cursor:wait; }
    .subjects { display:grid; grid-template-columns:repeat(auto-fill, minmax(165px, 1fr)); gap:.6rem; }
    .subject-chip { position:relative; display:flex; flex-direction:column; align-items:flex-start; gap:.15rem; min-height:58px; padding:.62rem .8rem .62rem .95rem; border:1px solid #7dd3fc; border-radius:10px; background:#bae6fd; text-align:left; transition:border-color .15s ease, background .15s ease, box-shadow .15s ease; }
    .subject-chip:hover { border-color:#38bdf8; background:#7dd3fc; box-shadow:0 6px 14px rgba(56,189,248,.18); }
    .chip-code { font-size:.66rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#075985; }
    .chip-name { font-size:.82rem; line-height:1.35; color:#0c4a6e; }
    .analytics { display:grid; grid-template-columns:140px 1fr; gap:1rem; align-items:center; }
    .donut { width:140px; height:140px; } .donut-bg{fill:none;stroke:#e8eef6;stroke-width:12;} .donut-fg{fill:none;stroke:var(--primary);stroke-width:12;stroke-linecap:round;stroke-dasharray:289;transform:rotate(-90deg);transform-origin:60px 60px;transition:stroke-dashoffset .4s;}
    .donut-text{font-size:20px;font-weight:800;fill:var(--text);} .donut-sub{font-size:10px;fill:var(--muted);}
    .bar{margin-bottom:.65rem;} .bar-top{display:flex;justify-content:space-between;font-size:.78rem;color:var(--muted);margin-bottom:.25rem;} .track{height:8px;background:#e8eef6;border-radius:999px;overflow:hidden;} .fill{height:100%;transition:width .4s ease, background .3s ease;}
    .grid-calendar { display:grid; grid-template-columns:1.25fr .75fr; gap:1rem; margin-bottom:1rem; }
    .calendar-panel { display:flex; flex-direction:column; }
    .cal-head { align-items:center; }
    .cal-nav { display:flex; align-items:center; gap:.35rem; flex:0 0 auto; }
    .cal-nav-btn { width:30px; height:30px; display:grid; place-items:center; border:1px solid #dbe6f5; border-radius:8px; background:#fff; color:#3b5b85; cursor:pointer; transition:background .15s ease, border-color .15s ease, color .15s ease; }
    .cal-nav-btn:hover { background:#f2f8ff; border-color:#bfd7f5; color:#1d4ed8; }
    .cal-nav-btn svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    .cal-month { min-width:128px; padding:.3rem .4rem; border:0; border-radius:7px; background:none; font:inherit; font-size:.85rem; font-weight:700; color:#16345f; cursor:pointer; }
    .cal-month:hover { background:#f2f8ff; }
    .cal-weekdays { display:grid; grid-template-columns:repeat(7,1fr); gap:4px; margin-bottom:.3rem; width:100%; max-width:560px; margin-left:auto; margin-right:auto; }
    .cal-weekdays span { padding:.25rem 0; text-align:center; font-size:.62rem; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:#94a3b8; }
    .cal-grid { display:grid; grid-template-columns:repeat(7,1fr); gap:4px; width:100%; max-width:560px; margin-left:auto; margin-right:auto; }
    .cal-day { height:38px; display:grid; place-items:center; border:1px solid transparent; border-radius:8px; background:#f7faff; color:#334155; font:inherit; font-size:.82rem; font-weight:600; cursor:pointer; transition:background .15s ease, border-color .15s ease, color .15s ease, filter .15s ease; }
    .cal-day:hover { background:#eef6ff; border-color:#cfe3fa; }
    .cal-day.out { background:transparent; color:#c3cfdf; font-weight:500; }
    .cal-day.out:hover { background:#f7faff; color:#8fa1b8; }
    .cal-day.today { border-color:#2563eb; color:#1d4ed8; }
    .cal-day.marked { border-color:transparent; color:#fff; box-shadow:0 2px 6px rgba(15,23,42,.16); }
    .cal-day.marked:hover { filter:brightness(1.06); }
    .cal-day.marked.today { box-shadow:inset 0 0 0 2px #fff, 0 2px 6px rgba(15,23,42,.16); }
    .cal-foot { width:100%; max-width:560px; margin:1rem auto 0; padding-top:.9rem; border-top:1px solid #eef2f8; display:flex; flex-direction:column; gap:.55rem; }
    .palette { display:flex; align-items:center; gap:.5rem; flex-wrap:wrap; }
    .palette-label { font-size:.64rem; font-weight:700; letter-spacing:.07em; text-transform:uppercase; color:#8a98ac; }
    .swatch { width:24px; height:24px; padding:0; border-radius:50%; border:2px solid #fff; box-shadow:0 0 0 1px #d7e2f0; cursor:pointer; transition:transform .12s ease, box-shadow .12s ease; }
    .swatch:hover { transform:scale(1.1); }
    .swatch.on { box-shadow:0 0 0 2px #16345f; transform:scale(1.06); }
    .form-error { margin:0; padding:.5rem .65rem; border:1px solid #f6d5d0; background:#fdf3f2; border-radius:8px; color:#b3261e; font-size:.78rem; }
    .notes-panel { display:flex; flex-direction:column; }
    .note-list { display:grid; grid-template-columns:1fr; gap:.6rem; }
    .note-row { display:flex; align-items:center; gap:.65rem; padding:.7rem .85rem; border:1px solid var(--line); border-radius:10px; background:#fbfdff; text-decoration:none; transition:border-color .15s ease, background .15s ease; }
    .note-row:hover { border-color:#cfe0f7; background:#f8fbff; }
    .note-subject { flex:0 0 auto; font-size:.64rem; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:#3563a8; background:#eef4fe; padding:.16rem .42rem; border-radius:5px; }
    .note-title { flex:1; min-width:0; font-size:.88rem; color:#152b47; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .note-chev { flex:0 0 auto; width:14px; height:14px; fill:none; stroke:#93a4ba; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    @media (max-width:1100px){ .grid-main{grid-template-columns:1fr 1fr;} .grid-calendar{grid-template-columns:1fr;} }
    @media (max-width:820px){ .summary{grid-template-columns:1fr 1fr;} .metric:nth-child(3){border-left:0;} .metric:nth-child(n+3){border-top:1px solid #eef3f9;} }
    @media (max-width:700px){ .grid-main,.analytics{grid-template-columns:1fr;} .cal-head{flex-direction:column;align-items:flex-start;} }
    @media (max-width:560px){ .note-row{padding:.65rem .75rem;} .cal-day{height:34px;font-size:.78rem;} }
    @media (max-width:480px){ .summary{grid-template-columns:1fr;} .metric{border-left:0;} .metric+.metric{border-top:1px solid #eef3f9;} }
  `]
})
export class StudentDashboardComponent implements OnInit {
  subjects = signal<Subject[]>([]);
  tasks = signal<Task[]>([]);
  notes = signal<Note[]>([]);
  readonly years = YEAR_LEVELS;
  readonly semesters = SEMESTERS;
  switching = signal(false);
  termError = signal('');
  readonly weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  readonly colors = ['#0369a1', '#047857', '#b45309', '#be123c', '#6d28d9', '#475569'];
  monthCursor = signal(this.startOfMonth(new Date()));
  selectedColor = signal(this.colors[0]);
  highlights = signal<Record<string, string>>({});
  calendarError = signal('');
  currentYear = computed(() => this.auth.studentProfile()?.yearLevel || YEAR_LEVELS[0]);
  currentSemester = computed<Semester>(() => this.auth.studentProfile()?.semester || '1st Semester');
  termSubjectIds = computed(() => new Set(this.subjects().map(s => s.id)));
  termTasks = computed(() => this.tasks().filter(t => this.termSubjectIds().has(t.subjectId)));
  termNotes = computed(() => this.notes().filter(n => this.termSubjectIds().has(n.subjectId)));
  monthLabel = computed(() => this.monthCursor().toLocaleDateString(undefined, { month: 'long', year: 'numeric' }));
  calendarDays = computed<CalendarDay[]>(() => {
    const first = this.monthCursor();
    const year = first.getFullYear();
    const month = first.getMonth();
    const gridStart = new Date(year, month, 1 - new Date(year, month, 1).getDay());
    const todayKey = this.dateKey(new Date());
    const marks = this.highlights();
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const key = this.dateKey(d);
      return {
        date: key,
        day: d.getDate(),
        inMonth: d.getMonth() === month && d.getFullYear() === year,
        isToday: key === todayKey,
        color: marks[key] || '',
      };
    });
  });
  openTasks = computed(() => this.termTasks().filter(t => !t.completed).length);
  overdueCount = computed(() => this.termTasks().filter(t => this.isOverdue(t)).length);
  recentNotes = computed(() =>
    [...this.termNotes()]
      .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt))
      .slice(0, 6)
  );
  subjectProgress = computed(() => this.subjects().map(s => {
    const ts = this.termTasks().filter(t => t.subjectId === s.id);
    const done = ts.filter(t => t.completed).length;
    const total = ts.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { id: s.id, code: s.code, done, total, pct };
  }));
  overallPct = computed(() => {
    const ts = this.termTasks(); if (!ts.length) return 0;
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

  constructor(public auth: AuthService, private data: DataService, private router: Router) {}
  async ngOnInit() { await this.load(); }
  async load() {
    const s = this.auth.studentProfile(); const uid = this.auth.profile()?.uid;
    if (!s || !uid) return;
    const [subjects, tasks, notes, highlights] = await Promise.all([
      this.data.getSubjectsFor(s.course, s.yearLevel, s.semester || '1st Semester'),
      this.data.getTasks(uid),
      this.data.getNotes(uid),
      this.data.getCalendarHighlights(uid).catch(() => []),
    ]);
    this.subjects.set(subjects); this.tasks.set(tasks); this.notes.set(notes);
    const map: Record<string, string> = {};
    for (const h of highlights) map[h.date] = h.color;
    this.highlights.set(map);
  }
  onYearChange(event: Event) {
    const value = (event.target as HTMLSelectElement)?.value;
    if (value) this.changeYear(value);
  }
  async changeYear(year: string) {
    if (year === this.currentYear() || this.switching()) return;
    await this.switchTerm({ yearLevel: year });
  }
  async changeSemester(semester: Semester) {
    if (semester === this.currentSemester() || this.switching()) return;
    await this.switchTerm({ semester });
  }
  private async switchTerm(patch: Partial<{ yearLevel: string; semester: Semester }>) {
    if (this.switching()) return;
    this.switching.set(true); this.termError.set('');
    try {
      await this.auth.updateOwnProfile(patch as any);
      await this.load();
    } catch (e: any) {
      this.termError.set(e?.message || 'Could not switch term.');
    } finally {
      this.switching.set(false);
    }
  }
  openSubjectTasks(id: string) {
    this.router.navigate(['/student/tasks'], { queryParams: { subject: id } });
  }
  subjectName(id: string) { return this.subjects().find(s => s.id === id)?.code || 'Subject'; }
  isOverdue(t: Task) { return !t.completed && new Date(t.dueDate + 'T23:59:59') < new Date(); }

  private startOfMonth(d: Date) { return new Date(d.getFullYear(), d.getMonth(), 1); }
  private dateKey(d: Date) {
    const month = `${d.getMonth() + 1}`.padStart(2, '0');
    const day = `${d.getDate()}`.padStart(2, '0');
    return `${d.getFullYear()}-${month}-${day}`;
  }
  prevMonth() {
    const m = this.monthCursor();
    this.monthCursor.set(new Date(m.getFullYear(), m.getMonth() - 1, 1));
  }
  nextMonth() {
    const m = this.monthCursor();
    this.monthCursor.set(new Date(m.getFullYear(), m.getMonth() + 1, 1));
  }
  goToday() { this.monthCursor.set(this.startOfMonth(new Date())); }
  async toggleDay(d: CalendarDay) {
    if (!d.inMonth) {
      this.monthCursor.set(new Date(d.date + 'T00:00:00'));
      return;
    }
    const uid = this.auth.profile()?.uid;
    if (!uid) return;
    const current = this.highlights()[d.date] || '';
    const next = current === this.selectedColor() ? '' : this.selectedColor();
    this.highlights.update(map => {
      const copy = { ...map };
      if (next) copy[d.date] = next; else delete copy[d.date];
      return copy;
    });
    this.calendarError.set('');
    try {
      if (next) await this.data.setCalendarHighlight(uid, d.date, next);
      else await this.data.clearCalendarHighlight(uid, d.date);
    } catch (e: any) {
      this.highlights.update(map => {
        const copy = { ...map };
        if (current) copy[d.date] = current; else delete copy[d.date];
        return copy;
      });
      this.calendarError.set(e?.message || 'Could not save this highlight.');
    }
  }
}
