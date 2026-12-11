import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { Subject, Task } from '../../../core/models';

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
  <div class="head">
    <div class="head-actions" style="margin-left:auto">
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

  <div class="search-row">
    <div class="search-box">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
      <input type="search" [(ngModel)]="query" name="taskSearch" placeholder="Search subjects or tasks..." />
    </div>
    <small class="muted" *ngIf="query.trim()">{{matchCount()}} match{{matchCount() === 1 ? '' : 'es'}}</small>
  </div>

  <div class="board">
    <aside class="rail" aria-label="Subjects">
      <div class="rail-head">
        <span>Subjects</span>
        <small>{{groups().length}}</small>
      </div>
      <div class="rail-list" *ngIf="groups().length; else noSubjects">
        <button
          type="button"
          class="subject"
          *ngFor="let g of groups()"
          [class.on]="g.id === selectedId()"
          [class.match]="isSubjectMatch(g)"
          [class.dim]="query.trim() && !isSubjectMatch(g) && !hasMatchingTask(g.id)"
          (click)="selectedId.set(g.id)">
          <span class="subj-text">
            <strong [innerHTML]="hl(g.code)"></strong>
            <span [innerHTML]="hl(g.name)"></span>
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
          <div>
            <p class="eyebrow" [innerHTML]="hl(g.code)"></p>
            <h2 [innerHTML]="hl(g.name)"></h2>
            <p class="muted">{{g.open}} open · {{g.done}} completed</p>
          </div>
          <div class="progress" *ngIf="g.total">
            <span>{{g.pct}}%</span>
            <div class="track"><i [style.width.%]="g.pct" [style.background]="progressColor(g.pct)"></i></div>
          </div>
        </div>

        <ng-container *ngIf="activeTasks().length; else noTasks">
          <div class="task-group" *ngFor="let group of activeTasks()">
            <p class="group-title">{{group.label}}<span>{{group.items.length}}</span></p>
            <div class="task" *ngFor="let t of group.items" [class.match]="isTaskMatch(t)" [class.dim]="query.trim() && !isTaskMatch(t)">
              <label class="check">
                <input type="checkbox" [checked]="t.completed" (change)="toggle(t)" [attr.aria-label]="'Mark ' + t.title + (t.completed ? ' as not done' : ' as done')" />
                <span class="box"></span>
              </label>
              <div class="task-main">
                <strong [class.done]="t.completed" [innerHTML]="hl(t.title)"></strong>
                <small *ngIf="t.description" [innerHTML]="hl(t.description)"></small>
                <span>Due {{dueLabel(t.dueDate)}}</span>
              </div>
              <span class="chip" [class.late]="isOverdue(t)" [class.soon]="isSoon(t)" [class.done]="t.completed">{{statusText(t)}}</span>
              <button class="task-del" type="button" (click)="remove(t)" [attr.aria-label]="'Delete ' + t.title" title="Delete task">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M18 7l-1 13H7L6 7"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
              </button>
            </div>
          </div>
        </ng-container>
        <ng-template #noTasks>
          <div class="empty">{{query.trim() ? 'No matching tasks in this subject.' : 'No tasks for this subject yet. Use Add Task to create one.'}}</div>
        </ng-template>
      </ng-container>

      <ng-template #noSelection>
        <div class="empty">No subjects are mapped to {{course()}} {{year()}} yet. Ask an admin to add them in Subjects &amp; Curriculum.</div>
      </ng-template>
    </section>
  </div>

  <div class="modal-backdrop" *ngIf="showAdd()" (click)="closeAdd()">
    <div class="modal add-modal" role="dialog" aria-modal="true" aria-labelledby="addTaskTitle" (click)="$event.stopPropagation()">
      <div class="modal-header">
        <div class="head-copy">
          <h3 id="addTaskTitle">Add a task</h3>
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
            <button type="submit" class="btn btn-primary" [disabled]="saving()">{{saving() ? 'Saving...' : 'Add Task'}}</button>
          </div>
        </div>
      </form>
    </div>
  </div>
  `,
  styles: [`
    .head { display:flex; justify-content:space-between; align-items:flex-end; gap:1rem; margin-bottom:1rem; }
    .eyebrow { margin:0 0 .35rem; font-size:.68rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:#7c8ba1; }
    .head h1 { margin:0; font-size:1.55rem; letter-spacing:-.03em; color:#10233d; }
    .head .muted { margin:.35rem 0 0; font-size:.88rem; }
    .tally { display:flex; gap:1.4rem; padding:.55rem 1rem; border-left:1px solid #e3ebf6; }
    .tally div { display:flex; flex-direction:column; }
    .tally strong { font-size:1.3rem; line-height:1.1; color:#10233d; font-variant-numeric:tabular-nums; }
    .tally span { font-size:.68rem; color:#8a98ac; letter-spacing:.02em; }
    .tally .hot strong { color:#b3261e; }
    .head-actions { display:flex; align-items:center; gap:1rem; flex-wrap:wrap; }
    .add-btn { display:inline-flex; align-items:center; gap:.45rem; white-space:nowrap; }
    .add-btn svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; }

    .search-row { display:flex; align-items:center; gap:.75rem; margin-bottom:1rem; }
    .search-box { position:relative; flex:1; max-width:420px; }
    .search-box svg { position:absolute; left:.8rem; top:50%; transform:translateY(-50%); width:16px; height:16px; fill:none; stroke:#94a3b8; stroke-width:1.8; stroke-linecap:round; }
    .search-box input { width:100%; padding:.65rem .9rem .65rem 2.3rem; border:1px solid #d7e2f0; border-radius:10px; font:inherit; font-size:.88rem; background:#fff; }
    .search-box input:focus { outline:0; border-color:#93c5fd; box-shadow:0 0 0 3px rgba(37,99,235,.12); }

    .board { display:grid; grid-template-columns:280px 1fr; background:#fff; border:1px solid #e3ebf6; border-radius:16px; overflow:hidden; box-shadow:0 1px 2px rgba(15,23,42,.03); }
    .rail { background:#fbfcfe; border-right:1px solid #edf2f8; display:flex; flex-direction:column; min-width:0; }
    .rail-head { display:flex; align-items:center; justify-content:space-between; padding:.85rem 1rem .7rem; font-size:.68rem; font-weight:700; letter-spacing:.09em; text-transform:uppercase; color:#8a98ac; border-bottom:1px solid #eef2f8; }
    .rail-head small { font-size:.7rem; font-weight:700; letter-spacing:0; color:#9aa8bb; }
    .rail-list { overflow:auto; max-height:min(640px, calc(100vh - 290px)); }
    .subject { position:relative; display:flex; align-items:center; gap:.7rem; width:100%; padding:.7rem 1rem; border:0; border-bottom:1px solid #f0f4fa; background:none; text-align:left; cursor:pointer; transition:background .15s ease, opacity .15s ease; }
    .subject:last-child { border-bottom:0; }
    .subject:hover { background:#f5f9ff; }
    .subject::before { content:""; position:absolute; left:0; top:.55rem; bottom:.55rem; width:2px; border-radius:0 2px 2px 0; background:transparent; }
    .subject.on { background:#f3f8ff; }
    .subject.on::before { background:#2563eb; }
    .subject.dim { opacity:.45; }
    .subject.match .subj-text span, .subject.match .subj-text strong { color:#1d4ed8; }
    .subj-text { display:flex; flex-direction:column; min-width:0; flex:1; }
    .subj-text strong { font-size:.68rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#3563a8; }
    .subj-text span { font-size:.82rem; color:#334c6b; margin-top:.1rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .subject.on .subj-text span { color:#10233d; font-weight:600; }
    .badge { flex:0 0 auto; min-width:20px; height:20px; padding:0 .3rem; border-radius:6px; display:grid; place-items:center; font-size:.68rem; font-weight:700; background:#eef3fb; color:#5b708c; }
    .badge.hot { background:#fdeeec; color:#b3261e; }
    .badge.quiet { background:transparent; color:#b3c0d1; }
    .rail-empty { padding:1.5rem 1rem; font-size:.8rem; line-height:1.5; color:#8a98ac; }

    .detail { padding:1.35rem 1.6rem 1.5rem; min-width:0; }
    .detail-head { display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; padding-bottom:1rem; border-bottom:1px solid #eef2f8; }
    .detail-head h2 { margin:0; font-size:1.2rem; letter-spacing:-.02em; color:#10233d; }
    .detail-head .eyebrow { margin-bottom:.25rem; color:#3563a8; }
    .detail-head .muted { margin:.3rem 0 0; font-size:.8rem; }
    .progress { width:120px; flex:0 0 auto; text-align:right; }
    .progress span { font-size:.72rem; font-weight:700; color:#5b708c; font-variant-numeric:tabular-nums; }
    .track { margin-top:.35rem; height:5px; border-radius:99px; background:#e9eff8; overflow:hidden; }
    .track i { display:block; height:100%; border-radius:99px; transition:width .3s ease, background .3s ease; }

    .task-group { margin-top:1.05rem; }
    .group-title { display:flex; align-items:center; gap:.45rem; margin:0 0 .35rem; font-size:.66rem; font-weight:700; letter-spacing:.09em; text-transform:uppercase; color:#93a1b5; }
    .group-title span { font-size:.64rem; font-weight:700; letter-spacing:0; color:#a9b5c6; background:#f1f5fa; border-radius:5px; padding:.02rem .3rem; }
    .task { display:flex; align-items:flex-start; gap:.7rem; padding:.7rem 0; border-bottom:1px solid #f2f6fb; transition:opacity .15s ease; }
    .task:last-child { border-bottom:0; }
    .task.dim { opacity:.35; }
    .task.match { background:#f8fbff; margin:0 -.5rem; padding-left:.5rem; padding-right:.5rem; border-radius:8px; }
    .check { display:inline-flex; flex:0 0 auto; cursor:pointer; }
    .check input { position:absolute; opacity:0; width:0; height:0; }
    .check .box { width:17px; height:17px; margin-top:.15rem; border:1.5px solid #c3d2e6; border-radius:5px; background:#fff; display:grid; place-items:center; transition:background .15s ease, border-color .15s ease; }
    .check:hover .box { border-color:#93b8e8; }
    .check input:focus-visible + .box { outline:2px solid #93c5fd; outline-offset:2px; }
    .check input:checked + .box { background:#2563eb; border-color:#2563eb; }
    .check input:checked + .box::after { content:""; width:8px; height:4px; border-left:1.8px solid #fff; border-bottom:1.8px solid #fff; transform:rotate(-45deg) translate(1px,-1px); }
    .task-main { flex:1; min-width:0; display:flex; flex-direction:column; gap:.12rem; }
    .task-main strong { font-size:.88rem; font-weight:600; color:#182f4c; }
    .task-main strong.done { text-decoration:line-through; color:#93a1b5; font-weight:500; }
    .task-main small { font-size:.77rem; color:#7d8da3; line-height:1.45; }
    .task-main span { font-size:.73rem; color:#93a1b5; }
    .chip { flex:0 0 auto; margin-top:.1rem; padding:.18rem .45rem; border-radius:5px; font-size:.66rem; font-weight:700; letter-spacing:.02em; background:#f1f5fa; color:#5b708c; white-space:nowrap; }
    .chip.soon { background:#fdf6e6; color:#96650d; }
    .chip.late { background:#fdeeec; color:#b3261e; }
    .chip.done { background:transparent; color:#9aa9bd; font-weight:600; }
    .task-del { flex:0 0 auto; display:grid; place-items:center; width:28px; height:28px; margin-top:-.1rem; border:1px solid transparent; border-radius:7px; background:none; color:#a3b1c4; cursor:pointer; opacity:0; transition:opacity .15s ease, color .15s ease, background .15s ease, border-color .15s ease; }
    .task:hover .task-del, .task-del:focus-visible { opacity:1; }
    .task-del svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
    .task-del:hover { color:#b3261e; background:#fdf1ef; border-color:#f6d5d0; }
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
    :host ::ng-deep mark.hl { background:#fde68a; color:inherit; padding:0 .05em; border-radius:2px; }

    @media (max-width:900px){ .board{grid-template-columns:1fr;} .rail{border-right:0;border-bottom:1px solid #edf2f8;} .rail-list{max-height:250px;} .detail{padding:1.2rem 1.1rem 1.3rem;} }
    @media (max-width:700px){ .head{flex-direction:column;align-items:flex-start;} .head-actions{width:100%;justify-content:space-between;} .tally{padding-left:0;border-left:0;} .detail-head{flex-direction:column;} .progress{width:100%;text-align:left;} .search-box{max-width:none;} .task-del{opacity:1;} }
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
  saving = signal(false);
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
    const [matched, all, tasks] = await Promise.all([
      this.data.getSubjectsFor(profile.course, profile.yearLevel, profile.semester || '1st Semester'),
      this.data.getSubjects(),
      this.data.getTasks(uid),
    ]);
    this.subjects.set(matched); this.allSubjects.set(all); this.tasks.set(tasks);
    if (this.preselect && this.groups().some(g => g.id === this.preselect)) {
      this.selectedId.set(this.preselect);
    } else if (!this.groups().some(g => g.id === this.selectedId())) {
      this.selectedId.set(this.groups()[0]?.id || '');
    }
    this.preselect = '';
  }

  openAdd() {
    this.form = {
      subjectId: this.selectedId() || this.selectableSubjects()[0]?.id || '',
      title: '', description: '', dueDate: '',
    };
    this.formError.set('');
    this.showAdd.set(true);
  }
  closeAdd() { this.showAdd.set(false); this.formError.set(''); }
  async saveTask() {
    this.formError.set('');
    const uid = this.auth.profile()?.uid;
    if (!uid || !this.form.subjectId || !this.form.title.trim() || !this.form.dueDate) {
      this.formError.set('Subject, title, and due date are required.');
      return;
    }
    this.saving.set(true);
    try {
      await this.data.createTask({
        subjectId: this.form.subjectId,
        studentId: uid,
        title: this.form.title.trim(),
        description: this.form.description.trim() || undefined,
        dueDate: this.form.dueDate,
        completed: false,
        createdAt: Date.now(),
      });
      this.selectedId.set(this.form.subjectId);
      this.showAdd.set(false);
      await this.load();
    } catch (e: any) {
      this.formError.set(e?.message || 'Failed to add task.');
    } finally {
      this.saving.set(false);
    }
  }
  async remove(t: Task) {
    if (!confirm('Are you sure you want to delete this?')) return;
    await this.data.deleteTask(t.id);
    await this.load();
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
    await this.data.updateTask(t.id, { completed: !t.completed, completedAt: !t.completed ? Date.now() : undefined } as any);
    await this.load();
  }
}
