import { Component, HostListener, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../../core/services/data.service';
import { AuthService } from '../../../core/services/auth.service';
import { COURSES, SEMESTERS, Semester, Subject, YEAR_LEVELS } from '../../../core/models';

type SubjectDraftRow = { entry: string; description: string };
type SemesterDraft = { semester: Semester; rows: SubjectDraftRow[] };

@Component({
  selector: 'app-admin-subjects',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="layout">
    <aside class="rail-card card">
      <div class="rail-head"><span>Courses</span><small>{{courses.length}}</small></div>
      <div class="rail-tools">
        <div class="course-picker" (click)="$event.stopPropagation()">
          <button class="course-picker-toggle" type="button"
            (click)="toggleCourseMenu()"
            [attr.aria-expanded]="courseMenuOpen()"
            aria-haspopup="listbox"
            aria-controls="adminCourseMenu">
            <span class="cp-current">{{selectedCourse()}}</span>
            <span class="cp-count">{{subjectCount(selectedCourse())}}</span>
            <svg class="cp-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <div class="course-menu" id="adminCourseMenu" role="listbox" aria-label="Select course" [class.open]="courseMenuOpen()">
            <div class="course-menu-inner">
              <div class="course-menu-list">
                <button type="button" class="course-option" role="option"
                  *ngFor="let c of courses"
                  [class.on]="selectedCourse()===c"
                  [attr.aria-selected]="selectedCourse()===c"
                  (click)="selectCourseFromMenu(c)">
                  <span class="co-name">{{c}}</span>
                  <span class="rail-badge">{{subjectCount(c)}}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>

    <section class="card detail-card">
      <div class="detail-head">
        <div>
          <h2>{{selectedCourse()}}</h2>
          <p class="muted">
            {{subjectCount(selectedCourse())}} subject{{subjectCount(selectedCourse())===1?'':'s'}} total
            · {{countSemester(selectedCourse(),'1st Semester')}} in 1st Sem
            · {{countSemester(selectedCourse(),'2nd Semester')}} in 2nd Sem
          </p>
        </div>
        <button class="btn btn-primary btn-sm" type="button" (click)="openForm()">+ Add Subject</button>
      </div>

      <div class="toolbar">
        <div class="filter-row">
        <div class="filter-group">
          <span class="filter-label">Year level</span>
          <div class="filter-picker" (click)="$event.stopPropagation()">
            <button class="picker-toggle" type="button"
              (click)="toggleYearMenu()"
              [attr.aria-expanded]="yearMenuOpen()"
              aria-haspopup="listbox"
              aria-controls="adminYearMenu">
              <span class="picker-current">{{selectedYear()}}</span>
              <span class="picker-count">{{selectedYear()==='All' ? subjectCount(selectedCourse()) : subjectCountByYear(selectedCourse(), selectedYear())}}</span>
              <svg class="picker-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </button>
            <div class="picker-menu" id="adminYearMenu" role="listbox" aria-label="Filter by year level" [class.open]="yearMenuOpen()">
              <div class="picker-menu-inner">
                <div class="picker-menu-list">
                  <button type="button" class="filter-option" role="option"
                    [class.on]="selectedYear()==='All'"
                    [attr.aria-selected]="selectedYear()==='All'"
                    (click)="selectYear('All')">
                    <span class="opt-label">All</span>
                    <span class="opt-count">{{subjectCount(selectedCourse())}}</span>
                  </button>
                  <button type="button" class="filter-option" role="option"
                    *ngFor="let y of years"
                    [class.on]="selectedYear()===y"
                    [attr.aria-selected]="selectedYear()===y"
                    (click)="selectYear(y)">
                    <span class="opt-label">{{y}}</span>
                    <span class="opt-count">{{subjectCountByYear(selectedCourse(), y)}}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="filter-group">
          <span class="filter-label">Semester</span>
          <div class="filter-picker" (click)="$event.stopPropagation()">
            <button class="picker-toggle" type="button"
              (click)="toggleSemesterMenu()"
              [attr.aria-expanded]="semesterMenuOpen()"
              aria-haspopup="listbox"
              aria-controls="adminSemesterMenu">
              <span class="picker-current">{{selectedSemester()}}</span>
              <span class="picker-count">{{selectedSemester()==='All' ? subjectCount(selectedCourse()) : countSemester(selectedCourse(), selectedSemester())}}</span>
              <svg class="picker-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </button>
            <div class="picker-menu" id="adminSemesterMenu" role="listbox" aria-label="Filter by semester" [class.open]="semesterMenuOpen()">
              <div class="picker-menu-inner">
                <div class="picker-menu-list">
                  <button type="button" class="filter-option" role="option"
                    [class.on]="selectedSemester()==='All'"
                    [attr.aria-selected]="selectedSemester()==='All'"
                    (click)="selectSemester('All')">
                    <span class="opt-label">All</span>
                    <span class="opt-count">{{subjectCount(selectedCourse())}}</span>
                  </button>
                  <button type="button" class="filter-option" role="option"
                    *ngFor="let s of semesters"
                    [class.on]="selectedSemester()===s"
                    [attr.aria-selected]="selectedSemester()===s"
                    (click)="selectSemester(s)">
                    <span class="opt-label">{{s}}</span>
                    <span class="opt-count">{{countSemester(selectedCourse(), s)}}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
        <div class="search-box">
          <input type="search" [(ngModel)]="subjectSearch" placeholder="Search code or name…" aria-label="Search subjects" />
        </div>
      </div>

      <div class="empty" *ngIf="loading()">Loading subjects…</div>

      <div class="empty state" *ngIf="!loading() && !filteredSubjects().length">
        <strong>No subjects match these filters.</strong>
      </div>

      <div class="group-list" *ngIf="filteredSubjects().length">
        <section class="year-group" *ngFor="let g of groupedFiltered()">
          <header class="group-head">
            <span class="group-pill">{{g.year}}</span>
            <span class="group-count">{{g.semesters.reduce((n,s)=>n+s.items.length,0)}} subject{{g.semesters.reduce((n,s)=>n+s.items.length,0)===1?'':'s'}}</span>
          </header>
          <div class="sem-columns">
            <div class="sem-block" *ngFor="let sm of g.semesters">
              <div class="sem-head">
                <span class="sem-pill">{{sm.sem}}</span>
                <span class="sem-count">{{sm.items.length}}</span>
              </div>
              <div class="subject-row" *ngFor="let s of sm.items">
                <div class="sr-main">
                  <div class="sr-top">
                    <strong class="sr-code">{{s.code}}</strong>
                    <span class="sr-name">{{s.name}}</span>
                  </div>
                  <p *ngIf="s.description" class="muted sr-desc">{{s.description}}</p>
                </div>
                <div class="row-menu" (click)="$event.stopPropagation()">
                  <button class="menu-btn" type="button" (click)="toggleMenu(s.id)" [attr.aria-expanded]="menuOpen()===s.id" aria-label="Subject actions">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>
                  </button>
                  <div class="menu-pop" *ngIf="menuOpen()===s.id">
                    <button class="menu-item" type="button" (click)="openEdit(s)">Edit</button>
                    <button class="menu-item danger" type="button" (click)="askDelete(s)">Delete</button>
                  </div>
                </div>
              </div>
              <div class="sem-empty" *ngIf="!sm.items.length">No subjects in this semester.</div>
            </div>
          </div>
        </section>
      </div>
    </section>
  </div>

  <div class="modal-backdrop" *ngIf="formOpen()" (click)="closeForm()">
    <div class="modal modal-form modal-bulk" (click)="$event.stopPropagation()">
      <button class="modal-close" type="button" aria-label="Close" (click)="closeForm()" [disabled]="saving()">✕</button>
      <div class="modal-head">
        <div>
          <h3>Add Subjects by Semester</h3>
        </div>
      </div>

      <form (ngSubmit)="create()" class="bulk-form">
        <div class="bulk-context">
          <div class="field">
            <label>Course</label>
            <select [(ngModel)]="bulk.course" name="bulkCourse">
              <option *ngFor="let c of courses" [value]="c">{{c}}</option>
            </select>
          </div>
          <div class="field">
            <label>Year Level</label>
            <select [(ngModel)]="bulk.yearLevel" name="bulkYear">
              <option *ngFor="let y of years" [value]="y">{{y}}</option>
            </select>
          </div>
        </div>

        <div class="bulk-note">
          <span>Add several rows per semester — blank rows are ignored. Type the code and name together, like <strong>CS301 - Data Structures</strong>.</span>
          <span class="bulk-total">{{draftTotal()}} subject{{draftTotal()===1?'':'s'}} ready</span>
        </div>

        <div class="semester-stack">
          <section class="semester-card" *ngFor="let sem of draft; let si = index">
            <header class="semester-head">
              <div class="semester-title">
                <strong>{{sem.semester}}</strong>
                <span>{{existingCount(sem.semester)}} existing</span>
              </div>
              <button class="btn btn-outline btn-sm" type="button" (click)="addRow(si)">+ Add row</button>
            </header>

            <div class="draft-grid draft-grid-labels" aria-hidden="true">
              <span>Code and subject name</span><span>Description (optional)</span><span></span>
            </div>

            <div class="draft-grid" *ngFor="let row of sem.rows; let ri = index">
              <input [(ngModel)]="row.entry" [name]="'entry_' + si + '_' + ri" placeholder="e.g. CS301 - Data Structures" aria-label="Subject code and name" />
              <input [(ngModel)]="row.description" [name]="'desc_' + si + '_' + ri" placeholder="Optional" aria-label="Description" />
              <button class="row-remove" type="button" (click)="removeRow(si, ri)" [disabled]="sem.rows.length === 1" aria-label="Remove subject row">✕</button>
            </div>
          </section>
        </div>

        <p class="error" *ngIf="error()">{{error()}}</p>

        <div class="modal-actions">
          <button class="btn btn-ghost" type="button" (click)="closeForm()" [disabled]="saving()">Cancel</button>
          <button class="btn btn-primary" type="submit" [disabled]="saving()">{{saving() ? 'Adding subjects...' : 'Add all subjects'}}</button>
        </div>
      </form>
    </div>
  </div>

  <div class="modal-backdrop" *ngIf="editTarget() as s" (click)="closeEdit()">
    <div class="modal modal-form modal-edit" role="dialog" aria-modal="true" aria-labelledby="editSubjectTitle" (click)="$event.stopPropagation()">
      <button class="modal-close" type="button" aria-label="Close" (click)="closeEdit()" [disabled]="editSaving()">✕</button>
      <div class="modal-head">
        <div>
          <h3 id="editSubjectTitle">Edit Subject</h3>
          <p class="muted">{{s.course}} · {{s.yearLevel}} · {{s.semester || '1st Semester'}}</p>
        </div>
      </div>
      <form (ngSubmit)="saveEdit()" class="form form-grid">
        <div class="field"><label>Subject Code</label><input [(ngModel)]="editForm.code" name="editCode" required placeholder="e.g. CS301" /></div>
        <div class="field"><label>Subject Name</label><input [(ngModel)]="editForm.name" name="editName" required placeholder="e.g. Data Structures" /></div>
        <div class="field">
          <label>Year Level</label>
          <select [(ngModel)]="editForm.yearLevel" name="editYear">
            <option *ngFor="let y of years" [value]="y">{{y}}</option>
          </select>
        </div>
        <div class="field">
          <label>Semester</label>
          <select [(ngModel)]="editForm.semester" name="editSemester">
            <option *ngFor="let sem of semesters" [value]="sem">{{sem}}</option>
          </select>
        </div>
        <div class="field field-full"><label>Description</label><textarea [(ngModel)]="editForm.description" name="editDescription" rows="3" placeholder="Optional description"></textarea></div>
        <p class="error field-full" *ngIf="editError()">{{editError()}}</p>
        <div class="modal-actions field-full">
          <button class="btn btn-ghost" type="button" (click)="closeEdit()" [disabled]="editSaving()">Cancel</button>
          <button class="btn btn-primary" type="submit" [disabled]="editSaving()">{{editSaving() ? 'Saving...' : 'Save changes'}}</button>
        </div>
      </form>
    </div>
  </div>

  <div class="modal-backdrop" *ngIf="pendingDelete() as s" (click)="cancelDelete()">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="deleteSubjectTitle" (click)="$event.stopPropagation()">
      <button class="modal-close" type="button" aria-label="Close" (click)="cancelDelete()" [disabled]="deleting()">✕</button>

      <div class="modal-head">
        <span class="modal-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 6h18" />
            <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
          </svg>
        </span>
        <div>
          <h3 id="deleteSubjectTitle">Delete subject?</h3>
          <p class="modal-sub">Are you sure you want to delete this? This action cannot be undone.</p>
        </div>
      </div>

      <div class="target">
        <div class="target-main">
          <span class="target-label">Subject</span>
          <strong>{{s.code}} — {{s.name}}</strong>
        </div>
        <div class="target-meta">
          <span>{{s.course}}</span>
          <span class="dot"></span>
          <span>{{s.yearLevel}}</span>
          <span class="dot"></span>
          <span>{{s.semester || '1st Semester'}}</span>
        </div>
      </div>

      <div class="warn">
        <strong>Heads up.</strong> Students won’t see this subject anymore. Existing tasks and notes linked to it will stay in their accounts.
      </div>

      <p class="error" *ngIf="deleteError()">{{deleteError()}}</p>

      <div class="modal-actions">
        <button class="btn btn-ghost" type="button" (click)="cancelDelete()" [disabled]="deleting()">Cancel</button>
        <button class="btn btn-delete" type="button" (click)="confirmDelete()" [disabled]="deleting()">{{deleting() ? 'Deleting...' : 'Delete subject'}}</button>
      </div>
    </div>
  </div>
  `,
  styles: [`
    :host { display:block; min-height:100%; box-sizing:border-box; padding:22px; border-radius:24px; background:radial-gradient(70% 45% at 55% 100%, rgba(29,70,168,.9) 0%, transparent 70%), radial-gradient(45% 55% at 100% 85%, rgba(49,35,122,.9) 0%, transparent 70%), linear-gradient(180deg,#121c42 0%,#152459 55%,#16295f 100%); }
    .head { margin-bottom:1.5rem; } .eyebrow { color:var(--primary); font-weight:700; text-transform:uppercase; letter-spacing:.08em; font-size:.75rem; margin:0 0 .4rem; } h1{margin:0;font-size:2rem;letter-spacing:-.03em;} .head p{margin:.4rem 0 0;}
    .head-row { display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; margin-bottom:1.5rem; flex-wrap:wrap; }
    .head-row h1 { margin:0; font-size:2rem; letter-spacing:-.03em; } .head-row p { margin:.4rem 0 0; }
    .layout { display:flex; flex-direction:column; gap:1rem; align-items:stretch; }
    .side-panel { display:flex; flex-direction:column; gap:1rem; position:sticky; top:1.25rem; align-self:start; }
    .form-card,.rail-card,.detail-card { padding:1.25rem; }
    h3{margin:0 0 1rem;}
    .form { display:flex; flex-direction:column; gap:.7rem; }
    .btn-block { width:100%; }
    .rail-card { padding:0; overflow:visible; }
    .rail-head { display:flex; justify-content:space-between; align-items:center; padding:.85rem 1rem; font-size:.68rem; font-weight:700; letter-spacing:.09em; text-transform:uppercase; color:#8a98ac; border-bottom:1px solid #eef2f8; }
    .rail-head small { font-size:.7rem; font-weight:700; letter-spacing:0; color:#9aa8bb; }
    .rail-tools { display:flex; align-items:center; gap:.5rem; flex-wrap:wrap; padding:.65rem 1rem .8rem; }
    .course-picker { position:relative; flex:1 1 260px; max-width:360px; min-width:0; }
    .course-picker-toggle { width:100%; display:flex; align-items:center; gap:.5rem; padding:.45rem .65rem; border:1px solid #d9e5f4; border-radius:9px; background:linear-gradient(180deg,#ffffff,#f8fbff); cursor:pointer; text-align:left; font:inherit; font-size:.8rem; font-weight:600; color:#334c6b; box-shadow:0 1px 2px rgba(15,35,70,.04); transition:border-color .18s ease, box-shadow .18s ease, background .18s ease; }
    .course-picker-toggle:hover { border-color:#bfd7f5; box-shadow:0 6px 16px rgba(15,35,70,.08); }
    .course-picker-toggle:focus-visible { outline:2px solid #93c5fd; outline-offset:2px; }
    .course-picker-toggle[aria-expanded="true"] { border-color:#2563eb; background:linear-gradient(180deg,#f6faff,#edf5ff); box-shadow:0 0 0 3px rgba(37,99,235,.12); }
    .cp-current { flex:1; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:#10233d; }
    .cp-count { flex:0 0 auto; min-width:22px; height:20px; padding:0 .35rem; border-radius:6px; display:grid; place-items:center; font-size:.66rem; font-weight:800; background:#eef3fb; color:#5b708c; font-variant-numeric:tabular-nums; transition:background .18s ease, color .18s ease; }
    .course-picker-toggle[aria-expanded="true"] .cp-count { background:#dbeafe; color:#1d4ed8; }
    .cp-caret { flex:0 0 auto; width:16px; height:16px; fill:none; stroke:#7b8da5; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; transition:transform .28s cubic-bezier(.4,0,.2,1), stroke .18s ease; }
    .course-picker-toggle[aria-expanded="true"] .cp-caret { transform:rotate(180deg); stroke:#1d4ed8; }
    .course-menu { position:absolute; left:0; right:0; top:calc(100% + .35rem); z-index:40; display:grid; grid-template-rows:0fr; opacity:0; visibility:hidden; transform:translateY(-6px); border:1px solid #dbe6f5; border-radius:12px; background:#fff; box-shadow:0 20px 44px rgba(15,35,70,.16); overflow:hidden; transition:grid-template-rows .3s cubic-bezier(.4,0,.2,1), opacity .2s ease, transform .3s cubic-bezier(.4,0,.2,1), visibility .3s; }
    .course-menu.open { grid-template-rows:1fr; opacity:1; visibility:visible; transform:none; }
    .course-menu-inner { min-height:0; overflow:hidden; }
    .course-menu-list { display:flex; flex-direction:column; gap:.12rem; padding:.32rem; max-height:280px; overflow-y:auto; }
    .course-option { display:flex; align-items:center; justify-content:space-between; gap:.55rem; width:100%; padding:.48rem .55rem; border:1px solid transparent; border-radius:8px; background:none; cursor:pointer; text-align:left; font:inherit; transition:background .15s ease, border-color .15s ease; }
    .course-option:hover { background:#f3f8ff; }
    .course-option:focus-visible { outline:2px solid #93c5fd; outline-offset:-1px; }
    .course-option.on { border-color:#2563eb; background:linear-gradient(180deg,#f2f7ff,#e8f1ff); }
    .co-name { flex:1; min-width:0; font-size:.8rem; font-weight:600; color:#334c6b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .course-option.on .co-name { color:#10233d; }
    .course-option.on .rail-badge { background:#2563eb; color:#fff; }
    .rail-empty { padding:.55rem .55rem; font-size:.78rem; color:#8a98ac; }
    .rail-badge { flex:0 0 auto; min-width:22px; height:22px; padding:0 .35rem; border-radius:6px; display:grid; place-items:center; font-size:.7rem; font-weight:700; background:#eef3fb; color:#5b708c; font-variant-numeric:tabular-nums; }
    .detail-card { padding:1.35rem 1.5rem; }
    .detail-head { display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; margin-bottom:1.25rem; padding-bottom:1rem; border-bottom:1px solid #eef2f8; }
    .detail-head h2 { margin:.15rem 0 .3rem; font-size:1.35rem; letter-spacing:-.02em; color:#10233d; }
    .detail-head .eyebrow { margin:0 0 .2rem; }
    .detail-head .muted { margin:0; font-size:.82rem; }
    .count-pill { flex:0 0 auto; padding:.35rem .75rem; border-radius:999px; background:#e8f1ff; color:#2563eb; font-size:.85rem; font-weight:800; font-variant-numeric:tabular-nums; }
    .year-tabs { display:flex; gap:.4rem; margin-bottom:1rem; flex-wrap:wrap; }
    .year-tab { display:inline-flex; align-items:center; gap:.4rem; padding:.45rem .85rem; border:1px solid #d7e2f0; border-radius:8px; background:#fff; font:inherit; font-size:.82rem; font-weight:600; color:#4b6c96; cursor:pointer; transition:background .15s ease, border-color .15s ease, color .15s ease; }
    .year-tab:hover { background:#f3f8ff; border-color:#93c5fd; }
    .year-tab.on { background:#2563eb; border-color:#2563eb; color:#fff; }
    .yt-count { font-size:.7rem; font-weight:700; opacity:.8; background:rgba(255,255,255,.25); padding:.05rem .35rem; border-radius:999px; }
    .year-tab:not(.on) .yt-count { background:#eef3fb; color:#5b708c; }
    .term-tabs { display:flex; flex-direction:column; gap:.5rem; margin-bottom:1rem; }
    .sem-tabs { display:flex; gap:.4rem; flex-wrap:wrap; }
    .sem-tab { display:inline-flex; align-items:center; gap:.4rem; padding:.35rem .75rem; border:1px solid #d7e2f0; border-radius:8px; background:#fff; font:inherit; font-size:.78rem; font-weight:600; color:#4b6c96; cursor:pointer; transition:background .15s ease, border-color .15s ease, color .15s ease; }
    .sem-tab:hover { background:#f3f8ff; border-color:#93c5fd; }
    .sem-tab.on { background:#0ea5e9; border-color:#0ea5e9; color:#fff; }
    .sem-tab .yt-count { font-size:.68rem; font-weight:700; opacity:.85; background:rgba(255,255,255,.25); padding:.05rem .35rem; border-radius:999px; }
    .sem-tab:not(.on) .yt-count { background:#eef3fb; color:#5b708c; }
    .sc-sem { font-size:.62rem; font-weight:700; letter-spacing:.05em; text-transform:uppercase; padding:.12rem .42rem; border-radius:5px; background:#e0f2fe; color:#075985; border:1px solid #bae6fd; }
    .segmented { display:flex; gap:.35rem; }
    .seg { flex:1; padding:.45rem .8rem; border:1px solid #d7e2f0; border-radius:8px; background:#fff; font:inherit; font-size:.82rem; font-weight:600; color:#4b6c96; cursor:pointer; transition:background .15s ease, border-color .15s ease, color .15s ease; }
    .seg:hover { background:#f3f8ff; border-color:#93c5fd; }
    .seg.on { background:#0ea5e9; border-color:#0ea5e9; color:#fff; }
    .year-block { margin-bottom:1.25rem; }
    .year-block:last-child { margin-bottom:0; }
    .year-block-head { display:flex; align-items:center; gap:.6rem; margin-bottom:.6rem; }
    .year-pill { display:inline-flex; align-items:center; padding:.3rem .7rem; border-radius:8px; background:#e8f1ff; color:#2563eb; font-size:.78rem; font-weight:700; letter-spacing:.04em; text-transform:uppercase; }
    .year-block-head .muted { font-size:.78rem; }
    .subject-card { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; padding:.85rem 1rem; border:1px solid #e3ebf6; border-radius:12px; margin-bottom:.6rem; background:#fff; box-shadow:0 1px 2px rgba(15,23,42,.03); transition:border-color .15s ease, box-shadow .15s ease; }
    .subject-card:last-child { margin-bottom:0; }
    .subject-card:hover { border-color:#c9d8ee; box-shadow:0 2px 8px rgba(15,23,42,.05); }
    .sc-main { flex:1; min-width:0; display:flex; flex-direction:column; gap:.25rem; }
    .sc-top { display:flex; align-items:baseline; gap:.6rem; flex-wrap:wrap; }
    .sc-top strong { font-size:.9rem; color:#1e3a8a; letter-spacing:-.01em; }
    .sc-name { font-size:.88rem; color:#334c6b; }
    .sc-desc { margin:0; font-size:.8rem; color:#8a98ac; line-height:1.45; }
    .btn-ghost-danger { display:inline-flex; align-items:center; gap:.4rem; background:#fff; border:1px solid #f1d0d0; color:#b91c1c; font-weight:600; }
    .btn-ghost-danger:hover:not(:disabled) { background:#fef2f2; border-color:#fca5a5; color:#991b1b; }
    .btn-ghost-danger svg { width:14px; height:14px; }
    .list-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; }
    .subject { display:flex; justify-content:space-between; gap:1rem; padding:.7rem .85rem; border:1px solid #eef2f8; border-radius:10px; margin-bottom:.5rem; background:#fbfdff; align-items:flex-start; }
    .subject:last-child { border-bottom:1px solid #eef2f8; }
    .course-group { border:1px solid var(--line); border-radius:14px; padding:1rem 1.1rem; margin-bottom:1rem; background:linear-gradient(180deg,#fbfdff,#f5f9ff); }
    .course-group-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:.75rem; padding-bottom:.6rem; border-bottom:1px solid #e3ebf6; }
    .course-group-head strong { font-size:1rem; color:#10233d; letter-spacing:-.01em; }
    .year-group { margin-bottom:.85rem; }
    .year-group:last-child { margin-bottom:0; }
    .year-group-head { font-size:.78rem; font-weight:700; color:#3563a8; text-transform:uppercase; letter-spacing:.06em; margin-bottom:.4rem; }
    .subject:last-child { border-bottom:0; padding-bottom:0; }
    .subject p { margin:.35rem 0 0; color:var(--muted); font-size:.9rem; }
    .btn-sm { padding:.45rem .7rem; font-size:.82rem; border-radius:9px; }

    .modal-backdrop { position:fixed; inset:0; z-index:100; background:rgba(15,23,42,.55); display:grid; place-items:center; padding:1rem; }
    .modal { position:relative; width:min(460px,100%); padding:1.35rem; border-radius:14px; background:#fff; border:1px solid #e2e8f0; box-shadow:0 24px 60px rgba(15,23,42,.28); animation:modal-in .16s ease-out; }
    .modal.modal-form { width:min(560px,95vw); border-radius:12px; border:1px solid #dbe3ee; box-shadow:0 24px 56px -16px rgba(15,23,42,.32); }
    .modal.modal-bulk { width:min(920px,96vw); max-height:90vh; display:flex; flex-direction:column; overflow:hidden; }
    .modal-bulk .modal-head { flex:0 0 auto; }
    .bulk-form { display:flex; flex-direction:column; gap:1rem; flex:1; min-height:0; overflow-y:auto; overflow-x:hidden; padding-right:.2rem; overscroll-behavior:contain; }
    .bulk-context { display:grid; grid-template-columns:1fr 1fr; gap:.8rem; }
    .bulk-context .field { display:flex; flex-direction:column; gap:.3rem; padding:.7rem .9rem; border:1px solid #dbe6f5; border-radius:12px; background:linear-gradient(180deg,#fbfdff,#fff); transition:border-color .18s ease, box-shadow .18s ease; }
    .bulk-context .field:focus-within { border-color:var(--primary); box-shadow:0 0 0 3px rgba(37,99,235,.12); }
    .bulk-context .field label { font-size:.72rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#3b5b85; }
    .bulk-context .field select { border:0; background:transparent; padding:.2rem 0 0; font:inherit; font-size:.88rem; color:#18325c; outline:0; }
    .bulk-note { display:flex; justify-content:space-between; align-items:center; gap:.75rem; flex-wrap:wrap; font-size:.78rem; color:#64748b; padding:0 .1rem; }
    .bulk-total { font-weight:700; color:#2563eb; background:#eaf2ff; border-radius:999px; padding:.2rem .6rem; }
    .semester-stack { display:flex; flex-direction:column; gap:.9rem; }
    .semester-card { border:1px solid #e3ebf6; border-radius:14px; overflow:hidden; background:#fff; }
    .semester-head { display:flex; justify-content:space-between; align-items:center; gap:1rem; padding:.8rem 1rem; background:#f5f9ff; border-bottom:1px solid #e3ebf6; }
    .semester-title { display:flex; align-items:baseline; gap:.55rem; }
    .semester-title strong { font-size:.95rem; color:#10233d; }
    .semester-title span { font-size:.72rem; color:#8a98ac; font-weight:600; }
    .draft-grid { display:grid; grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) 34px; gap:.5rem; align-items:center; padding:.45rem 1rem; }
    .draft-grid-labels { padding-top:.55rem; padding-bottom:.2rem; }
    .draft-grid-labels span { font-size:.64rem; font-weight:700; letter-spacing:.07em; text-transform:uppercase; color:#8a98ac; }
    .draft-grid input { width:100%; min-width:0; padding:.5rem .65rem; border:1px solid #dbe6f5; border-radius:8px; font:inherit; font-size:.82rem; color:#18325c; background:#fff; }
    .draft-grid input:focus { outline:0; border-color:#93c5fd; box-shadow:0 0 0 3px rgba(37,99,235,.12); }
    .draft-grid:last-child { padding-bottom:.8rem; }
    .row-remove { width:30px; height:30px; border:1px solid #f1d0d0; border-radius:8px; background:#fff; color:#b91c1c; font-weight:700; line-height:1; cursor:pointer; }
    .row-remove:hover:not(:disabled) { background:#fef2f2; border-color:#fca5a5; }
    .row-remove:disabled { opacity:.35; cursor:not-allowed; }
    .bulk-form .modal-actions { margin-top:.25rem; padding-top:1rem; border-top:1px solid #eef2f8; }
    .modal.modal-form .modal-head { position:relative; overflow:hidden; background:#fff; margin:-1.35rem -1.35rem 1rem; padding:1.25rem 1.35rem 1rem; border-radius:12px 12px 0 0; border-bottom:1px solid #edf1f6; }
    .form-grid { display:grid; grid-template-columns:1fr 1fr; gap:.9rem 1rem; }
    .field-full { grid-column:1 / -1; }
    .form-grid .field { display:flex; flex-direction:column; gap:.3rem; padding:.7rem .9rem; border:1px solid #dbe6f5; border-radius:12px; background:linear-gradient(180deg,#fbfdff,#ffffff); transition:border-color .18s ease, box-shadow .18s ease, background .18s ease; }
    .form-grid .field:focus-within { border-color:var(--primary); background:#fff; box-shadow:0 0 0 3px rgba(37,99,235,.12); }
    .form-grid .field label { font-size:.72rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#3b5b85; }
    .form-grid .field input, .form-grid .field select, .form-grid .field textarea { border:0; background:transparent; padding:.2rem 0 0; box-shadow:none; }
    .form-grid .field input:focus, .form-grid .field select:focus, .form-grid .field textarea:focus { border:0; box-shadow:none; outline:0; }
    .form-grid .field textarea { resize:vertical; min-height:64px; }
    .modal-head { margin-bottom:1rem; padding-bottom:.85rem; border-bottom:1px solid #eef2f8; }
    .modal-head h3 { margin:.15rem 0 .25rem; font-size:1.2rem; letter-spacing:-.02em; color:#10233d; }
    .modal-head p { margin:0; font-size:.82rem; color:#8a98ac; }
    .modal-head .eyebrow { margin:0 0 .2rem; }
    @keyframes modal-in { from { opacity:0; transform:translateY(6px) scale(.99); } to { opacity:1; transform:none; } }
    .modal-close { position:absolute; top:.7rem; right:.7rem; width:30px; height:30px; border:0; border-radius:8px; background:transparent; color:#94a3b8; font-size:.95rem; line-height:1; cursor:pointer; }
    .modal-close:hover:not(:disabled) { background:#f1f5f9; color:#334155; }
    .modal-head { display:flex; gap:.85rem; align-items:flex-start; padding-right:1.75rem; }
    .modal-icon { width:38px; height:38px; flex:0 0 38px; display:grid; place-items:center; border-radius:10px; background:#fef2f2; color:#dc2626; }
    .modal-icon svg { width:19px; height:19px; }
    .modal h3 { margin:.05rem 0 .3rem; font-size:1.08rem; letter-spacing:-.01em; color:#0f172a; }
    .modal-sub { margin:0; font-size:.86rem; line-height:1.5; color:#64748b; }
    .target { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-top:1.1rem; padding:.8rem .9rem; border:1px solid #e2e8f0; border-radius:10px; background:#f8fafc; }
    .target-main { min-width:0; }
    .target-label { display:block; font-size:.66rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#94a3b8; margin-bottom:.2rem; }
    .target-main strong { display:block; font-size:.92rem; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .target-meta { display:flex; align-items:center; gap:.45rem; font-size:.78rem; color:#64748b; white-space:nowrap; }
    .dot { width:3px; height:3px; border-radius:50%; background:#cbd5e1; }
    .warn { margin-top:.9rem; padding:.7rem .85rem; border-left:3px solid #f59e0b; background:#fffbeb; border-radius:6px; font-size:.82rem; line-height:1.5; color:#78350f; }
    .warn strong { color:#92400e; }
    .modal-actions { display:flex; justify-content:flex-end; gap:.55rem; margin-top:1.25rem; }
    .btn-ghost { background:#fff; border:1px solid #cbd5e1; color:#334155; }
    .btn-ghost:hover:not(:disabled) { background:#f8fafc; border-color:#94a3b8; }
    .btn-delete { background:#dc2626; border:1px solid #dc2626; color:#fff; font-weight:600; }
    .btn-delete:hover:not(:disabled) { background:#b91c1c; border-color:#b91c1c; }
    .error { margin-top:.8rem; }

    .toolbar { display:flex; flex-direction:column; gap:.75rem; margin-bottom:1rem; padding:.85rem 1rem; border:1px solid #e3ebf6; border-radius:12px; background:#f8fbff; }
    .filter-row { display:flex; align-items:center; gap:.75rem 1.1rem; flex-wrap:wrap; }
    .filter-row .filter-group { flex:1 1 300px; min-width:0; }
    .filter-group { display:flex; align-items:center; gap:.6rem; flex-wrap:wrap; }
    .filter-label { flex:0 0 auto; font-size:.66rem; font-weight:700; letter-spacing:.07em; text-transform:uppercase; color:#8a98ac; min-width:78px; }
    .filter-picker { position:relative; flex:1 1 180px; min-width:0; max-width:320px; }
    .picker-toggle { width:100%; display:flex; align-items:center; gap:.55rem; padding:.42rem .65rem; border:1px solid #d9e5f4; border-radius:10px; background:linear-gradient(180deg,#ffffff,#f8fbff); cursor:pointer; text-align:left; font:inherit; font-size:.8rem; font-weight:600; color:#334c6b; box-shadow:0 1px 2px rgba(15,35,70,.04); transition:border-color .18s ease, box-shadow .18s ease, background .18s ease; }
    .picker-toggle:hover { border-color:#bfd7f5; box-shadow:0 6px 16px rgba(15,35,70,.08); }
    .picker-toggle:focus-visible { outline:2px solid #93c5fd; outline-offset:2px; }
    .picker-toggle[aria-expanded="true"] { border-color:#2563eb; background:linear-gradient(180deg,#f6faff,#edf5ff); box-shadow:0 0 0 3px rgba(37,99,235,.12); }
    .picker-current { flex:1; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:#10233d; }
    .picker-count { flex:0 0 auto; min-width:22px; height:20px; padding:0 .35rem; border-radius:6px; display:grid; place-items:center; font-size:.66rem; font-weight:800; background:#eef3fb; color:#5b708c; font-variant-numeric:tabular-nums; transition:background .18s ease, color .18s ease; }
    .picker-toggle[aria-expanded="true"] .picker-count { background:#dbeafe; color:#1d4ed8; }
    .picker-caret { flex:0 0 auto; width:16px; height:16px; fill:none; stroke:#7b8da5; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; transition:transform .28s cubic-bezier(.4,0,.2,1), stroke .18s ease; }
    .picker-toggle[aria-expanded="true"] .picker-caret { transform:rotate(180deg); stroke:#1d4ed8; }
    .picker-menu { position:absolute; left:0; right:0; top:calc(100% + .35rem); z-index:40; display:grid; grid-template-rows:0fr; opacity:0; visibility:hidden; transform:translateY(-6px); border:1px solid #dbe6f5; border-radius:12px; background:#fff; box-shadow:0 20px 44px rgba(15,35,70,.16); overflow:hidden; transition:grid-template-rows .3s cubic-bezier(.4,0,.2,1), opacity .2s ease, transform .3s cubic-bezier(.4,0,.2,1), visibility .3s; }
    .picker-menu.open { grid-template-rows:1fr; opacity:1; visibility:visible; transform:none; }
    .picker-menu-inner { min-height:0; overflow:hidden; }
    .picker-menu-list { display:flex; flex-direction:column; gap:.12rem; padding:.32rem; max-height:280px; overflow-y:auto; }
    .filter-option { display:flex; align-items:center; justify-content:space-between; gap:.5rem; width:100%; padding:.48rem .55rem; border:1px solid transparent; border-radius:8px; background:none; cursor:pointer; text-align:left; font:inherit; font-size:.79rem; font-weight:600; color:#334c6b; transition:background .15s ease, border-color .15s ease, color .15s ease; }
    .filter-option:hover { background:#f3f8ff; }
    .filter-option:focus-visible { outline:2px solid #93c5fd; outline-offset:-1px; }
    .filter-option.on { border-color:#2563eb; background:linear-gradient(180deg,#f2f7ff,#e8f1ff); color:#10233d; }
    .opt-label { flex:1; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .opt-count { flex:0 0 auto; min-width:20px; height:19px; padding:0 .32rem; border-radius:6px; display:grid; place-items:center; font-size:.64rem; font-weight:800; background:#eef3fb; color:#5b708c; font-variant-numeric:tabular-nums; }
    .filter-option.on .opt-count { background:#2563eb; color:#fff; }
    .search-box { display:flex; width:100%; max-width:280px; }
    .search-box input { width:100%; padding:.45rem .7rem; border:1px solid #dbe6f5; border-radius:8px; font:inherit; font-size:.82rem; background:#fff; color:#18325c; }
    .search-box input:focus { outline:0; border-color:#93c5fd; box-shadow:0 0 0 3px rgba(37,99,235,.12); }
    .state { text-align:center; padding:1.5rem 1rem; }
    .state strong { display:block; font-size:.95rem; color:#1e3a8a; margin-bottom:.35rem; }
    .state p { margin:0 0 .85rem; }
    .group-list { display:flex; flex-direction:column; gap:1.1rem; }
    .year-group { border:1px solid #e3ebf6; border-radius:12px; overflow:visible; background:#fff; }
    .group-head { display:flex; align-items:center; gap:.6rem; padding:.6rem .9rem; background:#f2f7fd; border-bottom:1px solid #e3ebf6; }
    .group-pill { display:inline-flex; align-items:center; padding:.25rem .6rem; border-radius:7px; background:#2563eb; color:#fff; font-size:.78rem; font-weight:700; letter-spacing:.03em; }
    .group-count { font-size:.76rem; color:#5b708c; font-weight:600; }
    .sem-columns { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:.75rem; padding:.75rem; background:#fbfdff; }
    .sem-block { border:1px solid #e3ebf6; border-radius:10px; background:#fff; overflow:visible; min-width:0; }
    .sem-head { display:flex; align-items:center; justify-content:space-between; gap:.4rem; padding:.55rem .75rem; background:#f5f9ff; border-bottom:1px solid #eef2f8; }
    .sem-pill { display:inline-flex; align-items:center; padding:.15rem .5rem; border-radius:6px; background:#e0f2fe; color:#075985; font-size:.68rem; font-weight:700; letter-spacing:.04em; text-transform:uppercase; }
    .sem-count { font-size:.7rem; color:#8a98ac; font-weight:600; }
    .subject-row { display:flex; align-items:center; gap:1rem; padding:.65rem .75rem; border-top:1px solid #eef2f8; transition:background .15s ease; }
    .sem-head + .subject-row { border-top:0; }
    .subject-row:hover { background:#f8fbff; }
    .sem-empty { padding:.9rem .75rem; font-size:.8rem; color:#8a98ac; }
    .row-menu { position:relative; flex:0 0 auto; }
    .menu-btn { width:32px; height:32px; display:grid; place-items:center; border:1px solid #e3ebf6; border-radius:8px; background:#fff; color:#5b708c; cursor:pointer; transition:background .15s ease, border-color .15s ease, color .15s ease; }
    .menu-btn:hover { background:#f5f9ff; border-color:#c9d8ee; color:#2563eb; }
    .menu-btn svg { width:16px; height:16px; }
    .menu-pop { position:absolute; right:0; top:calc(100% + 4px); z-index:20; min-width:140px; padding:.3rem; border:1px solid #dbe6f5; border-radius:10px; background:#fff; box-shadow:0 12px 30px rgba(15,23,42,.14); }
    .menu-item { display:block; width:100%; padding:.5rem .65rem; border:0; border-radius:7px; background:none; text-align:left; font:inherit; font-size:.82rem; color:#334c6b; cursor:pointer; }
    .menu-item:hover { background:#f3f8ff; color:#2563eb; }
    .menu-item.danger { color:#b91c1c; }
    .menu-item.danger:hover { background:#fef2f2; color:#991b1b; }
    .sr-main { flex:1; min-width:0; display:flex; flex-direction:column; gap:.2rem; }
    .sr-top { display:flex; align-items:baseline; gap:.6rem; flex-wrap:wrap; }
    .sr-code { font-size:.9rem; color:#1e3a8a; letter-spacing:-.01em; }
    .sr-name { font-size:.88rem; color:#334c6b; }
    .sr-desc { margin:0; font-size:.8rem; color:#8a98ac; line-height:1.45; }
    .sr-meta { display:flex; gap:.35rem; flex:0 0 auto; }
    .meta-chip { font-size:.62rem; font-weight:700; letter-spacing:.05em; text-transform:uppercase; padding:.12rem .42rem; border-radius:5px; background:#eef4fe; color:#3563a8; border:1px solid #dbe6f5; }
    .meta-chip.sem { background:#e0f2fe; color:#075985; border-color:#bae6fd; }
    @media (max-width: 900px) { .layout{gap:.85rem;} .filter-row{flex-wrap:nowrap;gap:.5rem;} .filter-row .filter-group{flex:1 1 0;} .filter-group{flex-direction:column;align-items:flex-start;gap:.3rem;flex-wrap:nowrap;} .filter-label{min-width:0;} .filter-picker{width:100%;max-width:none;} }
    @media (max-width: 520px) { .filter-row{flex-wrap:wrap;} .filter-row .filter-group{flex:1 1 100%;} }
    @media (max-width: 600px) { .subject-row{flex-direction:column;align-items:flex-start;gap:.5rem;} .sr-meta{width:100%;} .toolbar{padding:.7rem .8rem;} }
    @media (max-width: 760px) {
      .bulk-context { grid-template-columns:1fr; }
      .draft-grid { grid-template-columns:1fr 34px; }
      .draft-grid-labels { display:none; }
      .draft-grid input:nth-child(2) { grid-column:1 / 2; grid-row:2; }
      .draft-grid .row-remove { grid-column:2; grid-row:1; }
      .semester-head { align-items:flex-start; flex-direction:column; }
    }
    @media (max-width: 560px) { .target{flex-direction:column;align-items:flex-start;gap:.5rem;} .modal-actions{flex-direction:column-reverse;} .modal-actions .btn{width:100%;} }
  `]
})
export class AdminSubjectsComponent implements OnInit {
  courses = [...COURSES]; years = YEAR_LEVELS; semesters = SEMESTERS;
  subjects = signal<Subject[]>([]); loading = signal(true); saving = signal(false); error = signal('');
  pendingDelete = signal<Subject | null>(null); deleting = signal(false); deleteError = signal('');
  selectedCourse = signal<string>('');
  selectedYear = signal<string>('All');
  selectedSemester = signal<string>('All');
  subjectSearch = signal('');
  formOpen = signal(false);
  menuOpen = signal<string | null>(null);
  yearMenuOpen = signal(false);
  semesterMenuOpen = signal(false);
  courseMenuOpen = signal(false);
  editTarget = signal<Subject | null>(null);
  editSaving = signal(false);
  editError = signal('');
  editForm = { code: '', name: '', description: '', yearLevel: YEAR_LEVELS[0], semester: '1st Semester' as Semester };
  groupedSubjects = computed(() => {
    const map = new Map<string, Map<string, Subject[]>>();
    for (const s of this.subjects()) {
      if (!map.has(s.course)) map.set(s.course, new Map());
      const ym = map.get(s.course)!;
      if (!ym.has(s.yearLevel)) ym.set(s.yearLevel, []);
      ym.get(s.yearLevel)!.push(s);
    }
    return Array.from(map.entries()).map(([course, ym]) => ({
      course,
      items: [...ym.values()].flat(),
      years: Array.from(ym.entries()).map(([year, items]) => ({ year, items: items.sort((a, b) => a.code.localeCompare(b.code)) })).sort((a, b) => a.year.localeCompare(b.year)),
    })).sort((a, b) => a.course.localeCompare(b.course));
  });
  filteredSubjects = computed(() => {
    const course = this.selectedCourse();
    const y = this.selectedYear();
    const sem = this.selectedSemester();
    const q = this.subjectSearch().trim().toLowerCase();
    return this.subjects().filter(s => {
      if (s.course !== course) return false;
      if (y !== 'All' && s.yearLevel !== y) return false;
      if (sem !== 'All' && (s.semester || '1st Semester') !== sem) return false;
      if (q && !(s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q) || (s.description || '').toLowerCase().includes(q))) return false;
      return true;
    });
  });
  groupedFiltered = computed(() => {
    const map = new Map<string, Map<string, Subject[]>>();
    for (const s of this.filteredSubjects()) {
      if (!map.has(s.yearLevel)) map.set(s.yearLevel, new Map());
      const ym = map.get(s.yearLevel)!;
      const sem = s.semester || '1st Semester';
      if (!ym.has(sem)) ym.set(sem, []);
      ym.get(sem)!.push(s);
    }
    const semesterKeys: Semester[] = this.selectedSemester() === 'All'
      ? this.semesters
      : [this.selectedSemester() as Semester];
    return Array.from(map.entries())
      .map(([year, semMap]) => ({
        year,
        semesters: semesterKeys.map(sem => ({
          sem,
          items: (semMap.get(sem) || []).slice().sort((a, b) => a.code.localeCompare(b.code)),
        })),
      }))
      .sort((a, b) => a.year.localeCompare(b.year));
  });
  bulk = { course: COURSES[0], yearLevel: YEAR_LEVELS[0] };
  draft: SemesterDraft[] = [];
  constructor(private data: DataService, private auth: AuthService) {}
  async ngOnInit() {
    await this.loadCourses();
    await this.load();
    if (this.courses.length) this.selectCourse(this.courses[0]);
  }
  async loadCourses() {
    try {
      const list = await this.data.getCourses();
      if (list.length) {
        this.courses = list.map(c => c.name);
        if (!this.courses.includes(this.bulk.course)) this.bulk.course = this.courses[0];
      }
    } catch { /* keep the built-in fallback */ }
  }
  async load() { this.loading.set(true); try { this.subjects.set(await this.data.getSubjects()); } finally { this.loading.set(false); } }
  openForm() {
    this.error.set('');
    this.bulk.course = this.selectedCourse() || this.courses[0] || COURSES[0];
    this.bulk.yearLevel = this.selectedYear() === 'All' ? '1st Year' : this.selectedYear();
    this.draft = this.semesters.map(semester => ({ semester, rows: this.blankRows(3) }));
    this.formOpen.set(true);
  }
  closeForm() { if (!this.saving()) this.formOpen.set(false); }
  private blankRows(count: number): SubjectDraftRow[] {
    return Array.from({ length: count }, () => ({ entry: '', description: '' }));
  }
  private rowHasData(row: SubjectDraftRow) {
    return !!(row.entry.trim() || row.description.trim());
  }
  /** Splits "CS301 - Data Structures" into code and name. */
  private parseEntry(raw: string): { code: string; name: string } {
    const text = raw.trim().replace(/\s+/g, ' ');
    const sep = text.match(/^(.+?)\s+[-–—:|]\s+(.+)$/);
    if (sep) return { code: sep[1].trim(), name: sep[2].trim() };
    const space = text.match(/^(\S+)\s+(.+)$/);
    if (space) return { code: space[1].trim(), name: space[2].trim() };
    return { code: text, name: '' };
  }
  addRow(semesterIndex: number) {
    this.draft[semesterIndex]?.rows.push({ entry: '', description: '' });
  }
  removeRow(semesterIndex: number, rowIndex: number) {
    const semester = this.draft[semesterIndex];
    if (semester && semester.rows.length > 1) semester.rows.splice(rowIndex, 1);
  }
  draftTotal() {
    return this.draft.reduce((total, semester) => total + semester.rows.filter(row => this.rowHasData(row)).length, 0);
  }
  existingCount(semester: Semester) {
    return this.subjects().filter(s => s.course === this.bulk.course && s.yearLevel === this.bulk.yearLevel && (s.semester || '1st Semester') === semester).length;
  }
  async create() {
    const entries = this.draft.flatMap(semester => semester.rows
      .filter(row => this.rowHasData(row))
      .map(row => {
        const parsed = this.parseEntry(row.entry);
        return {
          semester: semester.semester,
          code: parsed.code,
          name: parsed.name,
          description: row.description.trim(),
        };
      }));

    if (!entries.length) { this.error.set('Add at least one subject before saving.'); return; }
    if (entries.some(entry => !entry.code || !entry.name)) {
      this.error.set('Every row needs a code and a subject name, like "CS301 - Data Structures". Complete the row or remove it.');
      return;
    }

    const seen = new Set<string>();
    for (const entry of entries) {
      const key = `${entry.semester}|${entry.code.toLowerCase()}`;
      if (seen.has(key)) { this.error.set(`Duplicate subject code "${entry.code}" in ${entry.semester}.`); return; }
      seen.add(key);

      const exists = this.subjects().some(s =>
        s.course === this.bulk.course &&
        s.yearLevel === this.bulk.yearLevel &&
        (s.semester || '1st Semester') === entry.semester &&
        s.code.toLowerCase() === entry.code.toLowerCase()
      );
      if (exists) { this.error.set(`"${entry.code}" already exists in ${entry.semester}.`); return; }
    }

    this.saving.set(true); this.error.set('');
    try {
      const uid = this.auth.profile()!.uid;
      const base = Date.now();
      await Promise.all(entries.map((entry, index) => this.data.createSubject({
        code: entry.code,
        name: entry.name,
        description: entry.description,
        course: this.bulk.course,
        yearLevel: this.bulk.yearLevel,
        semester: entry.semester,
        createdBy: uid,
        createdAt: base + index,
      })));

      this.selectedCourse.set(this.bulk.course);
      this.selectedYear.set('All');
      this.selectedSemester.set('All');
      this.subjectSearch.set('');
      await this.load();
      this.formOpen.set(false);
    } catch (e:any) { this.error.set(e?.message || 'Failed to create subjects.'); }
    finally { this.saving.set(false); }
  }
  subjectCount(name: string) { return this.subjects().filter(s => s.course === name).length; }
  yearCount(name: string) { return new Set(this.subjects().filter(s => s.course === name).map(s => s.yearLevel)).size; }
  selectCourse(c: string) {
    this.selectedCourse.set(c);
    this.selectedYear.set('All');
    this.selectedSemester.set('All');
    this.subjectSearch.set('');
  }
  toggleCourseMenu() {
    const next = !this.courseMenuOpen();
    this.courseMenuOpen.set(next);
    this.yearMenuOpen.set(false);
    this.semesterMenuOpen.set(false);
    this.menuOpen.set(null);
  }
  selectCourseFromMenu(c: string) {
    this.selectCourse(c);
    this.courseMenuOpen.set(false);
  }
  subjectCountByYear(name: string, year: string) {
    return this.subjects().filter(s => s.course === name && s.yearLevel === year).length;
  }
  countSemester(name: string, semester: string) {
    return this.subjects().filter(s => s.course === name && (s.semester || '1st Semester') === semester).length;
  }
  subjectsForYear(name: string, year: string, semester?: Semester) {
    const term = semester || this.selectedSemester();
    return this.subjects()
      .filter(s => s.course === name && s.yearLevel === year && (s.semester || '1st Semester') === term)
      .sort((a, b) => a.code.localeCompare(b.code));
  }
  yearsForCourse(name: string) {
    const years = [...new Set(this.subjects().filter(s => s.course === name).map(s => s.yearLevel))].sort();
    return years.map(y => ({ year: y, items: this.subjects().filter(s => s.course === name && s.yearLevel === y).sort((a, b) => a.code.localeCompare(b.code)) }));
  }
  toggleYearMenu() {
    const next = !this.yearMenuOpen();
    this.yearMenuOpen.set(next);
    this.semesterMenuOpen.set(false);
    this.courseMenuOpen.set(false);
  }
  toggleSemesterMenu() {
    const next = !this.semesterMenuOpen();
    this.semesterMenuOpen.set(next);
    this.yearMenuOpen.set(false);
    this.courseMenuOpen.set(false);
  }
  selectYear(value: string) {
    this.selectedYear.set(value);
    this.yearMenuOpen.set(false);
  }
  selectSemester(value: string) {
    this.selectedSemester.set(value);
    this.semesterMenuOpen.set(false);
  }
  toggleMenu(id: string) {
    this.yearMenuOpen.set(false);
    this.semesterMenuOpen.set(false);
    this.courseMenuOpen.set(false);
    this.menuOpen.update(current => current === id ? null : id);
  }
  openEdit(s: Subject) {
    this.menuOpen.set(null);
    this.editError.set('');
    this.editTarget.set(s);
    this.editForm = {
      code: s.code,
      name: s.name,
      description: s.description || '',
      yearLevel: s.yearLevel,
      semester: (s.semester || '1st Semester') as Semester,
    };
  }
  closeEdit() { if (!this.editSaving()) this.editTarget.set(null); }
  async saveEdit() {
    const s = this.editTarget();
    if (!s) return;
    const code = this.editForm.code.trim();
    const name = this.editForm.name.trim();
    if (!code || !name) { this.editError.set('Code and name are required.'); return; }

    const duplicate = this.subjects().some(x =>
      x.id !== s.id &&
      x.course === s.course &&
      x.yearLevel === this.editForm.yearLevel &&
      (x.semester || '1st Semester') === this.editForm.semester &&
      x.code.toLowerCase() === code.toLowerCase()
    );
    if (duplicate) { this.editError.set(`"${code}" already exists in ${this.editForm.semester} for ${this.editForm.yearLevel}.`); return; }

    this.editSaving.set(true);
    this.editError.set('');
    try {
      await this.data.updateSubject(s.id, {
        code,
        name,
        description: this.editForm.description.trim(),
        yearLevel: this.editForm.yearLevel,
        semester: this.editForm.semester,
      });
      this.editTarget.set(null);
      this.selectedYear.set('All');
      this.selectedSemester.set('All');
      await this.load();
    } catch (e: any) {
      this.editError.set(e?.message || 'Failed to update subject.');
    } finally {
      this.editSaving.set(false);
    }
  }
  askDelete(s: Subject) { this.menuOpen.set(null); this.deleteError.set(''); this.pendingDelete.set(s); }
  cancelDelete() { if (!this.deleting()) this.pendingDelete.set(null); }
  async confirmDelete() {
    const s = this.pendingDelete();
    if (!s) return;
    this.deleting.set(true); this.deleteError.set('');
    try {
      await this.data.deleteSubject(s.id);
      this.pendingDelete.set(null);
      await this.load();
    } catch (e: any) {
      this.deleteError.set(e?.message || 'Failed to delete subject.');
    } finally {
      this.deleting.set(false);
    }
  }

  @HostListener('document:click')
  onDocumentClick() {
    this.menuOpen.set(null);
    this.yearMenuOpen.set(false);
    this.semesterMenuOpen.set(false);
    this.courseMenuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.menuOpen.set(null);
    this.yearMenuOpen.set(false);
    this.semesterMenuOpen.set(false);
    this.courseMenuOpen.set(false);
    if (this.editTarget()) this.closeEdit();
    if (this.pendingDelete()) this.cancelDelete();
    if (this.formOpen()) this.closeForm();
  }
}