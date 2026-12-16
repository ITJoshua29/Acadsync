import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { Note, Subject, Task, isApprovedEnrollment } from '../../../core/models';

interface CalendarDay {
  date: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  color: string;
  category: string;
}

interface CalendarCategory {
  color: string;
  label: string;
}

const CALENDAR_CATEGORIES: CalendarCategory[] = [
  { color: '#0369a1', label: 'Assignments' },
  { color: '#047857', label: 'Study Sessions' },
  { color: '#b45309', label: 'Quizzes & Exams' },
  { color: '#be123c', label: 'Important Deadlines' },
  { color: '#6d28d9', label: 'Projects & Presentations' },
  { color: '#475569', label: 'Academic Events' },
];

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
  <div class="dash">
    <section class="dash-hero">
      <div class="hero-copy">
        <p class="eyebrow">Student Dashboard</p>
        <h1>Welcome back{{firstName() ? ', ' + firstName() : ''}}</h1>
        <p class="hero-sub">Track your enrolled subjects, deadlines, and notes for the semester.</p>
        <a class="hero-btn" routerLink="/student/subjects">
          Manage subjects
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>
        </a>
      </div>
      <div class="hero-side">
        <span class="hero-stat"><strong>{{overallPct()}}%</strong><span>completed</span></span>
        <span class="hero-stat"><strong>{{pendingTasks()}}</strong><span>pending</span></span>
      </div>
    </section>

    <section class="stats" aria-label="Workspace overview">
      <article class="stat-card total">
        <span class="stat-ico" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
        </span>
        <div class="stat-body">
          <span class="stat-label">Subjects</span>
          <strong class="stat-value">{{subjects().length}}</strong>
          <span class="stat-hint">Enrolled this semester</span>
        </div>
      </article>
      <article class="stat-card done">
        <span class="stat-ico" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
        </span>
        <div class="stat-body">
          <span class="stat-label">Completed tasks</span>
          <strong class="stat-value">{{completedTasks()}}</strong>
          <span class="stat-hint">Tasks marked done</span>
        </div>
      </article>
      <article class="stat-card pending">
        <span class="stat-ico" aria-hidden="true">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
        </span>
        <div class="stat-body">
          <span class="stat-label">Pending tasks</span>
          <strong class="stat-value">{{pendingTasks()}}</strong>
          <span class="stat-hint">Still to accomplish</span>
        </div>
      </article>
      <article class="stat-card overdue" [class.has-overdue]="overdueCount() > 0">
        <span class="stat-ico" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5"/><path d="M12 17h.01"/></svg>
        </span>
        <div class="stat-body">
          <span class="stat-label">Overdue</span>
          <strong class="stat-value">{{overdueCount()}}</strong>
          <span class="stat-hint">Past due dates</span>
        </div>
      </article>
    </section>

    <div class="grid-main">
      <section class="card panel">
        <header class="panel-head">
          <span class="panel-icon blue" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 20V9"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg>
          </span>
          <div class="panel-copy">
            <h3>Progress Analytics</h3>
            <p>Based on the subjects you are enrolled in.</p>
          </div>
          <a class="count-pill link" routerLink="/student/subjects">Manage Subjects</a>
        </header>
        <div class="analytics" *ngIf="subjects().length; else noAnalytics">
          <aside class="overall-card">
            <p class="overall-eyebrow">This semester</p>
            <strong class="overall-pct">{{overallPct()}}<small>%</small></strong>
            <span class="overall-label">Overall completion</span>
            <div class="overall-track"><div class="overall-fill" [style.width.%]="overallPct()"></div></div>
            <div class="overall-stats">
              <div><strong>{{completedTasks()}}</strong><span>Done</span></div>
              <div><strong>{{pendingTasks()}}</strong><span>Pending</span></div>
              <div><strong>{{subjects().length}}</strong><span>Subjects</span></div>
            </div>
          </aside>
          <div class="subject-grid">
            <article class="sp-card" *ngFor="let p of subjectProgress()" [class.complete]="p.pct === 100" [class.idle]="!p.total">
              <div class="sp-top">
                <span class="sp-code">{{p.code}}</span>
                <span class="sp-pct" [style.color]="p.total ? progressColor(p.pct) : '#94a3b8'">{{p.pct}}%</span>
              </div>
              <div class="sp-track"><div class="sp-fill" [style.width.%]="p.pct" [style.background]="progressColor(p.pct)"></div></div>
              <div class="sp-foot">
                <span>{{p.total ? p.done + ' of ' + p.total + ' done' : 'No tasks yet'}}</span>
                <span class="sp-badge">{{p.total ? (p.pct === 100 ? 'Complete' : 'In progress') : 'Idle'}}</span>
              </div>
            </article>
          </div>
        </div>
        <ng-template #noAnalytics>
          <div class="empty">You have no enrolled subjects yet. Choose them on the <a routerLink="/student/subjects">Subjects page</a> to see your progress.</div>
        </ng-template>
      </section>
    </div>

    <div class="grid-calendar">
      <section class="card panel calendar-panel">
        <header class="panel-head cal-head">
          <span class="panel-icon blue" aria-hidden="true">
            <svg viewBox="0 0 24 24"><rect x="4" y="4.5" width="16" height="15" rx="2.4"/><path d="M8 4.5v-1"/><path d="M16 4.5v-1"/><path d="M4 9.5h16"/></svg>
          </span>
          <div class="panel-copy">
            <h3>Calendar</h3>
            <p>Color-code your academic dates by category.</p>
          </div>
          <div class="cal-nav">
            <button class="cal-nav-btn" type="button" (click)="prevMonth()" aria-label="Previous month">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>
            </button>
            <button class="cal-month" type="button" (click)="goToday()" title="Back to today">{{monthLabel()}}</button>
            <button class="cal-nav-btn" type="button" (click)="nextMonth()" aria-label="Next month">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
            </button>
          </div>
        </header>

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
            [attr.title]="d.category || null"
            [attr.aria-label]="d.date + (d.category ? ', ' + d.category : '')">
            {{d.day}}
          </button>
        </div>

        <div class="cal-foot">
          <div class="legend-head">
            <span class="legend-title">Highlight a date</span>
            <span class="legend-hint">Pick a category, then tap a date</span>
          </div>
          <div class="legend" role="group" aria-label="Highlight categories">
            <button
              *ngFor="let item of legend"
              type="button"
              class="legend-item"
              [class.on]="selectedColor() === item.color"
              (click)="selectedColor.set(item.color)"
              [attr.aria-pressed]="selectedColor() === item.color"
              [attr.aria-label]="'Highlight dates as ' + item.label"
              [title]="item.label">
              <span class="dot" [style.background]="item.color" aria-hidden="true"></span>
              <span class="label">{{item.label}}</span>
            </button>
          </div>
          <p class="form-error" *ngIf="calendarError()">{{calendarError()}}</p>
        </div>
      </section>

      <section class="card panel notes-panel">
        <header class="panel-head">
          <span class="panel-icon emerald" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6"/><path d="M9 17h4"/></svg>
          </span>
          <div class="panel-copy">
            <h3>Recent notes</h3>
            <p>Your latest reviewers and class notes.</p>
          </div>
          <a class="count-pill link" routerLink="/student/notes">View all</a>
        </header>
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
  </div>
  `,
  styles: [`
    :host { display:block; }
    .dash { display:flex; flex-direction:column; gap:1.1rem; }

    /* Hero */
    .dash-hero { position:relative; overflow:hidden; display:flex; justify-content:space-between; align-items:center; gap:1.5rem; padding:1.6rem 1.75rem; border-radius:18px; color:#fff; background:linear-gradient(135deg,#0f2a6b,#1d4ed8 55%,#2563eb); box-shadow:0 18px 42px rgba(15,42,107,.24); }
    .dash-hero::after { content:""; position:absolute; width:260px; height:260px; right:-70px; top:-120px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.18),transparent 70%); pointer-events:none; }
    .dash-hero::before { content:""; position:absolute; width:200px; height:200px; left:-70px; bottom:-130px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.1),transparent 70%); pointer-events:none; }
    .hero-copy { position:relative; z-index:1; min-width:0; }
    .eyebrow { margin:0 0 .3rem; font-size:.62rem; font-weight:800; letter-spacing:.14em; text-transform:uppercase; color:rgba(219,234,254,.85); }
    .hero-copy h1 { margin:0 0 .35rem; font-size:1.65rem; letter-spacing:-.03em; color:#fff; }
    .hero-sub { margin:0; max-width:46ch; font-size:.84rem; line-height:1.5; color:rgba(219,234,254,.82); }
    .hero-btn { display:inline-flex; align-items:center; gap:.45rem; margin-top:1rem; padding:.58rem .95rem; border-radius:10px; background:#fff; color:#1d4ed8; font-size:.8rem; font-weight:700; text-decoration:none; box-shadow:0 6px 16px rgba(5,20,60,.18); transition:transform .15s ease, box-shadow .15s ease; }
    .hero-btn:hover { transform:translateY(-1px); box-shadow:0 10px 22px rgba(5,20,60,.24); }
    .hero-btn svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    .hero-side { position:relative; z-index:1; display:flex; gap:.7rem; flex:0 0 auto; }
    .hero-stat { display:flex; flex-direction:column; gap:.05rem; padding:.7rem 1rem; border-radius:12px; background:rgba(255,255,255,.12); border:1px solid rgba(255,255,255,.22); min-width:92px; }
    .hero-stat strong { font-size:1.5rem; font-weight:900; letter-spacing:-.03em; line-height:1.1; }
    .hero-stat span { font-size:.62rem; font-weight:700; letter-spacing:.09em; text-transform:uppercase; color:rgba(219,234,254,.8); }

    /* Stats */
    .stats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:1rem; }
    .stat-card { position:relative; overflow:hidden; display:flex; align-items:center; gap:1rem; padding:1.15rem 1.25rem; border-radius:16px; border:1px solid #e2ebf7; background:#fff; box-shadow:var(--shadow); transition:transform .2s ease, box-shadow .2s ease; }
    .stat-card:hover { transform:translateY(-2px); box-shadow:var(--shadow-lg); }
    .stat-card::before { content:""; position:absolute; left:0; top:0; bottom:0; width:4px; background:#2563eb; }
    .stat-card.done::before { background:#059669; }
    .stat-card.pending::before { background:#d97706; }
    .stat-card.overdue::before { background:#dc2626; }
    .stat-ico { width:48px; height:48px; flex:0 0 48px; display:grid; place-items:center; border-radius:14px; background:#eff6ff; color:#2563eb; }
    .stat-card.done .stat-ico { background:#ecfdf5; color:#059669; }
    .stat-card.pending .stat-ico { background:#fffbeb; color:#d97706; }
    .stat-card.overdue .stat-ico { background:#fef2f2; color:#dc2626; }
    .stat-ico svg { width:24px; height:24px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .stat-body { display:flex; flex-direction:column; gap:.08rem; min-width:0; }
    .stat-label { font-size:.78rem; font-weight:700; letter-spacing:.02em; color:#64748b; }
    .stat-value { font-family:var(--font-display); font-size:2rem; line-height:1.1; color:#0f2a53; }
    .stat-card.overdue.has-overdue .stat-value { color:#b3261e; }
    .stat-hint { font-size:.74rem; color:#94a3b8; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

    /* Panels */
    .grid-main { display:grid; grid-template-columns:1fr; gap:1rem; }
    .grid-calendar { display:grid; grid-template-columns:1.25fr .75fr; gap:1rem; }
    .panel { padding:1.15rem 1.25rem; }
    .panel:hover { transform:none; box-shadow:var(--shadow); }
    .panel-head { display:flex; align-items:flex-start; gap:.7rem; margin-bottom:1rem; }
    .panel-icon { width:34px; height:34px; flex:0 0 34px; border-radius:10px; display:grid; place-items:center; border:1px solid transparent; }
    .panel-icon svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .panel-icon.blue { color:#2563eb; background:#eef4ff; border-color:#dbe7fa; }
    .panel-icon.emerald { color:#047857; background:#ecfdf5; border-color:#c7f0dd; }
    .panel-copy { flex:1; min-width:0; }
    .panel-copy h3 { margin:0; font-size:.98rem; color:#12294a; letter-spacing:-.01em; }
    .panel-copy p { margin:.18rem 0 0; font-size:.75rem; color:#8494aa; }
    .count-pill { flex:0 0 auto; display:inline-flex; align-items:center; justify-content:center; min-width:24px; height:20px; padding:0 .45rem; border-radius:999px; font-size:.66rem; font-weight:800; color:#3563a8; background:#eef4ff; border:1px solid #dbe7fa; white-space:nowrap; }
    .count-pill.link { text-decoration:none; color:#2563eb; }
    .count-pill.link:hover { background:#e8f1ff; }
    .empty { padding:1.6rem 1.1rem; text-align:center; font-size:.84rem; color:#8291a6; }
    .empty a { color:#2563eb; font-weight:600; text-decoration:none; }
    .empty a:hover { text-decoration:underline; }

    /* Progress analytics */
    .analytics { display:grid; grid-template-columns:236px 1fr; gap:1rem; align-items:stretch; }
    .overall-card { position:relative; overflow:hidden; display:flex; flex-direction:column; gap:.3rem; padding:1.15rem 1.2rem; border-radius:14px; color:#fff; background:linear-gradient(150deg,#2563eb 0%,#1e40af 55%,#172554 100%); box-shadow:0 14px 30px rgba(30,64,175,.22); }
    .overall-card::before { content:""; position:absolute; width:170px; height:170px; right:-70px; top:-80px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.22),transparent 68%); }
    .overall-card::after { content:""; position:absolute; width:120px; height:120px; left:-55px; bottom:-60px; border-radius:50%; background:radial-gradient(circle,rgba(251,191,36,.28),transparent 70%); }
    .overall-eyebrow { position:relative; margin:0; font-size:.62rem; font-weight:800; letter-spacing:.13em; text-transform:uppercase; color:rgba(255,255,255,.62); }
    .overall-pct { position:relative; margin-top:.15rem; font-size:2.7rem; font-weight:800; line-height:1; letter-spacing:-.04em; font-variant-numeric:tabular-nums; }
    .overall-pct small { margin-left:.1rem; font-size:1.15rem; font-weight:700; color:rgba(255,255,255,.72); }
    .overall-label { position:relative; font-size:.76rem; color:rgba(255,255,255,.72); }
    .overall-track { position:relative; height:8px; margin:.6rem 0 .2rem; border-radius:999px; background:rgba(255,255,255,.2); overflow:hidden; }
    .overall-fill { height:100%; border-radius:999px; background:linear-gradient(90deg,#93c5fd,#fbbf24); transition:width .5s ease; }
    .overall-stats { position:relative; display:flex; gap:1.1rem; margin-top:auto; padding-top:.9rem; }
    .overall-stats div { display:flex; flex-direction:column; }
    .overall-stats strong { font-size:1.15rem; line-height:1; font-variant-numeric:tabular-nums; }
    .overall-stats span { margin-top:.22rem; font-size:.62rem; font-weight:700; letter-spacing:.07em; text-transform:uppercase; color:rgba(255,255,255,.6); }
    .subject-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(190px,1fr)); gap:.65rem; align-content:start; }
    .sp-card { display:flex; flex-direction:column; padding:.72rem .85rem; border:1px solid #e4ecf7; border-radius:12px; background:linear-gradient(180deg,#fbfdff,#f6faff); transition:border-color .15s ease, box-shadow .15s ease, transform .15s ease; }
    .sp-card:hover { border-color:#c6dcf7; box-shadow:0 8px 18px rgba(15,35,70,.07); transform:translateY(-1px); }
    .sp-card.complete { border-color:#bfe6d3; background:linear-gradient(180deg,#f7fdf9,#eefaf3); }
    .sp-top { display:flex; align-items:center; justify-content:space-between; gap:.5rem; }
    .sp-code { max-width:66%; padding:.18rem .42rem; border-radius:5px; background:#eaf2fe; color:#3563a8; font-size:.64rem; font-weight:800; letter-spacing:.05em; text-transform:uppercase; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sp-pct { font-size:.95rem; font-weight:800; font-variant-numeric:tabular-nums; }
    .sp-track { height:7px; margin:.55rem 0 .45rem; border-radius:999px; background:#e8eef6; overflow:hidden; }
    .sp-fill { height:100%; border-radius:999px; transition:width .45s ease, background .3s ease; }
    .sp-foot { display:flex; align-items:center; justify-content:space-between; gap:.5rem; font-size:.68rem; color:#8494aa; }
    .sp-badge { flex:0 0 auto; padding:.12rem .4rem; border-radius:999px; background:#eef3fa; color:#7086a0; font-size:.59rem; font-weight:800; letter-spacing:.05em; text-transform:uppercase; }
    .sp-card.complete .sp-badge { background:#dff5e8; color:#0f7a45; }
    .sp-card.idle .sp-badge { background:#fff4e5; color:#b45309; }

    /* Calendar */
    .calendar-panel { display:flex; flex-direction:column; }
    .cal-head { align-items:center; gap:.75rem; margin-bottom:.85rem; }
    .cal-nav { display:flex; align-items:center; gap:2px; flex:0 0 auto; padding:3px; border:1px solid #e4ecf7; border-radius:10px; background:#f7faff; }
    .cal-nav-btn { width:28px; height:28px; display:grid; place-items:center; border:1px solid transparent; border-radius:7px; background:transparent; color:#476a96; cursor:pointer; transition:background .15s ease, color .15s ease, box-shadow .15s ease; }
    .cal-nav-btn:hover { background:#fff; color:#1d4ed8; box-shadow:0 1px 2px rgba(15,23,42,.10); }
    .cal-nav-btn:focus-visible { outline:2px solid #93c5fd; outline-offset:1px; }
    .cal-nav-btn svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    .cal-month { min-width:124px; padding:.28rem .35rem; border:0; border-radius:7px; background:none; font:inherit; font-size:.82rem; font-weight:700; letter-spacing:-.01em; color:#16345f; cursor:pointer; }
    .cal-month:hover { background:#fff; }
    .cal-month:focus-visible { outline:2px solid #93c5fd; outline-offset:1px; }

    .cal-weekdays { display:grid; grid-template-columns:repeat(7,1fr); gap:6px; margin:0 auto .35rem; width:100%; max-width:560px; }
    .cal-weekdays span { padding:.2rem 0; text-align:center; font-size:.61rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#98a6b8; }
    .cal-grid { display:grid; grid-template-columns:repeat(7,1fr); gap:6px; width:100%; max-width:560px; margin:0 auto; }
    .cal-day { position:relative; height:40px; display:grid; place-items:center; border:1px solid #eef2f8; border-radius:9px; background:#f8fafc; color:#3a4a60; font:inherit; font-size:.82rem; font-weight:600; font-variant-numeric:tabular-nums; cursor:pointer; transition:background .15s ease, border-color .15s ease, color .15s ease, box-shadow .15s ease, filter .15s ease; }
    .cal-day:hover { background:#eff6ff; border-color:#cfe3fa; color:#1d4ed8; }
    .cal-day:focus-visible { outline:2px solid #93c5fd; outline-offset:1px; }
    .cal-day.out { background:transparent; border-color:transparent; color:#c7d2df; font-weight:500; }
    .cal-day.out:hover { background:#f8fbff; border-color:#eef2f8; color:#93a4b8; }
    .cal-day.today { border-color:#2563eb; background:#eff6ff; color:#1d4ed8; font-weight:800; }
    .cal-day.today::after { content:""; position:absolute; bottom:5px; width:4px; height:4px; border-radius:50%; background:#2563eb; }
    .cal-day.marked { border-color:transparent; color:#fff; font-weight:700; box-shadow:0 2px 6px rgba(15,23,42,.18), inset 0 1px 0 rgba(255,255,255,.18); }
    .cal-day.marked:hover { filter:brightness(1.07); }
    .cal-day.marked.today { box-shadow:inset 0 0 0 2px #fff, 0 2px 6px rgba(15,23,42,.18); }
    .cal-day.marked.today::after { background:#fff; }

    .cal-foot { width:100%; max-width:560px; margin:1rem auto 0; padding-top:.85rem; border-top:1px solid #eef2f8; display:flex; flex-direction:column; gap:.6rem; }
    .legend-head { display:flex; align-items:baseline; justify-content:space-between; gap:.6rem; flex-wrap:wrap; }
    .legend-title { font-size:.63rem; font-weight:800; letter-spacing:.09em; text-transform:uppercase; color:#7b8ba0; }
    .legend-hint { font-size:.68rem; color:#9aa8b9; }
    .legend { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:4px; }
    .legend-item { display:flex; align-items:center; gap:8px; min-width:0; padding:7px 9px; border:1px solid transparent; border-radius:9px; background:transparent; font:inherit; text-align:left; cursor:pointer; transition:background .15s ease, border-color .15s ease; }
    .legend-item:hover { background:#f7faff; border-color:#e7eef8; }
    .legend-item:focus-visible { outline:2px solid #93c5fd; outline-offset:1px; }
    .legend-item.on { background:#eff6ff; border-color:#cfe0fa; }
    .dot { flex:0 0 10px; width:10px; height:10px; border-radius:50%; box-shadow:0 0 0 2px #fff, 0 0 0 3px rgba(15,23,42,.08); }
    .legend-item.on .dot { box-shadow:0 0 0 2px #fff, 0 0 0 3px rgba(37,99,235,.55); }
    .legend-item .label { min-width:0; font-size:.74rem; font-weight:600; line-height:1.25; color:#51647c; }
    .legend-item.on .label { color:#16345f; font-weight:700; }
    .form-error { margin:0; padding:.5rem .65rem; border:1px solid #f6d5d0; background:#fdf3f2; border-radius:8px; color:#b3261e; font-size:.78rem; }

    /* Notes */
    .notes-panel { display:flex; flex-direction:column; }
    .note-list { display:grid; grid-template-columns:1fr; gap:.6rem; }
    .note-row { display:flex; align-items:center; gap:.65rem; padding:.7rem .85rem; border:1px solid var(--line); border-radius:10px; background:#fbfdff; text-decoration:none; transition:border-color .15s ease, background .15s ease; }
    .note-row:hover { border-color:#cfe0f7; background:#f8fbff; }
    .note-subject { flex:0 0 auto; font-size:.64rem; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:#3563a8; background:#eef4fe; padding:.16rem .42rem; border-radius:5px; }
    .note-title { flex:1; min-width:0; font-size:.88rem; color:#152b47; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .note-chev { flex:0 0 auto; width:14px; height:14px; fill:none; stroke:#93a4ba; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }

    @media (max-width:1100px) {
      .stats { grid-template-columns:1fr 1fr; }
      .grid-calendar { grid-template-columns:1fr; }
    }
    @media (max-width:760px) {
      .dash-hero { flex-direction:column; align-items:flex-start; }
      .hero-side { width:100%; }
      .hero-stat { flex:1; }
      .stats { grid-template-columns:1fr; }
    }
    @media (max-width:700px) {
      .analytics { grid-template-columns:1fr; }
      .overall-card { flex-direction:row; flex-wrap:wrap; align-items:center; column-gap:1rem; }
      .overall-pct { font-size:2.2rem; }
      .overall-track { flex-basis:100%; order:5; }
      .overall-stats { flex-basis:100%; margin-top:.2rem; }
      .cal-head { flex-wrap:wrap; align-items:flex-start; }
      .cal-nav { margin-left:auto; }
      .legend { grid-template-columns:repeat(2,minmax(0,1fr)); }
    }
    @media (max-width:560px) {
      .note-row { padding:.65rem .75rem; }
      .cal-day { height:36px; font-size:.78rem; }
      .legend-hint { display:none; }
    }
  `]
})
export class StudentDashboardComponent implements OnInit {
  subjects = signal<Subject[]>([]);
  tasks = signal<Task[]>([]);
  notes = signal<Note[]>([]);
  readonly weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  readonly legend = CALENDAR_CATEGORIES;
  private readonly categoryByColor = new Map(CALENDAR_CATEGORIES.map(c => [c.color, c.label]));
  readonly colors = CALENDAR_CATEGORIES.map(c => c.color);
  monthCursor = signal(this.startOfMonth(new Date()));
  selectedColor = signal(this.colors[0]);
  highlights = signal<Record<string, string>>({});
  calendarError = signal('');
  firstName = computed(() => {
    const name = (this.auth.profile()?.displayName || '').trim();
    return name ? name.split(/\s+/)[0] : '';
  });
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
      const color = marks[key] || '';
      return {
        date: key,
        day: d.getDate(),
        inMonth: d.getMonth() === month && d.getFullYear() === year,
        isToday: key === todayKey,
        color,
        category: this.categoryByColor.get(color) || '',
      };
    });
  });
  completedTasks = computed(() => this.termTasks().filter(t => t.completed).length);
  pendingTasks = computed(() => this.termTasks().filter(t => !t.completed).length);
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
  progressColor(pct: number): string {
    if (pct >= 100) return '#2563eb';
    if (pct >= 75) return '#3b82f6';
    if (pct >= 50) return '#eab308';
    if (pct >= 25) return '#ea580c';
    return '#dc2626';
  }

  constructor(public auth: AuthService, private data: DataService) {}
  async ngOnInit() { await this.load(); }
  async load() {
    const s = this.auth.studentProfile(); const uid = this.auth.profile()?.uid;
    if (!s || !uid) return;
    try {
      const semester = s.semester || '1st Semester';
      const [curriculum, tasks, notes, highlights, enrollments] = await Promise.all([
        this.data.getSubjectsFor(s.course, s.yearLevel, semester),
        this.data.getTasks(uid),
        this.data.getNotes(uid),
        this.data.getCalendarHighlights(uid).catch(() => []),
        this.data.getEnrollments(uid).catch(() => []),
      ]);
      // The dashboard counts only the subjects the student enrolled in for the active semester.
      const enrolledIds = new Set(enrollments.filter(isApprovedEnrollment).map(e => e.subjectId));
      let enrolledSubjects = curriculum.filter(x => enrolledIds.has(x.id));
      const curriculumIds = new Set(curriculum.map(x => x.id));
      const missingIds = [...enrolledIds].filter(id => !curriculumIds.has(id));
      if (missingIds.length) {
        const all = await this.data.getSubjects().catch(() => [] as Subject[]);
        const byId = new Map(all.map(x => [x.id, x]));
        const extra = missingIds
          .map(id => byId.get(id))
          .filter((x): x is Subject =>
            !!x && x.course === s.course && x.yearLevel === s.yearLevel && (x.semester || '1st Semester') === semester);
        enrolledSubjects = [...enrolledSubjects, ...extra];
      }
      this.subjects.set(enrolledSubjects); this.tasks.set(tasks); this.notes.set(notes);
      const map: Record<string, string> = {};
      for (const h of highlights) map[h.date] = h.color;
      this.highlights.set(map);
    } catch {
      // Keep the dashboard usable even if one optional query fails.
    }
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
