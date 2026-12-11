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
  { path: 'directory', label: 'Student Directory', subtitle: 'Browse and manage every student account.', keywords: ['students', 'users', 'accounts', 'directory'] },
  { path: 'notifications', label: 'Notifications', subtitle: 'Review new registration alerts and updates.', keywords: ['alerts', 'registrations', 'updates'] },
  { path: 'courses', label: 'Courses', subtitle: 'Manage course offerings and enrolled students.', keywords: ['programs', 'enrollment', 'classes'] },
  { path: 'subjects', label: 'Subjects & Curriculum', subtitle: 'Build the curriculum by course, year level, and semester.', keywords: ['curriculum', 'subjects', 'semester', 'year'] },
  { path: 'announcements', label: 'Announcements', subtitle: 'Publish updates for students across the platform.', keywords: ['posts', 'news', 'updates'] },
  { path: 'settings', label: 'Admin Settings', subtitle: 'Manage your administrator profile and account.', keywords: ['profile', 'account', 'password', 'settings'] },
];

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, FooterBarComponent],
  template: `
  <div class="shell">
    <aside class="sidebar">
      <div class="brand"><span class="brand-mark"><img class="logo" src="acadsync-logo.webp" alt="AcadSync logo" /></span><div class="brand-text"><strong>Acad<span class="sync">Sync</span></strong><small>Admin Portal</small></div></div>
      <div class="side-sep"></div>
      <p class="side-label">Menu</p>
      <nav>
        <a routerLink="directory" [class.active]="activeSection() === 'directory'">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 4h13a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4z"/><path d="M8 4v16"/><circle cx="14.5" cy="10" r="2"/><path d="M11.8 16a3 3 0 0 1 5.4 0"/></svg>
          </span>
          Student Directory
        </a>
        <a routerLink="notifications" [class.active]="activeSection() === 'notifications'">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0-6 6v3.2c0 .8-.3 1.5-.8 2.1L4 16.3h16l-1.2-2c-.5-.6-.8-1.3-.8-2.1V9a6 6 0 0 0-6-6Z"/><path d="M9.8 19a2.2 2.2 0 0 0 4.4 0"/></svg>
          </span>
          Notifications
        </a>
        <a routerLink="courses" [class.active]="activeSection() === 'courses'">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="m12 4 9 4-9 4-9-4Z"/><path d="M6.4 10.4v4.3c0 1.6 2.5 2.9 5.6 2.9s5.6-1.3 5.6-2.9v-4.3"/><path d="M21 8v5"/></svg>
          </span>
          Courses
        </a>
        <a routerLink="subjects" [class.active]="activeSection() === 'subjects'">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4.2 5.6A2.6 2.6 0 0 1 6.8 3H20v14.6H6.8a2.6 2.6 0 0 0-2.6 2.6Z"/><path d="M4.2 20.2A2.6 2.6 0 0 1 6.8 17.6H20"/><path d="M8.4 7.4h7"/></svg>
          </span>
          Subjects &amp; Curriculum
        </a>
        <a routerLink="announcements" [class.active]="activeSection() === 'announcements'">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M3 11v3a2 2 0 0 0 2 2h1l4 4V5L6 9H5a2 2 0 0 0-2 2Z"/><path d="M16 8a5 5 0 0 1 0 8"/><path d="M19 5a8 8 0 0 1 0 14"/></svg>
          </span>
          Announcements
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
        <div class="search-wrap" (click)="$event.stopPropagation()">
          <span class="search-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg>
          </span>
          <input
            class="search-input"
            type="search"
            [value]="searchQuery()"
            (input)="searchQuery.set($any($event.target).value)"
            (focus)="searchFocused.set(true)"
            (keydown.enter)="goFirstResult()"
            (keydown.escape)="clearSearch()"
            placeholder="Search pages…"
            aria-label="Search pages"
          />
          <button class="search-clear" type="button" *ngIf="searchQuery()" (click)="clearSearch()" aria-label="Clear search">✕</button>
          <div class="search-menu" *ngIf="searchFocused() && searchQuery().trim()">
            <button class="search-result" type="button" *ngFor="let r of searchResults()" (click)="go(r.path)">
              <span>{{r.label}}</span>
              <small>{{r.subtitle}}</small>
            </button>
            <div class="search-empty" *ngIf="!searchResults().length">No pages match “{{searchQuery().trim()}}”.</div>
          </div>
        </div>
        <div class="top-actions">
          <div class="bell-wrap">
            <button class="icon-btn bell" (click)="toggleNotifs()" [attr.aria-expanded]="showNotifs()" aria-label="Notifications">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.2c0 .8-.3 1.5-.8 2.1L4 16.3h16l-1.2-2c-.5-.6-.8-1.3-.8-2.1V9a6 6 0 0 0-6-6Z"/><path d="M9.8 19a2.2 2.2 0 0 0 4.4 0"/></svg>
              <span class="count" *ngIf="unreadCount()">{{unreadCount()}}</span>
            </button>
            <div class="notif-panel" *ngIf="showNotifs()">
              <div class="notif-head">
                <strong>Notifications</strong>
                <button class="refresh" (click)="refresh()" title="Refresh" aria-label="Refresh notifications">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V9H15"/></svg>
                </button>
              </div>
              <div class="notif-body">
                <ng-container *ngIf="notifications().length; else noNotif">
                  <a class="notif" *ngFor="let n of notifications()" [routerLink]="['/admin/students', n.studentId || n.taskId]" (click)="markRead(n)" [class.unread]="newlyRead().has(n.id)">
                    <span class="dot reg" aria-hidden="true"></span>
                    <div class="notif-text">
                      <strong>{{n.title}}</strong>
                      <small>{{n.course}} · {{n.yearLevel}} {{n.section}}</small>
                    </div>
                    <span class="tag" *ngIf="newlyRead().has(n.id)">New</span>
                  </a>
                </ng-container>
                <ng-template #noNotif><div class="notif-empty">No new registration notifications.</div></ng-template>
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
    .shell { height:100vh; overflow:hidden; display:grid; grid-template-columns:280px 1fr; background:transparent; }
    .sidebar { background:linear-gradient(180deg,#1e40af 0%,#1e3a8a 55%,#172554 100%); padding:1.35rem 1.25rem; display:flex; flex-direction:column; position:sticky; top:0; height:100vh; color:#fff; border-right:1px solid rgba(255,255,255,.08); }
    .brand { display:flex; gap:.8rem; align-items:center; margin:-.35rem -.35rem .15rem; padding:.7rem .75rem; border-radius:14px; background:rgba(255,255,255,.12); border:1px solid rgba(255,255,255,.22); box-shadow:inset 0 1px 0 rgba(255,255,255,.12), 0 10px 24px rgba(2,20,60,.2); }
    .brand-mark { width:64px; height:64px; flex:0 0 64px; display:grid; place-items:center; background:none; border:0; box-shadow:none; }
    .brand-text { min-width:0; display:flex; flex-direction:column; gap:.12rem; }
    .brand strong { display:block; color:#fff; font-family:var(--font-display); letter-spacing:-.015em; font-size:1.15rem; line-height:1.15; }
    .brand strong .sync { color:#fbbf24; }
    .brand small { color:rgba(255,255,255,.55); font-size:.62rem; font-weight:600; letter-spacing:.14em; text-transform:uppercase; }
    .logo { height:56px; width:56px; object-fit:contain; display:block; filter:drop-shadow(0 2px 6px rgba(2,20,60,.35)); }
    .side-sep { height:1px; margin:.75rem .2rem 1.05rem; background:linear-gradient(90deg,rgba(255,255,255,.18),rgba(255,255,255,.02)); }
    .side-label { margin:0 0 .5rem; padding:0 .45rem; font-size:.65rem; font-weight:800; letter-spacing:.14em; text-transform:uppercase; color:rgba(255,255,255,.4); }
    nav { display:flex; flex-direction:column; gap:.3rem; }
    nav a { display:flex; align-items:center; gap:.8rem; padding:.6rem .7rem; border-radius:11px; color:rgba(255,255,255,.72); font-weight:600; transition:background .18s ease, color .18s ease; }
    nav a .ico { width:20px; height:20px; flex:0 0 20px; display:grid; place-items:center; color:rgba(255,255,255,.55); transition:color .18s ease; }
    nav a .ico svg { width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
    nav a:hover { background:rgba(255,255,255,.08); color:#fff; }
    nav a:hover .ico { color:#fff; }
    nav a.active { background:rgba(255,255,255,.18); color:#fff; box-shadow:inset 0 0 0 1px rgba(255,255,255,.38), 0 8px 20px rgba(2,20,60,.18); }
    nav a.active .ico { color:#fff; }
    .main { padding:0 2rem; min-width:0; height:100vh; display:flex; flex-direction:column; overflow:hidden; }
    .page { flex:1 1 auto; min-height:0; overflow-y:auto; padding-bottom:2rem; }
    .top { position:sticky; top:0; z-index:20; display:flex; justify-content:space-between; gap:1rem; align-items:center; margin:0 -2rem 1.6rem; padding:1.45rem 2rem; background:linear-gradient(90deg, rgba(30,58,138,.98) 0%, rgba(30,64,175,.88) 22%, rgba(30,58,138,.90) 100%), url('/top-banner.png') center/cover no-repeat; border-bottom:2px solid rgba(255,255,255,.14); border-radius:0; color:#fff; box-shadow:0 8px 24px rgba(30,58,138,.28); }
    .greet { min-width:0; flex:0 1 auto; }
    .top h2 { margin:0; font-size:1.6rem; letter-spacing:-.03em; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .top-flash { display:inline-flex; align-items:center; gap:.4rem; max-width:100%; margin-top:.32rem; padding:.2rem .6rem; border-radius:999px; background:rgba(16,185,129,.18); border:1px solid rgba(110,231,183,.48); color:#d1fae5; font-size:.74rem; font-weight:600; line-height:1.3; }
    .top-flash svg { width:13px; height:13px; flex:0 0 13px; fill:none; stroke:currentColor; stroke-width:2.4; stroke-linecap:round; stroke-linejoin:round; }
    .top-flash span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .top p { margin:.25rem 0 0; font-size:.9rem; color:rgba(255,255,255,.78); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .search-wrap { position:relative; flex:1 1 280px; max-width:420px; min-width:0; }
    .search-input { width:100%; height:42px; padding:0 2.4rem 0 2.5rem; border-radius:12px; border:1px solid rgba(255,255,255,.24); background:rgba(255,255,255,.12); color:#fff; font:inherit; font-size:.86rem; outline:0; transition:background .18s ease, border-color .18s ease, box-shadow .18s ease; }
    .search-input::placeholder { color:rgba(255,255,255,.62); }
    .search-input:focus { background:rgba(255,255,255,.18); border-color:rgba(255,255,255,.45); box-shadow:0 0 0 3px rgba(255,255,255,.12); }
    .search-input::-webkit-search-cancel-button { display:none; }
    .search-ico { position:absolute; left:.85rem; top:50%; transform:translateY(-50%); width:16px; height:16px; color:rgba(255,255,255,.68); pointer-events:none; }
    .search-ico svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .search-clear { position:absolute; right:.5rem; top:50%; transform:translateY(-50%); width:24px; height:24px; display:grid; place-items:center; border:0; border-radius:6px; background:rgba(255,255,255,.16); color:#fff; cursor:pointer; font-size:.68rem; line-height:1; }
    .search-clear:hover { background:rgba(255,255,255,.28); }
    .search-menu { position:absolute; left:0; right:0; top:calc(100% + 8px); z-index:40; padding:.3rem; border:1px solid #e1e9f4; border-radius:12px; background:#fff; box-shadow:0 22px 48px rgba(11,30,70,.18); overflow:hidden; }
    .search-result { display:flex; align-items:center; justify-content:space-between; gap:1rem; width:100%; padding:.55rem .65rem; border:0; border-radius:8px; background:none; text-align:left; font:inherit; color:#16345f; cursor:pointer; }
    .search-result:hover, .search-result:focus-visible { background:#f0f6ff; outline:0; }
    .search-result span { font-size:.84rem; font-weight:600; }
    .search-result small { flex:0 1 auto; max-width:58%; font-size:.7rem; color:#8a98ac; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .search-empty { padding:.8rem .7rem; font-size:.8rem; color:#8494aa; }
    .top-actions { display:flex; align-items:center; gap:.65rem; }
    .icon-btn { width:42px; height:42px; display:inline-grid; place-items:center; border-radius:12px; border:1px solid rgba(255,255,255,.24); background:rgba(255,255,255,.10); color:#fff; cursor:pointer; position:relative; transition:background .18s ease, border-color .18s ease, transform .18s ease; }
    .icon-btn:hover { background:rgba(255,255,255,.20); border-color:rgba(255,255,255,.38); transform:translateY(-1px); }
    .icon-btn svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .bell .count { position:absolute; top:-4px; right:-4px; background:#ef4444; color:#fff; font-size:.64rem; font-weight:800; line-height:1; min-width:20px; height:20px; padding:0 5px; border-radius:999px; display:grid; place-items:center; border:2px solid #1e3a8a; }
    .bell-wrap { position:relative; }
    .notif-panel { position:absolute; right:0; top:50px; width:380px; background:#fff; border:1px solid #e1e9f4; border-radius:14px; box-shadow:0 22px 48px rgba(11,30,70,.18); z-index:30; overflow:hidden; color:var(--text); }
    .notif-head { display:flex; align-items:center; justify-content:space-between; padding:.9rem 1rem .7rem; }
    .notif-head strong { font-size:.92rem; letter-spacing:-.01em; }
    .refresh { width:28px; height:28px; display:inline-grid; place-items:center; border:0; background:none; color:#94a3b8; cursor:pointer; border-radius:7px; }
    .refresh:hover { background:#f1f5f9; color:#475569; }
    .refresh svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .notif-body { max-height:360px; overflow:auto; }
    .notif { display:flex; align-items:flex-start; gap:.65rem; padding:.72rem 1rem; border-bottom:1px solid #f1f5fa; text-decoration:none; color:inherit; }
    .notif:last-child { border-bottom:0; }
    .notif:hover { background:#fafcff; }
    .notif.unread { background:#f0f6ff; }
    .notif.unread:hover { background:#e8f1ff; }
    .notif .dot { width:7px; height:7px; border-radius:50%; flex:0 0 7px; margin-top:.42rem; }
    .notif .dot.reg { background:#2563eb; }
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
    @media (max-width: 900px) { .shell{grid-template-columns:1fr; height:auto; overflow:visible;} .sidebar{position:static;height:auto;} .main{padding:0 1rem; height:auto; display:block; overflow:visible;} .page{overflow:visible; padding-bottom:4rem;} .top{margin:0 -1rem 1.25rem;padding:1rem;flex-wrap:wrap;} .search-wrap{order:3;flex-basis:100%;max-width:none;} }
    @media (max-width:640px){ .top h2{font-size:1.15rem;} .me{max-width:190px;} .me-text small{display:none;} .top p{display:none;} }
    @media (max-width:460px){ .me-text{display:none;} .me{padding:.3rem;} }
  `]
})
export class AdminLayoutComponent implements OnInit, OnDestroy {
  readonly navItems = ADMIN_NAV;
  showNotifs = signal(false);
  showProfileMenu = signal(false);
  newlyRead = signal<Set<string>>(new Set());
  notifications = signal<NotificationRecord[]>([]);
  unreadCount = computed(() => this.notifications().filter(n => !n.read).length);
  currentUrl = signal('');
  searchQuery = signal('');
  searchFocused = signal(false);
  searchResults = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return [];
    return this.navItems.filter(item =>
      item.label.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      item.keywords.some(keyword => keyword.includes(q))
    );
  });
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
    return this.navItems.find(item => item.path === seg)?.label || 'Student Directory';
  });
  private unsub?: () => void;
  private routerSub?: Subscription;
  constructor(public auth: AuthService, private data: DataService, private router: Router, public notice: NoticeService) {}
  async ngOnInit() {
    this.currentUrl.set(this.router.url);
    this.routerSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => {
        this.currentUrl.set(event.urlAfterRedirects);
        this.searchQuery.set('');
        this.searchFocused.set(false);
        this.showNotifs.set(false);
        this.showProfileMenu.set(false);
        this.notice.clear();
      });
    const q = query(collection(db, 'adminNotifications'), orderBy('createdAt', 'desc'));
    this.unsub = onSnapshot(q, (snap) => {
      this.notifications.set(snap.docs.map(d => ({ id: d.id, ...d.data() } as NotificationRecord)));
    }, () => { /* ignore */ });
  }
  ngOnDestroy() {
    if (this.unsub) this.unsub();
    if (this.routerSub) this.routerSub.unsubscribe();
  }
  @HostListener('document:click')
  onDocumentClick() { this.searchFocused.set(false); this.showProfileMenu.set(false); }
  go(path: string) {
    this.router.navigate(['/admin', path]);
    this.clearSearch();
  }
  goFirstResult() {
    const first = this.searchResults()[0];
    if (first) this.go(first.path);
  }
  clearSearch() {
    this.searchQuery.set('');
    this.searchFocused.set(false);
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
    const next = !this.showNotifs();
    this.showNotifs.set(next);
    if (next) {
      const unreadIds = new Set(this.notifications().filter(n => !n.read).map(n => n.id));
      this.newlyRead.set(unreadIds);
      const unread = this.notifications().filter(n => !n.read);
      if (unread.length) {
        this.notifications.update(list => list.map(n => ({ ...n, read: true })));
        Promise.all(unread.map(n => this.data.markAdminNotificationRead(n.id))).catch(() => { /* ignore */ });
      }
    } else {
      this.newlyRead.set(new Set());
    }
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
