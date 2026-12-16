import { Component, HostListener, OnDestroy, OnInit, computed, effect, signal } from '@angular/core';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { NoticeService } from '../../../core/services/notice.service';
import { db } from '../../../core/firebase';
import { Enrollment, InboxItem, NotificationItem, NotificationRecord, Subject, Task, isApprovedEnrollment } from '../../../core/models';
import { FooterBarComponent } from '../../../shared/footer-bar.component';
import { LoadingOverlayComponent } from '../../loading/loading-overlay.component';
import { LoadingService } from '../../loading/loading.service';

type StudentNavItem = { path: string; label: string; subtitle: string; keywords: string[] };

const STUDENT_NAV: StudentNavItem[] = [
  { path: 'dashboard', label: 'Dashboard', subtitle: 'Your academic overview at a glance.', keywords: ['home', 'overview', 'summary'] },
  { path: 'subjects', label: 'Subjects', subtitle: 'Choose the subjects you want to enroll in.', keywords: ['subjects', 'enroll', 'curriculum', 'classes'] },
  { path: 'tasks', label: 'My Tasks', subtitle: 'Track and complete your coursework.', keywords: ['assignments', 'activities', 'todo'] },
  { path: 'notes', label: 'My Notes', subtitle: 'Your saved class notes and reviewers.', keywords: ['reviewers', 'documents', 'notes'] },
  { path: 'profile', label: 'Profile & Settings', subtitle: 'Manage your student details and account.', keywords: ['account', 'password', 'settings', 'profile'] },
];

@Component({
  selector: 'app-student-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, FooterBarComponent, LoadingOverlayComponent],
  template: `
  <app-loading-overlay></app-loading-overlay>

  <div class="shell" [class.collapsed]="collapsed()">
    <aside class="sidebar">
      <div class="brand"><span class="brand-mark"><img class="logo" src="acadsync-logo.png" alt="AcadSync logo" /></span><div class="brand-text"><strong>Acad<span class="sync">Sync</span></strong><small>Student Workspace</small></div></div>
      <div class="side-sep"></div>
      <div class="side-head">
        <p class="side-label">Menu</p>
        <button class="collapse-btn" type="button" (click)="toggleSidebar()" [attr.aria-expanded]="!collapsed()" [attr.aria-label]="collapsed() ? 'Expand navigation' : 'Collapse navigation'" [title]="collapsed() ? 'Expand menu' : 'Collapse menu'">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>
        </button>
      </div>
      <nav>
        <a routerLink="dashboard" title="Dashboard" [class.active]="activeSection() === 'dashboard'">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg>
          </span>
          <span class="label">Dashboard</span>
        </a>
        <div class="subject-nav">
          <div class="subject-nav-head">
            <a routerLink="subjects" title="Subjects" [class.active]="activeSection() === 'subjects'">
              <span class="ico" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M3 4.5h6a3 3 0 0 1 3 3V21a2.5 2.5 0 0 0-2.5-2.5H3z"/><path d="M21 4.5h-6a3 3 0 0 0-3 3V21a2.5 2.5 0 0 1 2.5-2.5H21z"/></svg>
              </span>
              <span class="label">Subjects</span>
            </a>
            <button class="subject-toggle" type="button" *ngIf="subjectNav().length" (click)="toggleSubjects()" [attr.aria-expanded]="subjectsOpen()" aria-controls="studentSubjectLinks" [attr.aria-label]="subjectsOpen() ? 'Collapse subject list' : 'Expand subject list'" [title]="subjectsOpen() ? 'Hide subjects' : 'Show subjects'">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </button>
          </div>
          <div class="subject-links-shell" id="studentSubjectLinks" [class.open]="subjectsOpen()" [attr.inert]="subjectsOpen() ? null : ''">
            <div class="subject-links-clip">
              <div class="subject-links" *ngIf="subjectNav().length">
                <a *ngFor="let s of subjectNav(); let i = index" [routerLink]="['/student/tasks']" [queryParams]="{ subject: s.id }" [title]="s.code + ' — ' + s.name" [class.active]="isSubjectActive(s.id)" [style.transition-delay.ms]="subjectsOpen() ? i * 28 : 0">
                  <span class="s-code">{{s.code}}</span>
                  <span class="label">{{s.name}}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
        <a routerLink="tasks" title="My Tasks" [class.active]="activeSection() === 'tasks'">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12l2 2 4-4"/></svg>
          </span>
          <span class="label">My Tasks</span>
        </a>
        <a routerLink="notes" title="My Notes" [class.active]="activeSection() === 'notes'">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6"/><path d="M9 17h4"/></svg>
          </span>
          <span class="label">My Notes</span>
        </a>
      </nav>
    </aside>
    <main class="main">
      <header class="top">
        <div class="greet">
          <h2>{{pageTitle()}}</h2>
          <div class="top-flash" *ngIf="notice.message()" role="status" aria-live="polite">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>
            <span [title]="notice.message()">{{notice.message()}}</span>
          </div>
        </div>
        <div class="top-actions">
          <div class="bell-wrap">
            <button class="icon-btn bell" (click)="toggleNotifs()" [attr.aria-expanded]="showNotifs()" aria-label="Notifications">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.2c0 .8-.3 1.5-.8 2.1L4 16.3h16l-1.2-2c-.5-.6-.8-1.3-.8-2.1V9a6 6 0 0 0-6-6Z"/><path d="M9.8 19a2.2 2.2 0 0 0 4.4 0"/></svg>
              <span class="count" *ngIf="badgeCount() > 0">{{badgeCount()}}</span>
            </button>
            <div class="notif-panel" *ngIf="showNotifs()">
              <div class="notif-head">
                <strong>Notifications</strong>
                <div class="head-actions">
                  <button class="mark-all" type="button" (click)="markAllRead()" [disabled]="!hasUnread()">Mark all as read</button>
                  <button class="refresh" (click)="refresh()" title="Refresh" aria-label="Refresh notifications">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V9H15"/></svg>
                  </button>
                </div>
              </div>
              <div class="notif-body">
                <div class="notif" *ngFor="let n of urgent()" (click)="openTask(n)" (keydown.enter)="openTask(n)" role="button" tabindex="0" style="cursor:pointer;">
                  <span class="dot overdue" aria-hidden="true"></span>
                  <div class="notif-text"><strong class="caption">Hey! Your task {{n.subjectName}} | {{n.task.title}} is due within 3hrs.</strong></div>
                  <span class="tag overdue">Alert</span>
                </div>
                <div class="notif" *ngFor="let n of notifications()" (click)="openTask(n)" (keydown.enter)="openTask(n)" role="button" tabindex="0" style="cursor:pointer;">
                  <span class="dot" [class.overdue]="n.type === 'overdue'" aria-hidden="true"></span>
                  <div class="notif-text"><strong class="caption">Hey! Your task {{n.subjectName}} | {{n.task.title}} {{n.type === 'overdue' ? 'is overdue' : 'is due within 24hrs'}}.</strong></div>
                  <span class="tag" [class.overdue]="n.type === 'overdue'">{{n.type === 'overdue' ? 'Late' : 'Active'}}</span>
                </div>
                <div class="notif" *ngFor="let i of inbox()" [class.unread]="newlyRead().has(i.id)" (click)="openInbox(i.id)" (keydown.enter)="openInbox(i.id)" role="button" tabindex="0" style="cursor:pointer;">
                  <span class="dot" [class.completed]="i.read" aria-hidden="true"></span>
                  <div class="notif-text">
                    <strong>{{i.title}}</strong>
                    <small *ngIf="i.body">{{i.body}}</small>
                  </div>
                </div>
                <div class="notif-empty" *ngIf="!urgent().length && !notifications().length && !inbox().length">You're all clear. No tasks due in the next 24 hours.</div>
              </div>
            </div>
          </div>
          <div class="profile-menu" (click)="$event.stopPropagation()">
            <button class="me" type="button" (click)="toggleProfileMenu()" [attr.aria-expanded]="showProfileMenu()" aria-haspopup="menu" title="Account menu">
              <span class="me-avatar">
                <img *ngIf="photoURL()" [src]="photoURL()" alt="" />
                <ng-container *ngIf="!photoURL()">{{initials()}}</ng-container>
              </span>
              <span class="me-text"><strong>{{auth.profile()?.displayName}}</strong><small>{{auth.studentProfile()?.course}}</small></span>
              <svg class="me-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </button>
            <div class="profile-dropdown" *ngIf="showProfileMenu()" role="menu">
              <a class="profile-item" routerLink="/student/profile" (click)="showProfileMenu.set(false)" role="menuitem">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5.2 19.4a6.9 6.9 0 0 1 13.6 0"/></svg>
                <span>My Profile</span>
              </a>
              <div class="profile-sep"></div>
              <button class="profile-item danger" type="button" (click)="logout()" role="menuitem">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/></svg>
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>
      <div class="page">
        <router-outlet />
      </div>
      <app-footer-bar />
    </main>
  </div>
  `,
  styles: [`
    .shell { height:100vh; overflow:hidden; display:flex; background:transparent; }
    .sidebar { width:280px; flex:0 0 280px; background:linear-gradient(180deg,#1e40af 0%,#1e3a8a 55%,#172554 100%); padding:1.35rem 1.25rem; display:flex; flex-direction:column; position:sticky; top:0; height:100vh; color:#fff; border-right:1px solid rgba(255,255,255,.08); overflow:hidden; transition:width .38s cubic-bezier(.4,0,.2,1), flex-basis .38s cubic-bezier(.4,0,.2,1), padding .38s cubic-bezier(.4,0,.2,1); }
    .shell.collapsed .sidebar { width:88px; flex-basis:88px; padding-left:.7rem; padding-right:.7rem; }
    .brand { display:flex; gap:.8rem; align-items:center; margin:-.35rem -.35rem .15rem; padding:.7rem .75rem; border-radius:14px; background:rgba(255,255,255,.12); border:1px solid rgba(255,255,255,.22); box-shadow:inset 0 1px 0 rgba(255,255,255,.12), 0 10px 24px rgba(2,20,60,.2); transition:padding .38s cubic-bezier(.4,0,.2,1), margin .38s cubic-bezier(.4,0,.2,1), gap .38s cubic-bezier(.4,0,.2,1); }
    .brand-mark { width:64px; height:64px; flex:0 0 64px; display:grid; place-items:center; background:none; border:0; box-shadow:none; transition:width .38s cubic-bezier(.4,0,.2,1), flex-basis .38s cubic-bezier(.4,0,.2,1); }
    .brand-text { min-width:0; display:flex; flex-direction:column; gap:.12rem; max-width:150px; opacity:1; overflow:hidden; white-space:nowrap; transition:max-width .38s cubic-bezier(.4,0,.2,1), opacity .2s ease, transform .3s ease; }
    .brand strong { display:block; color:#fff; font-family:var(--font-display); letter-spacing:-.015em; font-size:1.15rem; line-height:1.15; }
    .brand strong .sync { color:#fbbf24; }
    .brand small { color:rgba(255,255,255,.55); font-size:.62rem; font-weight:600; letter-spacing:.14em; text-transform:uppercase; }
    .logo { height:56px; width:56px; object-fit:contain; display:block; filter:drop-shadow(0 2px 6px rgba(2,20,60,.35)); transition:height .38s cubic-bezier(.4,0,.2,1), width .38s cubic-bezier(.4,0,.2,1); }
    .shell.collapsed .brand { justify-content:center; gap:0; padding:.55rem .35rem; margin:-.35rem 0 .15rem; }
    .shell.collapsed .brand-text { max-width:0; opacity:0; transform:translateX(-8px); }
    .shell.collapsed .brand-mark { width:48px; flex-basis:48px; }
    .shell.collapsed .logo { height:44px; width:44px; }
    .side-sep { height:1px; margin:.75rem .2rem 1.05rem; background:linear-gradient(90deg,rgba(255,255,255,.18),rgba(255,255,255,.02)); }
    .side-head { display:flex; align-items:center; justify-content:space-between; gap:.5rem; margin:0 0 .5rem; }
    .side-label { margin:0; padding:0 .45rem; font-size:.65rem; font-weight:800; letter-spacing:.14em; text-transform:uppercase; color:rgba(255,255,255,.4); max-width:120px; white-space:nowrap; overflow:hidden; transition:max-width .3s cubic-bezier(.4,0,.2,1), opacity .18s ease, padding .3s ease; }
    .shell.collapsed .side-head { justify-content:center; }
    .shell.collapsed .side-label { max-width:0; opacity:0; padding:0; }
    .collapse-btn { width:30px; height:30px; flex:0 0 30px; display:grid; place-items:center; border-radius:50%; border:1px solid rgba(255,255,255,.26); background:rgba(255,255,255,.12); color:#fff; cursor:pointer; box-shadow:inset 0 1px 0 rgba(255,255,255,.16); transition:background .2s ease, border-color .2s ease, transform .2s ease, box-shadow .2s ease; }
    .collapse-btn:hover { background:rgba(255,255,255,.24); border-color:rgba(255,255,255,.45); box-shadow:0 8px 18px rgba(2,20,60,.28), inset 0 1px 0 rgba(255,255,255,.22); }
    .collapse-btn:active { transform:scale(.93); }
    .collapse-btn:focus-visible { outline:2px solid rgba(251,191,36,.75); outline-offset:2px; }
    .collapse-btn svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; transition:transform .38s cubic-bezier(.4,0,.2,1); }
    .shell.collapsed .collapse-btn svg { transform:rotate(180deg); }
    nav { display:flex; flex-direction:column; gap:.3rem; }
    nav a { display:flex; align-items:center; gap:.8rem; padding:.6rem .7rem; border-radius:11px; color:rgba(255,255,255,.72); font-weight:600; transition:background .18s ease, color .18s ease, padding .38s cubic-bezier(.4,0,.2,1), gap .38s cubic-bezier(.4,0,.2,1); }
    nav a .ico { width:20px; height:20px; flex:0 0 20px; display:grid; place-items:center; color:rgba(255,255,255,.55); transition:color .18s ease, transform .38s cubic-bezier(.4,0,.2,1); }
    nav a .ico svg { width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
    nav a .label { max-width:170px; opacity:1; overflow:hidden; white-space:nowrap; transition:max-width .38s cubic-bezier(.4,0,.2,1), opacity .2s ease; }
    .subject-nav { display:flex; flex-direction:column; }
    .subject-nav-head { display:flex; align-items:center; gap:.2rem; }
    .subject-nav-head > a { flex:1; min-width:0; }
    .subject-toggle { flex:0 0 28px; width:28px; height:28px; display:grid; place-items:center; border:0; border-radius:8px; background:transparent; color:rgba(255,255,255,.6); cursor:pointer; transition:background .18s ease, color .18s ease; }
    .subject-toggle:hover { background:rgba(255,255,255,.12); color:#fff; }
    .subject-toggle:focus-visible { outline:2px solid rgba(251,191,36,.75); outline-offset:2px; }
    .subject-toggle svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; transition:transform .25s ease; }
    .subject-toggle[aria-expanded="true"] svg { transform:rotate(180deg); }
    .shell.collapsed .subject-toggle { display:none; }
    .subject-links-shell { display:grid; grid-template-rows:0fr; opacity:0; transition:grid-template-rows .36s cubic-bezier(.4,0,.2,1), opacity .24s ease; }
    .subject-links-shell.open { grid-template-rows:1fr; opacity:1; }
    .subject-links-clip { min-height:0; overflow:hidden; }
    .subject-links { display:flex; flex-direction:column; gap:.15rem; margin:.1rem 0 .3rem; padding-left:.55rem; border-left:1px solid rgba(255,255,255,.18); margin-left:1.05rem; }
    .subject-links a { display:flex; align-items:center; gap:.5rem; padding:.32rem .55rem; border-radius:8px; color:rgba(255,255,255,.68); font-size:.8rem; font-weight:500; opacity:0; transform:translateY(-5px); transition:background .18s ease, color .18s ease, opacity .28s ease, transform .32s cubic-bezier(.4,0,.2,1); }
    .subject-links-shell.open .subject-links a { opacity:1; transform:none; }
    @media (prefers-reduced-motion: reduce) {
      .subject-links-shell, .subject-links a { transition:none; }
    }
    .subject-links a .s-code { flex:0 0 auto; font-size:.62rem; font-weight:800; letter-spacing:.05em; text-transform:uppercase; padding:.1rem .35rem; border-radius:4px; background:rgba(255,255,255,.12); color:rgba(255,255,255,.82); }
    .subject-links a .label { max-width:150px; opacity:1; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; transition:max-width .38s cubic-bezier(.4,0,.2,1), opacity .2s ease; }
    .subject-links a:hover { background:rgba(255,255,255,.1); color:#fff; }
    .subject-links a.active { background:rgba(255,255,255,.16); color:#fff; }
    .shell.collapsed .subject-links { display:none; }
    nav a:hover { background:rgba(255,255,255,.08); color:#fff; }
    nav a:hover .ico { color:#fff; }
    nav a.active { background:rgba(255,255,255,.18); color:#fff; box-shadow:inset 0 0 0 1px rgba(255,255,255,.38), 0 8px 20px rgba(2,20,60,.18); }
    nav a.active .ico { color:#fff; }
    .shell.collapsed nav a { justify-content:center; padding:.65rem .4rem; gap:0; }
    .shell.collapsed nav a .label { max-width:0; opacity:0; }
    .shell.collapsed nav a .ico { transform:scale(1.08); }
    .main { flex:1 1 auto; padding:0 2rem; min-width:0; height:100vh; display:flex; flex-direction:column; overflow:hidden; }
    .page { flex:1 1 auto; min-height:0; overflow-y:auto; padding-bottom:2rem; }
    .top { position:sticky; top:0; z-index:20; display:flex; justify-content:space-between; gap:1rem; align-items:center; margin:0 -2rem 1.6rem; padding:1.45rem 2rem; background:linear-gradient(90deg, rgba(30,58,138,.98) 0%, rgba(30,64,175,.88) 22%, rgba(30,58,138,.90) 100%), url('/top-banner.png') center/cover no-repeat; border-bottom:2px solid rgba(255,255,255,.14); border-radius:0; color:#fff; box-shadow:0 8px 24px rgba(30,58,138,.28); }
    .greet { min-width:0; flex:0 0 auto; overflow:hidden; }
    .top h2 { margin:0; font-size:1.6rem; letter-spacing:-.03em; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .top-flash { display:inline-flex; align-items:center; gap:.4rem; max-width:100%; margin-top:.32rem; padding:.2rem .6rem; border-radius:999px; background:rgba(16,185,129,.18); border:1px solid rgba(110,231,183,.48); color:#d1fae5; font-size:.74rem; font-weight:600; line-height:1.3; }
    .top-flash svg { width:13px; height:13px; flex:0 0 13px; fill:none; stroke:currentColor; stroke-width:2.4; stroke-linecap:round; stroke-linejoin:round; }
    .top-flash span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .top p { margin:.25rem 0 0; font-size:.9rem; color:rgba(255,255,255,.78); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .top .icon-btn { width:42px; height:42px; border-radius:12px; border:1px solid rgba(255,255,255,.24); background:rgba(255,255,255,.10); color:#fff; box-shadow:inset 0 1px 0 rgba(255,255,255,.14); transition:background .18s ease, border-color .18s ease, transform .18s ease; }
    .top .icon-btn:hover { background:rgba(255,255,255,.20); border-color:rgba(255,255,255,.38); transform:translateY(-1px); color:#fff; }
    .top .icon-btn:active { transform:translateY(0); }
    .top .icon-btn:focus-visible { outline:2px solid rgba(251,191,36,.75); outline-offset:2px; }
    .top-actions { display:flex; align-items:center; gap:.65rem; }
    .me { display:flex; align-items:center; gap:.6rem; max-width:250px; padding:.32rem .7rem .32rem .35rem; border-radius:12px; background:rgba(255,255,255,.12); border:1px solid rgba(255,255,255,.24); color:#fff; font:inherit; text-align:left; text-decoration:none; cursor:pointer; transition:background .18s ease, border-color .18s ease; }
    .me:hover { background:rgba(255,255,255,.22); border-color:rgba(255,255,255,.40); }
    .me-avatar { width:38px; height:38px; flex:0 0 38px; border-radius:50%; overflow:hidden; display:grid; place-items:center; background:linear-gradient(135deg,#60a5fa,#2563eb); box-shadow:0 0 0 2px rgba(255,255,255,.22), inset 0 0 0 1px rgba(255,255,255,.24); font-size:.78rem; font-weight:800; letter-spacing:.05em; color:#fff; }
    .me-avatar img { width:100%; height:100%; object-fit:cover; display:block; }
    .me-text { display:flex; flex-direction:column; min-width:0; line-height:1.25; }
    .me-text strong { font-size:.84rem; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .me-text small { font-size:.72rem; color:rgba(255,255,255,.72); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .me-caret { width:15px; height:15px; flex:0 0 15px; margin-left:.15rem; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; opacity:.8; transition:transform .18s ease; }
    .me[aria-expanded="true"] .me-caret { transform:rotate(180deg); }
    .profile-menu { position:relative; }
    .profile-dropdown { position:absolute; right:0; top:calc(100% + 10px); min-width:224px; padding:.4rem; background:#fff; border:1px solid #e2eaf5; border-radius:12px; box-shadow:0 18px 40px rgba(11,30,70,.18); z-index:50; color:#374151; }
    .profile-dropdown::before { content:""; position:absolute; top:-6px; right:24px; width:12px; height:12px; background:#fff; border-left:1px solid #e2eaf5; border-top:1px solid #e2eaf5; transform:rotate(45deg); }
    .profile-item { display:flex; align-items:center; gap:.7rem; width:100%; padding:.72rem .82rem; border:0; border-radius:8px; background:none; color:#374151; font:inherit; font-size:.88rem; font-weight:500; text-align:left; text-decoration:none; cursor:pointer; }
    .profile-item svg { width:18px; height:18px; flex:0 0 18px; fill:none; stroke:#6b7280; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; transition:stroke .15s ease; }
    .profile-item:hover { background:#f2f7fd; color:#1e3a8a; }
    .profile-item:hover svg { stroke:#1e3a8a; }
    .profile-item.danger { color:#b91c1c; }
    .profile-item.danger svg { stroke:#b91c1c; }
    .profile-item.danger:hover { background:#fef2f2; color:#991b1b; }
    .profile-item.danger:hover svg { stroke:#991b1b; }
    .profile-sep { height:1px; margin:.35rem .5rem; background:#edf2f9; }
    .bell-wrap { position:relative; }
    .bell { position:relative; }
    .bell svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .bell .count { position:absolute; top:-4px; right:-4px; min-width:20px; height:20px; padding:0 5px; border-radius:999px; background:#ef4444; color:#fff; border:2px solid #1e3a8a; font-size:.64rem; font-weight:800; line-height:1; display:grid; place-items:center; box-shadow:0 2px 6px rgba(2,20,60,.25); }
    .notif-panel { position:absolute; right:0; top:50px; width:380px; background:#fff; border:1px solid #e1e9f4; border-radius:14px; box-shadow:0 22px 48px rgba(11,30,70,.18); z-index:30; overflow:hidden; color:var(--text); }
    .notif-head { display:flex; align-items:center; justify-content:space-between; padding:.9rem 1rem .7rem; }
    .notif-head strong { font-size:.92rem; letter-spacing:-.01em; }
    .head-actions { display:flex; align-items:center; gap:.3rem; }
    .mark-all { padding:.25rem .55rem; border:0; border-radius:7px; background:none; font:inherit; font-size:.74rem; font-weight:600; color:#2563eb; cursor:pointer; transition:background .15s ease, color .15s ease; }
    .mark-all:hover:not(:disabled) { background:#f1f6fd; color:#1d4ed8; }
    .mark-all:disabled { color:#a9b6c8; cursor:default; }
    .refresh { display:grid; place-items:center; width:26px; height:26px; border-radius:7px; border:1px solid transparent; background:none; color:#93a1b5; cursor:pointer; transition:background .15s ease, color .15s ease; }
    .refresh:hover { background:#f1f6fd; color:#3563a8; }
    .refresh svg { width:14px; height:14px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .notif-tabs { display:flex; gap:.25rem; padding:0 .6rem; border-bottom:1px solid #eef2f8; }
    .notif-tabs button { position:relative; display:inline-flex; align-items:center; gap:.4rem; padding:.5rem .55rem .62rem; background:none; border:0; font:inherit; font-size:.79rem; font-weight:600; color:#7c8ba1; cursor:pointer; }
    .notif-tabs button.on { color:#16345f; }
    .notif-tabs button.on::after { content:""; position:absolute; left:.35rem; right:.35rem; bottom:-1px; height:2px; border-radius:2px; background:#2563eb; }
    .pill { font-size:.66rem; font-weight:700; min-width:17px; padding:.05rem .32rem; border-radius:999px; background:#eef3fb; color:#5b6f8a; text-align:center; }
    .notif-body { max-height:360px; overflow:auto; }
    .notif { display:flex; align-items:flex-start; gap:.65rem; padding:.72rem 1rem; border-bottom:1px solid #f1f5fa; }
    .notif:last-child { border-bottom:0; }
    .notif:hover { background:#fafcff; }
    .notif.unread { background:#f0f6ff; }
    .notif.unread:hover { background:#e8f1ff; }
    .dot { width:7px; height:7px; margin-top:.42rem; flex:0 0 7px; border-radius:50%; background:#2563eb; }
    .dot.overdue { background:#dc2626; }
    .dot.completed { background:#9aa9bd; }
    .notif-text { min-width:0; flex:1; }
    .notif-text strong { display:block; font-size:.82rem; font-weight:600; color:#152b47; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .notif-text strong.caption { white-space:normal; overflow:visible; }
    .notif-text small { display:block; margin-top:.1rem; font-size:.73rem; color:#8494aa; }
    .tag { flex:0 0 auto; font-size:.62rem; font-weight:700; letter-spacing:.04em; text-transform:uppercase; padding:.18rem .42rem; border-radius:5px; background:#f1f6fd; color:#4b6c96; }
    .tag.overdue { background:#fdf0ef; color:#b3261e; }
    .group-label { margin:0; padding:.55rem 1rem .3rem; font-size:.64rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#93a1b5; background:#fbfcfe; }
    .notif-empty { padding:1.7rem 1.2rem; text-align:center; font-size:.8rem; line-height:1.55; color:#8494aa; }
    .enroll-notice-modal { width:min(460px,100%); max-height:90vh; overflow-y:auto; background:#fff; border:1px solid #dbe3ee; border-radius:12px; box-shadow:0 24px 56px -16px rgba(15,23,42,.32); animation:enroll-pop .16s ease-out; }
    .enroll-notice-head { display:flex; align-items:center; justify-content:space-between; gap:.75rem; padding:20px 24px 14px; }
    .enroll-notice-heading { display:flex; align-items:center; gap:10px; min-width:0; }
    .enroll-notice-status { width:28px; height:28px; flex:0 0 28px; display:grid; place-items:center; border-radius:50%; background:#ecfdf3; color:#15803d; }
    .enroll-notice-head.declined .enroll-notice-status { background:#fef2f2; color:#b91c1c; }
    .enroll-notice-status svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }
    .enroll-notice-heading h3 { margin:0; font-size:1rem; font-weight:650; letter-spacing:-.012em; line-height:1.4; color:#15283f; }
    .enroll-notice-x { width:28px; height:28px; flex:0 0 28px; display:grid; place-items:center; border:0; border-radius:6px; background:transparent; color:#8796aa; cursor:pointer; }
    .enroll-notice-x:hover { background:#f1f5f9; color:#334155; }
    .enroll-notice-x svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; }
    .enroll-notice-body { padding:0 24px 4px; }
    .enroll-notice-text { margin:0; font-size:.85rem; line-height:1.6; color:#4b5f77; }
    .enroll-notice-points { list-style:none; margin:12px 0 0; padding:10px 12px; border:1px solid #e6ecf3; border-radius:8px; background:#fafbfc; display:flex; flex-direction:column; gap:7px; }
    .enroll-notice-points li { display:flex; align-items:center; gap:8px; font-size:.78rem; font-weight:500; color:#42566d; }
    .enroll-notice-points svg { width:13px; height:13px; flex:0 0 13px; fill:none; stroke:#16a34a; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }
    .enroll-notice-foot { display:flex; justify-content:flex-end; margin-top:16px; padding:14px 24px 18px; border-top:1px solid #edf1f6; }
    .enroll-notice-done { min-width:84px; height:36px; padding:0 16px; border:1px solid #2563eb; border-radius:8px; background:#2563eb; color:#fff; font:inherit; font-size:.82rem; font-weight:600; cursor:pointer; transition:background .14s ease, border-color .14s ease; }
    .enroll-notice-done:hover { background:#1d4ed8; border-color:#1d4ed8; }
    @keyframes enroll-pop { from { opacity:0; transform:translateY(4px); } to { opacity:1; transform:none; } }
    @media (max-width:900px){ .shell, .shell.collapsed{display:block; height:auto; min-height:100vh; overflow:visible;} .sidebar, .shell.collapsed .sidebar{width:auto; flex-basis:auto; position:static;height:auto;} .main{padding:0 1rem; height:auto; min-height:100vh; overflow:visible;} .page{overflow:visible; padding-bottom:4rem;} .top{margin:0 -1rem 1.25rem;padding:1rem;flex-wrap:wrap;} .notif-panel{width:min(380px, calc(100vw - 2rem));} }
    @media (max-width:640px){ .top h2{font-size:1.15rem;} .me{max-width:190px;} .me-text small{display:none;} .top p{display:none;} }
    @media (max-width:460px){ .me-text{display:none;} .me{padding:.3rem;} }
  `]
})
export class StudentLayoutComponent implements OnInit, OnDestroy {
  readonly navItems = STUDENT_NAV;
  collapsed = signal(false);
  subjectsOpen = signal(true);
  private readonly navStateKey = 'acadsync.student.nav.collapsed';
  private readonly subjectsStateKey = 'acadsync.student.nav.subjects';
  currentUrl = signal('');
  private sectionSegment = computed(() => {
    const parts = this.currentUrl().split('?')[0].split('#')[0].split('/').filter(Boolean);
    return parts[1] || '';
  });
  activeSection = computed(() => {
    const seg = this.sectionSegment();
    if (seg === 'settings') return 'profile';
    return this.navItems.some(item => item.path === seg) ? seg : '';
  });
  pageTitle = computed(() => {
    const seg = this.sectionSegment();
    return this.navItems.find(item => item.path === seg)?.label || 'Dashboard';
  });
  showNotifs = signal(false);
  showProfileMenu = signal(false);
  newlyRead = signal<Set<string>>(new Set());
    private inboxUnsub?: () => void;
  private enrollmentUnsub?: () => void;
  private taskUnsub?: () => void;
  private knownInboxIds = new Set<string>();
  private inboxSnapshotReady = false;
  private readonly inboxStartedAt = Date.now();
  private locallyRead = new Set<string>();
  /** Deadline alerts already viewed (clears the badge) and clicked away (hides the row). */
  private seenAlerts = signal<Set<string>>(new Set());
  private dismissedAlerts = signal<Set<string>>(new Set());
  /** Ticks every minute so tasks move between stages while the page stays open. */
  private now = signal(Date.now());
  private clock?: ReturnType<typeof setInterval>;
  tasks = signal<Task[]>([]);
  subjects = signal<Subject[]>([]);
  enrollments = signal<Enrollment[]>([]);
  /** Enrolled subjects for the student's active semester, shown in the sidebar. */
  subjectNav = computed(() => {
    const p = this.auth.studentProfile();
    if (!p) return [];
    const semester = p.semester || '1st Semester';
    const enrolledIds = new Set(this.enrollments().filter(isApprovedEnrollment).map(e => e.subjectId));
    return this.subjects()
      .filter(s => s.course === p.course && s.yearLevel === p.yearLevel && (s.semester || '1st Semester') === semester && enrolledIds.has(s.id))
      .sort((a, b) => a.code.localeCompare(b.code));
  });
  history = signal<NotificationRecord[]>([]);
  inbox = signal<InboxItem[]>([]);
  photoURL = computed(() => this.auth.profile()?.photoURL || '');
  initials = computed(() => {
    const parts = (this.auth.profile()?.displayName || 'Student').trim().split(/\\s+/).filter(Boolean);
    const first = parts[0]?.[0] || 'S';
    const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (first + last).toUpperCase();
  });
  private deadlines = computed(() => {
    const now = this.now();
    const hour = 60 * 60 * 1000;
    const map = new Map(this.subjects().map(s => [s.id, s.name]));
    const items: (NotificationItem & { key: string; stage: 'overdue' | 'active' | 'urgent' })[] = [];
    for (const t of this.tasks().filter(t => !t.completed)) {
      const left = new Date(t.dueDate + 'T23:59:59').getTime() - now;
      if (left > 24 * hour) continue;
      const stage = left < 0 ? 'overdue' : left <= 3 * hour ? 'urgent' : 'active';
      const key = `${stage}_${t.id}`;
      if (this.dismissedAlerts().has(key)) continue;
      items.push({
        id: t.id, task: t, subjectName: map.get(t.subjectId) || 'Subject', dueDate: t.dueDate,
        type: stage === 'overdue' ? 'overdue' : 'upcoming', stage, key,
      });
    }
    return items.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  });
  /** Active: due within 24 hours, plus overdue. */
  notifications = computed(() => this.deadlines().filter(n => n.stage !== 'urgent'));
  /** Alert: due within 3 hours. */
  urgent = computed(() => this.deadlines().filter(n => n.stage === 'urgent'));
  unreadInboxCount = computed(() => this.inbox().filter(i => !i.read).length);
  badgeCount = computed(() => this.deadlines().filter(n => !this.seenAlerts().has(n.key)).length + this.unreadInboxCount());
  hasUnread = computed(() => this.newlyRead().size > 0 || this.unreadInboxCount() > 0 || this.badgeCount() > 0);
  historyGroups = computed(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const yesterday = today.getTime() - 24 * 60 * 60 * 1000;
    const groups: { label: string; items: NotificationRecord[] }[] = [];
    for (const item of this.history()) {
      const day = new Date(item.createdAt); day.setHours(0, 0, 0, 0);
      const label = day.getTime() >= today.getTime()
        ? 'Today'
        : day.getTime() >= yesterday
          ? 'Yesterday'
          : day.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      let group = groups.find(g => g.label === label);
      if (!group) { group = { label, items: [] }; groups.push(group); }
      group.items.push(item);
    }
    return groups;
  });
  private routerSub?: Subscription;
  private lastEnrollmentRevision = 0;
  constructor(public auth: AuthService, private data: DataService, private router: Router, public notice: NoticeService, private loadingService: LoadingService) {
    effect(() => {
      const revision = this.data.enrollmentRevision();
      if (revision === this.lastEnrollmentRevision) return;
      this.lastEnrollmentRevision = revision;
      void this.refreshEnrollments();
    });
  }
  async ngOnInit() {
    try {
      this.collapsed.set(localStorage.getItem(this.navStateKey) === '1');
      this.subjectsOpen.set(localStorage.getItem(this.subjectsStateKey) !== '0');
    } catch { /* storage unavailable */ }
        this.currentUrl.set(this.router.url);
    this.routerSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => {
                this.currentUrl.set(event.urlAfterRedirects);
        this.showNotifs.set(false);
        this.showProfileMenu.set(false);
        this.notice.clear();
        // Only show loading experience for Dashboard page
        const page = this.sectionSegment();
        if (page === 'dashboard' || page === '') {
          this.loadingService.startLoading(page || 'dashboard');
        } else {
          // Skip loading for other pages - hide overlay immediately
          this.loadingService.setReady();
        }
      });
    const uid = this.auth.profile()?.uid;
    if (uid) {
      this.setupInboxListener(uid);
      this.setupEnrollmentListener(uid);
    }
    // Start loading sequence only for Dashboard on initial load
    const page = this.sectionSegment();
    if (page === 'dashboard' || page === '') {
      this.loadingService.startLoading(page || 'dashboard');
    } else {
      this.loadingService.setReady();
    }
    this.clock = setInterval(() => {
      const before = this.deadlines().map(n => n.key).join();
      this.now.set(Date.now());
      if (uid && before !== this.deadlines().map(n => n.key).join()) void this.syncHistory(uid);
    }, 60 * 1000);

    await this.refresh();
  }
  ngOnDestroy() {
    if (this.clock) clearInterval(this.clock);
    if (this.inboxUnsub) this.inboxUnsub();
    if (this.enrollmentUnsub) this.enrollmentUnsub();
    if (this.taskUnsub) this.taskUnsub();
    if (this.routerSub) this.routerSub.unsubscribe();
  }
  @HostListener('document:click') onDocumentClick() { this.showProfileMenu.set(false); }
  toggleSidebar() {
    const next = !this.collapsed();
    this.collapsed.set(next);
    try { localStorage.setItem(this.navStateKey, next ? '1' : '0'); } catch { /* storage unavailable */ }
  }
  toggleSubjects() {
    const next = !this.subjectsOpen();
    this.subjectsOpen.set(next);
    try { localStorage.setItem(this.subjectsStateKey, next ? '1' : '0'); } catch { /* storage unavailable */ }
  }
  isSubjectActive(subjectId: string) { return this.currentUrl().includes(`subject=${subjectId}`); }
  toggleProfileMenu() {
    this.showProfileMenu.update(v => !v);
    if (this.showProfileMenu()) this.showNotifs.set(false);
  }
  logout() {
    this.showProfileMenu.set(false);
    this.auth.logout();
  }
  setupInboxListener(uid: string) {
    if (this.inboxUnsub) this.inboxUnsub();
    const q = query(collection(db, 'inbox'), where('recipientUid', '==', uid));
    this.inboxUnsub = onSnapshot(q, (snap) => {
      const items = snap.docs.map(d => {
        const it = { id: d.id, ...d.data() } as InboxItem;
        if (this.locallyRead.has(it.id)) it.read = true;
        return it;
      }).sort((a, b) => b.createdAt - a.createdAt);
      const fresh = this.inboxSnapshotReady
        ? items.filter(i => !this.knownInboxIds.has(i.id) && !i.read)
        : items.filter(i => !this.knownInboxIds.has(i.id) && !i.read && (i.createdAt || 0) >= this.inboxStartedAt - 15000);
      const other = fresh[0];
      if (other) {
        const detail = other.body ? ` — ${other.body}` : '';
        this.notice.success(`${other.title}${detail}`);
      }
      items.forEach(i => this.knownInboxIds.add(i.id));
      this.inboxSnapshotReady = true;
      this.inbox.set(items);
    }, () => { /* ignore */ });
  }
  /** Keeps the sidebar subject list live when the student enrolls or unenrolls. */
  setupEnrollmentListener(uid: string) {
    if (this.enrollmentUnsub) this.enrollmentUnsub();
    const q = query(collection(db, 'enrollments'), where('studentId', '==', uid));
    this.enrollmentUnsub = onSnapshot(q, (snap) => {
      this.enrollments.set(snap.docs.map(d => ({ id: d.id, ...d.data() } as Enrollment)));
    }, () => { /* ignore */ });
  }
  async refresh() {
    const uid = this.auth.profile()?.uid;
    if (!uid) return;
    try {
      const [subjects, enrollments] = await Promise.all([
        this.data.getSubjects(),
        this.data.getEnrollments(uid).catch(() => [] as Enrollment[]),
      ]);
      this.subjects.set(subjects); this.enrollments.set(enrollments);
      if (!this.inboxUnsub) this.setupInboxListener(uid);
      if (!this.taskUnsub) this.setupTaskListener(uid);
      await this.syncHistory(uid);
    } catch {
      // The shell still works without its badge data; never surface a
      // permission or network hiccup as an unhandled rejection.
    }
  }
  /** Live task list so alerts and completed history follow My Tasks changes. */
  private setupTaskListener(uid: string) {
    this.taskUnsub = this.data.watchTasks(uid, tasks => {
      this.tasks.set(tasks);
      void this.syncHistory(uid);
    }, () => { /* ignore */ });
  }
  private async refreshEnrollments() {
    const uid = this.auth.profile()?.uid;
    if (!uid) return;
    try {
      this.enrollments.set(await this.data.getEnrollments(uid));
    } catch {
      // Keep the previous sidebar list if the refresh fails.
    }
  }
  toggleNotifs() {
    const next = !this.showNotifs();
    this.showNotifs.set(next);
    if (next) {
      const unreadIds = new Set(this.inbox().filter(i => !i.read).map(i => i.id));
      this.newlyRead.set(unreadIds);
      const uid = this.auth.profile()?.uid;
      if (uid) {
        this.inbox().forEach(i => this.locallyRead.add(i.id));
        this.inbox.set(this.inbox().map(i => ({ ...i, read: true })));
        this.data.markAllInboxRead(uid).catch(() => { /* best effort */ });
      }
      // Clear the badge; the rows stay listed.
      this.markSeen(this.deadlines().map(n => n.key));
    } else {
      this.newlyRead.set(new Set());
    }
  }
  async markInboxRead(id: string) {
    this.locallyRead.add(id);
    this.inbox.update(list => list.map(i => i.id === id ? { ...i, read: true } : i));
    this.newlyRead.update(set => { const n = new Set(set); n.delete(id); return n; });
    try { await this.data.markInboxRead(id); } catch { /* local read state already applied */ }
  }
  /** Clicking a deadline notification keeps it in the list and opens that subject's tasks. */
  openTask(n: { key: string; task: Task }) {
    this.markSeen([n.key]);
    this.closeNotifs();
    this.router.navigate(['/student/tasks'], { queryParams: n.task.subjectId ? { subject: n.task.subjectId } : {} });
  }
  /** Clicking an inbox notification marks it read (it stays listed) and opens the tasks page. */
  openInbox(id: string) {
    this.markInboxRead(id);
    this.closeNotifs();
    this.router.navigate(['/student/tasks']);
  }
  private closeNotifs() {
    this.showNotifs.set(false);
    this.newlyRead.set(new Set());
  }
  /** Marks every inbox message and deadline alert as read and clears the unread highlights and badge. */
  markAllRead() {
    this.newlyRead.set(new Set());
    const uid = this.auth.profile()?.uid;
    if (uid) {
      this.inbox().forEach(i => this.locallyRead.add(i.id));
      this.inbox.set(this.inbox().map(i => ({ ...i, read: true })));
      this.data.markAllInboxRead(uid).catch(() => { /* best effort */ });
    }
    this.markSeen(this.deadlines().map(n => n.key));
  }
  private markSeen(keys: string[]) { this.seenAlerts.update(set => new Set([...set, ...keys])); }
  /** Clicking a deadline alert hides it until the task reaches its next stage. */
  dismissAlert(key: string) { this.dismissedAlerts.update(set => new Set([...set, key])); }
  /** Saves new deadline events so the History tab keeps them after they expire. */
  private async syncHistory(uid: string) {
    try {
      const saved = await this.data.getNotificationHistory(uid);
      this.history.set(saved);
      const known = new Set(saved.map(h => h.id));
      const fresh: NotificationRecord[] = [];
      for (const n of this.deadlines()) {
        const id = `${n.type}_${n.task.id}`;
        if (known.has(id)) continue;
        fresh.push({
          id, taskId: n.task.id, title: n.task.title, subjectName: n.subjectName,
          dueDate: n.dueDate, type: n.type, createdAt: Date.now(),
        });
      }
      const subjectName = (id: string) => this.subjects().find(s => s.id === id)?.name || 'Subject';
      for (const t of this.tasks().filter(t => t.completed)) {
        const id = `completed_${t.id}`;
        if (known.has(id)) continue;
        fresh.push({
          id, taskId: t.id, title: t.title, subjectName: subjectName(t.subjectId),
          dueDate: t.dueDate, type: 'completed', createdAt: t.completedAt || Date.now(),
        });
      }
      if (!fresh.length) return;
      await Promise.all(fresh.map(record => this.data.saveNotification(uid, record)));
      this.history.update(list => [...fresh, ...list].sort((a, b) => b.createdAt - a.createdAt));
    } catch {
      // History is a convenience; the live alerts still work without it.
    }
  }
}