import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { LoadingService } from '../../loading/loading.service';
import { Note, Subject, Task, calculateTaskStats, isApprovedEnrollment, isTaskOverdue } from '../../../core/models';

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
    <div class="bg-layer" aria-hidden="true">
      <div class="bg-gradient"></div>
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
      <span class="shape circle c1"></span>
      <span class="shape circle c2"></span>
      <span class="shape circle c3"></span>
      <span class="shape square s1"></span>
      <span class="shape triangle t1"></span>
      <span class="shape glow g1"></span>
      <span class="shape glow g2"></span>
      <span class="float-obj book o1"><svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg></span>
      <span class="float-obj pencil o2"><svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></span>
      <span class="float-obj cap o3"><svg viewBox="0 0 24 24"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/></svg></span>
      <span class="float-obj plane o4"><svg viewBox="0 0 24 24"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/></svg></span>
      <span class="float-obj star o5"><svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.2 6.8.9-5 4.7 1.3 6.7L12 17.6 6 20.5 7.3 13.8 2.3 9.1l6.8-.9z"/></svg></span>
      <span class="float-obj book o6"><svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg></span>
      <span class="float-obj pencil o7"><svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></span>
      <span class="float-obj star o8"><svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.2 6.8.9-5 4.7 1.3 6.7L12 17.6 6 20.5 7.3 13.8 2.3 9.1l6.8-.9z"/></svg></span>
    </div>
    <section class="greeting" aria-label="Greeting">
      <img class="greet-logo" src="acadsync-logo.png" alt="AcadSync logo" />
      <div class="greet-bubble">
        <strong>Welcome back{{firstName() ? ', ' + firstName() : ''}}!</strong>
        <span>Ready to make progress today?</span>
      </div>
    </section>

    <section class="stats" aria-label="Workspace overview">
      <article class="stat-card subjects">
        <div class="stat-head">
          <span class="stat-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
          </span>
          <span class="stat-label">Subjects</span>
        </div>
        <strong class="stat-value">{{subjects().length}}</strong>
        <span class="stat-hint">Enrolled this semester</span>
      </article>
      <article class="stat-card done">
        <div class="stat-head">
          <span class="stat-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          </span>
          <span class="stat-label">Completed tasks</span>
        </div>
        <strong class="stat-value">{{completedTasks()}}</strong>
        <span class="stat-hint">Tasks marked done</span>
      </article>
      <article class="stat-card pending">
        <div class="stat-head">
          <span class="stat-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
          </span>
          <span class="stat-label">Pending tasks</span>
        </div>
        <strong class="stat-value">{{pendingTasks()}}</strong>
        <span class="stat-hint">Still to accomplish</span>
      </article>
      <article class="stat-card overdue" [class.has-overdue]="overdueCount() > 0">
        <div class="stat-head">
          <span class="stat-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5"/><path d="M12 17h.01"/></svg>
          </span>
          <span class="stat-label">Overdue</span>
        </div>
        <strong class="stat-value">{{overdueCount()}}</strong>
        <span class="stat-hint">Past due dates</span>
      </article>
    </section>

    <div class="grid-lower">
      <section class="card panel progress-panel">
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
          <aside class="overall-card" aria-label="Overall completion">
            <div class="donut-wrap">
              <svg viewBox="0 0 140 140" aria-hidden="true">
                <defs>
                  <linearGradient id="overallGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#60a5fa"/>
                    <stop offset="55%" stop-color="#2563eb"/>
                    <stop offset="100%" stop-color="#1e40af"/>
                  </linearGradient>
                </defs>
                <circle class="donut-track" cx="70" cy="70" r="54"/>
                <circle class="donut-fill" cx="70" cy="70" r="54" pathLength="100"
                  [attr.stroke-dasharray]="(progressAnimated() ? overallPct() : 0) + ' 100'" transform="rotate(-90 70 70)"/>
              </svg>
              <div class="donut-center" aria-hidden="true">
                <strong>{{overallPct()}}<small>%</small></strong>
              </div>
            </div>
            <div class="overall-copy">
              <span class="overall-label">Overall completion</span>
              <span class="overall-sub">This semester</span>
            </div>
          </aside>

          <section class="subject-progress" aria-label="Subject progress">
            <header class="sp-head">
              <h4>Subject progress</h4>
              <p>Completion by enrolled subject</p>
            </header>
            <div class="sp-list">
              <div class="sp-row" *ngFor="let p of subjectProgress(); let i = index" [class.complete]="p.pct === 100" [class.idle]="!p.total">
                <div class="sp-info">
                  <div class="sp-title">
                    <span class="sp-code">{{p.code}}</span>
                    <span class="sp-name" [title]="p.name">{{p.name}}</span>
                  </div>
                  <div class="sp-meta">
                    <span>{{p.total ? p.done + ' of ' + p.total + ' done' : 'No tasks yet'}}</span>
                    <span class="sp-badge">{{p.total ? (p.pct === 100 ? 'Complete' : 'In progress') : 'Idle'}}</span>
                  </div>
                </div>
                <div class="sp-graph">
                  <div class="sp-track">
                    <div class="sp-fill" [style.width.%]="progressAnimated() ? p.pct : 0" [style.background]="progressColor(p.pct)" [style.transition-delay.ms]="i * 150"></div>
                  </div>
                  <span class="sp-pct" [style.color]="p.total ? progressColor(p.pct) : '#94a3b8'">{{p.pct}}%</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <ng-template #noAnalytics>
          <div class="empty">You have no enrolled subjects yet. Choose them on the <a routerLink="/student/subjects">Subjects page</a> to see your progress.</div>
        </ng-template>
      </section>

      <section class="card panel calendar-panel">
        <header class="cal-head">
          <div class="cal-title">
            <span class="panel-icon blue" aria-hidden="true">
              <svg viewBox="0 0 24 24"><rect x="4" y="4.5" width="16" height="15" rx="2.4"/><path d="M8 4.5v-1"/><path d="M16 4.5v-1"/><path d="M4 9.5h16"/></svg>
            </span>
            <div class="panel-copy">
              <h3>Calendar</h3>
              <p>Highlight dates by category.</p>
            </div>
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
    </div>
  </div>
  `,
  styles: [`
    :host { display:block; }
    .dash { display:flex; flex-direction:column; gap:1rem; }

    /* Greeting: description above the Subjects card, logo centered on the cards, chat bubble from the logo */
    .greeting { position:relative; z-index:2; display:flex; align-items:flex-start; justify-content:center; gap:.9rem; padding:.1rem 0 0; margin-bottom:-22px; }
    .greet-logo { position:relative; z-index:3; width:62px; height:88px; flex:0 0 auto; object-fit:contain; display:block; filter:drop-shadow(0 4px 8px rgba(27,68,130,.14)); }
    .greet-bubble { position:relative; max-width:280px; margin-top:2px; padding:.72rem 1.25rem .78rem; border:1px solid #c5e0fb; border-radius:20px; background:linear-gradient(180deg,#eef7ff 0%,#d9edff 100%); box-shadow:0 8px 20px rgba(86,150,214,.22), inset 0 1px 0 #ffffff; }
    .greet-bubble::before { content:""; position:absolute; left:-7px; top:50%; width:14px; height:14px; margin-top:-5px; background:#dcefff; border-left:1px solid #c5e0fb; border-bottom:1px solid #c5e0fb; border-bottom-left-radius:4px; transform:rotate(45deg); }
    .greet-bubble::after { content:""; position:absolute; left:10px; top:7px; width:26px; height:9px; border-radius:999px; background:rgba(255,255,255,.7); pointer-events:none; }
    .greet-bubble strong { position:relative; z-index:1; display:block; text-align:center; font-family:var(--font-display); font-size:.95rem; line-height:1.25; letter-spacing:-.02em; color:#12294a; }
    .greet-bubble span { position:relative; z-index:1; display:block; margin-top:.14rem; text-align:center; font-size:.76rem; line-height:1.35; color:#4d6a8d; }

    /* Summary cards */
    .stats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:.9rem; }
    .stat-card { position:relative; overflow:hidden; display:flex; flex-direction:column; gap:.4rem; min-width:0; padding:.95rem 1rem 1rem; border-radius:14px; border:1px solid #dbe6f5; box-shadow:0 6px 18px rgba(27,68,130,.06); transition:transform .2s ease, box-shadow .2s ease; }
    .stat-card:hover { transform:translateY(-2px); box-shadow:0 12px 24px rgba(27,68,130,.10); }
    .stat-card::after { content:""; position:absolute; right:-30px; top:-36px; width:96px; height:96px; border-radius:50%; background:radial-gradient(circle,var(--glow),transparent 68%); pointer-events:none; }
    .stat-card.subjects { --glow:rgba(37,99,235,.14); border-color:#d5e4fb; background:linear-gradient(145deg,#eaf3ff 0%,#f7fbff 58%,#ffffff 100%); }
    .stat-card.done { --glow:rgba(5,150,105,.13); border-color:#cfeade; background:linear-gradient(145deg,#eafaf3 0%,#f6fdf9 58%,#ffffff 100%); }
    .stat-card.pending { --glow:rgba(217,119,6,.14); border-color:#f2e1bc; background:linear-gradient(145deg,#fff6e3 0%,#fffbf3 58%,#ffffff 100%); }
    .stat-card.overdue { --glow:rgba(220,38,38,.12); border-color:#f3d6d6; background:linear-gradient(145deg,#fdeeee 0%,#fff8f8 58%,#ffffff 100%); }
    .stat-head { position:relative; z-index:1; display:flex; align-items:center; gap:.55rem; min-width:0; }
    .stat-ico { width:36px; height:36px; flex:0 0 36px; display:grid; place-items:center; border-radius:10px; color:#fff; box-shadow:0 5px 12px rgba(27,68,130,.16); }
    .stat-card.subjects .stat-ico { background:linear-gradient(135deg,#60a5fa,#1d4ed8); box-shadow:0 5px 12px rgba(37,99,235,.24); }
    .stat-card.done .stat-ico { background:linear-gradient(135deg,#34d399,#059669); box-shadow:0 5px 12px rgba(5,150,105,.22); }
    .stat-card.pending .stat-ico { background:linear-gradient(135deg,#fbbf24,#d97706); box-shadow:0 5px 12px rgba(217,119,6,.22); }
    .stat-card.overdue .stat-ico { background:linear-gradient(135deg,#f87171,#dc2626); box-shadow:0 5px 12px rgba(220,38,38,.22); }
    .stat-ico svg { width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .stat-label { min-width:0; font-size:.78rem; font-weight:700; letter-spacing:.01em; color:#465d7a; line-height:1.25; }
    .stat-value { position:relative; z-index:1; margin-top:.1rem; font-family:var(--font-display); font-size:1.95rem; font-weight:800; line-height:1.05; letter-spacing:-.03em; color:#10284f; font-variant-numeric:tabular-nums; }
    .stat-card.overdue.has-overdue .stat-value { color:#b3261e; }
    .stat-hint { position:relative; z-index:1; font-size:.72rem; line-height:1.3; color:#70839d; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

    /* Panels */
    .grid-lower { display:grid; grid-template-columns:minmax(0,1.55fr) minmax(310px,.85fr); gap:1rem; align-items:start; }
    .panel { min-width:0; padding:1.05rem 1.1rem; }
    .panel:hover { transform:none; box-shadow:var(--shadow); }
    .panel-head { display:flex; align-items:center; gap:.65rem; margin-bottom:.9rem; }
    .panel-icon { width:32px; height:32px; flex:0 0 32px; border-radius:9px; display:grid; place-items:center; border:1px solid transparent; }
    .panel-icon svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .panel-icon.blue { color:#2563eb; background:#eef4ff; border-color:#dbe7fa; }
    .panel-copy { flex:1; min-width:0; }
    .panel-copy h3 { margin:0; font-size:.95rem; color:#12294a; letter-spacing:-.01em; }
    .panel-copy p { margin:.16rem 0 0; font-size:.72rem; line-height:1.35; color:#7f90a7; }
    .count-pill { flex:0 0 auto; display:inline-flex; align-items:center; justify-content:center; height:22px; padding:0 .55rem; border-radius:999px; font-size:.66rem; font-weight:800; color:#3563a8; background:#eef4ff; border:1px solid #dbe7fa; white-space:nowrap; text-decoration:none; }
    .count-pill.link { color:#2563eb; }
    .count-pill.link:hover { background:#e8f1ff; }
    .empty { padding:1.5rem 1rem; text-align:center; font-size:.82rem; line-height:1.5; color:#7d8ea5; border:1px dashed #c8d8f0; border-radius:12px; background:#fbfdff; }
    .empty a { color:#2563eb; font-weight:600; }
    .empty a:hover { text-decoration:underline; }

    /* Overall completion */
    .analytics { display:grid; grid-template-columns:196px minmax(0,1fr); gap:.85rem; align-items:stretch; }
    .overall-card { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:.95rem .7rem; border-radius:14px; border:1px solid #dbe8fb; background:linear-gradient(160deg,#eff6ff 0%,#f8fbff 58%,#ffffff 100%); }
    .donut-wrap { position:relative; width:146px; height:146px; margin-bottom:.25rem; }
    .donut-wrap svg { display:block; width:100%; height:100%; }
    .donut-track { fill:none; stroke:#dbe7f8; stroke-width:11; }
    .donut-fill { fill:none; stroke:url(#overallGradient); stroke-width:11; stroke-linecap:round; transition:stroke-dasharray .5s ease; }
    .donut-center { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; }
    .donut-center strong { font-family:var(--font-display); font-size:1.65rem; font-weight:800; line-height:1; letter-spacing:-.04em; color:#12294a; font-variant-numeric:tabular-nums; }
    .donut-center small { margin-left:.05rem; font-size:.86rem; font-weight:700; color:#4f6b92; }
    .overall-copy { display:flex; flex-direction:column; gap:.1rem; text-align:center; }
    .overall-label { font-size:.8rem; font-weight:700; color:#1c3a66; }
    .overall-sub { font-size:.68rem; color:#7d90a8; }

    /* Subject progress: one vertical card */
    .subject-progress { min-width:0; padding:.8rem .85rem; border:1px solid #e1ebf8; border-radius:14px; background:#fbfdff; }
    .sp-head { display:flex; align-items:baseline; justify-content:space-between; gap:.5rem; padding-bottom:.55rem; border-bottom:1px solid #eaf1fa; }
    .sp-head h4 { margin:0; font-size:.82rem; font-weight:700; color:#1b3458; }
    .sp-head p { margin:0; font-size:.65rem; color:#8394aa; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sp-list { display:flex; flex-direction:column; }
    .sp-row { display:grid; grid-template-columns:minmax(0,1fr) minmax(112px,1.05fr); align-items:center; gap:.75rem; padding:.6rem 0; border-bottom:1px solid #edf3fa; }
    .sp-row:last-child { border-bottom:0; padding-bottom:.15rem; }
    .sp-info { min-width:0; }
    .sp-title { display:flex; align-items:center; gap:.4rem; min-width:0; }
    .sp-code { flex:0 0 auto; max-width:76px; padding:.14rem .36rem; border-radius:5px; background:#eaf2fe; color:#3563a8; font-size:.59rem; font-weight:800; letter-spacing:.04em; text-transform:uppercase; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sp-name { min-width:0; font-size:.76rem; font-weight:600; line-height:1.3; color:#17325a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sp-row.complete .sp-name { color:#145c43; }
    .sp-meta { display:flex; align-items:center; flex-wrap:wrap; gap:.3rem; margin-top:.26rem; font-size:.64rem; line-height:1.2; color:#7b8da4; }
    .sp-badge { flex:0 0 auto; padding:.1rem .35rem; border-radius:999px; background:#eef3fa; color:#647b96; font-size:.56rem; font-weight:800; letter-spacing:.04em; text-transform:uppercase; }
    .sp-row.complete .sp-badge { background:#dff5e8; color:#0f7a45; }
    .sp-row.idle .sp-badge { background:#fff4e5; color:#b45309; }
    .sp-graph { display:flex; align-items:center; gap:.5rem; min-width:0; }
    .sp-track { flex:1; min-width:56px; height:8px; border-radius:999px; background:#e6eef8; overflow:hidden; }
    .sp-fill { height:100%; border-radius:999px; transition:width .45s ease, background .3s ease; }
    .sp-pct { flex:0 0 38px; text-align:right; font-size:.78rem; font-weight:800; line-height:1; font-variant-numeric:tabular-nums; }

    /* Calendar */
    .calendar-panel { width:100%; max-width:400px; justify-self:end; display:flex; flex-direction:column; padding:1rem 1rem .95rem; }
    .cal-head { display:flex; align-items:center; gap:.6rem; flex-wrap:wrap; margin-bottom:.7rem; }
    .cal-title { display:flex; align-items:center; gap:.55rem; flex:1 1 145px; min-width:0; }
    .cal-title .panel-copy p { font-size:.68rem; }
    .cal-nav { display:flex; align-items:center; gap:2px; flex:0 0 auto; margin-left:auto; padding:2px; border:1px solid #e4ecf7; border-radius:9px; background:#f7faff; }
    .cal-nav-btn { width:26px; height:26px; display:grid; place-items:center; border:1px solid transparent; border-radius:7px; background:transparent; color:#476a96; cursor:pointer; transition:background .15s ease, color .15s ease, box-shadow .15s ease; }
    .cal-nav-btn:hover { background:#fff; color:#1d4ed8; box-shadow:0 1px 2px rgba(15,23,42,.10); }
    .cal-nav-btn:focus-visible { outline:2px solid #93c5fd; outline-offset:1px; }
    .cal-nav-btn svg { width:14px; height:14px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    .cal-month { min-width:106px; padding:.26rem .3rem; border:0; border-radius:7px; background:none; font:inherit; font-size:.76rem; font-weight:700; letter-spacing:-.01em; color:#16345f; cursor:pointer; }
    .cal-month:hover { background:#fff; }
    .cal-month:focus-visible { outline:2px solid #93c5fd; outline-offset:1px; }

    .cal-weekdays { display:grid; grid-template-columns:repeat(7,1fr); gap:4px; width:100%; margin:0 0 .25rem; }
    .cal-weekdays span { padding:.15rem 0; text-align:center; font-size:.58rem; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:#8d9cb0; }
    .cal-grid { display:grid; grid-template-columns:repeat(7,1fr); gap:4px; width:100%; }
    .cal-day { position:relative; height:34px; display:grid; place-items:center; border:1px solid #eef2f8; border-radius:8px; background:#f8fafc; color:#3a4a60; font:inherit; font-size:.76rem; font-weight:600; font-variant-numeric:tabular-nums; cursor:pointer; transition:background .15s ease, border-color .15s ease, color .15s ease, box-shadow .15s ease, filter .15s ease; }
    .cal-day:hover { background:#eff6ff; border-color:#cfe3fa; color:#1d4ed8; }
    .cal-day:focus-visible { outline:2px solid #93c5fd; outline-offset:1px; }
    .cal-day.out { background:transparent; border-color:transparent; color:#c7d2df; font-weight:500; }
    .cal-day.out:hover { background:#f8fbff; border-color:#eef2f8; color:#93a4b8; }
    .cal-day.today { border-color:#2563eb; background:#eff6ff; color:#1d4ed8; font-weight:800; }
    .cal-day.today::after { content:""; position:absolute; bottom:4px; width:4px; height:4px; border-radius:50%; background:#2563eb; }
    .cal-day.marked { border-color:transparent; color:#fff; font-weight:700; box-shadow:0 2px 6px rgba(15,23,42,.18), inset 0 1px 0 rgba(255,255,255,.18); }
    .cal-day.marked:hover { filter:brightness(1.07); }
    .cal-day.marked.today { box-shadow:inset 0 0 0 2px #fff, 0 2px 6px rgba(15,23,42,.18); }
    .cal-day.marked.today::after { background:#fff; }

    .cal-foot { width:100%; margin:.7rem 0 0; padding-top:.65rem; border-top:1px solid #eef2f8; display:flex; flex-direction:column; gap:.45rem; }
    .legend-head { display:flex; align-items:baseline; justify-content:space-between; gap:.5rem; flex-wrap:wrap; }
    .legend-title { font-size:.59rem; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:#7b8ba0; }
    .legend-hint { font-size:.62rem; color:#9aa8b9; }
    .legend { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:3px; }
    .legend-item { display:flex; align-items:center; gap:6px; min-width:0; padding:5px 6px; border:1px solid transparent; border-radius:7px; background:transparent; font:inherit; text-align:left; cursor:pointer; transition:background .15s ease, border-color .15s ease; }
    .legend-item:hover { background:#f7faff; border-color:#e7eef8; }
    .legend-item:focus-visible { outline:2px solid #93c5fd; outline-offset:1px; }
    .legend-item.on { background:#eff6ff; border-color:#cfe0fa; }
    .dot { flex:0 0 8px; width:8px; height:8px; border-radius:50%; box-shadow:0 0 0 2px #fff, 0 0 0 3px rgba(15,23,42,.08); }
    .legend-item.on .dot { box-shadow:0 0 0 2px #fff, 0 0 0 3px rgba(37,99,235,.55); }
    .legend-item .label { min-width:0; font-size:.68rem; font-weight:600; line-height:1.2; color:#51647c; }
    .legend-item.on .label { color:#16345f; font-weight:700; }
    .form-error { margin:0; padding:.45rem .6rem; border:1px solid #f6d5d0; background:#fdf3f2; border-radius:8px; color:#b3261e; font-size:.74rem; }

    @media (max-width:1180px) {
      .grid-lower { grid-template-columns:1fr; }
      .calendar-panel { max-width:420px; justify-self:center; }
    }
    @media (max-width:1100px) {
      .stats { grid-template-columns:repeat(2,minmax(0,1fr)); }
    }
    @media (max-width:820px) {
      .analytics { grid-template-columns:1fr; }
      .overall-card { flex-direction:row; justify-content:flex-start; gap:.9rem; padding:.8rem 1rem; }
      .donut-wrap { width:112px; height:112px; flex:0 0 112px; margin-bottom:0; }
      .donut-center strong { font-size:1.35rem; }
      .overall-copy { text-align:left; }
    }
    @media (max-width:640px) {
      .panel { padding:.95rem .85rem; }
      .panel-head { flex-wrap:wrap; }
      .sp-head p { display:none; }
      .calendar-panel { padding:.9rem .85rem; }
    }
    @media (max-width:900px) {
      .greeting { margin-bottom:-20px; }
      .greet-logo { width:56px; height:80px; }
    }
    @media (max-width:560px) {
      .greeting { gap:.65rem; margin-bottom:-18px; }
      .greet-logo { width:48px; height:68px; }
      .greet-bubble { margin-top:1px; padding:.6rem .85rem .65rem; }
      .greet-bubble strong { font-size:.88rem; }
      .greet-bubble span { font-size:.72rem; }
      .sp-row { grid-template-columns:1fr; gap:.4rem; align-items:start; }
      .sp-graph { width:100%; }
      .legend-hint { display:none; }
      .cal-day { height:32px; font-size:.74rem; }
    }
    @media (max-width:420px) {
      .stats { grid-template-columns:1fr; }
      .cal-nav { width:100%; justify-content:space-between; }
      .cal-month { flex:1; }
    }

    /* ===== Animated background layer ===== */
    .dash { position:relative; }
    .bg-layer { position:fixed; top:0; right:0; bottom:0; left:var(--sidebar-width,280px); z-index:-1; pointer-events:none; overflow:hidden; }
    .bg-gradient { position:absolute; inset:-20%; background:linear-gradient(160deg,#2171B5 0%,#08519C 100%); animation:bgDrift 18s ease-in-out infinite; }
    @keyframes bgDrift { 0%,100% { transform:translate(0,0) scale(1); } 50% { transform:translate(-2%,2%) scale(1.05); } }
    .blob { position:absolute; border-radius:50%; filter:blur(40px); opacity:.45; animation:blobFloat 14s ease-in-out infinite; }
    .blob-1 { width:320px; height:320px; top:-80px; left:-60px; background:radial-gradient(circle,rgba(255,255,255,.55),rgba(255,255,255,.15) 60%,transparent); }
    .blob-2 { width:260px; height:260px; top:40%; right:-80px; background:radial-gradient(circle,rgba(255,255,255,.55),rgba(255,255,255,.15) 60%,transparent); animation-delay:-5s; animation-duration:16s; }
    .blob-3 { width:220px; height:220px; bottom:-60px; left:30%; background:radial-gradient(circle,rgba(255,255,255,.55),rgba(255,255,255,.15) 60%,transparent); animation-delay:-9s; animation-duration:20s; }
    @keyframes blobFloat { 0%,100% { transform:translate(0,0); } 33% { transform:translate(20px,-15px); } 66% { transform:translate(-15px,20px); } }

    .shape { position:absolute; opacity:.35; }
    .shape.circle { border-radius:50%; background:rgba(255,255,255,.85); }
    .c1 { width:14px; height:14px; top:12%; left:8%; animation:floatA 6s ease-in-out infinite; }
    .c2 { width:10px; height:10px; top:28%; right:12%; background:rgba(255,255,255,.85); animation:floatB 7s ease-in-out infinite; }
    .c3 { width:8px; height:8px; bottom:18%; left:18%; background:rgba(255,255,255,.85); animation:floatC 8s ease-in-out infinite; }
    .shape.square { width:12px; height:12px; border-radius:3px; background:rgba(255,255,255,.85); top:60%; right:6%; animation:floatA 9s ease-in-out infinite; transform:rotate(20deg); }
    .shape.triangle { width:0; height:0; border-left:7px solid transparent; border-right:7px solid transparent; border-bottom:12px solid #fff; top:75%; left:8%; opacity:.3; animation:floatB 10s ease-in-out infinite; }
    .shape.glow { border-radius:50%; filter:blur(2px); }
    .g1 { width:6px; height:6px; top:15%; right:22%; background:#fff; box-shadow:0 0 12px #fff; animation:glowPulse 3s ease-in-out infinite; }
    .g2 { width:6px; height:6px; bottom:25%; right:30%; background:#fff; box-shadow:0 0 12px #fff; animation:glowPulse 4s ease-in-out infinite; animation-delay:1.5s; }
    @keyframes glowPulse { 0%,100% { opacity:.3; transform:scale(1); } 50% { opacity:.8; transform:scale(1.6); } }

    .float-obj { position:absolute; width:44px; height:44px; color:#fff; opacity:.3; animation:floatObj 8s ease-in-out infinite; }
    .float-obj svg { width:100%; height:100%; fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; }
    .float-obj.book { color:#fff; }
    .float-obj.pencil { color:#fff; }
    .float-obj.cap { color:#fff; }
    .float-obj.plane { color:#fff; }
    .float-obj.star { color:#fff; }
    .o1 { top:6%; left:3%; animation-duration:9s; }
    .o2 { top:14%; right:4%; animation-duration:7s; animation-delay:-2s; }
    .o3 { top:46%; left:2%; animation-duration:10s; animation-delay:-4s; }
    .o4 { top:52%; right:3%; animation-duration:8s; animation-delay:-1s; }
    .o5 { bottom:8%; left:6%; animation-duration:6s; animation-delay:-3s; }
    .o6 { top:30%; left:92%; animation-duration:11s; animation-delay:-5s; }
    .o7 { bottom:12%; right:8%; animation-duration:9s; animation-delay:-6s; }
    .o8 { top:70%; left:50%; animation-duration:7s; animation-delay:-2s; }
    @keyframes floatObj { 0%,100% { transform:translateY(0) rotate(0deg); } 50% { transform:translateY(-18px) rotate(8deg); } }
    @keyframes floatA { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-12px); } }
    @keyframes floatB { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-16px); } }
    @keyframes floatC { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-10px); } }

    /* content above background */
    .dash > section, .dash > .grid-lower { position:relative; z-index:1; }
    .greeting { position:relative; z-index:2; }

    /* Card entrance animations */
    .stat-card, .panel, .greeting { animation:fadeUp .6s ease both; }
    .stat-card:nth-child(1) { animation-delay:.05s; }
    .stat-card:nth-child(2) { animation-delay:.12s; }
    .stat-card:nth-child(3) { animation-delay:.19s; }
    .stat-card:nth-child(4) { animation-delay:.26s; }
    .panel { animation-delay:.35s; }
    @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }

    /* Progress fill transition */
    .sp-fill { transition:width 1.4s cubic-bezier(.2,.8,.2,1), background .3s ease; }
    .donut-fill { transition:stroke-dasharray 1.6s cubic-bezier(.2,.8,.2,1); }

    @media (prefers-reduced-motion: reduce) {
      .bg-gradient, .blob, .shape, .float-obj { animation:none !important; }
      .stat-card, .panel, .greeting { animation:none !important; opacity:1 !important; transform:none !important; }
      .sp-fill, .donut-fill { transition:none !important; }
    }
  `]
})
export class StudentDashboardComponent implements OnInit, OnDestroy {
  subjects = signal<Subject[]>([]);
  allSubjects = signal<Subject[]>([]);
  tasks = signal<Task[]>([]);
  private taskUnsub?: () => void;
  private watchUid = '';
  ready = signal(false);
  progressAnimated = signal(false);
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
  /** All tasks from the same Firestore records that My Tasks uses. */
  termTasks = computed(() => this.tasks());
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
  taskStats = computed(() => calculateTaskStats(this.termTasks()));
  completedTasks = computed(() => this.taskStats().done);
  pendingTasks = computed(() => this.taskStats().todo);
  overdueCount = computed(() => this.taskStats().overdue);
  recentNotes = computed(() =>
    [...this.termNotes()]
      .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt))
      .slice(0, 6)
  );
  progressSubjects = computed<Subject[]>(() => {
    const base = this.subjects();
    const baseIds = new Set(base.map(s => s.id));
    const extras = [...new Set(this.tasks().map(t => t.subjectId))]
      .filter(id => id && !baseIds.has(id))
      .map(id => this.allSubjects().find(s => s.id === id) || ({ id, code: 'Other', name: 'Other subject' } as Subject));
    return [...base, ...extras];
  });
  subjectProgress = computed(() => this.progressSubjects().map(s => {
    const stats = calculateTaskStats(this.termTasks().filter(t => t.subjectId === s.id));
    return { id: s.id, code: s.code, name: s.name, done: stats.done, total: stats.total, pct: stats.pct };
  }));
  overallPct = computed(() => this.taskStats().pct);
  progressColor(pct: number): string {
    if (pct >= 100) return '#2563eb';
    if (pct >= 75) return '#3b82f6';
    if (pct >= 50) return '#eab308';
    if (pct >= 25) return '#ea580c';
    return '#dc2626';
  }

  constructor(public auth: AuthService, private data: DataService, private loadingService: LoadingService) {}
  async ngOnInit() { await this.load(); setTimeout(() => { this.ready.set(true); this.progressAnimated.set(true); this.loadingService.complete(); }, 150); }
  ngOnDestroy() { this.taskUnsub?.(); }
  private watchTasks(uid: string) {
    if (this.watchUid === uid && this.taskUnsub) return;
    this.taskUnsub?.();
    this.watchUid = uid;
    this.taskUnsub = this.data.watchTasks(uid, tasks => this.tasks.set(tasks), () => { /* keep the last loaded tasks */ });
  }
  async load() {
    const s = this.auth.studentProfile(); const uid = this.auth.profile()?.uid;
    if (!s || !uid) return;
    try {
      const semester = s.semester || '1st Semester';
      const [curriculum, notes, highlights, enrollments, allSubjects] = await Promise.all([
        this.data.getSubjectsFor(s.course, s.yearLevel, semester),
        this.data.getNotes(uid),
        this.data.getCalendarHighlights(uid).catch(() => []),
        this.data.getEnrollments(uid).catch(() => []),
        this.data.getSubjects().catch(() => [] as Subject[]),
      ]);
      // The dashboard counts only the subjects the student enrolled in for the active semester.
      const enrolledIds = new Set(enrollments.filter(isApprovedEnrollment).map(e => e.subjectId));
      let enrolledSubjects = curriculum.filter(x => enrolledIds.has(x.id));
      const curriculumIds = new Set(curriculum.map(x => x.id));
      const missingIds = [...enrolledIds].filter(id => !curriculumIds.has(id));
      if (missingIds.length) {
        const byId = new Map(allSubjects.map(x => [x.id, x]));
        const extra = missingIds
          .map(id => byId.get(id))
          .filter((x): x is Subject =>
            !!x && x.course === s.course && x.yearLevel === s.yearLevel && (x.semester || '1st Semester') === semester);
        enrolledSubjects = [...enrolledSubjects, ...extra];
      }
      this.subjects.set(enrolledSubjects); this.allSubjects.set(allSubjects); this.notes.set(notes);
      this.watchTasks(uid);
      const map: Record<string, string> = {};
      for (const h of highlights) map[h.date] = h.color;
      this.highlights.set(map);
    } catch {
      // Keep the dashboard usable even if one optional query fails.
    }
  }
  subjectName(id: string) { return this.subjects().find(s => s.id === id)?.code || 'Subject'; }
  isOverdue(t: Task) { return isTaskOverdue(t); }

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