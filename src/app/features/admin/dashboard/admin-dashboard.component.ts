import { Component, HostListener, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { NoticeService } from '../../../core/services/notice.service';
import {
  COURSES, Course, Enrollment, SECTIONS, StudentProfile, Subject, YEAR_LEVELS,
} from '../../../core/models';
import { generateStudentId } from '../../../core/utils/student-id';

type LoadKey = 'students' | 'enrollments' | 'courses';
type ActivityIcon = 'registration' | 'enrollment' | 'approved' | 'rejected' | 'update' | 'id';
type AlertIcon = 'warning' | 'info' | 'danger';

interface ActivityItem {
  icon: ActivityIcon;
  tone: string;
  title: string;
  detail: string;
  at: number;
  relative: string;
  exact: string;
}

interface AlertItem {
  icon: AlertIcon;
  tone: string;
  title: string;
  detail: string;
  link: string;
  action: string;
}

interface ResultDialog {
  title: string;
  message: string;
  studentId: string;
  password?: string;
  note?: string;
}

interface RegistrationForm {
  firstName: string;
  lastName: string;
  email: string;
  course: string;
  yearLevel: string;
  section: string;
  password: string;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="dash">
    <!-- Key statistics -->
    <section class="stats" aria-label="Key statistics">
      <a class="stat-card" routerLink="/admin/directory">
        <span class="stat-ico blue" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="9.5" cy="7" r="3.2"/><path d="M21 20v-1.5a4 4 0 0 0-3-3.87"/><path d="M16 4.13a4 4 0 0 1 0 7.75"/></svg>
        </span>
        <span class="stat-body">
          <span class="stat-label">Total Registered Students</span>
          <strong class="stat-value">{{loading() ? '—' : total()}}</strong>
          <span class="stat-hint">All student accounts</span>
        </span>
      </a>

      <a class="stat-card" routerLink="/admin/courses">
        <span class="stat-ico teal" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="m12 4 9 4-9 4-9-4Z"/><path d="M6.4 10.4v4.3c0 1.6 2.5 2.9 5.6 2.9s5.6-1.3 5.6-2.9v-4.3"/><path d="M21 8v5"/></svg>
        </span>
        <span class="stat-body">
          <span class="stat-label">Active Courses</span>
          <strong class="stat-value">{{loading() ? '—' : courseCount()}}</strong>
          <span class="stat-hint">Course offerings in the catalog</span>
        </span>
      </a>

      <a class="stat-card" routerLink="/admin/directory">
        <span class="stat-ico indigo" aria-hidden="true">
          <svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2"/><circle cx="8.5" cy="11" r="1.8"/><path d="M5.8 15.4a3.2 3.2 0 0 1 5.4 0"/><path d="M14 10h4"/><path d="M14 13.5h3"/></svg>
        </span>
        <span class="stat-body">
          <span class="stat-label">Total Student IDs Generated</span>
          <strong class="stat-value">{{loading() ? '—' : idCount()}}</strong>
          <span class="stat-hint">Students with an assigned ID</span>
        </span>
      </a>
    </section>

    <!-- Analytics -->
    <section class="analytics" aria-label="Student analytics">
      <article class="card chart-card">
        <header class="card-head">
          <div>
            <h3>Students by course</h3>
            <p>Distribution across academic programs</p>
          </div>
          <span class="chip">{{courseSlices().length}} program{{courseSlices().length === 1 ? '' : 's'}}</span>
        </header>
        <div class="donut-wrap" *ngIf="courseSlices().length; else noCourse">
          <div class="donut" [style.background]="donutBackground()" aria-hidden="true">
            <span class="donut-hole"><strong>{{total()}}</strong><small>students</small></span>
          </div>
          <ul class="legend">
            <li *ngFor="let row of courseSlices()">
              <span class="dot" [style.background]="row.color"></span>
              <span class="legend-name" [title]="row.name">{{row.name}}</span>
              <strong>{{row.count}}</strong>
              <span class="legend-pct">{{row.pct}}%</span>
            </li>
          </ul>
        </div>
        <ng-template #noCourse><div class="empty">No student records yet.</div></ng-template>
      </article>

      <article class="card chart-card">
        <header class="card-head">
          <div>
            <h3>Students by year level</h3>
            <p>Count per academic year</p>
          </div>
        </header>
        <div class="bar-list" *ngIf="yearRows().length; else noYear">
          <div class="bar-row" *ngFor="let row of yearRows()">
            <div class="bar-label">
              <span>{{row.name}}</span>
              <strong>{{row.count}} <span>· {{row.share}}%</span></strong>
            </div>
            <div class="bar-track"><span class="bar-fill" [style.width.%]="row.width"></span></div>
          </div>
        </div>
        <ng-template #noYear><div class="empty">No student records yet.</div></ng-template>
      </article>

      <article class="card chart-card trend-card">
        <header class="card-head">
          <div>
            <h3>Monthly registration trend</h3>
            <p>New student accounts over the last six months</p>
          </div>
          <span class="chip">{{thisMonthCount()}} this month</span>
        </header>
        <div class="trend" *ngIf="monthTotal(); else noTrend">
          <div class="trend-col" *ngFor="let month of monthRows()">
            <span class="trend-value">{{month.count}}</span>
            <div class="trend-track"><span class="trend-bar" [style.height.%]="month.height"></span></div>
            <span class="trend-label">{{month.label}}</span>
          </div>
        </div>
        <ng-template #noTrend><div class="empty">No registrations in the last six months.</div></ng-template>
      </article>
    </section>

    <!-- Quick actions -->
    <section class="card actions-card" aria-label="Quick actions">
      <header class="card-head">
        <div>
          <h3>Quick actions</h3>
          <p>Common administrative tasks, one click away</p>
        </div>
      </header>
      <div class="actions">
        <button class="action" type="button" (click)="openRegister()">
          <span class="action-ico blue" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M15 20v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V20"/><circle cx="8.5" cy="7" r="3.2"/><path d="M19 8v6"/><path d="M16 11h6"/></svg>
          </span>
          <span class="action-copy"><strong>Register New Student</strong><small>Create a student account</small></span>
          <svg class="action-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
        </button>

        <button class="action" type="button" (click)="openIdModal()">
          <span class="action-ico indigo" aria-hidden="true">
            <svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2"/><circle cx="8.5" cy="11" r="1.8"/><path d="M5.8 15.4a3.2 3.2 0 0 1 5.4 0"/><path d="M14 10h4"/><path d="M14 13.5h3"/></svg>
          </span>
          <span class="action-copy"><strong>Generate Student ID</strong><small>{{missingIdCount()}} student{{missingIdCount() === 1 ? '' : 's'}} without an ID</small></span>
          <svg class="action-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
        </button>

        <a class="action" routerLink="/admin/courses">
          <span class="action-ico teal" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="m12 4 9 4-9 4-9-4Z"/><path d="M6.4 10.4v4.3c0 1.6 2.5 2.9 5.6 2.9s5.6-1.3 5.6-2.9v-4.3"/></svg>
          </span>
          <span class="action-copy"><strong>Manage Courses</strong><small>{{courseCount()}} course offerings</small></span>
          <svg class="action-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
        </a>
      </div>
    </section>

    <!-- Activities and alerts -->
    <div class="split">
      <section class="card activity-card" aria-label="Recent activities">
        <header class="card-head">
          <div>
            <h3>Recent activities</h3>
            <p>Latest student and enrollment events</p>
          </div>
          <span class="chip">Latest {{recentActivities().length}}</span>
        </header>
        <ul class="activity-list" *ngIf="recentActivities().length; else noActivity">
          <li class="activity" *ngFor="let item of recentActivities()">
            <span class="activity-ico" [ngClass]="item.tone" aria-hidden="true">
              <svg *ngIf="item.icon === 'registration'" viewBox="0 0 24 24"><path d="M15 20v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V20"/><circle cx="8.5" cy="7" r="3.2"/><path d="M19 8v6"/><path d="M16 11h6"/></svg>
              <svg *ngIf="item.icon === 'enrollment'" viewBox="0 0 24 24"><rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5h6v2.5H9z"/><path d="M9 12h6"/><path d="M9 16h4"/></svg>
              <svg *ngIf="item.icon === 'approved'" viewBox="0 0 24 24"><path d="m5 12.5 4.2 4.2L19 7"/></svg>
              <svg *ngIf="item.icon === 'rejected'" viewBox="0 0 24 24"><path d="M7 7l10 10"/><path d="M17 7 7 17"/></svg>
              <svg *ngIf="item.icon === 'update'" viewBox="0 0 24 24"><path d="M4 20h4l10-10-4-4L4 16Z"/><path d="m14 6 4 4"/></svg>
              <svg *ngIf="item.icon === 'id'" viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2"/><circle cx="8.5" cy="11" r="1.8"/><path d="M5.8 15.4a3.2 3.2 0 0 1 5.4 0"/><path d="M14 10h4"/><path d="M14 13.5h3"/></svg>
            </span>
            <span class="activity-copy">
              <strong>{{item.title}}</strong>
              <small>{{item.detail}}</small>
            </span>
            <span class="activity-time" [title]="item.exact">{{item.relative}}</span>
          </li>
        </ul>
        <ng-template #noActivity><div class="empty">No activity recorded yet.</div></ng-template>
      </section>

      <section class="card alert-card" aria-label="System alerts">
        <header class="card-head">
          <div>
            <h3>System alerts</h3>
            <p>Items that may need your attention</p>
          </div>
          <span class="chip warn" *ngIf="systemAlerts().length">{{systemAlerts().length}}</span>
        </header>
        <ul class="alert-list" *ngIf="systemAlerts().length; else noAlerts">
          <li class="alert" *ngFor="let alert of systemAlerts()">
            <span class="alert-ico" [ngClass]="alert.tone" aria-hidden="true">
              <svg *ngIf="alert.icon === 'warning'" viewBox="0 0 24 24"><path d="M12 4 3.2 19h17.6L12 4Z"/><path d="M12 9v4.5"/><path d="M12 16.5h.01"/></svg>
              <svg *ngIf="alert.icon === 'info'" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>
              <svg *ngIf="alert.icon === 'danger'" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/></svg>
            </span>
            <span class="alert-copy">
              <strong>{{alert.title}}</strong>
              <small>{{alert.detail}}</small>
            </span>
            <a class="alert-link" [routerLink]="alert.link">{{alert.action}}</a>
          </li>
        </ul>
        <ng-template #noAlerts><div class="empty ok">Everything looks up to date.</div></ng-template>
      </section>
    </div>

    <!-- Registered students preview -->
    <section class="card students-card" aria-label="Registered students">
      <header class="card-head students-head">
        <div>
          <h3>Registered students</h3>
          <p>Preview of the student directory, sorted by Student ID</p>
        </div>
        <a class="text-link" routerLink="/admin/directory">
          View all students
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
        </a>
      </header>

      <div class="student-toolbar">
        <div class="field">
          <label>Course</label>
          <select [ngModel]="fCourse()" (ngModelChange)="fCourse.set($event)">
            <option value="">All courses</option>
            <option *ngFor="let c of courseNames()" [value]="c">{{c}}</option>
          </select>
        </div>
        <div class="field">
          <label>Year level</label>
          <select [ngModel]="fYear()" (ngModelChange)="fYear.set($event)">
            <option value="">All year levels</option>
            <option *ngFor="let y of yearNames()" [value]="y">{{y}}</option>
          </select>
        </div>
        <button class="btn btn-outline reset" type="button" (click)="resetFilters()" *ngIf="fCourse() || fYear()">Reset</button>
        <span class="result-count">{{filtered().length}} of {{total()}} student{{total() === 1 ? '' : 's'}}</span>
      </div>

      <div class="list">
        <a class="row" *ngFor="let s of previewStudents()" [routerLink]="['/admin/students', s.uid]">
          <span class="avatar"><img *ngIf="s.photoURL" [src]="s.photoURL" [alt]="s.displayName" /><span *ngIf="!s.photoURL">{{initials(s.displayName)}}</span></span>
          <span class="who">
            <strong>{{s.displayName}}</strong>
            <small>ID {{s.studentId || 'Not assigned'}}</small>
          </span>
          <span class="meta">{{s.course || 'No course'}}</span>
          <span class="meta">{{s.yearLevel || 'No year level'}} · Section {{s.section || '—'}}</span>
          <span class="status" [class.off]="s.status === 'suspended'" [class.pending]="s.status === 'pending'">{{s.status === 'suspended' ? 'Suspended' : s.status === 'pending' ? 'Pending' : 'Active'}}</span>
          <svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
        </a>
        <div class="empty" *ngIf="previewStudents().length === 0">No students match the current filters.</div>
      </div>

      <footer class="students-foot" *ngIf="filtered().length > previewStudents().length">
        <a class="text-link" routerLink="/admin/directory">View all {{filtered().length}} matching students</a>
      </footer>
    </section>
  </div>

  <!-- Register student -->
  <div class="modal-backdrop" *ngIf="showRegister()" (click)="closeRegister()">
    <div class="modal reg-modal" role="dialog" aria-modal="true" aria-labelledby="registerStudentTitle" (click)="$event.stopPropagation()">
      <div class="modal-header">
        <div>
          <h3 id="registerStudentTitle">Register new student</h3>
          <p class="modal-sub">Create an active student account with a system-generated Student ID.</p>
        </div>
        <button class="icon-btn" type="button" (click)="closeRegister()" aria-label="Close" [disabled]="regBusy()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <div class="modal-body">
        <div class="reg-grid">
          <div class="field">
            <label>First name</label>
            <input [(ngModel)]="regForm.firstName" name="regFirst" placeholder="Juan" [disabled]="regBusy()" />
          </div>
          <div class="field">
            <label>Last name</label>
            <input [(ngModel)]="regForm.lastName" name="regLast" placeholder="Dela Cruz" [disabled]="regBusy()" />
          </div>
          <div class="field reg-span">
            <label>Gmail address</label>
            <input type="email" [(ngModel)]="regForm.email" name="regEmail" placeholder="student@gmail.com" [disabled]="regBusy()" />
          </div>
          <div class="field">
            <label>Course</label>
            <select [(ngModel)]="regForm.course" name="regCourse" [disabled]="regBusy()">
              <option *ngFor="let c of courseNames()" [value]="c">{{c}}</option>
            </select>
          </div>
          <div class="field">
            <label>Year level</label>
            <select [(ngModel)]="regForm.yearLevel" name="regYear" [disabled]="regBusy()">
              <option *ngFor="let y of yearNames()" [value]="y">{{y}}</option>
            </select>
          </div>
          <div class="field">
            <label>Section</label>
            <select [(ngModel)]="regForm.section" name="regSection" [disabled]="regBusy()">
              <option *ngFor="let s of sections" [value]="s">{{s}}</option>
            </select>
          </div>
          <div class="field">
            <label>Temporary password</label>
            <div class="pw-row">
              <input [(ngModel)]="regForm.password" name="regPassword" [disabled]="regBusy()" />
              <button class="regen" type="button" (click)="regeneratePassword()" [disabled]="regBusy()">Regenerate</button>
            </div>
          </div>
        </div>
        <p class="reg-note">The Student ID is generated automatically and emailed to the student's Gmail. Share the temporary password securely; the student can change it after signing in.</p>
        <p class="error" *ngIf="regError()">{{regError()}}</p>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" type="button" (click)="closeRegister()" [disabled]="regBusy()">Cancel</button>
        <button class="btn btn-primary" type="button" (click)="submitRegister()" [disabled]="regBusy()">{{regBusy() ? 'Registering…' : 'Register student'}}</button>
      </div>
    </div>
  </div>

  <!-- Generate Student ID -->
  <div class="modal-backdrop" *ngIf="showIdModal()" (click)="showIdModal.set(false)">
    <div class="modal id-modal" role="dialog" aria-modal="true" aria-labelledby="generateIdTitle" (click)="$event.stopPropagation()">
      <div class="modal-header">
        <div>
          <h3 id="generateIdTitle">Generate Student ID</h3>
          <p class="modal-sub">Issue a system-generated ID to a student record that does not have one yet.</p>
        </div>
        <button class="icon-btn" type="button" (click)="showIdModal.set(false)" aria-label="Close" [disabled]="idBusy()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <div class="modal-body">
        <ng-container *ngIf="missingIdStudents().length; else idEmpty">
          <div class="id-list">
            <label class="id-option" *ngFor="let s of missingIdStudents()">
              <input type="radio" name="idStudent" [value]="s.uid" [checked]="selectedIdUid() === s.uid" (change)="selectedIdUid.set(s.uid)" [disabled]="idBusy()" />
              <span class="avatar sm"><img *ngIf="s.photoURL" [src]="s.photoURL" [alt]="s.displayName" /><span *ngIf="!s.photoURL">{{initials(s.displayName)}}</span></span>
              <span class="id-copy">
                <strong>{{s.displayName}}</strong>
                <small>{{s.course || 'No course'}} · {{s.yearLevel || 'No year level'}} · Section {{s.section || '—'}}</small>
              </span>
            </label>
          </div>
          <p class="reg-note">Generating an ID updates the student record. It does not change how an existing account signs in.</p>
          <p class="error" *ngIf="idError()">{{idError()}}</p>
        </ng-container>
        <ng-template #idEmpty>
          <div class="id-empty">
            <span class="id-ok" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="m5 12.5 4.2 4.2L19 7"/></svg>
            </span>
            <strong>Every student already has a Student ID</strong>
            <p>IDs are generated automatically when a new student account is registered.</p>
            <button class="btn btn-primary" type="button" (click)="openRegisterFromId()">Register new student</button>
          </div>
        </ng-template>
      </div>
      <div class="modal-footer" *ngIf="missingIdStudents().length">
        <button class="btn btn-outline" type="button" (click)="showIdModal.set(false)" [disabled]="idBusy()">Cancel</button>
        <button class="btn btn-primary" type="button" (click)="generateIdForSelected()" [disabled]="idBusy() || !selectedIdUid()">{{idBusy() ? 'Generating…' : 'Generate ID'}}</button>
      </div>
    </div>
  </div>

  <!-- Credential / result dialog -->
  <div class="modal-backdrop" *ngIf="resultDialog() as res" (click)="resultDialog.set(null)">
    <div class="modal modal-confirm" role="dialog" aria-modal="true" aria-labelledby="resultTitle" (click)="$event.stopPropagation()">
      <div class="modal-body success-body">
        <span class="success-ico" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="m5 12.5 4.2 4.2L19 7"/></svg>
        </span>
        <h3 id="resultTitle">{{res.title}}</h3>
        <p>{{res.message}}</p>
        <div class="credential-list">
          <div class="credential">
            <div class="credential-copy">
              <span>Student ID</span>
              <strong>{{res.studentId}}</strong>
            </div>
            <button class="copy-btn" type="button" (click)="copyValue(res.studentId, 'Student ID')" aria-label="Copy Student ID" title="Copy Student ID">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>
            </button>
          </div>
          <div class="credential" *ngIf="res.password">
            <div class="credential-copy">
              <span>Temporary password</span>
              <strong>{{res.password}}</strong>
            </div>
            <button class="copy-btn" type="button" (click)="copyValue(res.password || '', 'Temporary password')" aria-label="Copy temporary password" title="Copy temporary password">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>
            </button>
          </div>
        </div>
        <p class="result-note" *ngIf="res.note">{{res.note}}</p>
      </div>
      <div class="modal-footer center">
        <button class="btn btn-primary" type="button" (click)="resultDialog.set(null)">Done</button>
      </div>
    </div>
  </div>
  `,
  styles: [`
    :host { display:block; }
    .dash { display:flex; flex-direction:column; gap:14px; }

    /* Shared card treatment: flat, quiet, professional */
    .card {
      background:#fff;
      border:1px solid #e2e9f2;
      border-radius:14px;
      box-shadow:0 1px 2px rgba(15,23,42,.04), 0 12px 28px -24px rgba(15,23,42,.4);
    }
    .card:hover { transform:none; box-shadow:0 1px 2px rgba(15,23,42,.04), 0 12px 28px -24px rgba(15,23,42,.4); }
    .card-head { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; padding:16px 18px; border-bottom:1px solid #edf1f6; }
    .card-head h3 { margin:0; font-size:.94rem; font-weight:650; letter-spacing:-.01em; color:#15283f; }
    .card-head p { margin:3px 0 0; font-size:.76rem; line-height:1.45; color:#7b8ba0; }
    .chip { flex:0 0 auto; display:inline-flex; align-items:center; height:22px; padding:0 8px; border-radius:999px; background:#f1f5f9; color:#52657a; font-size:.68rem; font-weight:650; white-space:nowrap; }
    .chip.warn { background:#fef3c7; color:#92400e; }
    .empty { padding:28px 16px; text-align:center; font-size:.8rem; color:#8494aa; border:0; background:transparent; }
    .empty.ok { color:#15803d; font-weight:550; }

    /* Statistics */
    .stats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; }
    .stat-card {
      display:flex; align-items:center; gap:12px; padding:16px;
      background:#fff; border:1px solid #e2e9f2; border-radius:14px;
      box-shadow:0 1px 2px rgba(15,23,42,.04), 0 12px 28px -24px rgba(15,23,42,.4);
      color:inherit; text-decoration:none;
      transition:border-color .15s ease, box-shadow .15s ease;
    }
    .stat-card:hover { border-color:#c9d8ec; box-shadow:0 1px 2px rgba(15,23,42,.05), 0 14px 30px -22px rgba(15,23,42,.45); }
    .stat-ico { width:38px; height:38px; flex:0 0 38px; display:grid; place-items:center; border-radius:9px; }
    .stat-ico svg { width:19px; height:19px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .stat-ico.blue { background:#eff4ff; color:#2563eb; }
    .stat-ico.amber { background:#fff7e8; color:#b45309; }
    .stat-ico.teal { background:#ecfdf5; color:#047857; }
    .stat-ico.indigo { background:#f1f0ff; color:#4f46e5; }
    .stat-body { display:flex; flex-direction:column; gap:1px; min-width:0; }
    .stat-label { font-size:.72rem; font-weight:600; color:#64748b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .stat-value { font-family:var(--font-display); font-size:1.55rem; line-height:1.2; font-weight:700; letter-spacing:-.02em; color:#12294a; }
    .stat-hint { font-size:.68rem; color:#94a3b8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }

    /* Analytics */
    .analytics { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
    .chart-card { display:flex; flex-direction:column; min-width:0; }
    .chart-card .card-head { border-bottom:0; padding-bottom:6px; }
    .donut-wrap { display:flex; align-items:center; gap:20px; padding:4px 18px 18px; flex-wrap:wrap; }
    .donut { position:relative; width:132px; height:132px; flex:0 0 132px; border-radius:50%; }
    .donut::after { content:""; position:absolute; inset:18px; border-radius:50%; background:#fff; box-shadow:inset 0 0 0 1px #eef2f7; }
    .donut-hole { position:absolute; inset:18px; z-index:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; }
    .donut-hole strong { font-family:var(--font-display); font-size:1.35rem; color:#12294a; }
    .donut-hole small { font-size:.62rem; color:#8494aa; }
    .legend { flex:1 1 180px; min-width:0; list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:8px; }
    .legend li { display:flex; align-items:center; gap:8px; }
    .legend .dot { width:8px; height:8px; flex:0 0 8px; border-radius:50%; }
    .legend-name { flex:1; min-width:0; font-size:.76rem; color:#42566d; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .legend strong { font-size:.76rem; color:#1e334a; }
    .legend-pct { width:34px; text-align:right; font-size:.7rem; color:#94a3b8; }
    .bar-list { display:flex; flex-direction:column; gap:13px; padding:8px 18px 20px; }
    .bar-row { display:flex; flex-direction:column; gap:6px; }
    .bar-label { display:flex; align-items:center; justify-content:space-between; gap:10px; font-size:.78rem; color:#42566d; }
    .bar-label strong { font-size:.74rem; font-weight:650; color:#1e334a; }
    .bar-label strong span { font-weight:500; color:#94a3b8; }
    .bar-track { height:7px; border-radius:999px; background:#eef2f7; overflow:hidden; }
    .bar-fill { display:block; height:100%; border-radius:inherit; background:#2563eb; transition:width .3s ease; }
    .trend-card { grid-column:1 / -1; }
    .trend { display:flex; align-items:flex-end; gap:clamp(12px,4vw,48px); padding:10px 22px 20px; min-height:172px; }
    .trend-col { flex:1; min-width:0; display:flex; flex-direction:column; align-items:center; gap:7px; }
    .trend-value { font-size:.7rem; font-weight:600; color:#52657a; }
    .trend-track { width:100%; max-width:58px; height:118px; display:flex; align-items:flex-end; border-radius:6px 6px 3px 3px; background:#f4f7fb; }
    .trend-bar { width:100%; border-radius:6px 6px 3px 3px; background:#2563eb; min-height:2px; transition:height .3s ease; }
    .trend-label { font-size:.7rem; color:#8494aa; }

    /* Quick actions */
    .actions-card .card-head { border-bottom:0; padding-bottom:8px; }
    .actions { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:10px; padding:0 18px 18px; }
    .action {
      display:flex; align-items:center; gap:10px; min-width:0; padding:12px;
      border:1px solid #e6ecf3; border-radius:10px; background:#fff; color:inherit;
      font:inherit; text-align:left; text-decoration:none; cursor:pointer;
      transition:border-color .15s ease, background .15s ease;
    }
    .action:hover { border-color:#c9d8ec; background:#fafcff; }
    .action-ico { width:34px; height:34px; flex:0 0 34px; display:grid; place-items:center; border-radius:8px; }
    .action-ico svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .action-ico.blue { background:#eff4ff; color:#2563eb; }
    .action-ico.indigo { background:#f1f0ff; color:#4f46e5; }
    .action-ico.amber { background:#fff7e8; color:#b45309; }
    .action-ico.teal { background:#ecfdf5; color:#047857; }
    .action-copy { flex:1; min-width:0; display:flex; flex-direction:column; gap:1px; }
    .action-copy strong { font-size:.78rem; font-weight:600; color:#1e334a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .action-copy small { font-size:.68rem; color:#8494aa; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .action-go { width:14px; height:14px; flex:0 0 14px; fill:none; stroke:#b6c4d6; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    .action:hover .action-go { stroke:#2563eb; }
    .action-badge { flex:0 0 auto; min-width:20px; height:19px; padding:0 6px; display:grid; place-items:center; border-radius:999px; background:#fef3c7; color:#92400e; font-size:.64rem; font-weight:700; }

    /* Activities and alerts */
    .split { display:grid; grid-template-columns:minmax(0,1.15fr) minmax(0,1fr); gap:12px; align-items:start; }
    .activity-list, .alert-list { list-style:none; margin:0; padding:6px 0; }
    .activity { display:flex; align-items:flex-start; gap:11px; padding:10px 18px; border-bottom:1px solid #f1f4f8; }
    .activity:last-child, .alert:last-child { border-bottom:0; }
    .activity-ico, .alert-ico { flex:0 0 auto; display:grid; place-items:center; }
    .activity-ico { width:30px; height:30px; margin-top:1px; border-radius:8px; }
    .activity-ico svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .activity-ico.blue { background:#eff4ff; color:#2563eb; }
    .activity-ico.amber { background:#fff7e8; color:#b45309; }
    .activity-ico.green { background:#ecfdf3; color:#15803d; }
    .activity-ico.red { background:#fef2f2; color:#b91c1c; }
    .activity-ico.slate { background:#f1f5f9; color:#52657a; }
    .activity-ico.indigo { background:#f1f0ff; color:#4f46e5; }
    .activity-copy, .alert-copy { flex:1; min-width:0; display:flex; flex-direction:column; gap:1px; }
    .activity-copy strong, .alert-copy strong { font-size:.78rem; font-weight:600; color:#1e334a; }
    .activity-copy small, .alert-copy small { font-size:.71rem; line-height:1.4; color:#7b8ba0; }
    .activity-time { flex:0 0 auto; margin-top:1px; font-size:.68rem; color:#94a3b8; white-space:nowrap; }
    .alert { display:flex; align-items:flex-start; gap:10px; padding:11px 16px; border-bottom:1px solid #f1f4f8; }
    .alert-ico { width:28px; height:28px; border-radius:7px; }
    .alert-ico svg { width:14px; height:14px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .alert-ico.amber { background:#fff7e8; color:#b45309; }
    .alert-ico.blue { background:#eff4ff; color:#2563eb; }
    .alert-ico.green { background:#ecfdf5; color:#047857; }
    .alert-ico.red { background:#fef2f2; color:#b91c1c; }
    .alert-link { flex:0 0 auto; align-self:center; font-size:.7rem; font-weight:600; color:#2563eb; white-space:nowrap; }
    .alert-link:hover { text-decoration:underline; }

    /* Registered students */
    .students-card { overflow:hidden; }
    .students-head { align-items:center; }
    .text-link { display:inline-flex; align-items:center; gap:4px; font-size:.75rem; font-weight:600; color:#2563eb; white-space:nowrap; }
    .text-link:hover { text-decoration:underline; }
    .text-link svg { width:13px; height:13px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    .student-toolbar { display:flex; align-items:flex-end; gap:10px; flex-wrap:wrap; padding:12px 18px; border-bottom:1px solid #edf1f6; background:#fafcff; }
    .student-toolbar .field { flex:0 1 200px; margin:0; }
    .student-toolbar .field label { font-size:.68rem; font-weight:600; color:#64748b; }
    .student-toolbar .field select { padding:7px 10px; border-radius:7px; border-color:#d6e0ec; font-size:.78rem; }
    .student-toolbar .reset { height:34px; padding:0 12px; border-radius:7px; font-size:.76rem; }
    .result-count { margin-left:auto; font-size:.72rem; color:#8494aa; }
    .list { display:flex; flex-direction:column; }
    .row { display:grid; grid-template-columns:38px minmax(170px,1.4fr) minmax(130px,1fr) minmax(105px,1fr) auto 16px; align-items:center; gap:12px; padding:10px 18px; border-bottom:1px solid #f1f4f8; text-decoration:none; color:inherit; transition:background .13s ease; }
    .row:last-child { border-bottom:0; }
    .row:hover { background:#fafcff; }
    .avatar { width:34px; height:34px; border-radius:50%; overflow:hidden; display:grid; place-items:center; background:#eef2f7; border:1px solid #dfe7f0; color:#475569; font-size:.66rem; font-weight:700; }
    .avatar img { width:100%; height:100%; object-fit:cover; display:block; }
    .avatar.sm { width:30px; height:30px; flex:0 0 30px; font-size:.62rem; }
    .who { display:flex; flex-direction:column; gap:1px; min-width:0; }
    .who strong { font-size:.84rem; font-weight:600; color:#1e334a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .who small { font-size:.71rem; color:#8494aa; }
    .meta { font-size:.77rem; color:#52657a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .status { justify-self:end; padding:3px 8px; border-radius:999px; background:#ecfdf3; color:#15803d; font-size:.66rem; font-weight:600; white-space:nowrap; }
    .status.off { background:#fef2f2; color:#b91c1c; }
    .status.pending { background:#fff7e8; color:#b45309; }
    .go { width:15px; height:15px; fill:none; stroke:#b6c4d6; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; transition:stroke .13s ease, transform .13s ease; }
    .row:hover .go { stroke:#2563eb; transform:translateX(2px); }
    .students-foot { padding:10px 18px; border-top:1px solid #edf1f6; text-align:center; background:#fafcff; }

    /* Dialogs */
    .modal-sub { margin:3px 0 0; font-size:.75rem; line-height:1.45; color:#7b8ba0; }
    .icon-btn svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; }
    .reg-modal { width:min(580px,100%); }
    .reg-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
    .reg-grid .reg-span { grid-column:1 / -1; }
    .reg-grid .field label { font-size:.74rem; color:#52657a; }
    .reg-grid .field input, .reg-grid .field select { padding:.6rem .7rem; border-radius:8px; font-size:.82rem; }
    .pw-row { display:flex; gap:6px; }
    .pw-row input { flex:1; min-width:0; background:#f8fafc; }
    .regen { flex:0 0 auto; padding:0 10px; border:1px solid #d6e0ec; border-radius:8px; background:#fff; color:#52657a; font-size:.72rem; font-weight:600; }
    .regen:hover:not(:disabled) { background:#f8fafc; }
    .regen:disabled { opacity:.55; cursor:not-allowed; }
    .reg-note { margin:12px 0 0; font-size:.72rem; line-height:1.5; color:#8494aa; }
    .error { margin:10px 0 0; }
    .id-modal { width:min(500px,100%); }
    .id-list { display:flex; flex-direction:column; gap:4px; max-height:250px; overflow:auto; border:1px solid #e6ecf3; border-radius:8px; padding:6px; }
    .id-option { display:flex; align-items:center; gap:9px; padding:8px 10px; border-radius:6px; cursor:pointer; }
    .id-option:hover { background:#f8fafc; }
    .id-option input { flex:0 0 auto; accent-color:#2563eb; }
    .id-copy { min-width:0; display:flex; flex-direction:column; gap:1px; }
    .id-copy strong { font-size:.79rem; font-weight:600; color:#1e334a; }
    .id-copy small { font-size:.69rem; color:#8494aa; }
    .id-empty { display:flex; flex-direction:column; align-items:center; text-align:center; gap:6px; padding:8px 4px 4px; }
    .id-ok { width:36px; height:36px; display:grid; place-items:center; border-radius:50%; background:#ecfdf3; color:#15803d; }
    .id-ok svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }
    .id-empty strong { margin-top:4px; font-size:.92rem; font-weight:650; color:#15283f; }
    .id-empty p { margin:0 0 12px; font-size:.8rem; line-height:1.5; color:#7b8ba0; }
    .credential-list { width:100%; margin-top:14px; border:1px solid #e6ecf3; border-radius:8px; overflow:hidden; text-align:left; }
    .credential { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 12px; border-bottom:1px solid #edf1f6; }
    .credential:last-child { border-bottom:0; }
    .credential-copy { min-width:0; display:flex; flex-direction:column; gap:2px; }
    .credential-copy span { font-size:.68rem; color:#7b8ba0; }
    .credential-copy strong { font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; font-size:.88rem; letter-spacing:.02em; color:#1e334a; overflow-wrap:anywhere; }
    .copy-btn { flex:0 0 auto; width:26px; height:26px; display:grid; place-items:center; border:1px solid #e2e8f0; border-radius:6px; background:#fff; color:#64748b; }
    .copy-btn:hover { background:#f8fafc; color:#2563eb; }
    .copy-btn svg { width:13px; height:13px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .result-note { margin:10px 0 0; font-size:.72rem; line-height:1.5; color:#8494aa; }

    /* Responsive */
    @media (max-width:1180px) {
      .stats { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .actions { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .split { grid-template-columns:1fr; }
    }
    @media (max-width:860px) {
      .analytics { grid-template-columns:1fr; }
      .trend-card { grid-column:auto; }
      .row { grid-template-columns:38px 1fr auto; }
      .row .meta, .row .go { display:none; }
    }
    @media (max-width:620px) {
      .stats { grid-template-columns:1fr; }
      .actions { grid-template-columns:1fr; }
      .reg-grid { grid-template-columns:1fr; }
      .reg-grid .reg-span { grid-column:auto; }
      .student-toolbar .field { flex:1 1 100%; }
      .result-count { margin-left:0; }
      .donut-wrap { justify-content:center; }
      .trend { gap:10px; }
    }
  `]
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  students = signal<StudentProfile[]>([]);
  enrollments = signal<Enrollment[]>([]);
  courses = signal<Course[]>([]);
  subjects = signal<Subject[]>([]);
  loading = signal(true);
  fCourse = signal('');
  fYear = signal('');
  now = signal(Date.now());

  showRegister = signal(false);
  regBusy = signal(false);
  regError = signal('');
  regForm: RegistrationForm = this.emptyForm();

  showIdModal = signal(false);
  idBusy = signal(false);
  idError = signal('');
  selectedIdUid = signal('');

  resultDialog = signal<ResultDialog | null>(null);

  readonly sections = SECTIONS;
  private readonly unsubs: Array<() => void> = [];
  private readonly seen: Record<LoadKey, boolean> = { students: false, enrollments: false, courses: false };
  private clock?: ReturnType<typeof setInterval>;

  total = computed(() => this.students().length);
  courseCount = computed(() => {
    const catalog = this.courses().filter(course => !!course.name).map(course => course.name);
    // The starter catalog is seeded the first time Courses is opened. Before
    // that, show the programs that students are actually enrolled in.
    if (catalog.length) return new Set(catalog).size;
    return new Set(this.students().map(student => student.course).filter(Boolean)).size;
  });
  idCount = computed(() => this.students().filter(s => !!s.studentId).length);
  suspendedCount = computed(() => this.students().filter(s => s.status === 'suspended').length);
  incompleteCount = computed(() =>
    this.students().filter(s => !s.studentId || !s.course || !s.yearLevel || !s.section).length,
  );
  missingIdCount = computed(() => this.students().filter(s => !s.studentId).length);
  newThisWeek = computed(() => {
    const cutoff = this.now() - 7 * 24 * 60 * 60 * 1000;
    return this.students().filter(s => (s.createdAt || 0) >= cutoff).length;
  });

  courseNames = computed(() => {
    const names = new Set<string>();
    for (const course of this.courses()) if (course.name) names.add(course.name);
    for (const student of this.students()) if (student.course) names.add(student.course);
    if (!names.size) COURSES.forEach(course => names.add(course));
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  });

  yearNames = computed(() => {
    const names = new Set<string>(YEAR_LEVELS);
    for (const student of this.students()) if (student.yearLevel) names.add(student.yearLevel);
    return Array.from(names);
  });

  filtered = computed(() => {
    const course = this.fCourse();
    const year = this.fYear();
    return this.students()
      .filter(s => (!course || s.course === course) && (!year || s.yearLevel === year))
      .sort((a, b) => this.tail(a) - this.tail(b) || (a.displayName || '').localeCompare(b.displayName || ''));
  });

  previewStudents = computed(() => this.filtered().slice(0, 8));

  courseSlices = computed(() => {
    const counts = new Map<string, number>();
    for (const student of this.students()) {
      const name = (student.course || '').trim() || 'Unassigned';
      counts.set(name, (counts.get(name) || 0) + 1);
    }
    const total = this.total() || 1;
    const palette = ['#2563eb', '#0ea5e9', '#6366f1', '#14b8a6', '#f59e0b', '#8b5cf6', '#64748b'];
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count], index) => ({
        name,
        count,
        pct: Math.round((count / total) * 100),
        color: palette[index % palette.length],
      }));
  });

  donutBackground = computed(() => {
    const total = this.total();
    const slices = this.courseSlices();
    if (!total || !slices.length) return 'transparent';
    let offset = 0;
    const stops = slices.map(slice => {
      const start = offset;
      offset += (slice.count / total) * 100;
      return `${slice.color} ${start.toFixed(2)}% ${offset.toFixed(2)}%`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  });

  yearRows = computed(() => {
    const counts = new Map<string, number>();
    for (const student of this.students()) {
      const name = (student.yearLevel || '').trim() || 'Unassigned';
      counts.set(name, (counts.get(name) || 0) + 1);
    }
    const ordered = [
      ...YEAR_LEVELS.filter(year => counts.has(year)),
      ...Array.from(counts.keys()).filter(year => !YEAR_LEVELS.includes(year)).sort(),
    ];
    const total = this.total() || 1;
    const max = Math.max(1, ...Array.from(counts.values()));
    return ordered.map(name => {
      const count = counts.get(name) || 0;
      return {
        name,
        count,
        width: Math.round((count / max) * 100),
        share: Math.round((count / total) * 100),
      };
    });
  });

  monthRows = computed(() => {
    const students = this.students();
    const today = new Date(this.now());
    const rows: Array<{ label: string; count: number }> = [];
    for (let index = 5; index >= 0; index--) {
      const start = new Date(today.getFullYear(), today.getMonth() - index, 1);
      const next = new Date(start.getFullYear(), start.getMonth() + 1, 1);
      const count = students.filter(s => {
        const at = s.createdAt || 0;
        return at >= start.getTime() && at < next.getTime();
      }).length;
      rows.push({ label: start.toLocaleDateString(undefined, { month: 'short' }), count });
    }
    const max = Math.max(1, ...rows.map(row => row.count));
    return rows.map(row => ({
      ...row,
      height: row.count ? Math.max(6, Math.round((row.count / max) * 100)) : 0,
    }));
  });

  monthTotal = computed(() => this.monthRows().reduce((sum, row) => sum + row.count, 0));
  thisMonthCount = computed(() => {
    const rows = this.monthRows();
    return rows.length ? rows[rows.length - 1].count : 0;
  });

  recentActivities = computed<ActivityItem[]>(() => {
    const byUid = new Map(this.students().map(student => [student.uid, student]));
    const subjects = this.subjects();
    const subjectName = (id: string) => {
      const subject = subjects.find(item => item.id === id);
      return subject ? `${subject.code} — ${subject.name}` : 'Subject';
    };

    const events: Array<Omit<ActivityItem, 'relative' | 'exact'>> = [];

    for (const student of this.students()) {
      const createdAt = student.createdAt || 0;
      const idAt = student.idGeneratedAt || 0;
      const updatedAt = student.updatedAt || 0;
      events.push({
        icon: 'registration',
        tone: 'blue',
        title: 'New student registered',
        detail: `${student.displayName} · ${student.course || 'No course'}${student.studentId ? ` · ID ${student.studentId}` : ''}`,
        at: createdAt,
      });
      if (idAt && createdAt && idAt - createdAt > 5 * 60 * 1000) {
        events.push({
          icon: 'id',
          tone: 'indigo',
          title: 'Student ID generated',
          detail: `${student.studentId || 'ID'} issued to ${student.displayName}`,
          at: idAt,
        });
      }
      if (updatedAt && updatedAt - Math.max(createdAt, idAt) > 5 * 60 * 1000) {
        events.push({
          icon: 'update',
          tone: 'slate',
          title: 'Student information updated',
          detail: `${student.displayName} · ${student.yearLevel || 'No year level'} · Section ${student.section || '—'}`,
          at: updatedAt,
        });
      }
    }

    for (const enrollment of this.enrollments()) {
      const student = byUid.get(enrollment.studentId);
      const who = student?.displayName || 'Student';
      const subject = subjectName(enrollment.subjectId);
      const enrolledAt = enrollment.approvedAt || enrollment.createdAt || 0;
      if (enrolledAt) {
        events.push({
          icon: 'enrollment',
          tone: 'amber',
          title: 'Enrolled in subject',
          detail: `${who} · ${subject}`,
          at: enrolledAt,
        });
      }
    }

    return events
      .filter(event => event.at > 0)
      .sort((a, b) => b.at - a.at)
      .slice(0, 8)
      .map(event => ({ ...event, relative: this.relative(event.at), exact: this.exact(event.at) }));
  });

  systemAlerts = computed<AlertItem[]>(() => {
    const alerts: AlertItem[] = [];
    const incomplete = this.incompleteCount();
    if (incomplete) {
      alerts.push({
        icon: 'info',
        tone: 'blue',
        title: `${incomplete} student${incomplete === 1 ? '' : 's'} with incomplete information`,
        detail: 'Missing a Student ID, course, year level, or section.',
        link: '/admin/directory',
        action: 'Open directory',
      });
    }
    const suspended = this.suspendedCount();
    if (suspended) {
      alerts.push({
        icon: 'danger',
        tone: 'red',
        title: `${suspended} suspended account${suspended === 1 ? '' : 's'}`,
        detail: 'These students cannot access the portal until the suspension is lifted.',
        link: '/admin/directory',
        action: 'Manage',
      });
    }
    const fresh = this.newThisWeek();
    if (fresh) {
      alerts.push({
        icon: 'info',
        tone: 'green',
        title: `${fresh} new registration${fresh === 1 ? '' : 's'} this week`,
        detail: 'Recently created student accounts.',
        link: '/admin/directory',
        action: 'View students',
      });
    }
    return alerts;
  });

  missingIdStudents = computed(() => this.students().filter(student => !student.studentId));

  constructor(
    private data: DataService,
    private auth: AuthService,
    private notice: NoticeService,
  ) {}

  ngOnInit() {
    this.unsubs.push(this.data.watchStudents(
      list => { this.students.set(list); this.settle('students'); },
      () => this.settle('students'),
    ));
    this.unsubs.push(this.data.watchEnrollments(
      list => { this.enrollments.set(list); this.settle('enrollments'); },
      () => this.settle('enrollments'),
    ));
    this.unsubs.push(this.data.watchCourses(
      list => { this.courses.set(list); this.settle('courses'); },
      () => this.settle('courses'),
    ));

    this.data.getSubjects()
      .then(list => this.subjects.set(list))
      .catch(() => { /* activities fall back to a generic subject label */ });

    this.clock = setInterval(() => this.now.set(Date.now()), 60_000);
  }

  ngOnDestroy() {
    this.unsubs.forEach(unsubscribe => unsubscribe());
    if (this.clock) clearInterval(this.clock);
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.resultDialog()) {
      this.resultDialog.set(null);
      return;
    }
    if (this.showRegister() && !this.regBusy()) {
      this.showRegister.set(false);
      return;
    }
    if (this.showIdModal() && !this.idBusy()) this.showIdModal.set(false);
  }

  resetFilters() {
    this.fCourse.set('');
    this.fYear.set('');
  }

  openRegister() {
    this.regError.set('');
    this.regForm = this.emptyForm();
    const courses = this.courseNames();
    if (!courses.includes(this.regForm.course)) this.regForm.course = courses[0] || COURSES[0];
    const years = this.yearNames();
    if (!years.includes(this.regForm.yearLevel)) this.regForm.yearLevel = years[0] || YEAR_LEVELS[0];
    this.showRegister.set(true);
  }

  closeRegister() {
    if (this.regBusy()) return;
    this.showRegister.set(false);
  }

  openRegisterFromId() {
    this.showIdModal.set(false);
    this.openRegister();
  }

  regeneratePassword() {
    this.regForm.password = this.makePassword();
  }

  async submitRegister() {
    if (this.regBusy()) return;
    const form = this.regForm;
    const password = form.password;
    this.regBusy.set(true);
    this.regError.set('');
    try {
      const result = await this.auth.registerStudentAsAdmin({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        password,
        course: form.course,
        yearLevel: form.yearLevel,
        section: form.section,
      });
      this.showRegister.set(false);
      this.resultDialog.set({
        title: 'Student registered',
        message: `${result.profile.displayName} now has an active AcadSync account.`,
        studentId: result.profile.studentId || '',
        password,
        note: result.emailSent
          ? `The Student ID was emailed to ${result.profile.email}.`
          : `The Student ID email could not be sent${result.emailReason ? ` (${result.emailReason})` : ''}. Share the credentials below securely.`,
      });
    } catch (error) {
      this.regError.set(error instanceof Error ? error.message : 'Could not register the student.');
    } finally {
      this.regBusy.set(false);
    }
  }

  openIdModal() {
    this.idError.set('');
    this.selectedIdUid.set(this.missingIdStudents()[0]?.uid || '');
    this.showIdModal.set(true);
  }

  async generateIdForSelected() {
    const student = this.students().find(item => item.uid === this.selectedIdUid());
    if (!student || this.idBusy()) return;
    this.idBusy.set(true);
    this.idError.set('');
    try {
      const existing = new Set(this.students().map(item => item.studentId).filter(Boolean) as string[]);
      let candidate = '';
      for (let attempt = 0; attempt < 25; attempt++) {
        const next = generateStudentId();
        if (!existing.has(next)) {
          candidate = next;
          break;
        }
      }
      if (!candidate) throw new Error('Could not generate a unique Student ID right now. Please try again.');
      await this.data.updateStudent(student.uid, { studentId: candidate, idGeneratedAt: Date.now() });
      this.showIdModal.set(false);
      this.resultDialog.set({
        title: 'Student ID generated',
        message: `A Student ID was issued to ${student.displayName}.`,
        studentId: candidate,
        note: 'The ID is now part of the student record. It does not change how an existing account signs in.',
      });
    } catch (error) {
      this.idError.set(error instanceof Error ? error.message : 'Could not generate a Student ID.');
    } finally {
      this.idBusy.set(false);
    }
  }

  async copyValue(value: string, label: string) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      this.notice.success(`${label} copied to clipboard.`);
    } catch {
      this.notice.success('Copy is unavailable. Select the value and copy it manually.');
    }
  }

  initials(name: string) {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  private settle(key: LoadKey) {
    if (this.seen[key]) return;
    this.seen[key] = true;
    if (this.seen.students && this.seen.enrollments && this.seen.courses) this.loading.set(false);
  }

  private tail(student: StudentProfile): number {
    const digits = (student.studentId || '').replace(/\D/g, '');
    return digits ? parseInt(digits.slice(-3), 10) || 0 : 0;
  }

  private relative(timestamp: number): string {
    const diff = Math.max(0, this.now() - timestamp);
    const minute = 60_000;
    const hour = 60 * minute;
    const day = 24 * hour;
    if (diff < minute) return 'Just now';
    if (diff < hour) return `${Math.floor(diff / minute)}m ago`;
    if (diff < day) return `${Math.floor(diff / hour)}h ago`;
    if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`;
    return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  private exact(timestamp: number): string {
    return new Date(timestamp).toLocaleString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
    });
  }

  private emptyForm(): RegistrationForm {
    return {
      firstName: '',
      lastName: '',
      email: '',
      course: COURSES[0],
      yearLevel: YEAR_LEVELS[0],
      section: SECTIONS[0],
      password: this.makePassword(),
    };
  }

  private makePassword(length = 10): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buffer = new Uint32Array(length);
      crypto.getRandomValues(buffer);
      return Array.from(buffer, value => chars[value % chars.length]).join('');
    }
    return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  }
}
