import { Component, HostListener, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { NoticeService } from '../../../core/services/notice.service';
import {
  COURSES, Course, Enrollment, SECTIONS, StudentProfile, Subject, Task, YEAR_LEVELS,
} from '../../../core/models';
import { generateStudentId } from '../../../core/utils/student-id';

type LoadKey = 'students' | 'enrollments' | 'courses';
type ActivityIcon = 'registration' | 'enrollment' | 'approved' | 'rejected' | 'update' | 'id' | 'task';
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
  <ng-container *ngIf="!loading(); else dashSkeleton">
  <div class="dash">
    <!-- Key statistics -->
    <section class="stats" aria-label="Key statistics">
      <a class="stat-card" routerLink="/admin/directory">
        <span class="stat-ico blue" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="9.5" cy="7" r="3.2"/><path d="M21 20v-1.5a4 4 0 0 0-3-3.87"/><path d="M16 4.13a4 4 0 0 1 0 7.75"/></svg>
        </span>
        <span class="stat-body">
          <span class="stat-label">Registered Students</span>
          <strong class="stat-value">{{loading() || studentsFailed() ? '—' : total()}}</strong>
          <span class="stat-hint">All student accounts, including suspended</span>
        </span>
      </a>

      <a class="stat-card suspended" routerLink="/admin/directory" [queryParams]="{ status: 'suspended' }">
        <span class="stat-ico red" aria-hidden="true">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/></svg>
        </span>
        <span class="stat-body">
          <span class="stat-label">Suspended Accounts</span>
          <strong class="stat-value">{{loading() || studentsFailed() ? '—' : suspendedCount()}}</strong>
          <span class="stat-hint">Students currently blocked from access</span>
        </span>
      </a>
    </section>

    <!-- Logo and greeting -->
    <section class="greet" aria-label="Welcome">
      <div class="greet-bubble">
        <strong>Hello, Admin!</strong>
        <span>Welcome back. Here is your dashboard overview.</span>
      </div>
      <img class="greet-logo" [src]="logoSrc" alt="AcadSync mascot">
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
            <div class="bar-track" [title]="row.name + ': ' + row.count + ' (' + row.share + '%)'">
              <span class="bar-fill" [style.height.%]="row.width"><b class="bar-val">{{row.count}}</b></span>
            </div>
            <div class="bar-label">
              <span>{{row.name}}</span>
              <small>{{row.share}}%</small>
            </div>
          </div>
        </div>
        <ng-template #noYear><div class="empty">No student records yet.</div></ng-template>
      </article>
    </section>

    <!-- Activities and alerts -->
    <div>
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
              <svg *ngIf="item.icon === 'task'" viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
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

    </div>
  </div>
  </ng-container>

  <ng-template #dashSkeleton>
  <div class="dash skel-dash">
    <!-- Key statistics skeleton -->
    <section class="stats" aria-label="Loading statistics">
      <div class="stat-card skel-card" *ngFor="let i of [1,2]">
        <span class="skel skel-ico"></span>
        <span class="stat-body">
          <span class="skel skel-line skel-label"></span>
          <span class="skel skel-line skel-value"></span>
          <span class="skel skel-line skel-hint"></span>
        </span>
      </div>
    </section>

    <!-- Analytics skeleton -->
    <section class="analytics" aria-label="Loading analytics">
      <article class="card chart-card skel-card">
        <header class="card-head">
          <div>
            <span class="skel skel-line skel-title"></span>
            <span class="skel skel-line skel-sub"></span>
          </div>
        </header>
        <div class="skel-donut-wrap">
          <span class="skel skel-donut"></span>
          <ul class="legend">
            <li *ngFor="let i of [1,2,3,4]">
              <span class="skel skel-dot"></span>
              <span class="skel skel-line skel-legend-name"></span>
              <span class="skel skel-line skel-legend-count"></span>
            </li>
          </ul>
        </div>
      </article>

      <article class="card chart-card skel-card">
        <header class="card-head">
          <div>
            <span class="skel skel-line skel-title"></span>
            <span class="skel skel-line skel-sub"></span>
          </div>
        </header>
        <div class="skel-bar-list">
          <div class="skel-bar-row" *ngFor="let i of [1,2,3,4,5]">
            <span class="skel skel-line skel-bar-label"></span>
            <span class="skel skel-bar-track"></span>
          </div>
        </div>
      </article>
    </section>

    <!-- Split skeleton -->
    <div>
      <section class="card activity-card skel-card" aria-label="Loading activities">
        <header class="card-head">
          <div>
            <span class="skel skel-line skel-title"></span>
            <span class="skel skel-line skel-sub"></span>
          </div>
        </header>
        <ul class="activity-list">
          <li class="activity" *ngFor="let i of [1,2,3,4]">
            <span class="skel skel-activity-ico"></span>
            <span class="activity-copy">
              <span class="skel skel-line skel-activity-title"></span>
              <span class="skel skel-line skel-activity-sub"></span>
            </span>
            <span class="skel skel-line skel-activity-time"></span>
          </li>
        </ul>
      </section>

    </div>
  </div>
  </ng-template>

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
    .bar-list { position:relative; display:flex; align-items:flex-end; gap:0; padding:30px 28px 18px 18px; }
    .bar-list::after { content:''; position:absolute; right:18px; bottom:49px; width:0; height:0; border-left:10px solid #0f3550; border-top:6px solid transparent; border-bottom:6px solid transparent; }
    .bar-row { flex:1; min-width:0; display:flex; flex-direction:column; align-items:stretch; }
    .bar-track { height:170px; display:flex; align-items:flex-end; justify-content:center; border-bottom:2px solid #0f3550; }
    .bar-fill { position:relative; display:block; width:62%; max-width:60px; min-height:4px; border-radius:6px 6px 0 0; background:#2563eb; box-shadow:0 8px 16px -10px rgba(15,53,80,.55); transition:height .3s ease; }
    .bar-val { position:absolute; left:50%; bottom:100%; transform:translateX(-50%); padding-bottom:5px; font-size:.78rem; font-weight:700; color:#1e334a; }
    .bar-label { height:36px; padding-top:9px; display:flex; flex-direction:column; align-items:center; gap:2px; text-align:center; font-size:.74rem; font-weight:550; line-height:1.15; color:#42566d; }
    .bar-label small { font-size:.68rem; font-weight:500; color:#94a3b8; }
    .bar-row:nth-child(5n+1) .bar-fill { background:linear-gradient(180deg,#8aa6f2 0%,#4a6fd6 100%); }
    .bar-row:nth-child(5n+2) .bar-fill { background:linear-gradient(180deg,#1f4bb0 0%,#14316f 100%); }
    .bar-row:nth-child(5n+3) .bar-fill { background:linear-gradient(180deg,#a0457a 0%,#6b2656 100%); }
    .bar-row:nth-child(5n+4) .bar-fill { background:linear-gradient(180deg,#0b8a69 0%,#0b4a3b 100%); }
    .bar-row:nth-child(5n+5) .bar-fill { background:linear-gradient(180deg,#c85a14 0%,#7a3a17 100%); }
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

    /* Skeleton shimmer animation */
    .skel-dash { opacity: 1; visibility: visible; transition: opacity 0.3s ease, visibility 0.3s ease; }

    /* Skeleton shimmer classes */
    .skel { background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%); background-size: 200% 100%; border-radius: 4px; animation: shimmer 1.5s infinite ease-in-out; }
    @keyframes shimmer {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
    .skel-card { min-height: 40px; }
    .skel-ico { width: 30px; height: 30px; flex: 0 0 30px; }
    .skel-line { display: block; height: 12px; margin-bottom: 6px; }
    .skel-activity-ico { width: 20px; height: 20px; }
    .skel-alert-ico { width: 20px; height: 20px; }
    .skel-donut { width: 64px; height: 64px; margin: auto; }
    .skel-donut-wrap { justify-content: center; }
    .skel-trend-col { min-width: 40px; }
    .skel-trend-bar { height: 8px; }

    /* Visible class for skeleton overlay */
    .skel-dash.visible { opacity: 1; visibility: visible; }

    /* Keep real content visible when not loading, hidden when loading */
    .dash { transition: opacity 0.3s ease; }
    .dash.loading { opacity: 0; }
    .dash.ready { opacity: 1; }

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
    /* ===== Clean light dashboard ===== */
    .dash { gap:18px; }
    .stats { grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px; }
    .stat-card { padding:22px; gap:16px; border-color:#e5e7eb; box-shadow:0 1px 3px rgba(15,23,42,.06); }
    .stat-card:hover { border-color:#93c5fd; }
    .stat-ico { width:48px; height:48px; flex:0 0 48px; border-radius:12px; }
    .stat-ico svg { width:23px; height:23px; }
    .stat-ico.red { background:#fef2f2; color:#b91c1c; }
    .stat-label { font-size:.82rem; color:#475569; }
    .stat-value { font-size:2rem; color:#0f172a; }
    .stat-hint { font-size:.76rem; color:#64748b; }
    .card, .card:hover { border-color:#e5e7eb; box-shadow:0 1px 3px rgba(15,23,42,.06); }
    .analytics { grid-template-columns:repeat(3,minmax(0,1fr)); gap:18px; }
    .trend-card { grid-column:auto; }
    .trend { gap:10px; padding:8px 18px 16px; min-height:0; margin-top:auto; }
    .trend-track { max-width:28px; height:110px; background:transparent; border-radius:0; border-bottom:1px solid #cbd5e1; }
    .trend-bar { border-radius:4px 4px 0 0; }
    @media (max-width:1180px) { .analytics { grid-template-columns:repeat(2,minmax(0,1fr)); } .trend-card { grid-column:1 / -1; } }
    @media (max-width:860px) { .analytics { grid-template-columns:1fr; } .trend-card { grid-column:auto; } }
    @media (max-width:620px) { .stats { grid-template-columns:1fr; } }
    /* ===== Sample-inspired cards ===== */
    .stat-card { flex-direction:column; align-items:flex-start; gap:14px; min-height:170px; padding:20px 22px; border:0; border-radius:20px; color:#fff; background:linear-gradient(135deg,#33bdea,#149bd7); box-shadow:0 14px 28px -12px rgba(20,155,215,.6); transition:transform .18s ease, box-shadow .18s ease; }
    .stat-card:hover { border:0; transform:translateY(-3px); box-shadow:0 20px 32px -12px rgba(20,155,215,.65); }
    .stat-card.suspended { background:linear-gradient(135deg,#1d74b3,#135a91); box-shadow:0 14px 28px -12px rgba(19,90,145,.6); }
    .stat-card .stat-ico { background:rgba(255,255,255,.22); color:#fff; }
    .stat-card .stat-label, .stat-card .stat-value, .stat-card .stat-hint { color:#fff; white-space:normal; }
    .stat-card .stat-label { font-size:.95rem; }
    .stat-card .stat-value { font-size:2.2rem; }
    .card, .card:hover { border:0; border-radius:18px; box-shadow:0 10px 30px -12px rgba(15,60,100,.18); }
    .bar-fill, .trend-bar { background:#149bd7; }
    /* ===== Sample layout on a blue background ===== */
    .dash { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(270px,320px); grid-template-areas:"stats stats greet" "activity year course"; gap:18px; align-items:start; padding:22px; border-radius:24px; background:radial-gradient(70% 45% at 55% 100%, rgba(29,70,168,.9) 0%, transparent 70%), radial-gradient(45% 55% at 100% 85%, rgba(49,35,122,.9) 0%, transparent 70%), linear-gradient(180deg,#121c42 0%,#152459 55%,#16295f 100%); }
    .analytics { display:contents; }
    .stats { grid-area:stats; display:flex; flex-wrap:wrap; gap:18px; }
    .analytics > :nth-child(1) { grid-area:course; align-self:start; }
    .analytics > :nth-child(2) { grid-area:year; }
    .analytics > :nth-child(3) { grid-area:trend; }
    .dash > div { grid-area:activity; min-width:0; }
    .stat-card { width:220px; min-height:190px; gap:12px; }
    .greet { display:contents; }
    .greet-bubble { position:relative; display:flex; flex-direction:column; gap:3px; grid-area:greet; align-self:end; justify-self:center; width:210px; box-sizing:border-box; margin-bottom:56px; transform:translateX(-172px); z-index:2; padding:14px 18px; border-radius:16px; background:#fff; box-shadow:0 12px 26px -12px rgba(0,0,0,.45); }
    .greet-bubble::after { content:''; position:absolute; right:-8px; top:50%; width:16px; height:16px; background:#fff; transform:translateY(-50%) rotate(45deg); border-radius:0 4px 0 0; }
    .greet-bubble strong { font-size:1.05rem; font-weight:700; letter-spacing:-.01em; color:#15283f; }
    .greet-bubble span { font-size:.78rem; line-height:1.4; color:#6b7c93; }
    .greet-logo { width:auto; grid-area:greet; align-self:end; justify-self:center; position:relative; z-index:2; height:150px; margin-bottom:-12px; object-fit:contain; filter:drop-shadow(0 8px 10px rgba(0,0,0,.35)); }
    .donut-wrap { flex-direction:column; justify-content:center; padding-top:16px; }
    .donut { width:140px; height:140px; flex-basis:140px; }
    .legend { flex:0 0 auto; width:100%; }
    .trend-track { max-width:26px; height:64px; }
    .trend { justify-content:center; gap:22px; padding:4px 18px 12px; }
    .trend-col { flex:0 1 44px; gap:4px; }
    .trend-card .card-head { padding-top:12px; }
    @media (max-width:1180px) { .dash { grid-template-columns:minmax(0,1fr) minmax(0,1fr); grid-template-areas:"greet greet" "stats stats" "course year" "activity activity"; } }
    @media (max-width:760px) { .dash { grid-template-columns:minmax(0,1fr); grid-template-areas:"greet" "stats" "course" "year" "activity"; padding:14px; } .stat-card { width:100%; } }
    @media (max-width:1180px) { .greet { display:flex; grid-area:greet; align-items:center; justify-content:center; gap:14px; } .greet-bubble { grid-area:auto; margin:0; width:auto; max-width:260px; transform:none; align-self:auto; justify-self:auto; } .greet-logo { grid-area:auto; margin-bottom:0; height:104px; align-self:auto; justify-self:auto; } }
  `]
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  readonly logoSrc = 'data:image/png;base64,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';
  students = signal<StudentProfile[]>([]);
  tasks = signal<Task[]>([]);
  enrollments = signal<Enrollment[]>([]);
  courses = signal<Course[]>([]);
  subjects = signal<Subject[]>([]);
  loading = signal(true);
  studentsFailed = signal(false);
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
    const palette = ['#1667a3', '#19a7e0', '#56ccf2', '#14b8a6', '#f59e0b', '#8b5cf6', '#64748b'];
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

    for (const task of this.tasks()) {
      const student = byUid.get(task.studentId);
      const who = student?.displayName || 'Student';
      const subject = subjectName(task.subjectId);
      if (task.createdAt) {
        events.push({
          icon: 'task',
          tone: 'blue',
          title: 'Task created',
          detail: `${who} · ${task.title} · ${subject}`,
          at: task.createdAt,
        });
      }
      if (task.completed && task.completedAt) {
        events.push({
          icon: 'task',
          tone: 'green',
          title: 'Task completed',
          detail: `${who} · ${task.title} · ${subject}`,
          at: task.completedAt,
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
      list => { this.students.set(list); this.studentsFailed.set(false); this.settle('students'); },
      () => { this.studentsFailed.set(true); this.settle('students'); },
    ));
    this.unsubs.push(this.data.watchEnrollments(
      list => { this.enrollments.set(list); this.settle('enrollments'); },
      () => this.settle('enrollments'),
    ));
    this.unsubs.push(this.data.watchCourses(
      list => { this.courses.set(list); this.settle('courses'); },
      () => this.settle('courses'),
    ));
    this.unsubs.push(this.data.watchAllTasks(
      list => this.tasks.set(list),
      () => { /* task activity stays empty if the listener fails */ },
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