import { Component, HostListener, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { NoticeService } from '../../../core/services/notice.service';
import { COURSES, Course, StudentProfile, Subject, Task } from '../../../core/models';

@Component({
  selector: 'app-admin-courses',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="layout">
    <section class="card form-card">
      <div class="card-head">
        <h3>Add New Course</h3>
      </div>
      <form (ngSubmit)="create()" class="form">
        <div class="field">
          <label>Course Name</label>
          <input [(ngModel)]="form.name" name="name" placeholder="e.g. BS Data Science" />
        </div>
        <div class="field">
          <label>Description</label>
          <textarea [(ngModel)]="form.description" name="description" rows="3" placeholder="Optional description"></textarea>
        </div>
        <div class="field">
          <label>Theme Color</label>
          <div class="theme-swatches">
            <button type="button" class="swatch" *ngFor="let t of themes" [class.on]="form.theme===t.key" [style.background]="t.hex" (click)="form.theme=t.key" [title]="t.label"></button>
          </div>
        </div>
        <p class="error" *ngIf="error()">{{error()}}</p>
        <button class="btn btn-primary" type="submit" [disabled]="saving()">{{saving() ? 'Saving...' : 'Add Course'}}</button>
      </form>
    </section>

    <section class="card list-card">
      <div class="list-head">
        <div class="list-title">
          <h3>Course list</h3>
          <span class="muted">{{filteredCourses().length}} of {{courses().length}} course{{courses().length===1?'':'s'}}</span>
        </div>
        <div class="list-tools">
          <div class="search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="search" [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="Search courses..." aria-label="Search courses" />
          </div>
          <button class="refresh-btn" type="button" (click)="load()" [disabled]="loading()" [class.spinning]="loading()" title="Refresh courses" aria-label="Refresh courses">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V9H15"/></svg>
          </button>
        </div>
      </div>
      <div class="empty" *ngIf="loading()">Loading courses...</div>
      <ng-container *ngIf="!loading()">
        <div class="empty" *ngIf="courses().length===0">
          <p style="margin:0 0 .75rem;">No courses yet.</p>
          <button class="btn btn-outline btn-sm" type="button" (click)="addStarter()" [disabled]="saving()">Add starter courses</button>
        </div>
        <div class="empty" *ngIf="courses().length>0 && filteredCourses().length===0">No courses match your search.</div>
        <div class="course-scroll" *ngIf="filteredCourses().length">
          <div class="course-grid">
            <div class="course" [ngClass]="'course--' + courseTheme(c)" *ngFor="let c of filteredCourses()">
              <div class="course-head" (click)="openDetail(c)">
                <div class="course-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg></div>
                <div class="course-main">
                  <strong>{{c.name}}</strong>
                  <p class="muted" *ngIf="c.description">{{c.description}}</p>
                  <div class="meta">
                    <span class="pill year-pill" *ngFor="let yc of yearCounts(c.name)">{{yc.label}} <strong>{{yc.count}}</strong></span>
                  </div>
                </div>
              </div>
              <div class="course-foot">
                <div class="menu-wrap">
                  <button class="dots-btn" type="button" (click)="$event.stopPropagation(); toggleMenu(c.id)" [attr.aria-expanded]="menuCourse()===c.id" aria-haspopup="menu" [attr.aria-label]="'Options for ' + c.name">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>
                  </button>
                  <div class="course-menu" *ngIf="menuCourse()===c.id" role="menu" (click)="$event.stopPropagation()">
                    <button type="button" role="menuitem" (click)="openEdit(c)">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m14.5 5.5 3 3"/></svg>
                      Edit
                    </button>
                    <button type="button" role="menuitem" class="danger" (click)="askDelete(c)">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ng-container>
    </section>
  </div>

  <div class="modal-backdrop" *ngIf="expandedCourse() as cname" (click)="closeDetail()">
    <div class="modal modal-wide" [ngClass]="'modal--' + courseThemeByName(expandedCourse() || '')" (click)="$event.stopPropagation()">
      <button class="modal-close" type="button" aria-label="Close" (click)="closeDetail()">✕</button>
      <div class="modal-head">
        <span class="modal-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 4 9 4-9 4-9-4Z"/><path d="M6.4 10.4v4.3c0 1.6 2.5 2.9 5.6 2.9s5.6-1.3 5.6-2.9v-4.3"/></svg>
        </span>
        <div>
          <h3>{{cname}}</h3>
          <p class="modal-sub">{{studentCount(cname)}} student{{studentCount(cname)===1?'':'s'}} enrolled</p>
        </div>
      </div>

      <div class="modal-body">
        <div class="empty" *ngIf="studentCount(cname)===0">No students enrolled in this course.</div>

        <div class="drill" *ngIf="studentCount(cname)">
          <div class="drill-label">Year</div>
          <div class="drill-buttons">
            <button type="button" class="drill-btn" *ngFor="let y of yearsForCourse(cname)" [class.on]="detailYear()===y" (click)="selectYear(y)">{{y}} <span class="drill-count">{{studentsInCourseYear(cname, y).length}}</span></button>
          </div>

          <div class="drill-label" *ngIf="detailYear()">Section</div>
          <div class="drill-buttons" *ngIf="detailYear()">
            <button type="button" class="drill-btn" *ngFor="let sec of sectionsForCourseYear(cname, detailYear()!)" [class.on]="detailSection()===sec" (click)="selectSection(sec)">Section {{sec}} <span class="drill-count">{{studentsFor(cname, detailYear()!, sec).length}}</span></button>
          </div>

          <div class="student-list-wrap" *ngIf="detailSection()">
            <div class="section-title">Students · {{detailYear()}} · Section {{detailSection()}} <span class="muted">({{studentsFor(cname, detailYear()!, detailSection()!).length}})</span></div>
            <ul class="student-list">
              <li *ngFor="let s of studentsFor(cname, detailYear()!, detailSection()!)">
                <a class="name-link" [attr.href]="'/admin/students/' + s.uid">{{s.displayName}}</a>
                <span class="muted small">{{s.email}}</span>
                <span class="badge" [ngClass]="s.status">{{s.status}}</span>
              </li>
            </ul>
            <div class="empty" *ngIf="studentsFor(cname, detailYear()!, detailSection()!).length===0">No students in this section.</div>
          </div>

          <div class="empty" *ngIf="detailYear() && !detailSection()">Select a section to view students.</div>
        </div>
      </div>
    </div>
  </div>

  <div class="modal-backdrop" *ngIf="editTarget() as c" (click)="closeEdit()">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="editCourseTitle" (click)="$event.stopPropagation()">
      <button class="modal-close" type="button" aria-label="Close" (click)="closeEdit()" [disabled]="editSaving()">✕</button>

      <div class="modal-head">
        <span class="modal-icon edit-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
            <path d="m14.5 5.5 3 3" />
          </svg>
        </span>
        <div>
          <h3 id="editCourseTitle">Edit course</h3>
        </div>
      </div>

      <form (ngSubmit)="saveEdit()" class="edit-form">
        <div class="field">
          <label>Course Name</label>
          <input [(ngModel)]="editForm.name" name="editCourseName" maxlength="160" required />
        </div>
        <div class="field">
          <label>Description</label>
          <textarea [(ngModel)]="editForm.description" name="editCourseDescription" rows="3" placeholder="Optional description"></textarea>
        </div>
        <div class="field">
          <label>Theme Color</label>
          <div class="theme-swatches">
            <button type="button" class="swatch" *ngFor="let t of themes" [class.on]="editForm.theme===t.key" [style.background]="t.hex" (click)="editForm.theme=t.key" [title]="t.label" [attr.aria-label]="t.label"></button>
          </div>
        </div>
        <p class="error" *ngIf="editError()">{{editError()}}</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" type="button" (click)="closeEdit()" [disabled]="editSaving()">Cancel</button>
          <button class="btn btn-primary" type="submit" [disabled]="editSaving()">{{editSaving() ? 'Saving...' : 'Save changes'}}</button>
        </div>
      </form>
    </div>
  </div>

  <div class="modal-backdrop" *ngIf="pendingDelete() as c" (click)="cancelDelete()">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="deleteCourseTitle" (click)="$event.stopPropagation()">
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
          <h3 id="deleteCourseTitle">Delete course?</h3>
          <p class="modal-sub">Are you sure you want to delete this? This action cannot be undone.</p>
        </div>
      </div>

      <div class="target">
        <div class="target-main">
          <span class="target-label">Course</span>
          <strong>{{c.name}}</strong>
        </div>
        <div class="target-meta">
          <span>{{studentCount(c.name)}} student{{studentCount(c.name)===1?'':'s'}}</span>
          <span class="dot"></span>
          <span>{{subjectCount(c.name)}} subject{{subjectCount(c.name)===1?'':'s'}}</span>
        </div>
      </div>

      <div class="warn" *ngIf="subjectCount(c.name) || studentCount(c.name)">
        <strong>Heads up.</strong> This course is still linked to existing records. Deleting it won’t remove those students or subjects, but they will no longer match an active course.
      </div>

      <p class="error" *ngIf="deleteError()">{{deleteError()}}</p>

      <div class="modal-actions">
        <button class="btn btn-ghost" type="button" (click)="cancelDelete()" [disabled]="deleting()">Cancel</button>
        <button class="btn btn-delete" type="button" (click)="confirmDelete()" [disabled]="deleting()">{{deleting() ? 'Deleting...' : 'Delete course'}}</button>
      </div>
    </div>
  </div>
  `,
  styles: [`
    :host { display:flex; flex-direction:column; height:100%; min-height:0; container-type:inline-size; box-sizing:border-box; padding:22px; border-radius:24px; background:radial-gradient(70% 45% at 55% 100%, rgba(29,70,168,.9) 0%, transparent 70%), radial-gradient(45% 55% at 100% 85%, rgba(49,35,122,.9) 0%, transparent 70%), linear-gradient(180deg,#121c42 0%,#152459 55%,#16295f 100%); }
    .layout { flex:1 1 auto; min-height:0; display:grid; grid-template-columns:340px minmax(0,1fr); gap:1rem; align-items:stretch; }
    .form-card { padding:1.25rem; min-height:0; overflow-y:auto; }
    .list-card { padding:1.1rem 1.25rem 1.25rem; min-height:0; display:flex; flex-direction:column; }
    h3{margin:0; font-size:1.05rem; letter-spacing:-.01em;}
    .card-head { margin-bottom:1rem; }
    .card-head p { margin:.3rem 0 0; font-size:.8rem; line-height:1.45; }
    .form { display:flex; flex-direction:column; gap:.9rem; }
    .list-head { display:flex; justify-content:space-between; align-items:center; gap:.75rem; flex-wrap:wrap; flex:0 0 auto; margin-bottom:.85rem; }
    .list-title { min-width:0; }
    .list-title .muted { display:block; margin-top:.15rem; font-size:.76rem; }
    .list-tools { display:flex; align-items:center; gap:.5rem; flex:1 1 260px; justify-content:flex-end; }
    .search-box { position:relative; flex:1 1 200px; max-width:300px; }
    .search-box svg { position:absolute; left:.7rem; top:50%; transform:translateY(-50%); width:15px; height:15px; color:#94a3b8; pointer-events:none; }
    .search-box input { width:100%; height:38px; padding:0 .8rem 0 2.1rem; border:1px solid #c9d8ee; border-radius:10px; background:#fff; color:var(--text); font:inherit; font-size:.84rem; transition:border-color .2s ease, box-shadow .2s ease; }
    .search-box input:focus { outline:0; border-color:var(--primary); box-shadow:0 0 0 3px rgba(37,99,235,.14); }
    .refresh-btn { flex:0 0 38px; width:38px; height:38px; display:grid; place-items:center; border-radius:10px; border:1px solid #c9d8ee; background:#fff; color:#2563eb; cursor:pointer; transition:background .18s ease, border-color .18s ease, color .18s ease; }
    .refresh-btn:hover { background:#eff6ff; border-color:#93c5fd; }
    .refresh-btn:disabled { opacity:.6; cursor:not-allowed; }
    .refresh-btn svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .refresh-btn.spinning svg { animation:spin .9s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }
    .course-scroll { flex:1 1 auto; min-height:0; overflow-y:auto; padding-right:.2rem; }
    .course-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(250px,1fr)); gap:.7rem; align-content:start; }
    .list-card > .empty { flex:0 0 auto; }
    .course { display:flex; flex-direction:column; gap:.75rem; padding:1rem 1.1rem; border:1px solid #e3ebf6; border-radius:12px; margin-bottom:0; height:100%; background:#fff; box-shadow:0 1px 2px rgba(15,23,42,.03); transition:border-color .15s ease, box-shadow .15s ease, background .15s ease; border-left:3px solid #cbd5e1; }
    .course:hover { border-color:#c9d8ee; box-shadow:0 2px 8px rgba(15,23,42,.05); }
    .course:last-child { margin-bottom:0; }
    .course--blue { background:linear-gradient(135deg, rgba(37,99,235,.22), rgba(37,99,235,.10)); border-color:rgba(37,99,235,.45); border-left-color:#2563eb; }
    .course--blue:hover { background:linear-gradient(135deg, rgba(37,99,235,.30), rgba(37,99,235,.14)); border-color:rgba(37,99,235,.55); }
    .course--blue .course-icon { background:rgba(37,99,235,.22); color:#1d4ed8; }
    .course--gray { background:linear-gradient(135deg, rgba(100,116,139,.24), rgba(100,116,139,.10)); border-color:rgba(100,116,139,.45); border-left-color:#64748b; }
    .course--gray:hover { background:linear-gradient(135deg, rgba(100,116,139,.32), rgba(100,116,139,.14)); border-color:rgba(100,116,139,.55); }
    .course--gray .course-icon { background:rgba(100,116,139,.26); color:#334155; }
    .course--red { background:linear-gradient(135deg, rgba(220,38,38,.22), rgba(220,38,38,.10)); border-color:rgba(220,38,38,.45); border-left-color:#dc2626; }
    .course--red:hover { background:linear-gradient(135deg, rgba(220,38,38,.30), rgba(220,38,38,.14)); border-color:rgba(220,38,38,.55); }
    .course--red .course-icon { background:rgba(220,38,38,.22); color:#b91c1c; }
    .course--green { background:linear-gradient(135deg, rgba(22,163,74,.22), rgba(22,163,74,.10)); border-color:rgba(22,163,74,.45); border-left-color:#16a34a; }
    .course--green:hover { background:linear-gradient(135deg, rgba(22,163,74,.30), rgba(22,163,74,.14)); border-color:rgba(22,163,74,.55); }
    .course--green .course-icon { background:rgba(22,163,74,.22); color:#15803d; }
    .course--purple { background:linear-gradient(135deg, rgba(147,51,234,.22), rgba(147,51,234,.10)); border-color:rgba(147,51,234,.45); border-left-color:#9333ea; }
    .course--purple:hover { background:linear-gradient(135deg, rgba(147,51,234,.30), rgba(147,51,234,.14)); border-color:rgba(147,51,234,.55); }
    .course--purple .course-icon { background:rgba(147,51,234,.22); color:#7e22ce; }
    .course--amber { background:linear-gradient(135deg, rgba(217,119,6,.22), rgba(217,119,6,.10)); border-color:rgba(217,119,6,.45); border-left-color:#d97706; }
    .course--amber:hover { background:linear-gradient(135deg, rgba(217,119,6,.30), rgba(217,119,6,.14)); border-color:rgba(217,119,6,.55); }
    .course--amber .course-icon { background:rgba(217,119,6,.22); color:#b45309; }
    .modal--blue .modal-icon { background:#e8f1ff; color:#2563eb; }
    .modal--gray .modal-icon { background:#f1f5f9; color:#475569; }
    .modal--red .modal-icon { background:#fef2f2; color:#dc2626; }
    .modal--green .modal-icon { background:#ecfdf5; color:#16a34a; }
    .modal--purple .modal-icon { background:#faf5ff; color:#9333ea; }
    .modal--amber .modal-icon { background:#fffbeb; color:#d97706; }
    .course-head { display:flex; gap:.9rem; align-items:flex-start; cursor:pointer; }
    .course-foot { display:flex; justify-content:flex-end; align-items:center; padding-top:.6rem; border-top:1px solid #f1f5fa; position:relative; }
    .menu-wrap { position:relative; display:inline-flex; }
    .dots-btn { width:32px; height:32px; display:grid; place-items:center; border:1px solid #dbe5f2; background:#fff; border-radius:9px; color:#64748b; cursor:pointer; transition:background .15s ease, border-color .15s ease, color .15s ease; }
    .dots-btn:hover { background:#eff6ff; border-color:#bfdbfe; color:#2563eb; }
    .dots-btn svg { width:18px; height:18px; fill:currentColor; }
    .course-menu { position:absolute; right:0; bottom:calc(100% + .4rem); z-index:30; min-width:150px; display:flex; flex-direction:column; gap:.1rem; padding:.3rem; background:#fff; border:1px solid #e2e8f0; border-radius:10px; box-shadow:0 12px 30px rgba(15,23,42,.18); }
    .course-menu button { display:flex; align-items:center; gap:.5rem; width:100%; padding:.5rem .6rem; border:0; border-radius:7px; background:transparent; font:inherit; font-size:.84rem; font-weight:600; color:#334155; text-align:left; cursor:pointer; }
    .course-menu button:hover { background:#f1f7ff; color:#1d4ed8; }
    .course-menu button.danger { color:#b91c1c; }
    .course-menu button.danger:hover { background:#fef2f2; color:#991b1b; }
    .course-menu svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .edit-form { display:flex; flex-direction:column; gap:.9rem; margin-top:1.1rem; }
    .edit-icon { background:#e8f1ff; color:#2563eb; }
    .btn-ghost-danger { display:inline-flex; align-items:center; gap:.4rem; background:#fff; border:1px solid #f1d0d0; color:#b91c1c; font-weight:600; }
    .btn-ghost-danger:hover:not(:disabled) { background:#fef2f2; border-color:#fca5a5; color:#991b1b; }
    .btn-ghost-danger svg { width:14px; height:14px; }
    .course:last-child { margin-bottom:0; }
    .course-icon { width:40px; height:40px; flex:0 0 40px; border-radius:10px; background:#eef3fb; display:grid; place-items:center; color:#3563a8; }
    .course-icon svg { width:20px; height:20px; }
    .course-main { flex:1; min-width:0; }
    .course-main strong { display:block; font-size:.95rem; }
    .course-main p { margin:.2rem 0 0; font-size:.84rem; line-height:1.4; }
    .meta { display:flex; gap:.4rem; flex-wrap:wrap; margin-top:.45rem; }
    .pill { font-size:.72rem; font-weight:700; color:var(--primary-dark); background:#e8f1ff; border-radius:999px; padding:.18rem .5rem; }
    .year-pill { display:inline-flex; align-items:center; gap:.3rem; }
    .year-pill strong { font-weight:800; color:#1e3a8a; }

    .theme-swatches { display:flex; gap:.45rem; flex-wrap:wrap; }
    .swatch { width:28px; height:28px; border-radius:50%; border:2px solid transparent; cursor:pointer; transition:transform .15s ease, border-color .15s ease, box-shadow .15s ease; box-shadow:0 1px 3px rgba(15,23,42,.15); }
    .swatch:hover { transform:scale(1.12); }
    .swatch.on { border-color:#0f172a; box-shadow:0 0 0 2px #fff, 0 0 0 4px #0f172a; transform:scale(1.12); }
    .btn-sm { padding:.45rem .7rem; font-size:.82rem; border-radius:9px; }
    .course { cursor:default; }
    .course-head { display:flex; gap:.8rem; align-items:flex-start; }
    .course-main { cursor:pointer; }
    .chev { flex:0 0 auto; font-size:1.4rem; color:#94a3b8; transition:transform .18s ease; line-height:1; margin-top:.15rem; user-select:none; }
    .chev.open { transform:rotate(90deg); color:#2563eb; }
    .course-detail { margin-top:.85rem; padding-top:.85rem; border-top:1px dashed #d3e0f2; }
    .year-block { margin-bottom:1rem; }
    .year-block:last-child { margin-bottom:0; }
    .year-title { font-size:.82rem; font-weight:700; color:#1e3a8a; margin-bottom:.45rem; letter-spacing:-.01em; }
    .section-block { margin-left:.75rem; margin-bottom:.65rem; }
    .section-title { font-size:.74rem; font-weight:700; color:#4b6c96; margin-bottom:.3rem; text-transform:uppercase; letter-spacing:.06em; }
    .student-list { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:.35rem; }
    .student-list li { display:flex; align-items:center; gap:.6rem; padding:.5rem .7rem; border:1px solid #eef2f8; border-radius:8px; background:#fbfdff; font-size:.84rem; transition:background .15s ease, border-color .15s ease; }
    .student-list li:hover { background:#f3f8ff; border-color:#d7e2f0; }
    .name-link { background:none; border:0; padding:0; font:inherit; font-weight:600; color:#182f4c; cursor:pointer; text-decoration:none; }
    .name-link:hover { color:#2563eb; text-decoration:underline; }
    .small { font-size:.72rem; }
    .badge { padding:.18rem .45rem; border-radius:5px; font-size:.66rem; font-weight:700; text-transform:capitalize; background:#f1f5fa; color:#5b708c; }
    .badge.pending { background:#fff7e6; color:#96650d; }
    .badge.approved { background:#eafaf0; color:#18794e; }
    .badge.suspended { background:#fdeeec; color:#b3261e; }
    .subjects-block { margin-top:.85rem; padding-top:.7rem; border-top:1px dashed #eef2f8; }
    .subject-chips { display:flex; flex-wrap:wrap; gap:.35rem; margin-top:.4rem; }
    .subject-chips .pill { font-size:.7rem; }
    .modal-backdrop { position:fixed; inset:0; z-index:100; background:rgba(15,23,42,.55); display:grid; place-items:center; padding:1rem; }
    .modal { position:relative; width:min(460px,100%); padding:1.35rem; border-radius:14px; background:#fff; border:1px solid #e2e8f0; box-shadow:0 24px 60px rgba(15,23,42,.28); animation:modal-in .16s ease-out; }
    .modal.modal-wide { width:min(780px,95vw); max-height:82vh; overflow:auto; }
    .modal-wide .modal-head { padding-bottom:1rem; border-bottom:1px solid #eef2f8; margin-bottom:1rem; }
    .modal-wide .modal-body { padding-top:.25rem; }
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

    .drill { display:flex; flex-direction:column; gap:.6rem; margin-top:.85rem; padding-top:.85rem; border-top:1px dashed #d3e0f2; }
    .drill-label { font-size:.66rem; font-weight:700; letter-spacing:.09em; text-transform:uppercase; color:#93a1b5; margin-bottom:.3rem; }
    .drill-buttons { display:flex; flex-wrap:wrap; gap:.4rem; margin-bottom:.75rem; }
    .drill-btn { display:inline-flex; align-items:center; gap:.35rem; padding:.4rem .7rem; border:1px solid #d7e2f0; border-radius:8px; background:#fff; font:inherit; font-size:.82rem; font-weight:600; color:#3563a8; cursor:pointer; transition:background .15s ease, border-color .15s ease, color .15s ease; }
    .drill-btn:hover { background:#f3f8ff; border-color:#93c5fd; }
    .drill-btn.on { background:#2563eb; border-color:#2563eb; color:#fff; }
    .drill-count { font-size:.68rem; font-weight:700; opacity:.75; }
    .student-list-wrap { margin-top:.2rem; }
    .section-title { font-size:.74rem; font-weight:700; color:#4b6c96; margin-bottom:.4rem; text-transform:uppercase; letter-spacing:.06em; }
    .student-list { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:.35rem; max-height:min(320px, 38vh); overflow-y:auto; padding-right:.15rem; }
    .student-list li { display:flex; align-items:center; gap:.6rem; padding:.5rem .7rem; border:1px solid #eef2f8; border-radius:8px; background:#fbfdff; font-size:.84rem; transition:background .15s ease, border-color .15s ease; }
    .student-list li:hover { background:#f3f8ff; border-color:#d7e2f0; }
    .name-link { background:none; border:0; padding:0; font:inherit; font-weight:600; color:#182f4c; cursor:pointer; text-decoration:none; }
    .name-link:hover { color:#2563eb; text-decoration:underline; }
    .small { font-size:.72rem; }
    .badge { padding:.18rem .45rem; border-radius:5px; font-size:.66rem; font-weight:700; text-transform:capitalize; background:#f1f5fa; color:#5b708c; margin-left:auto; }
    .badge.pending { background:#fff7e6; color:#96650d; }
    .badge.approved { background:#eafaf0; color:#18794e; }
    .badge.suspended { background:#fdeeec; color:#b3261e; }
    .subject-cards { display:grid; grid-template-columns:repeat(auto-fill, minmax(180px,1fr)); gap:.5rem; margin-top:.4rem; }
    .subject-card { text-align:left; padding:.65rem .75rem; border:1px solid #d7e2f0; border-radius:10px; background:#fff; cursor:pointer; display:flex; flex-direction:column; gap:.25rem; transition:background .15s ease, border-color .15s ease; }
    .subject-card:hover { background:#f3f8ff; border-color:#93c5fd; }
    .subject-card.on { background:#eef4ff; border-color:#2563eb; }
    .sc-top { display:flex; justify-content:space-between; align-items:center; }
    .sc-top strong { font-size:.85rem; color:#1e3a8a; }
    .sc-name { font-size:.78rem; color:#334c6b; }
    .subject-dashboard { margin-top:.85rem; padding:.85rem; border:1px solid #d7e2f0; border-radius:12px; background:#fbfdff; }
    .sd-head h4 { margin:.1rem 0 .3rem; font-size:1.05rem; color:#10233d; }
    .sd-grid { display:flex; gap:.75rem; margin:.7rem 0; }
    .sd-stat { flex:1; padding:.6rem .75rem; border:1px solid #e3ebf6; border-radius:10px; background:#fff; display:flex; flex-direction:column; gap:.15rem; }
    .sd-stat strong { font-size:1.15rem; color:#10233d; }
    .sd-stat span { font-size:.66rem; color:#8a98ac; text-transform:uppercase; letter-spacing:.06em; font-weight:600; }
    .sd-section { margin-top:.75rem; }
    .task-list { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:.35rem; }
    .task-list li { display:flex; align-items:center; gap:.6rem; padding:.4rem .6rem; border:1px solid #eef2f8; border-radius:8px; background:#fff; font-size:.84rem; }
    .check-dot { width:8px; height:8px; border-radius:50%; background:#c3d2e6; flex:0 0 8px; }
    .check-dot.done { background:#2563eb; }
    .task-main { flex:1; min-width:0; display:flex; flex-direction:column; gap:.1rem; }
    .task-main strong { font-size:.84rem; color:#182f4c; } .task-main strong.done { text-decoration:line-through; color:#93a1b5; }
    .task-main small { font-size:.72rem; color:#8a98ac; }
    @container (max-width: 780px) {
      .layout { grid-template-columns:1fr; min-height:0; }
      .form-card, .list-card, .course-scroll { overflow:visible; min-height:0; }
      .list-tools { justify-content:flex-start; }
      .search-box { max-width:none; }
    }
    @media (max-width: 900px) { :host{height:auto; overflow:visible;} .layout{min-height:0;} .form-card,.list-card,.course-scroll{overflow:visible; min-height:0;} }
    @media (max-width: 560px) { .course{flex-wrap:wrap;} .course .btn{margin-left:auto;} .target{flex-direction:column;align-items:flex-start;gap:.5rem;} .modal-actions{flex-direction:column-reverse;} .modal-actions .btn{width:100%;} }
  `]
})
export class AdminCoursesComponent implements OnInit, OnDestroy {
  private taskUnsub?: () => void;
  courses = signal<Course[]>([]);
  subjects = signal<Subject[]>([]);
  students = signal<StudentProfile[]>([]);
  tasks = signal<Task[]>([]);
  loading = signal(true);
  saving = signal(false);
  deleting = signal(false);
  error = signal('');
  deleteError = signal('');
  pendingDelete = signal<Course | null>(null);
  expandedCourse = signal<string | null>(null);
  menuCourse = signal<string | null>(null);
  editTarget = signal<Course | null>(null);
  editSaving = signal(false);
  editError = signal('');
  editForm = { name: '', description: '', theme: 'blue' };
  detailYear = signal<string | null>(null);
  detailSection = signal<string | null>(null);
  expandedSubject = signal<string | null>(null);
  themes = [
    { key: 'blue', label: 'Blue', hex: '#2563eb' },
    { key: 'gray', label: 'Gray', hex: '#64748b' },
    { key: 'red', label: 'Red', hex: '#dc2626' },
    { key: 'green', label: 'Green', hex: '#16a34a' },
    { key: 'purple', label: 'Purple', hex: '#9333ea' },
    { key: 'amber', label: 'Amber', hex: '#d97706' },
  ];
  form = { name: '', description: '', theme: 'blue' };
  search = signal('');
  filteredCourses = computed(() => {
    const q = this.search().trim().toLowerCase();
    const list = this.courses();
    if (!q) return list;
    return list.filter(c => [c.name, c.description]
      .some(value => (value || '').toString().toLowerCase().includes(q)));
  });

  constructor(private data: DataService, private auth: AuthService, private notice: NoticeService) {}

  async ngOnInit() {
    this.taskUnsub = this.data.watchAllTasks(
      list => this.tasks.set(list),
      () => { /* subject task list stays empty if the listener fails */ },
    );
    await this.load();
  }
  ngOnDestroy() { this.taskUnsub?.(); }

  async load() {
    this.loading.set(true);
    try {
      const [courses, subjects, students] = await Promise.all([
        this.data.getCourses().catch(() => [] as Course[]),
        this.data.getSubjects().catch(() => [] as Subject[]),
        this.data.getStudents().catch(() => [] as StudentProfile[]),
      ]);
      let list = courses;
      if (list.length === 0) {
        // First-time setup: copy the built-in starter list once.
        try {
          const initialized = await this.data.isCoursesInitialized();
          if (!initialized) {
            await this.seedStarter();
            await this.data.markCoursesInitialized();
            list = await this.data.getCourses();
          }
        } catch { /* seeding is best-effort */ }
      }
      this.courses.set(list);
      this.subjects.set(subjects);
      this.students.set(students);
    } finally {
      this.loading.set(false);
    }
  }

  private async seedStarter() {
    const uid = this.auth.profile()?.uid || '';
    for (const name of COURSES) {
      await this.data.createCourse({ name, description: '', createdBy: uid, createdAt: Date.now() });
    }
  }

  async addStarter() {
    this.saving.set(true); this.error.set('');
    try {
      const existing = new Set(this.courses().map(c => c.name.toLowerCase()));
      const uid = this.auth.profile()?.uid || '';
      for (const name of COURSES) {
        if (!existing.has(name.toLowerCase())) {
          await this.data.createCourse({ name, description: '', createdBy: uid, createdAt: Date.now() });
        }
      }
      await this.data.markCoursesInitialized().catch(() => {});
      await this.load();
      this.notice.success('Starter courses added.');
    } catch (e: any) {
      this.error.set(e?.message || 'Failed to add starter courses.');
    } finally {
      this.saving.set(false);
    }
  }

  async create() {
    this.error.set('');
    const name = this.form.name.trim();
    if (!name) { this.error.set('Course name is required.'); return; }
    if (this.courses().some(c => c.name.toLowerCase() === name.toLowerCase())) {
      this.error.set('This course already exists.');
      return;
    }
    this.saving.set(true);
    try {
      await this.data.createCourse({
        name,
        description: this.form.description.trim(),
        theme: this.form.theme,
        createdBy: this.auth.profile()?.uid || '',
        createdAt: Date.now(),
      });
      this.form = { name: '', description: '', theme: 'blue' };
      this.notice.success('Course added successfully.');
      await this.load();
    } catch (e: any) {
      this.error.set(e?.message || 'Failed to add course.');
    } finally {
      this.saving.set(false);
    }
  }

  askDelete(c: Course) { this.deleteError.set(''); this.pendingDelete.set(c); }
  cancelDelete() { if (!this.deleting()) { this.pendingDelete.set(null); } }

  async confirmDelete() {
    const c = this.pendingDelete();
    if (!c) return;
    this.deleting.set(true); this.deleteError.set('');
    try {
      await this.data.deleteCourse(c.id);
      this.pendingDelete.set(null);
      this.notice.success(`Deleted ${c.name}.`);
      await this.load();
    } catch (e: any) {
      this.deleteError.set(e?.message || 'Failed to delete course.');
    } finally {
      this.deleting.set(false);
    }
  }

  subjectCount(name: string) { return this.subjects().filter(s => s.course === name).length; }
  studentCount(name: string) { return this.students().filter(s => s.course === name).length; }
  yearCounts(name: string) {
    const years = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
    const labels = ['1st', '2nd', '3rd', '4th'];
    return years.map((y, i) => ({ label: labels[i], count: this.students().filter(s => s.course === name && s.yearLevel === y).length }));
  }
  courseTheme(c: any): string {
    if (c && c.theme) return c.theme;
    const n = (typeof c === 'string' ? c : (c?.name || '')).toLowerCase();
    if (n.includes('electro') || n.includes('magnet')) return 'gray';
    if (n.includes('communication')) return 'red';
    return 'blue';
  }
  courseThemeByName(name: string): string {
    const c = this.courses().find(x => x.name === name);
    return this.courseTheme(c || name);
  }
  toggleMenu(id: string) { this.menuCourse.set(this.menuCourse() === id ? null : id); }

  openEdit(c: Course) {
    this.menuCourse.set(null);
    this.editError.set('');
    this.editForm = { name: c.name, description: c.description || '', theme: this.courseTheme(c) };
    this.editTarget.set(c);
  }

  closeEdit() { if (!this.editSaving()) this.editTarget.set(null); }

  async saveEdit() {
    const c = this.editTarget();
    if (!c) return;
    const name = this.editForm.name.trim();
    if (!name) { this.editError.set('Course name is required.'); return; }
    if (this.courses().some(x => x.id !== c.id && x.name.toLowerCase() === name.toLowerCase())) {
      this.editError.set('This course already exists.');
      return;
    }
    this.editSaving.set(true);
    this.editError.set('');
    try {
      await this.data.updateCourse(c.id, {
        name,
        description: this.editForm.description.trim(),
        theme: this.editForm.theme,
      }, c.name);
      if (this.expandedCourse() === c.name) this.expandedCourse.set(name);
      this.editTarget.set(null);
      this.notice.success(`Updated ${name}.`);
      await this.load();
    } catch (e: any) {
      this.editError.set(e?.message || 'Failed to update course.');
    } finally {
      this.editSaving.set(false);
    }
  }

  openDetail(c: Course) {
    if (this.expandedCourse() === c.name) { this.closeDetail(); return; }
    this.expandedCourse.set(c.name);
    const years = this.yearsForCourse(c.name);
    this.detailYear.set(null);
    this.detailSection.set(null);
  }
  closeDetail() { this.expandedCourse.set(null); this.detailYear.set(null); this.detailSection.set(null); }
  selectYear(y: string) { this.detailYear.set(y); this.detailSection.set(null); }
  selectSection(sec: string) { this.detailSection.set(sec); }
  toggleSubject(id: string) { this.expandedSubject.set(this.expandedSubject() === id ? null : id); }
  subjectById(id: string) { return this.subjects().find(s => s.id === id); }
  tasksForSubject(id: string) { return this.tasks().filter(t => t.subjectId === id); }
  studentName(uid: string) { return this.students().find(s => s.uid === uid)?.displayName || 'Student'; }
  yearsForCourse(name: string) { return ['1st Year', '2nd Year', '3rd Year', '4th Year']; }
  sectionsForCourseYear(name: string, year: string) { return ['A', 'B', 'C', 'D', 'E', 'F', 'G']; }
  studentsFor(name: string, year: string, section: string) { return this.students().filter(s => s.course === name && s.yearLevel === year && s.section === section).sort((a,b) => a.displayName.localeCompare(b.displayName)); }
  dueLabel(iso: string) { const d = new Date(iso + 'T00:00:00'); const sameYear = d.getFullYear() === new Date().getFullYear(); const opts: Intl.DateTimeFormatOptions = { month:'short', day:'numeric' }; if (!sameYear) opts.year = 'numeric'; return d.toLocaleDateString(undefined, opts); }
  studentsInCourseYear(name: string, year: string) { return this.students().filter(s => s.course === name && s.yearLevel === year); }
  subjectsForCourse(name: string) { return this.subjects().filter(s => s.course === name).sort((a,b) => a.code.localeCompare(b.code)); }

  @HostListener('document:keydown.escape')
  onEscape() { if (this.editTarget()) this.closeEdit(); if (this.pendingDelete()) this.cancelDelete(); if (this.expandedCourse()) this.closeDetail(); if (this.menuCourse()) this.menuCourse.set(null); }

  @HostListener('document:click')
  onDocumentClick() { if (this.menuCourse()) this.menuCourse.set(null); }
}