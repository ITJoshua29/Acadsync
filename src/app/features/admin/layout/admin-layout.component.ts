import { Component, HostListener, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { NoticeService } from '../../../core/services/notice.service';
import { db } from '../../../core/firebase';
import { NotificationRecord } from '../../../core/models';
import { FooterBarComponent } from '../../../shared/footer-bar.component';

type AdminNavItem = { path: string; label: string; subtitle: string; keywords: string[] };

const ADMIN_NAV: AdminNavItem[] = [
  { path: 'dashboard', label: 'Dashboard', subtitle: 'View registered students and filter by course or year level.', keywords: ['overview', 'stats', 'students', 'dashboard'] },
  { path: 'directory', label: 'Student Directory', subtitle: 'Browse and manage every student account.', keywords: ['students', 'users', 'accounts', 'directory'] },
  { path: 'courses', label: 'Courses', subtitle: 'Manage course offerings and enrolled students.', keywords: ['programs', 'enrollment', 'classes'] },
  { path: 'subjects', label: 'Subjects & Curriculum', subtitle: 'Build the curriculum by course, year level, and semester.', keywords: ['curriculum', 'subjects', 'semester', 'year'] },
  { path: 'settings', label: 'Admin Settings', subtitle: 'Manage your administrator profile and account.', keywords: ['profile', 'account', 'password', 'settings'] },
];

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, FooterBarComponent],
  template: `
  <div class="shell" [class.collapsed]="collapsed()">
    <aside class="sidebar">
      <div class="brand"><span class="brand-mark"><img class="logo" src="acadsync-logo.png" alt="AcadSync logo" /></span><div class="brand-text"><strong>Acad<span class="sync">Sync</span></strong><small>Admin Portal</small></div></div>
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
            <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="1.4"/><rect x="14" y="3" width="7" height="5" rx="1.4"/><rect x="14" y="12" width="7" height="9" rx="1.4"/><rect x="3" y="16" width="7" height="5" rx="1.4"/></svg>
          </span>
          <span class="label">Dashboard</span>
        </a>
        <a routerLink="directory" title="Student Directory" [class.active]="activeSection() === 'directory'">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 4h13a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4z"/><path d="M8 4v16"/><circle cx="14.5" cy="10" r="2"/><path d="M11.8 16a3 3 0 0 1 5.4 0"/></svg>
          </span>
          <span class="label">Student Directory</span>
        </a>
        <a routerLink="courses" title="Courses" [class.active]="activeSection() === 'courses'">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="m12 4 9 4-9 4-9-4Z"/><path d="M6.4 10.4v4.3c0 1.6 2.5 2.9 5.6 2.9s5.6-1.3 5.6-2.9v-4.3"/><path d="M21 8v5"/></svg>
          </span>
          <span class="label">Courses</span>
        </a>
        <a routerLink="subjects" title="Subjects &amp; Curriculum" [class.active]="activeSection() === 'subjects'">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4.2 5.6A2.6 2.6 0 0 1 6.8 3H20v14.6H6.8a2.6 2.6 0 0 0-2.6 2.6Z"/><path d="M4.2 20.2A2.6 2.6 0 0 1 6.8 17.6H20"/><path d="M8.4 7.4h7"/></svg>
          </span>
          <span class="label">Subjects &amp; Curriculum</span>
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
          <div class="bell-wrap" (click)="$event.stopPropagation()">
            <button class="icon-btn bell" (click)="toggleNotifs()" [attr.aria-expanded]="showNotifs()" aria-label="Notifications">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.2c0 .8-.3 1.5-.8 2.1L4 16.3h16l-1.2-2c-.5-.6-.8-1.3-.8-2.1V9a6 6 0 0 0-6-6Z"/><path d="M9.8 19a2.2 2.2 0 0 0 4.4 0"/></svg>
              <span class="count" *ngIf="unreadCount()">{{unreadCount()}}</span>
            </button>
            <div class="notif-panel" *ngIf="showNotifs()">
              <div class="notif-head">
                <strong>Notifications</strong>
                <div class="notif-head-actions">
                  <button class="mark-all" type="button" (click)="markAllRead()" [disabled]="unreadCount() === 0">Mark all as read</button>
                  <button class="refresh" (click)="refresh()" title="Refresh" aria-label="Refresh notifications">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V9H15"/></svg>
                  </button>
                </div>
              </div>
              <div class="notif-body">
                <ng-container *ngIf="notifications().length; else noNotif">
                  <a class="notif" *ngFor="let n of notifications()" [routerLink]="notificationLink(n)" (click)="markRead(n)" [class.unread]="!n.read">
                    <span class="dot" [ngClass]="n.type" aria-hidden="true"></span>
                    <div class="notif-text">
                      <strong>{{notifTitle(n)}}</strong>
                      <small *ngIf="notifSubject(n)">{{notifSubject(n)}}</small>
                      <small *ngIf="n.course || n.yearLevel || n.section">{{n.course}}<ng-container *ngIf="n.course && (n.yearLevel || n.section)"> · </ng-container>{{n.yearLevel}}<ng-container *ngIf="n.yearLevel && n.section"> · </ng-container><ng-container *ngIf="n.section">Section {{n.section}}</ng-container></small>
                    </div>
                    <span class="tag" *ngIf="!n.read">New</span>
                  </a>
                </ng-container>
                <ng-template #noNotif><div class="notif-empty">No notifications yet.</div></ng-template>
              </div>
            </div>
          </div>
          <div class="profile-menu" (click)="$event.stopPropagation()">
            <button class="me" type="button" (click)="toggleProfileMenu()" [attr.aria-expanded]="showProfileMenu()" aria-haspopup="menu" title="Account menu">
              <span class="me-avatar">
                <img *ngIf="photoURL()" [src]="photoURL()" alt="" />
                <ng-container *ngIf="!photoURL()">{{initials()}}</ng-container>
              </span>
              <span class="me-text"><strong>{{auth.profile()?.displayName}}</strong><small>Administrator</small></span>
              <svg class="me-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </button>
            <div class="profile-dropdown" *ngIf="showProfileMenu()" role="menu">
              <a class="profile-item" routerLink="/admin/settings" (click)="showProfileMenu.set(false)" role="menuitem">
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
    .greet { min-width:0; flex:0 1 auto; }
    .top h2 { margin:0; font-size:1.6rem; letter-spacing:-.03em; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .top-flash { display:inline-flex; align-items:center; gap:.4rem; max-width:100%; margin-top:.32rem; padding:.2rem .6rem; border-radius:999px; background:rgba(16,185,129,.18); border:1px solid rgba(110,231,183,.48); color:#d1fae5; font-size:.74rem; font-weight:600; line-height:1.3; }
    .top-flash svg { width:13px; height:13px; flex:0 0 13px; fill:none; stroke:currentColor; stroke-width:2.4; stroke-linecap:round; stroke-linejoin:round; }
    .top-flash span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .top p { margin:.25rem 0 0; font-size:.9rem; color:rgba(255,255,255,.78); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .top-actions { display:flex; align-items:center; gap:.65rem; }
    .icon-btn { width:42px; height:42px; display:inline-grid; place-items:center; border-radius:12px; border:1px solid rgba(255,255,255,.24); background:rgba(255,255,255,.10); color:#fff; cursor:pointer; position:relative; transition:background .18s ease, border-color .18s ease, transform .18s ease; }
    .icon-btn:hover { background:rgba(255,255,255,.20); border-color:rgba(255,255,255,.38); transform:translateY(-1px); }
    .icon-btn svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .bell .count { position:absolute; top:-4px; right:-4px; background:#ef4444; color:#fff; font-size:.64rem; font-weight:800; line-height:1; min-width:20px; height:20px; padding:0 5px; border-radius:999px; display:grid; place-items:center; border:2px solid #1e3a8a; }
    .bell-wrap { position:relative; }
    .notif-panel { position:absolute; right:0; top:50px; width:380px; background:#fff; border:1px solid #e1e9f4; border-radius:14px; box-shadow:0 22px 48px rgba(11,30,70,.18); z-index:30; overflow:hidden; color:var(--text); }
    .notif-head { display:flex; align-items:center; justify-content:space-between; padding:.9rem 1rem .7rem; gap:.6rem; }
    .notif-head strong { font-size:.92rem; letter-spacing:-.01em; }
    .notif-head-actions { display:flex; align-items:center; gap:.35rem; }
    .mark-all { border:0; background:none; color:#2563eb; font:inherit; font-size:.72rem; font-weight:700; padding:.32rem .45rem; border-radius:6px; cursor:pointer; white-space:nowrap; }
    .mark-all:hover:not(:disabled) { background:#eff6ff; }
    .mark-all:disabled { color:#9aa8bc; cursor:default; opacity:.7; }
    .refresh { width:28px; height:28px; display:inline-grid; place-items:center; border:0; background:none; color:#94a3b8; cursor:pointer; border-radius:7px; }
    .refresh:hover { background:#f1f5f9; color:#475569; }
    .refresh svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .notif-body { max-height:360px; overflow:auto; }
    .notif { display:flex; align-items:flex-start; gap:.65rem; padding:.72rem 1rem; border-bottom:1px solid #f1f5fa; text-decoration:none; color:inherit; }
    .notif:last-child { border-bottom:0; }
    .notif:hover { background:#fafcff; }
    .notif.unread { background:#f0f6ff; }
    .notif.unread:hover { background:#e8f1ff; }
    .notif .dot { width:7px; height:7px; border-radius:50%; flex:0 0 7px; margin-top:.42rem; background:#2563eb; }
    .notif .dot.registration { background:#2563eb; }
    .notif .dot.enrollment { background:#d97706; }
    .notif .dot.comment { background:#7c3aed; }
    .notif .dot.completed { background:#059669; }
    .notif .dot.overdue { background:#dc2626; }
    .notif .dot.upcoming { background:#d97706; }
    .notif-text { min-width:0; flex:1; }
    .notif-text strong { display:block; font-size:.82rem; font-weight:600; color:#152b47; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .notif-text small { display:block; margin-top:.1rem; font-size:.73rem; color:#8494aa; }
    .tag { flex:0 0 auto; font-size:.62rem; font-weight:700; letter-spacing:.04em; text-transform:uppercase; padding:.18rem .42rem; border-radius:5px; background:#e8f1ff; color:#2563eb; }
    .notif-empty { padding:1.7rem 1.2rem; text-align:center; font-size:.8rem; line-height:1.55; color:#8494aa; }
    .me { display:flex; align-items:center; gap:.6rem; max-width:250px; padding:.32rem .7rem .32rem .35rem; border-radius:12px; background:rgba(255,255,255,.12); border:1px solid rgba(255,255,255,.24); color:#fff; font:inherit; text-align:left; text-decoration:none; cursor:pointer; transition:background .18s ease, border-color .18s ease; }
    .me:hover { background:rgba(255,255,255,.22); border-color:rgba(255,255,255,.40); }
    .me:hover { background:rgba(255,255,255,.18); border-color:rgba(255,255,255,.34); }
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
    @media (max-width: 900px) { .shell, .shell.collapsed{display:block; height:auto; overflow:visible;} .sidebar, .shell.collapsed .sidebar{width:auto; flex-basis:auto; position:static;height:auto;} .main{padding:0 1rem; height:auto; display:block; overflow:visible;} .page{overflow:visible; padding-bottom:4rem;} .top{margin:0 -1rem 1.25rem;padding:1rem;flex-wrap:wrap;} }
    @media (max-width:640px){ .top h2{font-size:1.15rem;} .me{max-width:190px;} .me-text small{display:none;} .top p{display:none;} }
    @media (max-width:460px){ .me-text{display:none;} .me{padding:.3rem;} }
  `]
})
export class AdminLayoutComponent implements OnInit, OnDestroy {
  readonly navItems = ADMIN_NAV;
  collapsed = signal(false);
  private readonly navStateKey = 'acadsync.admin.nav.collapsed';
  showNotifs = signal(false);
  showProfileMenu = signal(false);
  notifications = signal<NotificationRecord[]>([]);
  unreadCount = computed(() => this.notifications().filter(n => !n.read).length);
  currentUrl = signal('');
  private sectionSegment = computed(() => {
    const parts = this.currentUrl().split('?')[0].split('#')[0].split('/').filter(Boolean);
    return parts[1] || '';
  });
  activeSection = computed(() => {
    const seg = this.sectionSegment();
    if (seg === 'students') return 'directory';
    return this.navItems.some(item => item.path === seg) ? seg : '';
  });
  pageTitle = computed(() => {
    const seg = this.sectionSegment();
    if (seg === 'students') return 'Student Profile';
    return this.navItems.find(item => item.path === seg)?.label || 'Dashboard';
  });
  private unsub?: () => void;
  private routerSub?: Subscription;
  private knownNotifIds = new Set<string>();
  private notifSnapshotReady = false;
  constructor(public auth: AuthService, private data: DataService, private router: Router, public notice: NoticeService) {}
  async ngOnInit() {
    try { this.collapsed.set(localStorage.getItem(this.navStateKey) === '1'); } catch { /* storage unavailable */ }
    this.currentUrl.set(this.router.url);
    this.routerSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => {
        this.currentUrl.set(event.urlAfterRedirects);
        this.showNotifs.set(false);
        this.showProfileMenu.set(false);
        this.notice.clear();
      });
    const q = query(collection(db, 'adminNotifications'), orderBy('createdAt', 'desc'));
    this.unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as NotificationRecord));
      // Show a one-time toast when a brand-new registration arrives while the
      // admin is online. Skip the first snapshot so logging in does not spam.
      if (this.notifSnapshotReady) {
        const fresh = list.find(n =>
          !this.knownNotifIds.has(n.id) && !n.read &&
          n.type === 'registration');
        if (fresh) {
          this.flashRegistration(fresh);
        }
      }
      list.forEach(n => this.knownNotifIds.add(n.id));
      this.notifSnapshotReady = true;
      this.notifications.set(list);
    }, () => { /* ignore */ });
  }
  private flashRegistration(n: NotificationRecord) {
    const detail = n.subjectName && n.subjectName !== n.title ? n.subjectName : (n.title || 'A new student');
    this.notice.success(`New student registered: ${detail}`);
  }
  ngOnDestroy() {
    if (this.unsub) this.unsub();
    if (this.routerSub) this.routerSub.unsubscribe();
  }
  @HostListener('document:click')
  onDocumentClick() { this.showProfileMenu.set(false); this.showNotifs.set(false); }
  toggleSidebar() {
    const next = !this.collapsed();
    this.collapsed.set(next);
    try { localStorage.setItem(this.navStateKey, next ? '1' : '0'); } catch { /* storage unavailable */ }
  }
  notificationLink(n: NotificationRecord): string[] {
    const uid = n.studentId || n.taskId;
    if (n.type === 'registration' && uid) return ['/admin/students', uid];
    if (n.type === 'enrollment') return ['/admin/dashboard'];
    return ['/admin/directory'];
  }
  notifTitle(n: NotificationRecord): string {
    return n.type === 'registration' ? 'New student registration' : n.title;
  }
  notifSubject(n: NotificationRecord): string {
    if (n.type === 'registration') {
      if (!n.subjectName || n.subjectName === 'New student registration') return n.title;
      return n.subjectName;
    }
    return n.subjectName || '';
  }
  async refresh() {
    try { this.notifications.set(await this.data.getAdminNotifications()); } catch { /* ignore */ }
  }
  toggleProfileMenu() {
    this.showProfileMenu.update(v => !v);
    if (this.showProfileMenu()) this.showNotifs.set(false);
  }
  logout() {
    this.showProfileMenu.set(false);
    this.auth.logout();
  }
  toggleNotifs() {
    this.showNotifs.update(v => !v);
    if (this.showNotifs()) this.showProfileMenu.set(false);
  }
  async markAllRead() {
    const unread = this.notifications().filter(n => !n.read);
    if (!unread.length) return;
    this.notifications.update(list => list.map(n => ({ ...n, read: true })));
    await Promise.all(unread.map(n => this.data.markAdminNotificationRead(n.id).catch(() => { /* ignore */ })));
  }
  async markRead(n: NotificationRecord) {
    if (n.read) return;
    this.notifications.update(list => list.map(x => x.id === n.id ? { ...x, read: true } : x));
    try { await this.data.markAdminNotificationRead(n.id); } catch { /* ignore */ }
  }
  async dismiss(id: string) {
    this.notifications.update(list => list.filter(n => n.id !== id));
    try { await this.data.clearAdminNotification(id); } catch { /* ignore */ }
  }
  photoURL() { return this.auth.profile()?.photoURL || ''; }
  initials() {
    const parts = (this.auth.profile()?.displayName || 'Admin').trim().split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] || 'A';
    const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (first + last).toUpperCase();
  }
}
