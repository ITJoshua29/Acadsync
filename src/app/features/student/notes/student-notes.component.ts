import { Component, HostListener, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { Note, Subject, isApprovedEnrollment } from '../../../core/models';

@Component({
  selector: 'app-student-notes',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="bg-fx" aria-hidden="true">
    <span class="glow g1"></span><span class="glow g2"></span>
    <svg viewBox="0 0 24 24" style="left:4%;top:60%;width:70px;height:70px;animation-delay:-0s;animation-duration:6s"><path d="M22 9 12 4 2 9l10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/></svg>
    <svg viewBox="0 0 24 24" style="left:30%;top:70%;width:60px;height:60px;animation-delay:-1.5s;animation-duration:7.5s"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/></svg>
    <svg viewBox="0 0 24 24" style="left:46%;top:84%;width:54px;height:54px;animation-delay:-3s;animation-duration:9s"><path d="M17 3l4 4L8 20l-5 1 1-5z"/></svg>
    <svg viewBox="0 0 24 24" style="left:56%;top:62%;width:64px;height:64px;animation-delay:-0.8s;animation-duration:6.8s"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
    <svg viewBox="0 0 24 24" style="left:68%;top:86%;width:56px;height:56px;animation-delay:-2.2s;animation-duration:8.2s"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>
    <svg viewBox="0 0 24 24" style="left:92%;top:66%;width:52px;height:52px;animation-delay:-4s;animation-duration:10s"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21h4"/></svg>
    <svg viewBox="0 0 24 24" style="left:80%;top:74%;width:66px;height:66px;animation-delay:-1.2s;animation-duration:7.2s"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z"/></svg>
    <svg viewBox="0 0 24 24" style="left:22%;top:88%;width:60px;height:60px;animation-delay:-2.8s;animation-duration:8.8s"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>
    <svg viewBox="0 0 24 24" style="left:96%;top:88%;width:50px;height:50px;animation-delay:-3.5s;animation-duration:9.5s"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/></svg>
    <svg viewBox="0 0 24 24" style="left:40%;top:50%;width:46px;height:46px;animation-delay:-0.5s;animation-duration:6.5s"><path d="M22 9 12 4 2 9l10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/></svg>
    <svg viewBox="0 0 24 24" style="left:64%;top:48%;width:44px;height:44px;animation-delay:-2s;animation-duration:8s"><path d="M17 3l4 4L8 20l-5 1 1-5z"/></svg>
    <svg viewBox="0 0 24 24" style="left:2%;top:76%;width:50px;height:50px;animation-delay:-1.8s;animation-duration:7.8s"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
    <svg viewBox="0 0 24 24" style="left:90%;top:40%;width:48px;height:48px;animation-delay:-3.2s;animation-duration:9.2s"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>
    <svg viewBox="0 0 24 24" style="left:12%;top:46%;width:54px;height:54px;animation-delay:-0.3s;animation-duration:6.3s"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z"/></svg>
  </div>

  <section class="notes-hero">
    <div class="hero-copy">
      <p class="hero-eyebrow">Study library</p>
      <h1>My Notes</h1>
      <p class="hero-sub">{{totalNotes()}} {{totalNotes() === 1 ? 'note' : 'notes'}} across {{subjectCount()}} {{subjectCount() === 1 ? 'subject' : 'subjects'}}</p>
    </div>
    <div class="hero-stats">
      <div><strong>{{totalNotes()}}</strong><span>Notes</span></div>
      <div><strong>{{subjectCount()}}</strong><span>Subjects</span></div>
      <div><strong>{{filteredNotes.length}}</strong><span>Showing</span></div>
    </div>
    <button class="hero-add" type="button" (click)="toggleForm()" [attr.aria-expanded]="showForm()">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <ng-container *ngIf="!showForm()"><path d="M12 5v14"/><path d="M5 12h14"/></ng-container>
        <ng-container *ngIf="showForm()"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></ng-container>
      </svg>
      {{showForm() ? 'Close' : 'New note'}}
    </button>
  </section>

  <div class="composer-backdrop" *ngIf="showForm()" (click)="toggleForm()">
    <section class="composer-modal" role="dialog" aria-modal="true" aria-labelledby="newNoteTitle" (click)="$event.stopPropagation()">
      <header class="composer-head">
        <span class="composer-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M5 4.5h11l3 3V21H5z"/><path d="M9 9h6"/><path d="M9 13h6"/><path d="M9 17h4"/></svg>
        </span>
        <div>
          <p class="composer-eyebrow">New note</p>
          <h3 id="newNoteTitle">Capture a thought</h3>
          <p>Pick a subject, tag the module, then write.</p>
        </div>
      </header>
      <form class="form" (ngSubmit)="create()">
        <div class="composer-body">
          <div class="field-grid">
            <div class="field">
              <label>Subject</label>
              <select [(ngModel)]="form.subjectId" name="noteSubject">
                <option value="">{{subjects().length ? 'Select subject' : 'No enrolled subjects'}}</option>
                <option *ngFor="let s of subjects()" [value]="s.id">{{s.code}} — {{s.name}}</option>
              </select>
              <small class="enroll-hint" *ngIf="!subjects().length">
                Enroll subjects for this semester first on the <a routerLink="/student/subjects">Subjects page</a>.
              </small>
            </div>
            <div class="field">
              <label>Module tag</label>
              <input [(ngModel)]="form.moduleTag" name="noteModule" placeholder="Module 1" />
            </div>
          </div>
          <div class="field">
            <label>Title</label>
            <input class="title-input" [(ngModel)]="form.title" name="noteTitle" placeholder="Note title" />
          </div>
          <div class="field">
            <label id="noteColorLabel">Card color</label>
            <div class="color-picker" role="radiogroup" aria-labelledby="noteColorLabel">
              <button type="button" class="color-option" role="radio" *ngFor="let c of colors"
                [class.selected]="form.color === c.key"
                [attr.aria-checked]="form.color === c.key"
                (click)="form.color = c.key">
                <span class="color-dot" [style.background]="c.dot"></span>
                <span class="color-name">{{c.label}}</span>
              </button>
            </div>
          </div>
          <div class="field">
            <label>Content</label>
            <textarea [(ngModel)]="form.content" name="noteContent" rows="6" placeholder="Write your note..."></textarea>
          </div>
          <p class="error" *ngIf="error()">{{error()}}</p>
        </div>
        <footer class="composer-foot">
          <span class="foot-hint">Only you can see your notes.</span>
          <div class="foot-actions">
            <button class="btn btn-outline" type="button" (click)="toggleForm()">Cancel</button>
            <button class="btn btn-primary" type="submit" [disabled]="saving()">{{saving() ? 'Saving…' : 'Add note'}}</button>
          </div>
        </footer>
      </form>
    </section>
  </div>

  <div class="alert-backdrop" *ngIf="notice()" (click)="closeNotice()">
    <div class="alert-box" role="alertdialog" aria-modal="true" aria-labelledby="noteAlertTitle" (click)="$event.stopPropagation()">
      <span class="alert-icon" aria-hidden="true">!</span>
      <div class="alert-copy">
        <h3 id="noteAlertTitle">Complete the note details</h3>
        <p>{{notice()}}</p>
      </div>
      <button class="btn btn-primary alert-ok" type="button" (click)="closeNotice()">Got it</button>
    </div>
  </div>

  <div class="toolbar">
    <div class="search-box">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
      <input class="search" [(ngModel)]="search" placeholder="Search notes by title, content, or module..." />
    </div>
    <span class="count">{{filteredNotes.length}} note{{filteredNotes.length===1?'':'s'}}</span>
  </div>

  <div class="subject-picker" *ngIf="filterSubjects().length" (click)="$event.stopPropagation()">
    <button class="subject-picker-toggle" type="button"
      (click)="subjectMenuOpen.set(!subjectMenuOpen())"
      [attr.aria-expanded]="subjectMenuOpen()"
      aria-haspopup="listbox"
      aria-controls="noteSubjectMenu">
      <span class="picker-copy">
        <span class="picker-label">Filter by subject</span>
        <span class="picker-current">
          <ng-container *ngIf="activeFilter() as af; else allFilter">
            <span class="pill-code">{{af.code}}</span>
            <span class="pill-name">{{af.name}}</span>
          </ng-container>
          <ng-template #allFilter>
            <span class="pill-code">All</span>
            <span class="pill-name">All subjects</span>
          </ng-template>
        </span>
      </span>
      <span class="picker-meta">
        <span class="pill-count">{{activeFilter()?.count ?? notes().length}}</span>
      </span>
      <svg class="picker-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
    </button>

    <div class="subject-menu" id="noteSubjectMenu" role="listbox" aria-label="Filter subjects" [class.open]="subjectMenuOpen()">
      <div class="subject-menu-inner">
        <div class="subject-menu-list">
          <button class="subject-option" type="button" role="option"
            [class.on]="!subjectFilter"
            [attr.aria-selected]="!subjectFilter"
            (click)="selectSubjectFilter('')">
            <span class="pill-code">All</span>
            <span class="pill-name">All subjects</span>
            <span class="pill-count">{{notes().length}}</span>
          </button>
          <button class="subject-option" type="button" role="option"
            *ngFor="let s of filterSubjects()"
            [class.on]="subjectFilter === s.id"
            [attr.aria-selected]="subjectFilter === s.id"
            (click)="selectSubjectFilter(s.id)">
            <span class="pill-code">{{s.code}}</span>
            <span class="pill-name">{{s.name}}</span>
            <span class="pill-count">{{s.count}}</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <div class="notes-grid" *ngIf="filteredNotes.length">
    <a class="note-card" *ngFor="let n of filteredNotes" [ngClass]="'c-' + noteColor(n)" [routerLink]="['/student/notes', n.id]">
      <div class="note-top">
        <span class="note-subject">{{subjectCode(n.subjectId)}}</span>
        <span class="note-module">{{n.moduleTag}}</span>
      </div>
      <strong class="note-title">{{n.title}}</strong>
      <p class="note-snippet">{{snippet(n.content)}}</p>
      <div class="note-foot">
        <span class="note-date">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M3.5 10h17"/></svg>
          {{date(n.updatedAt || n.createdAt)}}
        </span>
        <span class="note-open" aria-hidden="true">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>
        </span>
      </div>
    </a>
  </div>

  <div class="empty-state" *ngIf="!filteredNotes.length">
    <span class="empty-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24"><path d="M5 4.5h11l3 3V21H5z"/><path d="M9 9h6"/><path d="M9 13h6"/><path d="M9 17h4"/></svg>
    </span>
    <ng-container *ngIf="notes().length">
      <h3>No matching notes</h3>
      <p>Try a different keyword or switch back to all subjects.</p>
    </ng-container>
    <ng-container *ngIf="!notes().length">
      <h3>Your library is empty</h3>
      <p>Capture lectures, readings, and reviewers in one place.</p>
      <button class="btn btn-primary" type="button" (click)="toggleForm()">Create your first note</button>
    </ng-container>
  </div>
  `,
  styles: [`
    :host { display:block; }

    /* ===== My Notes color theme: blue background + floating icons (decoration only) ===== */
    .bg-fx { position:fixed; top:0; right:0; bottom:0; left:var(--sidebar-width,280px); z-index:-1; overflow:hidden; pointer-events:none; background:linear-gradient(160deg,#2171B5 0%,#08519C 100%); }
    .bg-fx .glow { position:absolute; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.2),transparent 70%); }
    .bg-fx .g1 { width:520px; height:520px; left:-120px; top:240px; }
    .bg-fx .g2 { width:460px; height:460px; right:-100px; top:520px; }
    .bg-fx svg { position:absolute; fill:none; stroke:#fff; stroke-width:1.3; stroke-linecap:round; stroke-linejoin:round; opacity:.3; animation:float-icon 7s ease-in-out infinite; }
    @keyframes float-icon { 0%,100% { transform:translateY(0) rotate(-6deg); } 50% { transform:translateY(-28px) rotate(9deg); } }
    @media (prefers-reduced-motion:reduce){ .bg-fx svg { animation:none; } }

    .notes-hero { position:relative; overflow:hidden; display:flex; align-items:center; gap:1.25rem; flex-wrap:wrap; padding:1.3rem 1.45rem; margin-bottom:1rem; border-radius:18px; color:#fff; background:linear-gradient(100deg,#08306B 0%,#08519C 100%); border:1px solid rgba(255,255,255,.3); box-shadow:0 16px 32px rgba(8,48,107,.35); }
    .notes-hero::before { content:""; position:absolute; width:210px; height:210px; right:-78px; top:-100px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.24),transparent 68%); }
    .notes-hero::after { content:""; position:absolute; width:160px; height:160px; left:-70px; bottom:-88px; border-radius:50%; background:radial-gradient(circle,rgba(251,191,36,.26),transparent 70%); }
    .hero-copy { position:relative; min-width:0; }
    .hero-eyebrow { margin:0 0 .28rem; font-size:.63rem; font-weight:800; letter-spacing:.13em; text-transform:uppercase; color:rgba(255,255,255,.66); }
    .hero-copy h1 { margin:0; font-size:1.5rem; letter-spacing:-.03em; }
    .hero-sub { margin:.35rem 0 0; font-size:.8rem; color:rgba(255,255,255,.74); }
    .hero-stats { position:relative; display:flex; gap:1.5rem; margin-left:auto; }
    .hero-stats div { display:flex; flex-direction:column; }
    .hero-stats strong { font-size:1.42rem; line-height:1; letter-spacing:-.02em; font-variant-numeric:tabular-nums; }
    .hero-stats span { margin-top:.25rem; font-size:.6rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:rgba(255,255,255,.6); }
    .hero-add { position:relative; display:inline-flex; align-items:center; gap:.42rem; padding:.62rem .95rem; border:1px solid rgba(255,255,255,.32); border-radius:11px; background:rgba(255,255,255,.14); color:#fff; font:inherit; font-size:.84rem; font-weight:700; cursor:pointer; backdrop-filter:blur(4px); transition:background .15s ease, border-color .15s ease, transform .15s ease; }
    .hero-add:hover { background:rgba(255,255,255,.22); border-color:rgba(255,255,255,.5); transform:translateY(-1px); }
    .hero-add:focus-visible { outline:2px solid #bfdbfe; outline-offset:2px; }
    .hero-add svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:2.1; stroke-linecap:round; }

    .composer-backdrop { position:fixed; inset:0; z-index:200; display:flex; align-items:center; justify-content:center; padding:7.5rem 2.5rem 2rem; overflow-y:auto; background:rgba(9,20,40,.52); backdrop-filter:blur(3px); animation:fade-in .18s ease; }
    .composer-modal { width:min(660px,100%); max-height:calc(100dvh - 10rem); display:flex; flex-direction:column; overflow:hidden; border-radius:18px; background:#fff; box-shadow:0 30px 80px rgba(8,20,40,.42); animation:pop-in .24s cubic-bezier(.2,.9,.3,1); }
    .composer-head { position:relative; display:flex; gap:1.05rem; align-items:flex-start; padding:1.5rem 2rem 1.25rem; overflow:hidden; color:#fff; background:linear-gradient(135deg,#08306B 0%,#08519C 58%,#2171B5 100%); }
    .composer-head::after { content:""; position:absolute; width:180px; height:180px; right:-64px; top:-86px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.22),transparent 68%); }
    .composer-icon { position:relative; flex:0 0 auto; width:42px; height:42px; display:grid; place-items:center; border:1px solid rgba(255,255,255,.26); border-radius:12px; background:rgba(255,255,255,.16); }
    .composer-icon svg { width:21px; height:21px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
    .composer-eyebrow { position:relative; margin:0 0 .2rem; font-size:.6rem; font-weight:800; letter-spacing:.13em; text-transform:uppercase; color:rgba(255,255,255,.66); }
    .composer-head h3 { position:relative; margin:0; font-size:1.16rem; letter-spacing:-.02em; }
    .composer-head p { position:relative; margin:.28rem 0 0; font-size:.79rem; color:rgba(255,255,255,.75); }
    .form { display:flex; flex-direction:column; min-height:0; }
    .composer-body { display:flex; flex-direction:column; gap:1rem; padding:1.5rem 2rem 1.3rem; overflow-y:auto; }
    .field-grid { display:grid; grid-template-columns:1fr 1fr; gap:1rem; }
    .composer-foot { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:1.05rem 2rem; border-top:1px solid #eef3f9; background:#fbfdff; }
    .foot-hint { font-size:.72rem; color:#9aa8bb; }
    .enroll-hint { display:block; margin-top:.35rem; font-size:.72rem; line-height:1.45; color:#8a98ac; }
    .enroll-hint a { color:#2171B5; font-weight:600; text-decoration:none; }
    .enroll-hint a:hover { text-decoration:underline; }
    .foot-actions { display:flex; gap:.6rem; }
    .foot-actions .btn { min-width:110px; justify-content:center; }
    .alert-backdrop { position:fixed; inset:0; z-index:300; display:flex; align-items:center; justify-content:center; padding:1.5rem; background:rgba(9,20,40,.5); backdrop-filter:blur(3px); animation:fade-in .18s ease; }
    .alert-box { width:min(400px,100%); display:flex; flex-direction:column; align-items:center; gap:.75rem; padding:1.5rem 1.5rem 1.25rem; border-radius:16px; background:#fff; text-align:center; box-shadow:0 30px 80px rgba(8,20,40,.42); animation:pop-in .2s cubic-bezier(.2,.9,.3,1); }
    .alert-icon { width:44px; height:44px; display:grid; place-items:center; border-radius:50%; background:#fef2f2; color:#dc2626; font-size:1.45rem; font-weight:800; line-height:1; }
    .alert-copy h3 { margin:0 0 .3rem; font-size:1rem; letter-spacing:-.01em; color:#152b47; }
    .alert-copy p { margin:0; font-size:.84rem; line-height:1.55; color:#64748b; }
    .alert-ok { margin-top:.35rem; min-width:130px; justify-content:center; }
    @keyframes fade-in { from { opacity:0; } to { opacity:1; } }
    @keyframes pop-in { from { opacity:0; transform:translateY(16px) scale(.97); } to { opacity:1; transform:none; } }

    .toolbar { display:flex; align-items:center; gap:.75rem; flex-wrap:wrap; margin-bottom:.7rem; }
    .search-box { position:relative; flex:1; min-width:220px; max-width:460px; }
    .search-box svg { position:absolute; left:.8rem; top:50%; transform:translateY(-50%); width:16px; height:16px; fill:none; stroke:#94a3b8; stroke-width:1.8; stroke-linecap:round; }
    .search-box .search { width:100%; padding:.62rem .9rem .62rem 2.3rem; border:1px solid #d7e2f0; border-radius:10px; background:#fff; font:inherit; font-size:.86rem; }
    .search-box .search:focus { outline:0; border-color:#2171B5; box-shadow:0 0 0 3px rgba(33,113,181,.25); }
    .count { margin-left:auto; font-size:.74rem; font-weight:700; color:rgba(255,255,255,.9); white-space:nowrap; }

    .subject-picker { position:relative; width:100%; max-width:440px; margin-bottom:.85rem; }
    .subject-picker-toggle { width:100%; display:flex; align-items:center; gap:.65rem; padding:.5rem .7rem; border:1px solid #d9e5f4; border-radius:12px; background:linear-gradient(180deg,#ffffff,#f8fbff); cursor:pointer; text-align:left; box-shadow:0 1px 2px rgba(15,35,70,.04); transition:border-color .18s ease, box-shadow .18s ease, background .18s ease; }
    .subject-picker-toggle:hover { border-color:#bfd7f5; box-shadow:0 6px 16px rgba(15,35,70,.08); }
    .subject-picker-toggle:focus-visible { outline:2px solid #93c5fd; outline-offset:2px; }
    .subject-picker-toggle[aria-expanded="true"] { border-color:#2171B5; background:linear-gradient(180deg,#f6faff,#edf5ff); box-shadow:0 0 0 3px rgba(33,113,181,.25); }
    .picker-copy { flex:1; min-width:0; display:flex; flex-direction:column; gap:.16rem; }
    .picker-label { font-size:.58rem; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:#8a98ac; }
    .picker-current { display:flex; align-items:center; gap:.5rem; min-width:0; }
    .picker-meta { flex:0 0 auto; display:flex; align-items:center; gap:.3rem; }
    .picker-caret { flex:0 0 auto; width:16px; height:16px; fill:none; stroke:#7b8da5; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; transition:transform .28s cubic-bezier(.4,0,.2,1), stroke .18s ease; }
    .subject-picker-toggle[aria-expanded="true"] .picker-caret { transform:rotate(180deg); stroke:#08519C; }
    .subject-menu { position:absolute; left:0; right:0; top:calc(100% + .4rem); z-index:40; display:grid; grid-template-rows:0fr; opacity:0; visibility:hidden; transform:translateY(-6px); border-radius:14px; background:#fff; box-shadow:0 20px 44px rgba(15,35,70,.16); overflow:hidden; transition:grid-template-rows .32s cubic-bezier(.4,0,.2,1), opacity .22s ease, transform .32s cubic-bezier(.4,0,.2,1), visibility .32s; }
    .subject-menu.open { grid-template-rows:1fr; opacity:1; visibility:visible; transform:none; }
    .subject-menu-inner { min-height:0; overflow:hidden; }
    .subject-menu-list { display:flex; flex-direction:column; gap:.15rem; padding:.35rem; max-height:330px; overflow-y:auto; }
    .subject-option { display:flex; align-items:center; gap:.5rem; width:100%; padding:.5rem .55rem; border:1px solid transparent; border-radius:9px; background:none; cursor:pointer; text-align:left; transition:background .15s ease, border-color .15s ease; }
    .subject-option:hover { background:#f3f8ff; }
    .subject-option:focus-visible { outline:2px solid #93c5fd; outline-offset:-1px; }
    .subject-option.on { border-color:#2171B5; background:linear-gradient(180deg,#f2f7ff,#e8f1ff); }
    .subject-option.on .pill-code { background:#2171B5; color:#fff; }
    .subject-option.on .pill-name { color:#10233d; }
    .pill-code { flex:0 0 auto; padding:.18rem .42rem; border-radius:5px; background:#E6ECFA; color:#1E3A8A; font-size:.63rem; font-weight:800; letter-spacing:.05em; text-transform:uppercase; white-space:nowrap; }
    .pill-name { flex:1; min-width:0; font-size:.79rem; font-weight:600; color:#334c6b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .pill-count { flex:0 0 auto; min-width:19px; height:19px; padding:0 .3rem; border-radius:6px; display:grid; place-items:center; font-size:.65rem; font-weight:800; background:#eef3fb; color:#5b708c; font-variant-numeric:tabular-nums; }

    .notes-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(262px,1fr)); gap:1rem; }
    .note-card { position:relative; display:flex; flex-direction:column; gap:.5rem; min-height:190px; padding:1.15rem 1.2rem 1.05rem; border-radius:18px; color:#1b1b1f; text-decoration:none; background:#9CCBF5; box-shadow:0 6px 16px rgba(8,48,107,.18); transition:transform .15s ease, box-shadow .15s ease; }
    .note-card.c-blue { background:#9CCBF5; }
    .note-card.c-orange { background:#FFC96B; }
    .note-card.c-coral { background:#FF9B7B; }
    .note-card.c-purple { background:#B79CF5; }
    .note-card.c-lime, .note-card.c-green { background:#E3EC8A; }
    .note-card:hover { transform:translateY(-3px); box-shadow:0 14px 26px rgba(8,48,107,.28); }
    .note-card:focus-visible { outline:3px solid #fff; outline-offset:2px; }
    .note-top { display:flex; align-items:center; gap:.4rem; flex-wrap:wrap; }
    .note-subject { font-size:.63rem; font-weight:800; letter-spacing:.05em; text-transform:uppercase; color:#1b1b1f; background:rgba(255,255,255,.6); padding:.16rem .45rem; border-radius:6px; }
    .note-module { font-size:.65rem; font-weight:700; color:#1b1b1f; background:rgba(0,0,0,.09); padding:.16rem .45rem; border-radius:6px; }
    .note-title { margin-top:.15rem; font-size:1.05rem; line-height:1.35; font-weight:800; text-transform:uppercase; color:#1b1b1f; }
    .note-snippet { margin:0; font-size:.82rem; line-height:1.55; color:#2a2a30; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
    .note-foot { display:flex; align-items:center; justify-content:space-between; gap:.5rem; margin-top:auto; padding-top:.7rem; font-size:.74rem; font-weight:600; color:#2a2a30; }
    .note-date { display:inline-flex; align-items:center; gap:.3rem; }
    .note-date svg { width:13px; height:13px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
    .note-open { display:grid; place-items:center; width:34px; height:34px; border-radius:50%; background:#16161a; color:#fff; transition:transform .15s ease; }
    .note-open svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    .note-card:hover .note-open { transform:translateX(3px); }

    .field .title-input { text-transform:uppercase; font-weight:800; }
    .field .title-input::placeholder { text-transform:none; font-weight:400; }

    .color-picker { display:grid; grid-template-columns:1fr 1fr; gap:.35rem .6rem; margin-top:.2rem; padding:.4rem; border:1px solid #e2e8f0; border-radius:12px; background:#fbfdff; }
    .color-option { display:flex; align-items:center; gap:.6rem; padding:.55rem .7rem; border:1px solid transparent; border-radius:10px; background:none; font:inherit; font-size:.8rem; font-weight:600; color:#334c6b; text-align:left; cursor:pointer; }
    .color-option:hover { background:#f1f5f9; }
    .color-option:focus-visible { outline:2px solid #2171B5; outline-offset:2px; }
    .color-option.selected { border-color:#bcd3f5; background:#eef5ff; color:#0F1F3D; font-weight:800; }
    .color-dot { width:14px; height:14px; flex:0 0 auto; border-radius:50%; box-shadow:inset 0 0 0 1px rgba(0,0,0,.15); }
    .color-option.selected .color-dot { box-shadow:0 0 0 2px #fff, 0 0 0 4px #2171B5; }
    .color-name { font-size:.8rem; }

    .empty-state { display:flex; flex-direction:column; align-items:center; padding:2.4rem 1.5rem; text-align:center; background:#fff; border:1px dashed #d3e0f2; border-radius:16px; }
    .empty-icon { width:46px; height:46px; margin-bottom:.75rem; border-radius:12px; display:grid; place-items:center; background:#eef4fe; color:#3563a8; }
    .empty-icon svg { width:23px; height:23px; fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; }
    .empty-state h3 { margin:0 0 .3rem; font-size:.98rem; color:#152b47; }
    .empty-state p { margin:0 0 .9rem; font-size:.83rem; line-height:1.6; color:#8494aa; }

    @media (max-width:760px){ .hero-stats{flex-basis:100%;margin-left:0;padding-top:.85rem;border-top:1px solid rgba(255,255,255,.18);} .hero-add{flex-basis:100%;justify-content:center;} }
    @media (max-width:900px){ .composer-backdrop{padding:9rem 1.5rem 1.5rem;} .composer-modal{max-height:calc(100dvh - 10.5rem);} }
    @media (max-width:620px){ .field-grid{grid-template-columns:1fr;} .count{margin-left:0;} .notes-grid{grid-template-columns:1fr;} .composer-backdrop{padding:8.5rem 1rem 1rem;} .composer-modal{max-height:calc(100dvh - 9.6rem); border-radius:14px;} .composer-head{padding:1.2rem 1.35rem 1.05rem;} .composer-body{padding:1.25rem 1.35rem 1.1rem;} .composer-foot{flex-direction:column-reverse; align-items:stretch; padding:1rem 1.35rem;} .foot-actions{display:grid; grid-template-columns:1fr 1fr;} .foot-hint{display:none;} }
  `]
})
export class StudentNotesComponent implements OnInit, OnDestroy {
  notes = signal<Note[]>([]);
  subjects = signal<Subject[]>([]);
  loading = signal(true);
  showForm = signal(false);
  subjectMenuOpen = signal(false);
  colors = [
    { key: 'orange', label: 'Sunny', dot: '#FFC96B' },
    { key: 'coral', label: 'Coral', dot: '#FF9B7B' },
    { key: 'purple', label: 'Violet', dot: '#B79CF5' },
    { key: 'lime', label: 'Lime', dot: '#E3EC8A' },
    { key: 'blue', label: 'Sky', dot: '#9CCBF5' },
  ];
  saving = signal(false);
  error = signal('');
  notice = signal('');

  search = '';
  subjectFilter = '';
  form = { subjectId: '', moduleTag: '', title: '', content: '', color: 'blue' };

  totalNotes = computed(() => this.notes().length);
  subjectCount = computed(() => new Set(this.notes().map(n => n.subjectId)).size);
  /** Subjects that actually have notes, with how many, for the filter chips. */
  filterSubjects = computed(() => {
    const counts = new Map<string, number>();
    for (const n of this.notes()) counts.set(n.subjectId, (counts.get(n.subjectId) || 0) + 1);
    return [...this.subjects()]
      .filter(s => counts.has(s.id))
      .sort((a, b) => a.code.localeCompare(b.code))
      .map(s => ({ id: s.id, code: s.code, name: s.name, count: counts.get(s.id) || 0 }));
  });
  activeFilter() {
    return this.filterSubjects().find(s => s.id === this.subjectFilter) || null;
  }
  selectSubjectFilter(subjectId: string) {
    this.subjectFilter = subjectId;
    this.subjectMenuOpen.set(false);
  }

  get filteredNotes(): Note[] {
    const q = this.search.toLowerCase().trim();
    return this.notes()
      .filter(n => !this.subjectFilter || n.subjectId === this.subjectFilter)
      .filter(n => !q || [n.title, n.content, n.moduleTag].some(v => (v || '').toLowerCase().includes(q)))
      .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
  }

  constructor(public auth: AuthService, private data: DataService) {}

  async ngOnInit() { await this.load(); }

  async load() {
    this.loading.set(true);
    try {
      const uid = this.auth.profile()?.uid;
      const profile = this.auth.studentProfile();
      const [notes, matched, enrollments] = await Promise.all([
        uid ? this.data.getNotes(uid) : Promise.resolve<Note[]>([]),
        profile
          ? this.data.getSubjectsFor(profile.course, profile.yearLevel, profile.semester || '1st Semester').catch(() => [] as Subject[])
          : Promise.resolve<Subject[]>([]),
        uid ? this.data.getEnrollments(uid).catch(() => []) : Promise.resolve([]),
      ]);
      // Notes are scoped to the subjects the student enrolled in this semester.
      const enrolledIds = new Set(enrollments.filter(isApprovedEnrollment).map(e => e.subjectId));
      const subjects = matched
        .filter(s => enrolledIds.has(s.id))
        .sort((a, b) => a.code.localeCompare(b.code));
      const allowedIds = new Set(subjects.map(s => s.id));
      this.notes.set(notes.filter(n => allowedIds.has(n.subjectId)));
      this.subjects.set(subjects);
      if (!subjects.some(s => s.id === this.form.subjectId)) {
        this.form.subjectId = subjects[0]?.id || '';
      }
    } catch {
      this.notes.set([]);
      this.subjects.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  toggleForm() {
    this.subjectMenuOpen.set(false);
    if (this.showForm()) {
      this.closeForm();
      return;
    }
    this.showForm.set(true);
    this.error.set('');
    this.notice.set('');
    this.setScrollLock(true);
  }

  @HostListener('document:click')
  onDocumentClick() { this.subjectMenuOpen.set(false); }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.notice()) this.closeNotice();
    else if (this.showForm()) this.closeForm();
    else this.subjectMenuOpen.set(false);
  }

  closeNotice() { this.notice.set(''); }

  ngOnDestroy() {
    if (this.showForm()) this.setScrollLock(false);
  }

  private closeForm() {
    this.showForm.set(false);
    this.notice.set('');
    this.resetForm();
    this.setScrollLock(false);
  }

  private setScrollLock(lock: boolean) {
    try {
      document.body.style.overflow = lock ? 'hidden' : '';
    } catch {
      // No DOM access (e.g. prerender); the modal still works without the lock.
    }
  }

  private resetForm() {
    this.form = { subjectId: this.subjects()[0]?.id || '', moduleTag: '', title: '', content: '', color: 'blue' };
  }

  async create() {
    this.error.set('');
    const uid = this.auth.profile()?.uid;
    if (!uid || !this.form.subjectId || !this.form.title.trim() || !this.form.moduleTag.trim()) {
      this.notice.set('Subject, module tag, and title are required.');
      return;
    }
    if (!this.subjects().some(s => s.id === this.form.subjectId)) {
      this.notice.set('Choose a subject you are enrolled in this semester.');
      return;
    }
    this.saving.set(true);
    try {
      const payload: any = {
        subjectId: this.form.subjectId,
        studentId: uid,
        moduleTag: this.form.moduleTag.trim(),
        title: this.form.title.trim(),
        content: this.form.content.trim(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        color: this.form.color,
      };
      await this.data.createNote(payload);
      this.closeForm();
      await this.load();
    } catch (e: any) {
      this.error.set(e?.message || 'Failed to save the note.');
    } finally {
      this.saving.set(false);
    }
  }

  noteColor(n: Note): string {
    const c = (n as any).color as string | undefined;
    return c && this.colors.some(x => x.key === c) || c === 'green' ? (c as string) : 'blue';
  }

  subjectCode(id: string) { return this.subjects().find(s => s.id === id)?.code || 'Note'; }

  snippet(content: string) {
    const text = (content || '').replace(/\s+/g, ' ').trim();
    if (!text) return 'No content yet.';
    return text.length > 140 ? text.slice(0, 140).trimEnd() + '…' : text;
  }

  date(ts: number) {
    return new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
}