import { Component, HostListener, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { Subject, Task, isApprovedEnrollment } from '../../../core/models';

interface SubjectGroup {
  id: string; code: string; name: string;
  total: number; open: number; done: number; overdue: number; pct: number;
}
interface TaskGroup { label: string; items: Task[]; }

@Component({
  selector: 'app-student-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="toolbar">
    <div class="subject-picker" *ngIf="groups().length" (click)="$event.stopPropagation()">
      <button class="subject-picker-toggle" type="button"
        (click)="subjectsMenuOpen.set(!subjectsMenuOpen())"
        [attr.aria-expanded]="subjectsMenuOpen()"
        aria-haspopup="listbox"
        aria-controls="taskSubjectMenu">
        <span class="picker-copy">
          <span class="picker-label">Subject</span>
          <span class="picker-current" *ngIf="activeGroup() as ag">
            <span class="pill-code" [innerHTML]="hl(ag.code)"></span>
            <span class="pill-name" [innerHTML]="hl(ag.name)"></span>
          </span>
        </span>
        <span class="picker-meta" *ngIf="activeGroup() as ag">
          <span class="pill-count hot" *ngIf="ag.overdue" [title]="ag.overdue + ' overdue'">{{ag.overdue}}</span>
          <span class="pill-count" *ngIf="!ag.overdue && ag.open" [title]="ag.open + ' open'">{{ag.open}}</span>
          <span class="pill-count quiet" *ngIf="!ag.overdue && !ag.open" [title]="ag.total ? 'All done' : 'No tasks'">{{ag.total ? '✓' : '–'}}</span>
        </span>
        <svg class="picker-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      </button>

      <div class="subject-menu" id="taskSubjectMenu" role="listbox" aria-label="Subjects" [class.open]="subjectsMenuOpen()">
        <div class="subject-menu-inner">
          <div class="subject-menu-list">
            <button
              type="button"
              class="subject-option"
              role="option"
              *ngFor="let g of groups()"
              [class.on]="g.id === selectedId()"
              [class.match]="isSubjectMatch(g)"
              [class.dim]="query.trim() && !isSubjectMatch(g) && !hasMatchingTask(g.id)"
              (click)="selectSubject(g.id)"
              [attr.aria-selected]="g.id === selectedId()">
              <span class="pill-code" [innerHTML]="hl(g.code)"></span>
              <span class="pill-name" [innerHTML]="hl(g.name)"></span>
              <span class="pill-count hot" *ngIf="g.overdue" [title]="g.overdue + ' overdue'">{{g.overdue}}</span>
              <span class="pill-count" *ngIf="!g.overdue && g.open" [title]="g.open + ' open'">{{g.open}}</span>
              <span class="pill-count quiet" *ngIf="!g.overdue && !g.open" [title]="g.total ? 'All done' : 'No tasks'">{{g.total ? '✓' : '–'}}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="search-box">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
      <input type="search" [(ngModel)]="query" name="taskSearch" placeholder="Search tasks..." />
    </div>
    <small class="match-count" *ngIf="query.trim()">{{matchCount()}} match{{matchCount() === 1 ? '' : 'es'}}</small>
    <div class="toolbar-right">
      <div class="tally" *ngIf="groups().length">
        <div><strong>{{openTotal()}}</strong><span>open</span></div>
        <div [class.hot]="overdueTotal() > 0"><strong>{{overdueTotal()}}</strong><span>late</span></div>
      </div>
      <button class="btn btn-primary add-btn" type="button" (click)="openAdd()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
        Add Task
      </button>
    </div>
  </div>

  <div class="rail-empty" *ngIf="!groups().length">No subjects in your curriculum yet.</div>

  <ng-container *ngIf="activeGroup() as g; else noSelection">
      <section class="subject-hero">
        <div class="hero-copy">
          <p class="hero-code" [innerHTML]="hl(g.code)"></p>
          <h2 [innerHTML]="hl(g.name)"></h2>
          <p class="hero-meta">{{g.open}} open · {{g.done}} completed · {{g.total}} total</p>
        </div>
        <div class="hero-progress" *ngIf="g.total">
          <div class="hero-pct">{{g.pct}}<small>%</small></div>
          <div class="hero-bar"><i [style.width.%]="g.pct" [style.background]="progressColor(g.pct)"></i></div>
          <span class="hero-caption">completed</span>
        </div>
      </section>

        <div class="task-groups" *ngIf="activeTasks().length; else noTasks">
          <section class="task-group" *ngFor="let group of activeTasks()">
            <header class="group-head" [class.late]="group.label === 'Overdue'" [class.soon]="group.label === 'Next 48 hours'" [class.done]="group.label === 'Completed'">
              <span class="group-dot"></span>{{group.label}}
              <span class="group-count">{{group.items.length}}</span>
            </header>
            <div class="task-grid">
              <article class="task-card" *ngFor="let t of group.items"
                [class.match]="isTaskMatch(t)"
                [class.dim]="query.trim() && !isTaskMatch(t)"
                [class.overdue]="isOverdue(t) && !t.completed"
                [class.done]="t.completed"
                [class.menu-open]="openMenuId() === t.id">
                <label class="check">
                  <input type="checkbox" [checked]="t.completed" (change)="toggle(t)" [attr.aria-label]="'Mark ' + t.title + (t.completed ? ' as not done' : ' as done')" />
                  <span class="box"></span>
                </label>
                <div class="task-main">
                  <strong [class.done]="t.completed" [innerHTML]="hl(t.title)"></strong>
                  <small *ngIf="t.description" [innerHTML]="hl(t.description)"></small>
                  <div class="task-meta">
                    <span class="due" [class.late]="isOverdue(t) && !t.completed">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M3.5 10h17"/></svg>
                      Due {{dueLabel(t.dueDate)}}
                    </span>
                    <span class="chip" [class.late]="isOverdue(t) && !t.completed" [class.soon]="isSoon(t)" [class.done]="t.completed">{{statusText(t)}}</span>
                  </div>
                </div>
                <div class="task-menu-wrap" (click)="$event.stopPropagation()">
                  <button class="task-more" type="button" (click)="toggleMenu(t.id)"
                    [attr.aria-expanded]="openMenuId() === t.id" aria-haspopup="menu"
                    [attr.aria-label]="'Options for ' + t.title" title="More options">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>
                  </button>
                  <div class="task-menu" role="menu" [class.open]="openMenuId() === t.id">
                    <button class="task-menu-item" type="button" role="menuitem" (click)="openEdit(t)">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>
                      Edit
                    </button>
                    <button class="task-menu-item danger" type="button" role="menuitem" (click)="remove(t)">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M18 7l-1 13H7L6 7"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </section>
        </div>
        <ng-template #noTasks>
          <div class="empty">{{query.trim() ? 'No matching tasks in this subject.' : 'No tasks for this subject yet. Use Add Task to create one.'}}</div>
        </ng-template>
      </ng-container>

      <ng-template #noSelection>
        <div class="empty">No subjects are mapped to {{course()}} {{year()}} yet. Ask an admin to add them in Subjects &amp; Curriculum.</div>
      </ng-template>

  <div class="modal-backdrop" *ngIf="showAdd()" (click)="closeAdd()">
    <div class="modal add-modal" role="dialog" aria-modal="true" aria-labelledby="addTaskTitle" (click)="$event.stopPropagation()">
      <div class="modal-header">
        <div class="head-copy">
          <h3 id="addTaskTitle">{{editingTask() ? 'Edit task' : 'Add a task'}}</h3>
        </div>
        <button class="icon-btn" type="button" (click)="closeAdd()" aria-label="Close">✕</button>
      </div>
      <form (ngSubmit)="saveTask()">
        <div class="modal-body">
          <div class="field">
            <label for="taskTitle">Task title <span class="req">*</span></label>
            <input id="taskTitle" [(ngModel)]="form.title" name="taskTitle" placeholder="e.g. Chapter 4 problem set" autocomplete="off" />
          </div>
          <div class="form-row">
            <div class="field">
              <label for="taskSubject">Subject <span class="req">*</span></label>
              <select id="taskSubject" [(ngModel)]="form.subjectId" name="taskSubject">
                <option value="">Select subject</option>
                <option *ngFor="let s of selectableSubjects()" [value]="s.id">{{s.code}} — {{s.name}}</option>
              </select>
            </div>
            <div class="field">
              <label for="taskDue">Due date <span class="req">*</span></label>
              <input id="taskDue" [(ngModel)]="form.dueDate" name="taskDue" type="date" />
            </div>
          </div>
          <div class="field">
            <label for="taskNotes">Notes <span class="opt">Optional</span></label>
            <textarea id="taskNotes" [(ngModel)]="form.description" name="taskNotes" rows="3" placeholder="Anything you need to remember about this task"></textarea>
          </div>
          <p class="form-error" *ngIf="formError()">{{formError()}}</p>
        </div>
        <div class="modal-footer">
          <div class="foot-actions">
            <button type="button" class="btn btn-outline" (click)="closeAdd()">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="saving()">{{saving() ? 'Saving...' : editingTask() ? 'Save changes' : 'Add Task'}}</button>
          </div>
        </div>
      </form>
    </div>
  </div>

  <div class="modal-backdrop" *ngIf="confirmTarget() as t" (click)="cancelDelete()">
    <div class="modal confirm-modal" role="dialog" aria-modal="true" aria-labelledby="deleteTaskTitle" (click)="$event.stopPropagation()">
      <div class="modal-header">
        <h3 id="deleteTaskTitle">Delete this task?</h3>
        <button class="icon-btn" type="button" (click)="cancelDelete()" aria-label="Close" [disabled]="deleting()">✕</button>
      </div>
      <div class="modal-footer">
        <div class="foot-actions">
          <button type="button" class="btn btn-outline" (click)="cancelDelete()" [disabled]="deleting()">Cancel</button>
          <button type="button" class="btn btn-danger" (click)="confirmDelete()" [disabled]="deleting()">{{deleting() ? 'Deleting…' : 'Delete task'}}</button>
        </div>
      </div>
    </div>
  </div>
  `,
  styles: [`
    .toolbar { display:flex; align-items:center; gap:.8rem; flex-wrap:wrap; margin-bottom:.95rem; }
    .search-box { position:relative; flex:1; min-width:220px; max-width:440px; }
    .search-box svg { position:absolute; left:.8rem; top:50%; transform:translateY(-50%); width:16px; height:16px; fill:none; stroke:#94a3b8; stroke-width:1.8; stroke-linecap:round; }
    .search-box input { width:100%; padding:.65rem .9rem .65rem 2.3rem; border:1px solid #d7e2f0; border-radius:10px; font:inherit; font-size:.88rem; background:#fff; }
    .search-box input:focus { outline:0; border-color:#93c5fd; box-shadow:0 0 0 3px rgba(37,99,235,.12); }
    .match-count { font-size:.74rem; font-weight:600; color:#8a98ac; }
    .toolbar-right { display:flex; align-items:center; gap:1rem; margin-left:auto; flex-wrap:wrap; }
    .tally { display:flex; gap:1.4rem; padding:.45rem .95rem; border-left:1px solid #e3ebf6; }
    .tally div { display:flex; flex-direction:column; }
    .tally strong { font-size:1.3rem; line-height:1.1; color:#10233d; font-variant-numeric:tabular-nums; }
    .tally span { font-size:.68rem; color:#8a98ac; letter-spacing:.02em; }
    .tally .hot strong { color:#b3261e; }
    .add-btn { display:inline-flex; align-items:center; gap:.45rem; white-space:nowrap; }
    .add-btn svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; }

    .subject-picker { position:relative; flex:1 1 260px; width:auto; max-width:360px; margin-bottom:0; }
    .subject-picker-toggle { width:100%; display:flex; align-items:center; gap:.65rem; padding:.5rem .7rem; border:1px solid #d9e5f4; border-radius:12px; background:linear-gradient(180deg,#ffffff,#f8fbff); cursor:pointer; text-align:left; box-shadow:0 1px 2px rgba(15,35,70,.04); transition:border-color .18s ease, box-shadow .18s ease, background .18s ease; }
    .subject-picker-toggle:hover { border-color:#bfd7f5; box-shadow:0 6px 16px rgba(15,35,70,.08); }
    .subject-picker-toggle:focus-visible { outline:2px solid #93c5fd; outline-offset:2px; }
    .subject-picker-toggle[aria-expanded="true"] { border-color:#2563eb; background:linear-gradient(180deg,#f6faff,#edf5ff); box-shadow:0 0 0 3px rgba(37,99,235,.12); }
    .picker-copy { flex:1; min-width:0; display:flex; flex-direction:column; gap:.16rem; }
    .picker-label { font-size:.58rem; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:#8a98ac; }
    .picker-current { display:flex; align-items:center; gap:.5rem; min-width:0; }
    .picker-meta { flex:0 0 auto; display:flex; align-items:center; gap:.3rem; }
    .picker-caret { flex:0 0 auto; width:16px; height:16px; fill:none; stroke:#7b8da5; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; transition:transform .28s cubic-bezier(.4,0,.2,1), stroke .18s ease; }
    .subject-picker-toggle[aria-expanded="true"] .picker-caret { transform:rotate(180deg); stroke:#1d4ed8; }

    .subject-menu { position:absolute; left:0; right:0; top:calc(100% + .4rem); z-index:40; display:grid; grid-template-rows:0fr; opacity:0; visibility:hidden; transform:translateY(-6px); border-radius:14px; background:#fff; box-shadow:0 20px 44px rgba(15,35,70,.16); overflow:hidden; transition:grid-template-rows .32s cubic-bezier(.4,0,.2,1), opacity .22s ease, transform .32s cubic-bezier(.4,0,.2,1), visibility .32s; }
    .subject-menu.open { grid-template-rows:1fr; opacity:1; visibility:visible; transform:none; }
    .subject-menu-inner { min-height:0; overflow:hidden; }
    .subject-menu-list { display:flex; flex-direction:column; gap:.15rem; padding:.35rem; max-height:330px; overflow-y:auto; }
    .subject-option { display:flex; align-items:center; gap:.5rem; width:100%; padding:.5rem .55rem; border:1px solid transparent; border-radius:9px; background:none; cursor:pointer; text-align:left; transition:background .15s ease, border-color .15s ease, opacity .15s ease; }
    .subject-option:hover { background:#f3f8ff; }
    .subject-option:focus-visible { outline:2px solid #93c5fd; outline-offset:-1px; }
    .subject-option.on { border-color:#2563eb; background:linear-gradient(180deg,#f2f7ff,#e8f1ff); }
    .subject-option.dim { opacity:.42; }
    .subject-option.match .pill-code, .subject-option.match .pill-name { color:#1d4ed8; }
    .pill-code { flex:0 0 auto; padding:.18rem .42rem; border-radius:5px; background:#eaf2fe; color:#3563a8; font-size:.63rem; font-weight:800; letter-spacing:.05em; text-transform:uppercase; white-space:nowrap; }
    .subject-option.on .pill-code { background:#2563eb; color:#fff; }
    .pill-name { flex:1; min-width:0; font-size:.79rem; font-weight:600; color:#334c6b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .subject-option.on .pill-name { color:#10233d; }
    .pill-count { flex:0 0 auto; min-width:19px; height:19px; padding:0 .3rem; border-radius:6px; display:grid; place-items:center; font-size:.65rem; font-weight:800; background:#eef3fb; color:#5b708c; font-variant-numeric:tabular-nums; }
    .pill-count.hot { background:#fdeeec; color:#b3261e; }
    .pill-count.quiet { background:transparent; color:#b3c0d1; }
    .rail-empty { padding:1.1rem 1rem; font-size:.8rem; line-height:1.5; color:#8a98ac; border:1px dashed #d3e0f2; border-radius:12px; background:#fbfdff; }

    .subject-hero { position:relative; overflow:hidden; display:flex; align-items:center; justify-content:space-between; gap:1.2rem; padding:1.15rem 1.35rem; border-radius:16px; color:#fff; background:linear-gradient(135deg,#1e40af 0%,#2563eb 58%,#1d4ed8 100%); box-shadow:0 14px 28px rgba(30,64,175,.22); }
    .subject-hero::before { content:""; position:absolute; width:200px; height:200px; right:-72px; top:-92px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.24),transparent 68%); }
    .subject-hero::after { content:""; position:absolute; width:150px; height:150px; left:-64px; bottom:-80px; border-radius:50%; background:radial-gradient(circle,rgba(251,191,36,.26),transparent 70%); }
    .hero-copy { position:relative; min-width:0; }
    .hero-code { margin:0 0 .3rem; font-size:.64rem; font-weight:800; letter-spacing:.12em; text-transform:uppercase; color:rgba(255,255,255,.68); }
    .hero-copy h2 { margin:0; font-size:1.28rem; line-height:1.25; letter-spacing:-.02em; }
    .hero-meta { margin:.35rem 0 0; font-size:.78rem; color:rgba(255,255,255,.74); }
    .hero-progress { position:relative; flex:0 0 auto; width:132px; text-align:right; }
    .hero-pct { font-size:1.7rem; font-weight:800; line-height:1; letter-spacing:-.03em; font-variant-numeric:tabular-nums; }
    .hero-pct small { margin-left:.05rem; font-size:.9rem; font-weight:700; color:rgba(255,255,255,.72); }
    .hero-bar { height:7px; margin:.45rem 0 .3rem; border-radius:99px; background:rgba(255,255,255,.24); overflow:hidden; }
    .hero-bar i { display:block; height:100%; border-radius:99px; transition:width .35s ease, background .3s ease; }
    .hero-caption { font-size:.62rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:rgba(255,255,255,.62); }

    .task-groups { margin-top:1.15rem; }
    .task-group { margin-top:1.05rem; }
    .task-group:first-child { margin-top:0; }
    .group-head { display:inline-flex; align-items:center; gap:.45rem; margin:0 0 .55rem; font-size:.66rem; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:#8496ad; }
    .group-dot { width:7px; height:7px; border-radius:50%; background:#c3d2e6; }
    .group-head.late { color:#b3261e; }
    .group-head.late .group-dot { background:#e11d48; box-shadow:0 0 0 3px rgba(225,29,72,.14); }
    .group-head.soon { color:#96650d; }
    .group-head.soon .group-dot { background:#f59e0b; box-shadow:0 0 0 3px rgba(245,158,11,.16); }
    .group-head.done .group-dot { background:#16a34a; }
    .group-count { padding:.02rem .34rem; border-radius:5px; background:#f1f5fa; color:#94a3b8; font-size:.63rem; font-weight:800; letter-spacing:0; }
    .task-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(270px,1fr)); gap:.65rem; }
    .task-card { position:relative; display:flex; align-items:flex-start; gap:.7rem; padding:.8rem .9rem; border:1px solid #e6eef8; border-left:3px solid #dbe7f6; border-radius:12px; background:linear-gradient(180deg,#ffffff,#fbfdff); box-shadow:0 1px 2px rgba(15,23,42,.03); transition:opacity .15s ease, border-color .15s ease, box-shadow .15s ease, transform .15s ease; }
    .task-card:hover { border-color:#c6dcf7; box-shadow:0 10px 20px rgba(15,35,70,.07); transform:translateY(-1px); }
    .task-card.overdue { border-left-color:#e11d48; background:linear-gradient(180deg,#fffdfd,#fff6f6); }
    .task-card.done { border-left-color:#86efac; background:linear-gradient(180deg,#fcfffd,#f4fcf7); }
    .task-card.dim { opacity:.35; }
    .task-card.match { border-color:#93c5fd; box-shadow:0 0 0 3px rgba(37,99,235,.1); }
    .check { display:inline-flex; flex:0 0 auto; cursor:pointer; }
    .check input { position:absolute; opacity:0; width:0; height:0; }
    .check .box { width:18px; height:18px; margin-top:.1rem; border:1.5px solid #c3d2e6; border-radius:6px; background:#fff; display:grid; place-items:center; transition:background .15s ease, border-color .15s ease; }
    .check:hover .box { border-color:#93b8e8; }
    .check input:focus-visible + .box { outline:2px solid #93c5fd; outline-offset:2px; }
    .check input:checked + .box { background:#16a34a; border-color:#16a34a; }
    .check input:checked + .box::after { content:""; width:8px; height:4px; border-left:1.8px solid #fff; border-bottom:1.8px solid #fff; transform:rotate(-45deg) translate(1px,-1px); }
    .task-main { flex:1; min-width:0; display:flex; flex-direction:column; gap:.22rem; }
    .task-main strong { font-size:.88rem; font-weight:600; line-height:1.35; color:#182f4c; }
    .task-main strong.done { text-decoration:line-through; color:#93a1b5; font-weight:500; }
    .task-main small { font-size:.77rem; color:#7d8da3; line-height:1.45; }
    .task-meta { display:flex; align-items:center; gap:.5rem; flex-wrap:wrap; margin-top:.15rem; }
    .due { display:inline-flex; align-items:center; gap:.28rem; font-size:.71rem; color:#93a1b5; white-space:nowrap; }
    .due svg { width:13px; height:13px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
    .due.late { color:#b3261e; font-weight:600; }
    .chip { flex:0 0 auto; padding:.16rem .44rem; border-radius:5px; font-size:.64rem; font-weight:800; letter-spacing:.02em; background:#f1f5fa; color:#5b708c; white-space:nowrap; }
    .chip.soon { background:#fdf6e6; color:#96650d; }
    .chip.late { background:#fdeeec; color:#b3261e; }
    .chip.done { background:#eafaf0; color:#15803d; }
    .task-card.menu-open { z-index:25; }
    .task-menu-wrap { position:relative; flex:0 0 auto; }
    .task-more { display:grid; place-items:center; width:28px; height:28px; border:1px solid transparent; border-radius:7px; background:none; color:#a3b1c4; cursor:pointer; opacity:.55; transition:opacity .15s ease, color .15s ease, background .15s ease, border-color .15s ease; }
    .task-card:hover .task-more, .task-more:focus-visible, .task-more[aria-expanded="true"] { opacity:1; }
    .task-more svg { width:16px; height:16px; fill:currentColor; stroke:none; }
    .task-more:hover, .task-more[aria-expanded="true"] { color:#3563a8; background:#eef4fe; border-color:#dbe7fa; }
    .task-menu { position:absolute; right:0; top:calc(100% + .25rem); z-index:30; min-width:136px; display:flex; flex-direction:column; gap:.12rem; padding:.3rem; border:1px solid #e3ebf6; border-radius:11px; background:#fff; box-shadow:0 16px 36px rgba(15,35,70,.16); opacity:0; visibility:hidden; transform:translateY(-5px) scale(.97); transform-origin:top right; pointer-events:none; transition:opacity .18s ease, transform .22s cubic-bezier(.4,0,.2,1), visibility .22s; }
    .task-menu.open { opacity:1; visibility:visible; transform:none; pointer-events:auto; }
    .task-menu-item { display:flex; align-items:center; gap:.5rem; width:100%; padding:.48rem .58rem; border:0; border-radius:8px; background:none; font:inherit; font-size:.8rem; font-weight:600; color:#334c6b; cursor:pointer; text-align:left; transition:background .14s ease, color .14s ease; }
    .task-menu-item svg { width:14px; height:14px; flex:0 0 auto; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .task-menu-item:hover { background:#f3f8ff; color:#1d4ed8; }
    .task-menu-item.danger { color:#b3261e; }
    .task-menu-item.danger:hover { background:#fdf1ef; color:#b3261e; }
    .task-menu-item:focus-visible { outline:2px solid #93c5fd; outline-offset:-1px; }
    .empty { margin-top:1rem; padding:1.5rem 1.2rem; text-align:center; font-size:.82rem; line-height:1.55; color:#8a98ac; border:1px dashed #d3e0f2; border-radius:12px; background:#fbfdff; }
    .add-modal { width:min(600px, 100%); max-height:calc(100dvh - 2.5rem); display:flex; flex-direction:column; overflow:hidden; }
    .add-modal form { display:flex; flex-direction:column; min-height:0; }
    .add-modal .modal-header { padding:1.4rem 1.6rem 1.15rem; }
    .head-copy .eyebrow { margin:0 0 .3rem; font-size:.63rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:#5b7fb5; }
    .head-copy h3 { margin:0; font-size:1.3rem; letter-spacing:-.02em; color:#10233d; }
    .head-copy .muted { margin:.35rem 0 0; font-size:.84rem; line-height:1.45; color:#7d8da3; }
    .add-modal .modal-body { display:flex; flex-direction:column; gap:1.1rem; padding:1.4rem 1.6rem 1.5rem; overflow-y:auto; }
    .form-row { display:grid; grid-template-columns:1.2fr .8fr; gap:1rem; align-items:start; }
    .add-modal .field { gap:.45rem; }
    .add-modal .field label { display:flex; align-items:baseline; gap:.3rem; font-size:.8rem; font-weight:600; color:#3f5570; }
    .add-modal .field input, .add-modal .field select { height:44px; padding:0 .85rem; font-size:.9rem; }
    .add-modal .field textarea { min-height:92px; padding:.7rem .85rem; font-size:.9rem; resize:vertical; }
    .req { color:#dc2626; font-weight:700; }
    .opt { margin-left:auto; font-size:.61rem; font-weight:700; letter-spacing:.07em; text-transform:uppercase; color:#a3b1c4; }
    .add-modal .modal-footer { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:.95rem 1.6rem; border-top:1px solid #eef2f8; background:#fbfdff; }
    .foot-actions { display:flex; gap:.65rem; }
    .add-modal .modal-footer .btn { min-width:106px; justify-content:center; }
    .form-error { margin:0; padding:.6rem .75rem; border:1px solid #f6d5d0; background:#fdf3f2; border-radius:9px; color:#b3261e; font-size:.8rem; }
    .confirm-modal { width:min(400px, 100%); }
    .confirm-modal .modal-footer .foot-actions { margin-left:auto; }
    .btn-danger-solid { background:#dc2626; color:#fff; border-color:#dc2626; }
    .btn-danger-solid:hover:not(:disabled) { background:#b91c1c; border-color:#b91c1c; }
    :host ::ng-deep mark.hl { background:#fde68a; color:inherit; padding:0 .05em; border-radius:2px; }

    @media (max-width:900px){ .subject-hero{flex-direction:column;align-items:flex-start;} .hero-progress{width:100%;text-align:left;} .toolbar-right{width:100%;margin-left:0;justify-content:space-between;} }
    @media (max-width:700px){ .toolbar{flex-direction:column;align-items:stretch;} .search-box{max-width:none;} .subject-picker{width:100%;max-width:none;} .tally{padding-left:0;border-left:0;} .task-grid{grid-template-columns:1fr;} .task-more{opacity:1;} }
    @media (max-width:600px){
      .form-row { grid-template-columns:1fr; gap:1.1rem; }
      .add-modal .modal-footer { flex-direction:column-reverse; align-items:stretch; }
      .foot-actions { display:grid; grid-template-columns:1fr 1fr; }
    }
  `]
})
export class StudentTasksComponent implements OnInit {
  subjects = signal<Subject[]>([]);
  allSubjects = signal<Subject[]>([]);
  tasks = signal<Task[]>([]);
  selectedId = signal('');
  subjectsMenuOpen = signal(false);
  query = '';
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

  selectableSubjects = computed<Subject[]>(() => {
    const matched = this.subjects();
    const matchedIds = new Set(matched.map(s => s.id));
    const extras = [...new Set(this.tasks().map(t => t.subjectId))]
      .filter(id => !matchedIds.has(id))
      .map(id => this.allSubjects().find(s => s.id === id) || ({ id, code: 'Other', name: 'Other subject' } as Subject));
    return [...matched, ...extras].sort((a, b) => a.code.localeCompare(b.code));
  });

  showAdd = signal(false);
  editingTask = signal<Task | null>(null);
  openMenuId = signal<string | null>(null);
  saving = signal(false);
  confirmTarget = signal<Task | null>(null);
  deleting = signal(false);
  formError = signal('');
  form = { subjectId: '', title: '', description: '', dueDate: '' };
  private preselect = '';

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

  constructor(public auth: AuthService, private data: DataService, private route: ActivatedRoute) {}
  async ngOnInit() {
    this.preselect = this.route.snapshot.queryParamMap.get('subject') || '';
    await this.load();
  }
  async load() {
    const profile = this.auth.studentProfile();
    const uid = this.auth.profile()?.uid;
    if (!profile || !uid) return;
    const [matched, all, tasks, enrollments] = await Promise.all([
      this.data.getSubjectsFor(profile.course, profile.yearLevel, profile.semester || '1st Semester'),
      this.data.getSubjects(),
      this.data.getTasks(uid),
      this.data.getEnrollments(uid).catch(() => []),
    ]);
    const enrolledIds = new Set(enrollments.filter(isApprovedEnrollment).map(e => e.subjectId));
    this.subjects.set(matched.filter(s => enrolledIds.has(s.id)));
    this.allSubjects.set(all); this.tasks.set(tasks);
    if (this.preselect && this.groups().some(g => g.id === this.preselect)) {
      this.selectedId.set(this.preselect);
    } else if (!this.groups().some(g => g.id === this.selectedId())) {
      this.selectedId.set(this.groups()[0]?.id || '');
    }
    this.preselect = '';
  }

  selectSubject(subjectId: string) {
    this.selectedId.set(subjectId);
    this.subjectsMenuOpen.set(false);
  }
  openAdd() {
    this.subjectsMenuOpen.set(false);
    this.openMenuId.set(null);
    this.editingTask.set(null);
    this.form = {
      subjectId: this.selectedId() || this.selectableSubjects()[0]?.id || '',
      title: '', description: '', dueDate: '',
    };
    this.formError.set('');
    this.showAdd.set(true);
  }
  openEdit(t: Task) {
    this.openMenuId.set(null);
    this.subjectsMenuOpen.set(false);
    this.editingTask.set(t);
    this.form = {
      subjectId: t.subjectId,
      title: t.title,
      description: t.description || '',
      dueDate: t.dueDate,
    };
    this.formError.set('');
    this.showAdd.set(true);
  }
  closeAdd() { this.showAdd.set(false); this.editingTask.set(null); this.formError.set(''); }
  toggleMenu(id: string) {
    this.subjectsMenuOpen.set(false);
    this.openMenuId.update(v => (v === id ? null : id));
  }
  async saveTask() {
    this.formError.set('');
    const uid = this.auth.profile()?.uid;
    if (!uid || !this.form.subjectId || !this.form.title.trim() || !this.form.dueDate) {
      this.formError.set('Subject, title, and due date are required.');
      return;
    }
    const editing = this.editingTask();
    this.saving.set(true);
    try {
      if (editing) {
        await this.data.updateTask(editing.id, {
          subjectId: this.form.subjectId,
          title: this.form.title.trim(),
          description: this.form.description.trim(),
          dueDate: this.form.dueDate,
        });
      } else {
        await this.data.createTask({
          subjectId: this.form.subjectId,
          studentId: uid,
          title: this.form.title.trim(),
          description: this.form.description.trim() || undefined,
          dueDate: this.form.dueDate,
          completed: false,
          createdAt: Date.now(),
        });
      }
      this.selectedId.set(this.form.subjectId);
      this.showAdd.set(false);
      this.editingTask.set(null);
      await this.load();
    } catch (e: any) {
      this.formError.set(e?.message || (editing ? 'Failed to update task.' : 'Failed to add task.'));
    } finally {
      this.saving.set(false);
    }
  }
  remove(t: Task) { this.openMenuId.set(null); this.confirmTarget.set(t); }
  cancelDelete() { if (!this.deleting()) this.confirmTarget.set(null); }
  async confirmDelete() {
    const t = this.confirmTarget();
    if (!t) return;
    this.deleting.set(true);
    try {
      await this.data.deleteTask(t.id);
      this.confirmTarget.set(null);
      await this.load();
    } finally {
      this.deleting.set(false);
    }
  }

  @HostListener('document:click')
  onDocumentClick() { this.subjectsMenuOpen.set(false); this.openMenuId.set(null); }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.openMenuId()) this.openMenuId.set(null);
    else if (this.confirmTarget()) this.cancelDelete();
    else if (this.showAdd()) this.closeAdd();
    else this.subjectsMenuOpen.set(false);
  }

  private norm(s: string) { return (s || '').toLowerCase(); }
  private q() { return this.norm(this.query).trim(); }
  isTaskMatch(t: Task) {
    const q = this.q(); if (!q) return false;
    return this.norm(t.title).includes(q) || this.norm(t.description || '').includes(q);
  }
  isSubjectMatch(g: SubjectGroup) {
    const q = this.q(); if (!q) return false;
    return this.norm(g.code).includes(q) || this.norm(g.name).includes(q);
  }
  hasMatchingTask(subjectId: string) {
    const q = this.q(); if (!q) return false;
    return this.tasks().some(t => t.subjectId === subjectId && this.isTaskMatch(t));
  }
  matchCount() {
    const q = this.q(); if (!q) return 0;
    const taskMatches = this.tasks().filter(t => this.isTaskMatch(t)).length;
    const subjMatches = this.groups().filter(g => this.isSubjectMatch(g)).length;
    return taskMatches + subjMatches;
  }
  hl(text: string) {
    const raw = text || '';
    const q = this.q();
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    if (!q) return esc(raw);
    const idx = this.norm(raw).indexOf(q);
    if (idx < 0) return esc(raw);
    const before = raw.slice(0, idx);
    const match = raw.slice(idx, idx + q.length);
    const after = raw.slice(idx + q.length);
    return `${esc(before)}<mark class="hl">${esc(match)}</mark>${esc(after)}`;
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
    await this.data.setTaskCompleted(t.id, !t.completed);
    await this.load();
  }
}
