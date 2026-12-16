import { Component, HostListener, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { LoadingService } from '../../loading/loading.service';
import { ChibiBorderComponent } from './chibi-border.component';
import { Subject, Task, TaskPriority, TASK_PRIORITIES, calculateTaskStats, isApprovedEnrollment } from '../../../core/models';

interface SubjectGroup {
  id: string; code: string; name: string;
  total: number; open: number; done: number; overdue: number; pct: number;
}

@Component({
  selector: 'app-student-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule, ChibiBorderComponent],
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

  <div class="tasks-frame">
    <app-chibi-border />
    <div class="tasks-frame-inner">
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

        <div class="task-board" [class.filter-single]="taskFilter() !== 'all'" [class.filter-done]="taskFilter() === 'done'" [class.filter-todo]="taskFilter() === 'todo'">
          <div class="board-head">
            <div class="board-title">
              <span class="board-eyebrow">Workspace</span>
              <h3>Task Board</h3>
            </div>
            <div class="status-filter" (click)="$event.stopPropagation()">
              <span class="filter-label">Show</span>
              <button class="status-toggle" type="button" (click)="toggleStatusMenu()"
                [attr.aria-expanded]="statusMenuOpen()" aria-haspopup="listbox" aria-controls="statusMenu">
                <span class="status-dot" [class.done]="taskFilter() === 'done'"></span>
                {{statusFilterLabel()}}
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
              </button>
              <div class="status-menu" id="statusMenu" role="listbox" aria-label="Task status filter" [class.open]="statusMenuOpen()">
                <button class="status-option" type="button" role="option" *ngFor="let opt of statusOptions"
                  [class.on]="taskFilter() === opt.value" [attr.aria-selected]="taskFilter() === opt.value"
                  (click)="setTaskFilter(opt.value)">
                  {{opt.label}}
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>
                </button>
              </div>
            </div>
          </div>

          <div class="kanban">
            <section class="kanban-col todo-col" *ngIf="taskFilter() !== 'done'">
              <header class="col-head">
                <div class="col-title">
                  <span class="col-dot"></span>
                  <h4>To-Do</h4>
                  <span class="col-count">{{todoTasks().length}}</span>
                </div>
                <span class="col-sub">Open tasks</span>
              </header>
              <div class="card-stack" *ngIf="todoTasks().length; else todoEmpty">
                <ng-container *ngFor="let t of todoTasks(); let i = index">
                  <ng-template [ngTemplateOutlet]="taskCardTpl" [ngTemplateOutletContext]="{ $implicit: t, index: i }"></ng-template>
                </ng-container>
              </div>
              <ng-template #todoEmpty>
                <div class="col-empty">
                  <strong>No to-do tasks</strong>
                  <span>New tasks will appear here.</span>
                </div>
              </ng-template>
            </section>

            <section class="kanban-col done-col" *ngIf="taskFilter() !== 'todo'">
              <header class="col-head">
                <div class="col-title">
                  <span class="col-dot"></span>
                  <h4>Done</h4>
                  <span class="col-count">{{doneTasks().length}}</span>
                </div>
                <span class="col-sub">Completed</span>
              </header>
              <div class="card-stack" *ngIf="doneTasks().length; else doneEmpty">
                <ng-container *ngFor="let t of doneTasks(); let i = index">
                  <ng-template [ngTemplateOutlet]="taskCardTpl" [ngTemplateOutletContext]="{ $implicit: t, index: i }"></ng-template>
                </ng-container>
              </div>
              <ng-template #doneEmpty>
                <div class="col-empty">
                  <strong>No completed tasks yet</strong>
                  <span>Complete a task to move it here.</span>
                </div>
              </ng-template>
            </section>
          </div>

          <ng-template #taskCardTpl let-t let-i="index">
            <article class="task-card"
              [class.match]="isTaskMatch(t)"
              [class.dim]="query.trim() && !isTaskMatch(t)"
              [class.overdue]="isOverdue(t) && !t.completed"
              [class.done]="t.completed"
              [class.menu-open]="openMenuId() === t.id"
              [style.animation-delay.ms]="i * 45">
              <label class="check">
                <input type="checkbox" [checked]="t.completed" (change)="toggle(t)" [attr.aria-label]="'Mark ' + t.title + (t.completed ? ' as not done' : ' as done')" />
                <span class="box"></span>
              </label>
              <div class="task-main">
                <strong [class.done]="t.completed" [innerHTML]="hl(t.title)"></strong>
                <p class="task-desc" *ngIf="t.description" [innerHTML]="hl(t.description)"></p>
                <div class="task-meta">
                  <span class="priority-badge"
                    [class.high]="priorityOf(t) === 'High'"
                    [class.medium]="priorityOf(t) === 'Medium'"
                    [class.low]="priorityOf(t) === 'Low'"
                    [attr.title]="'Priority: ' + priorityOf(t)">{{priorityOf(t)}}</span>
                  <span class="due" [class.late]="isOverdue(t) && !t.completed">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M3.5 10h17"/></svg>
                    Due {{dueLabel(t.dueDate)}}{{t.dueTime ? ', ' + timeLabel(t) : ''}}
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
          </ng-template>
        </div>
      </ng-container>

      <ng-template #noSelection>
        <div class="empty">No subjects are mapped to {{course()}} {{year()}} yet. Ask an admin to add them in Subjects &amp; Curriculum.</div>
      </ng-template>

    </div>
  </div>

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
            <div class="field">
              <label for="taskTime">Due time</label>
              <input id="taskTime" [(ngModel)]="form.dueTime" name="taskTime" type="time" />
            </div>
            <div class="field">
              <label for="taskPriority">Priority</label>
              <select id="taskPriority" [(ngModel)]="form.priority" name="taskPriority">
                <option *ngFor="let p of priorityOptions" [value]="p">{{p}}</option>
              </select>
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
    :host { display:block; }
    .tasks-frame { --chibi-pad:70px; position:relative; isolation:isolate; padding:var(--chibi-pad); border-radius:28px; background:radial-gradient(460px 220px at 0% 0%, rgba(128,100,255,.24) 0%, transparent 66%), radial-gradient(460px 220px at 100% 100%, rgba(53,217,245,.11) 0%, transparent 62%), radial-gradient(360px 200px at 100% 0%, rgba(249,168,212,.08) 0%, transparent 64%), linear-gradient(180deg, #141633 0%, #0F1126 55%, #0D0F22 100%); border:1px solid rgba(128,100,255,.26); box-shadow:0 22px 50px rgba(8,10,28,.26), inset 0 1px 0 rgba(255,255,255,.05); animation:frame-in .5s cubic-bezier(.22,1,.36,1) backwards; }
    .tasks-frame-inner { position:relative; z-index:1; min-width:0; }
    .tasks-frame-inner > .empty { margin-top:0; }
    @keyframes frame-in { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:none; } }
    @media (max-width:1100px){ .tasks-frame{--chibi-pad:64px;} }
    @media (max-width:900px){ .tasks-frame{--chibi-pad:56px; border-radius:24px;} }
    @media (max-width:700px){ .tasks-frame{--chibi-pad:44px; border-radius:20px;} }
    @media (max-width:480px){ .tasks-frame{--chibi-pad:38px; border-radius:18px;} }
    @media (max-width:380px){ .tasks-frame{--chibi-pad:32px;} }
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

    .task-board { position:relative; isolation:isolate; margin-top:1.15rem; padding:1.1rem; border-radius:20px; color:#F5F3FF; background:radial-gradient(620px 260px at 0% 0%, rgba(128,100,255,.18) 0%, transparent 66%), radial-gradient(560px 240px at 100% 100%, rgba(53,217,245,.09) 0%, transparent 62%), #111326; border:1px solid rgba(128,100,255,.22); box-shadow:0 24px 54px rgba(8,10,28,.30), inset 0 1px 0 rgba(255,255,255,.04); animation:board-in .45s cubic-bezier(.22,1,.36,1) backwards; }
    .task-board::before { content:""; position:absolute; inset:0; z-index:-1; border-radius:inherit; pointer-events:none; background-image:linear-gradient(rgba(170,181,212,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(170,181,212,.045) 1px, transparent 1px); background-size:28px 28px; -webkit-mask-image:linear-gradient(180deg, rgba(0,0,0,.8), transparent 88%); mask-image:linear-gradient(180deg, rgba(0,0,0,.8), transparent 88%); }
    .board-head { position:relative; z-index:2; display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-bottom:1rem; padding:.15rem .2rem 0; }
    .board-title { min-width:0; }
    .board-eyebrow { display:inline-flex; align-items:center; gap:.45rem; font-size:.6rem; font-weight:800; letter-spacing:.16em; text-transform:uppercase; color:#35D9F5; }
    .board-eyebrow::before { content:""; width:18px; height:1px; background:#35D9F5; box-shadow:0 0 8px #35D9F5; }
    .board-title h3 { margin:.25rem 0 0; font-size:1.05rem; letter-spacing:-.02em; color:#F5F3FF; }
    .status-filter { position:relative; display:flex; align-items:center; gap:.5rem; flex:0 0 auto; }
    .filter-label { font-size:.62rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:#AAB5D4; }
    .status-toggle { display:inline-flex; align-items:center; gap:.45rem; padding:.42rem .62rem; border-radius:10px; border:1px solid rgba(128,100,255,.28); background:rgba(36,36,61,.65); color:#F5F3FF; font:inherit; font-size:.75rem; font-weight:700; cursor:pointer; transition:border-color .2s ease, background .2s ease, box-shadow .2s ease, transform .15s ease; }
    .status-toggle:hover, .status-toggle[aria-expanded="true"] { border-color:rgba(128,100,255,.62); background:rgba(128,100,255,.14); box-shadow:0 0 16px rgba(128,100,255,.14); }
    .status-toggle:active { transform:scale(.97); }
    .status-toggle:focus-visible { outline:2px solid #35D9F5; outline-offset:2px; }
    .status-dot { width:6px; height:6px; border-radius:50%; background:#8064FF; box-shadow:0 0 8px rgba(128,100,255,.85); }
    .status-dot.done { background:#54DEB5; box-shadow:0 0 8px rgba(84,222,181,.85); }
    .status-toggle svg { width:14px; height:14px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; transition:transform .25s cubic-bezier(.22,1,.36,1); }
    .status-toggle[aria-expanded="true"] svg { transform:rotate(180deg); }
    .status-menu { position:absolute; right:0; top:calc(100% + .4rem); z-index:60; min-width:152px; display:flex; flex-direction:column; gap:.15rem; padding:.35rem; border:1px solid rgba(128,100,255,.28); border-radius:12px; background:rgba(22,23,48,.98); box-shadow:0 18px 40px rgba(4,6,20,.55); transform-origin:top right; opacity:0; visibility:hidden; transform:translateY(-6px) scale(.97); pointer-events:none; transition:opacity .2s ease, transform .24s cubic-bezier(.22,1,.36,1), visibility .24s; }
    .status-menu.open { opacity:1; visibility:visible; transform:none; pointer-events:auto; }
    .status-option { display:flex; align-items:center; justify-content:space-between; gap:.5rem; width:100%; padding:.5rem .6rem; border:1px solid transparent; border-radius:8px; background:transparent; color:#D9DDF5; font:inherit; font-size:.78rem; font-weight:600; cursor:pointer; text-align:left; transition:background .15s ease, border-color .15s ease, color .15s ease; }
    .status-option:hover { background:rgba(128,100,255,.12); color:#F5F3FF; }
    .status-option.on { background:rgba(128,100,255,.18); border-color:rgba(128,100,255,.35); color:#fff; }
    .status-option:focus-visible { outline:2px solid #35D9F5; outline-offset:-1px; }
    .status-option svg { width:14px; height:14px; fill:none; stroke:#54DEB5; stroke-width:2.4; stroke-linecap:round; stroke-linejoin:round; opacity:0; }
    .status-option.on svg { opacity:1; }

    .kanban { position:relative; z-index:1; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; align-items:start; }
    .task-board.filter-single .kanban { grid-template-columns:minmax(0,1fr); }
    .kanban-col { min-width:0; padding:.95rem; border-radius:16px; border:1px solid rgba(170,181,212,.12); background:linear-gradient(180deg, rgba(36,36,61,.62) 0%, rgba(19,20,43,.72) 100%); box-shadow:inset 0 1px 0 rgba(255,255,255,.03); }
    .todo-col { border-color:rgba(128,100,255,.30); background:linear-gradient(180deg, rgba(128,100,255,.11) 0%, rgba(19,20,43,.76) 48%); box-shadow:inset 0 1px 0 rgba(255,255,255,.04), 0 0 30px rgba(128,100,255,.06); }
    .done-col { border-color:rgba(84,222,181,.22); background:linear-gradient(180deg, rgba(84,222,181,.08) 0%, rgba(19,20,43,.76) 48%); box-shadow:inset 0 1px 0 rgba(255,255,255,.03), 0 0 30px rgba(84,222,181,.04); }
    .col-head { display:flex; align-items:center; justify-content:space-between; gap:.75rem; padding:.15rem .2rem .85rem; margin-bottom:.85rem; border-bottom:1px solid rgba(170,181,212,.09); }
    .col-title { display:flex; align-items:center; gap:.55rem; min-width:0; }
    .col-dot { width:8px; height:8px; border-radius:50%; flex:0 0 auto; }
    .todo-col .col-dot { background:#8064FF; box-shadow:0 0 12px rgba(128,100,255,.85); }
    .done-col .col-dot { background:#54DEB5; box-shadow:0 0 12px rgba(84,222,181,.75); }
    .col-title h4 { margin:0; font-size:.82rem; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:#F5F3FF; }
    .col-count { flex:0 0 auto; min-width:24px; height:22px; padding:0 .42rem; border-radius:7px; display:grid; place-items:center; font-size:.68rem; font-weight:800; font-variant-numeric:tabular-nums; border:1px solid rgba(128,100,255,.28); background:rgba(128,100,255,.14); color:#D9D5FF; }
    .done-col .col-count { border-color:rgba(84,222,181,.26); background:rgba(84,222,181,.12); color:#54DEB5; }
    .col-sub { flex:0 0 auto; font-size:.66rem; font-weight:600; letter-spacing:.04em; color:#AAB5D4; }
    .card-stack { display:flex; flex-direction:column; gap:.75rem; }
    .col-empty { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.3rem; padding:1.55rem .85rem; text-align:center; border:1px dashed rgba(170,181,212,.2); border-radius:12px; background:rgba(17,19,38,.36); color:#AAB5D4; font-size:.76rem; line-height:1.5; }
    .col-empty strong { color:#F5F3FF; font-size:.82rem; }
    .task-card { position:relative; display:flex; align-items:flex-start; gap:.75rem; padding:.92rem .95rem; border-radius:14px; border:1px solid rgba(128,100,255,.28); background:linear-gradient(145deg, #2A2A46 0%, #24243D 56%, #1E1E36 100%); box-shadow:0 8px 20px rgba(4,6,20,.28), inset 0 1px 0 rgba(255,255,255,.04); color:#F5F3FF; animation:card-in .45s cubic-bezier(.22,1,.36,1) backwards; transition:transform .25s ease, border-color .25s ease, box-shadow .25s ease, opacity .25s ease; }
    .todo-col .task-card:hover { transform:translateY(-4px); border-color:rgba(128,100,255,.65); box-shadow:0 16px 32px rgba(4,6,20,.42), 0 0 0 1px rgba(128,100,255,.14), 0 0 26px rgba(128,100,255,.18); }
    .done-col .task-card { border-color:rgba(84,222,181,.22); background:linear-gradient(145deg, #272B45 0%, #23273F 56%, #1D2138 100%); }
    .done-col .task-card:hover { transform:translateY(-4px); border-color:rgba(84,222,181,.5); box-shadow:0 16px 32px rgba(4,6,20,.42), 0 0 24px rgba(84,222,181,.14); }
    .task-card.overdue { box-shadow:inset 3px 0 0 rgba(255,130,151,.8), 0 8px 20px rgba(4,6,20,.28); }
    .task-card.overdue:hover { box-shadow:inset 3px 0 0 rgba(255,130,151,.85), 0 16px 32px rgba(4,6,20,.42), 0 0 24px rgba(255,130,151,.12); }
    .task-card.dim { opacity:.32; }
    .task-card.match { border-color:rgba(53,217,245,.62); box-shadow:0 0 0 1px rgba(53,217,245,.18), 0 0 22px rgba(53,217,245,.12); }
    .task-card.menu-open { z-index:25; }
    .check { display:inline-flex; flex:0 0 auto; cursor:pointer; margin-top:.05rem; }
    .check input { position:absolute; opacity:0; width:0; height:0; }
    .check .box { position:relative; width:20px; height:20px; border:1.5px solid rgba(170,181,212,.5); border-radius:7px; background:rgba(17,19,38,.55); display:grid; place-items:center; transition:background .22s ease, border-color .22s ease, box-shadow .22s ease, transform .18s ease; }
    .check:hover .box { border-color:#8064FF; box-shadow:0 0 12px rgba(128,100,255,.32); }
    .check:active .box { transform:scale(.9); }
    .check input:focus-visible + .box { outline:2px solid #35D9F5; outline-offset:2px; }
    .check input:checked + .box { background:linear-gradient(135deg, #54DEB5, #2BB890); border-color:#54DEB5; box-shadow:0 0 14px rgba(84,222,181,.42); animation:check-pop .35s cubic-bezier(.34,1.56,.64,1); }
    .check .box::after { content:""; width:9px; height:5px; border-left:2px solid #0B1C1A; border-bottom:2px solid #0B1C1A; transform:rotate(-45deg) scale(0); transition:transform .2s cubic-bezier(.34,1.56,.64,1); }
    .check input:checked + .box::after { transform:rotate(-45deg) scale(1); }
    .task-main { flex:1; min-width:0; display:flex; flex-direction:column; gap:.35rem; }
    .task-main strong { font-size:.9rem; font-weight:700; line-height:1.38; letter-spacing:-.005em; color:#F5F3FF; overflow-wrap:anywhere; text-transform:uppercase; }
    .task-main strong.done { text-decoration:line-through; text-decoration-color:rgba(170,181,212,.65); color:#AAB5D4; font-weight:700; }
    .task-desc { margin:0; font-size:.78rem; line-height:1.5; color:#AAB5D4; overflow-wrap:anywhere; }
    .task-meta { display:flex; align-items:center; gap:.45rem; flex-wrap:wrap; margin-top:.1rem; }
    .priority-badge { display:inline-flex; align-items:center; gap:.28rem; padding:.18rem .5rem; border-radius:999px; border:1px solid transparent; font-size:.61rem; font-weight:800; letter-spacing:.04em; text-transform:uppercase; white-space:nowrap; }
    .priority-badge::before { content:""; width:5px; height:5px; border-radius:50%; background:currentColor; box-shadow:0 0 8px currentColor; }
    .priority-badge.high { color:#FF8297; background:rgba(255,130,151,.13); border-color:rgba(255,130,151,.36); }
    .priority-badge.medium { color:#FFD166; background:rgba(255,209,102,.12); border-color:rgba(255,209,102,.34); }
    .priority-badge.low { color:#66C9FF; background:rgba(102,201,255,.12); border-color:rgba(102,201,255,.34); }
    .due { display:inline-flex; align-items:center; gap:.28rem; font-size:.7rem; color:#AAB5D4; white-space:nowrap; }
    .due svg { width:13px; height:13px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
    .due.late { color:#FF8297; font-weight:600; }
    .chip { flex:0 0 auto; padding:.18rem .45rem; border-radius:5px; font-size:.63rem; font-weight:800; letter-spacing:.02em; background:rgba(170,181,212,.10); color:#AAB5D4; white-space:nowrap; }
    .chip.soon { background:rgba(255,209,102,.11); color:#FFD166; }
    .chip.late { background:rgba(255,130,151,.12); color:#FF8297; }
    .chip.done { background:rgba(84,222,181,.12); color:#54DEB5; }
    .task-menu-wrap { position:relative; flex:0 0 auto; }
    .task-more { display:grid; place-items:center; width:28px; height:28px; border:1px solid transparent; border-radius:8px; background:transparent; color:#AAB5D4; cursor:pointer; opacity:.7; transition:opacity .15s ease, color .15s ease, background .15s ease, border-color .15s ease, transform .15s ease; }
    .task-card:hover .task-more, .task-more:focus-visible, .task-more[aria-expanded="true"] { opacity:1; }
    .task-more svg { width:16px; height:16px; fill:currentColor; stroke:none; }
    .task-more:hover, .task-more[aria-expanded="true"] { color:#fff; background:rgba(128,100,255,.18); border-color:rgba(128,100,255,.4); }
    .task-more:active { transform:scale(.92); }
    .task-more:focus-visible { outline:2px solid #35D9F5; outline-offset:2px; }
    .task-menu { position:absolute; right:0; top:calc(100% + .25rem); z-index:30; min-width:136px; display:flex; flex-direction:column; gap:.12rem; padding:.3rem; border:1px solid rgba(128,100,255,.28); border-radius:11px; background:#1C1D38; box-shadow:0 18px 40px rgba(4,6,20,.55); opacity:0; visibility:hidden; transform:translateY(-5px) scale(.97); transform-origin:top right; pointer-events:none; transition:opacity .18s ease, transform .22s cubic-bezier(.22,1,.36,1), visibility .22s; }
    .task-menu.open { opacity:1; visibility:visible; transform:none; pointer-events:auto; }
    .task-menu-item { display:flex; align-items:center; gap:.5rem; width:100%; padding:.48rem .58rem; border:0; border-radius:8px; background:none; font:inherit; font-size:.8rem; font-weight:600; color:#D9DDF5; cursor:pointer; text-align:left; transition:background .14s ease, color .14s ease; }
    .task-menu-item svg { width:14px; height:14px; flex:0 0 auto; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .task-menu-item:hover { background:rgba(128,100,255,.14); color:#F5F3FF; }
    .task-menu-item.danger { color:#FF8297; }
    .task-menu-item.danger:hover { background:rgba(255,130,151,.12); color:#FF8297; }
    .task-menu-item:focus-visible { outline:2px solid #35D9F5; outline-offset:-1px; }
    @keyframes board-in { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:none; } }
    @keyframes card-in { from { opacity:0; transform:translateY(12px) scale(.985); } to { opacity:1; transform:none; } }
    @keyframes check-pop { 0% { transform:scale(.86); } 55% { transform:scale(1.12); } 100% { transform:scale(1); } }
    @keyframes overlay-fade { from { opacity:0; } to { opacity:1; } }
    @keyframes modal-pop { from { opacity:0; transform:translateY(10px) scale(.96); } to { opacity:1; transform:none; } }
    .empty { margin-top:1rem; padding:1.5rem 1.2rem; text-align:center; font-size:.82rem; line-height:1.55; color:#8a98ac; border:1px dashed #d3e0f2; border-radius:12px; background:#fbfdff; }
    .add-modal { width:min(600px, 100%); max-height:calc(100dvh - 2.5rem); display:flex; flex-direction:column; overflow:hidden; }
    .add-modal form { display:flex; flex-direction:column; min-height:0; }
    .add-modal .modal-header { padding:1.4rem 1.6rem 1.15rem; }
    .head-copy .eyebrow { margin:0 0 .3rem; font-size:.63rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:#5b7fb5; }
    .head-copy h3 { margin:0; font-size:1.3rem; letter-spacing:-.02em; color:#10233d; }
    .head-copy .muted { margin:.35rem 0 0; font-size:.84rem; line-height:1.45; color:#7d8da3; }
    .add-modal .modal-body { display:flex; flex-direction:column; gap:1.1rem; padding:1.4rem 1.6rem 1.5rem; overflow-y:auto; }
    .form-row { display:grid; grid-template-columns:1fr 1fr; gap:1rem; align-items:start; }
    .modal-backdrop { position:fixed; inset:0; z-index:9999; display:flex; align-items:center; justify-content:center; padding:1.25rem; background:rgba(5,7,20,.72); backdrop-filter:blur(5px); -webkit-backdrop-filter:blur(5px); animation:overlay-fade .2s ease both; }
    .modal { animation:modal-pop .26s cubic-bezier(.22,1,.36,1) both; }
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

    @media (max-width:900px){ .subject-hero{flex-direction:column;align-items:flex-start;} .hero-progress{width:100%;text-align:left;} .toolbar-right{width:100%;margin-left:0;justify-content:space-between;} .task-board{padding:.95rem;} .kanban{gap:.85rem;} }
    @media (max-width:700px){ .toolbar{flex-direction:column;align-items:stretch;} .search-box{max-width:none;flex:0 0 auto;} .subject-picker{width:100%;max-width:none;flex:0 0 auto;} .tally{padding-left:0;border-left:0;} .task-more{opacity:1;} }
    @media (max-width:720px){
      .kanban { grid-template-columns:1fr; }
      .task-board { padding:.8rem; border-radius:16px; }
      .kanban-col { padding:.8rem; }
      .card-stack { gap:.65rem; }
    }
    @media (max-width:600px){
      .form-row { grid-template-columns:1fr; gap:1.1rem; }
      .add-modal .modal-footer { flex-direction:column-reverse; align-items:stretch; }
      .foot-actions { display:grid; grid-template-columns:1fr 1fr; }
      .board-head { flex-wrap:wrap; }
      .status-filter { margin-left:auto; }
      .task-card { padding:.85rem .85rem; gap:.65rem; }
      .col-sub { display:none; }
    }
    @media (max-width:420px){
      .board-head { align-items:flex-start; flex-direction:column; }
      .status-filter { margin-left:0; width:100%; justify-content:space-between; }
      .task-meta { gap:.35rem; }
    }
    @media (prefers-reduced-motion: reduce){
      .tasks-frame, .task-board, .task-card, .check input:checked + .box, .modal-backdrop, .modal { animation:none !important; animation-delay:0ms !important; }
      .task-card, .check .box, .task-more, .status-toggle { transition:none !important; }
    }
    /* ===== Light task board ===== */
    .tasks-frame { background:radial-gradient(70% 45% at 55% 100%, rgba(29,70,168,.9) 0%, transparent 70%), radial-gradient(45% 55% at 100% 85%, rgba(49,35,122,.9) 0%, transparent 70%), radial-gradient(40% 40% at 0% 35%, rgba(22,50,126,.9) 0%, transparent 70%), linear-gradient(180deg,#121c42 0%,#152459 55%,#16295f 100%); }
    .task-board { color:#172554; background:#fff; border:2px solid #93b4f8; box-shadow:0 8px 24px rgba(23,37,84,.06); }
    .task-board::before { display:none; }
    .board-title h3, .col-title h4, .col-empty strong, .task-main strong { color:#172554; }
    .board-eyebrow { color:#2563eb; }
    .board-eyebrow::before { background:#2563eb; box-shadow:none; }
    .filter-label, .col-sub, .due, .task-desc, .task-more, .task-main strong.done { color:#52627a; }
    .col-sub, .due, .chip, .priority-badge, .filter-label { font-size:.75rem; }
    .kanban-col, .todo-col, .done-col { background:#edf4ff; border-color:#bfd5ff; box-shadow:none; }
    .done-col { border-color:#bfd5ff; }
    .task-card, .done-col .task-card { background:#fff; border-color:#cfe0ff; box-shadow:0 4px 12px rgba(23,37,84,.07); color:#172554; }
    .todo-col .task-card:hover, .done-col .task-card:hover { border-color:#93c5fd; box-shadow:0 10px 22px rgba(23,37,84,.12); }
    .task-card.overdue, .task-card.overdue:hover { box-shadow:inset 3px 0 0 #dc2626, 0 4px 12px rgba(23,37,84,.07); }
    .check .box { background:#fff; border-color:#94a3b8; }
    .status-toggle, .status-menu, .task-menu, .col-empty { background:#fff; border-color:#d8e2f2; color:#172554; }
    .status-option, .task-menu-item { color:#334155; }
    .status-toggle:hover, .status-toggle[aria-expanded="true"], .status-option:hover, .status-option.on, .task-menu-item:hover, .task-more:hover, .task-more[aria-expanded="true"] { background:#eaf2fe; border-color:#bfd7f5; color:#1d4ed8; }
    .col-count { color:#1d4ed8; background:#dbeafe; border-color:#bfdbfe; }
    .done-col .col-count { color:#047857; background:#d1fae5; border-color:#a7f3d0; }
    .todo-col .col-dot, .status-dot { background:#2563eb; box-shadow:none; }
    .priority-badge.high { color:#b91c1c; background:#fef2f2; border-color:#fecaca; }
    .priority-badge.medium { color:#92400e; background:#fffbeb; border-color:#fde68a; }
    .priority-badge.low { color:#1d4ed8; background:#eff6ff; border-color:#bfdbfe; }
    .chip { background:#f1f5f9; color:#475569; }
    .chip.soon { background:#fef3c7; color:#92400e; }
    .chip.late, .due.late { color:#b91c1c; }
    .chip.late { background:#fee2e2; }
    .chip.done { background:#d1fae5; color:#047857; }
  `]
})
export class StudentTasksComponent implements OnInit, OnDestroy {
  subjects = signal<Subject[]>([]);
  allSubjects = signal<Subject[]>([]);
  tasks = signal<Task[]>([]);
  private taskUnsub?: () => void;
  private watchUid = '';
  selectedId = signal('');
  subjectsMenuOpen = signal(false);
  private querySig = signal('');
  get query() { return this.querySig(); }
  set query(v: string) { this.querySig.set(v ?? ''); }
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
      const stats = calculateTaskStats(ts);
      return {
        id: s.id, code: s.code, name: s.name,
        total: stats.total, open: stats.todo, done: stats.done, overdue: stats.overdue,
        pct: stats.pct,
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
  priorityOptions = TASK_PRIORITIES;
  form: { subjectId: string; title: string; description: string; dueDate: string; dueTime: string; priority: TaskPriority } = { subjectId: '', title: '', description: '', dueDate: '', dueTime: '', priority: 'Medium' };
  taskFilter = signal<'all' | 'todo' | 'done'>('all');
  statusMenuOpen = signal(false);
  statusOptions: { value: 'all' | 'todo' | 'done'; label: string }[] = [
    { value: 'all', label: 'All tasks' },
    { value: 'todo', label: 'To-Do' },
    { value: 'done', label: 'Done' },
  ];
  statusFilterLabel = computed(() => this.statusOptions.find(o => o.value === this.taskFilter())?.label || 'All tasks');
  private preselect = '';
  private priorityRank: Record<TaskPriority, number> = { High: 0, Medium: 1, Low: 2 };

  private searchFirst(a: Task, b: Task): number {
    if (!this.q()) return 0;
    const am = this.isTaskMatch(a), bm = this.isTaskMatch(b);
    return am === bm ? 0 : (am ? -1 : 1);
  }
  todoTasks = computed<Task[]>(() => {
    const byDate = (a: Task, b: Task) => this.dueAt(a) - this.dueAt(b);
    return this.tasks()
      .filter(t => t.subjectId === this.selectedId() && !t.completed)
      .sort((a, b) => this.searchFirst(a, b) || byDate(a, b) || this.priorityRank[this.priorityOf(a)] - this.priorityRank[this.priorityOf(b)]);
  });
  doneTasks = computed<Task[]>(() => this.tasks()
    .filter(t => t.subjectId === this.selectedId() && t.completed)
    .sort((a, b) => this.searchFirst(a, b) || (b.completedAt || 0) - (a.completedAt || 0)));

  constructor(public auth: AuthService, private data: DataService, private route: ActivatedRoute, private loadingService: LoadingService) {}
  async ngOnInit() {
    this.preselect = this.route.snapshot.queryParamMap.get('subject') || '';
    await this.load();
    this.loadingService.complete();
  }
  async load() {
    const profile = this.auth.studentProfile();
    const uid = this.auth.profile()?.uid;
    if (!profile || !uid) return;
    const [matched, all, enrollments] = await Promise.all([
      this.data.getSubjectsFor(profile.course, profile.yearLevel, profile.semester || '1st Semester'),
      this.data.getSubjects(),
      this.data.getEnrollments(uid).catch(() => []),
    ]);
    const enrolledIds = new Set(enrollments.filter(isApprovedEnrollment).map(e => e.subjectId));
    this.subjects.set(matched.filter(s => enrolledIds.has(s.id)));
    this.allSubjects.set(all);
    this.watchTasks(uid);
    this.syncSelection();
  }
  private watchTasks(uid: string) {
    if (this.watchUid === uid && this.taskUnsub) return;
    this.taskUnsub?.();
    this.watchUid = uid;
    this.taskUnsub = this.data.watchTasks(uid, tasks => {
      this.tasks.set(tasks);
      this.syncSelection();
    }, () => { /* keep the last loaded tasks if the listener fails */ });
  }
  private syncSelection() {
    if (this.preselect && this.groups().some(g => g.id === this.preselect)) {
      this.selectedId.set(this.preselect);
      this.preselect = '';
      return;
    }
    if (!this.groups().some(g => g.id === this.selectedId())) {
      this.selectedId.set(this.groups()[0]?.id || '');
    }
  }
  ngOnDestroy() { this.taskUnsub?.(); }

  selectSubject(subjectId: string) {
    this.selectedId.set(subjectId);
    this.subjectsMenuOpen.set(false);
    this.statusMenuOpen.set(false);
    this.taskFilter.set('all');
  }
  toggleStatusMenu() {
    this.subjectsMenuOpen.set(false);
    this.openMenuId.set(null);
    this.statusMenuOpen.update(v => !v);
  }
  setTaskFilter(value: 'all' | 'todo' | 'done') {
    this.taskFilter.set(value);
    this.statusMenuOpen.set(false);
  }
  openAdd() {
    this.subjectsMenuOpen.set(false);
    this.statusMenuOpen.set(false);
    this.openMenuId.set(null);
    this.editingTask.set(null);
    this.form = {
      subjectId: this.selectedId() || this.selectableSubjects()[0]?.id || '',
      title: '', description: '', dueDate: '', dueTime: '', priority: 'Medium',
    };
    this.formError.set('');
    this.showAdd.set(true);
  }
  openEdit(t: Task) {
    this.openMenuId.set(null);
    this.subjectsMenuOpen.set(false);
    this.statusMenuOpen.set(false);
    this.editingTask.set(t);
    this.form = {
      subjectId: t.subjectId,
      title: t.title,
      description: t.description || '',
      dueDate: t.dueDate,
      dueTime: t.dueTime || '',
      priority: this.priorityOf(t),
    };
    this.formError.set('');
    this.showAdd.set(true);
  }
  closeAdd() { this.showAdd.set(false); this.editingTask.set(null); this.formError.set(''); }
  toggleMenu(id: string) {
    this.subjectsMenuOpen.set(false);
    this.statusMenuOpen.set(false);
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
          dueTime: this.form.dueTime,
          priority: this.form.priority,
        });
      } else {
        await this.data.createTask({
          subjectId: this.form.subjectId,
          studentId: uid,
          title: this.form.title.trim(),
          description: this.form.description.trim(),
          dueDate: this.form.dueDate,
          dueTime: this.form.dueTime,
          completed: false,
          priority: this.form.priority,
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
  onDocumentClick() { this.subjectsMenuOpen.set(false); this.statusMenuOpen.set(false); this.openMenuId.set(null); }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.openMenuId()) this.openMenuId.set(null);
    else if (this.statusMenuOpen()) this.statusMenuOpen.set(false);
    else if (this.confirmTarget()) this.cancelDelete();
    else if (this.showAdd()) this.closeAdd();
    else this.subjectsMenuOpen.set(false);
  }

  priorityOf(t: Task): TaskPriority {
    return t.priority === 'High' || t.priority === 'Medium' || t.priority === 'Low' ? t.priority : 'Medium';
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
    return (text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  private dueAt(t: Task) { return new Date(`${t.dueDate}T${t.dueTime || '23:59:59'}`).getTime(); }
  timeLabel(t: Task) { return new Date(this.dueAt(t)).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); }
  isOverdue(t: Task) { return !t.completed && this.dueAt(t) < Date.now(); }
  isSoon(t: Task) {
    if (t.completed) return false;
    const left = this.dueAt(t) - Date.now();
    return left >= 0 && left <= 24 * 60 * 60 * 1000;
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
    if (days === 0) return this.isOverdue(t) ? 'Late' : 'Due today';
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
  }
}