import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../../core/firebase';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { NoticeService } from '../../../core/services/notice.service';
import { LoadingService } from '../../loading/loading.service';
import { Enrollment, SEMESTERS, Semester, Subject, isApprovedEnrollment } from '../../../core/models';

@Component({
  selector: 'app-student-subjects',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="subjects-page">
  <div class="bg-layer" aria-hidden="true">
    <div class="bg-gradient"></div>
    <span class="float-obj book o1"><svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg></span>
    <span class="float-obj pencil o2"><svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></span>
    <span class="float-obj cap o3"><svg viewBox="0 0 24 24"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/></svg></span>
    <span class="float-obj clip o4"><svg viewBox="0 0 24 24"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg></span>
    <span class="float-obj eraser o5"><svg viewBox="0 0 24 24"><path d="M20 20H7L3 16l10-10 7 7-3.5 3.5"/><path d="M6 11l7 7"/></svg></span>
    <span class="float-obj ruler o6"><svg viewBox="0 0 24 24"><path d="M2 12 12 2l10 10-10 10z"/><path d="M7 7l2 2M9.5 4.5l2 2M12 2v4M14.5 4.5l2 2"/></svg></span>
    <span class="float-obj note o7"><svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg></span>
    <span class="float-obj book o8"><svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg></span>
    <span class="float-obj pencil o9"><svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></span>
    <span class="float-obj cap o10"><svg viewBox="0 0 24 24"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/></svg></span>
  </div>

  <section class="intro card">
    <div>
      <p class="eyebrow">Enrollment</p>
      <h1>Subjects</h1>
      <p class="muted">{{course()}} • {{yearLevel()}} • {{semester()}}</p>
      <p class="semester-hint">Your selected semester sets the subjects shown in the sidebar and available for notes. Enroll in a subject to add it right away.</p>
    </div>
    <div class="intro-side">
      <div class="semester-picker" (click)="$event.stopPropagation()">
        <span class="semester-label" id="semesterLabel">Semester</span>
        <button type="button" class="semester-select"
          [class.open]="semMenuOpen()"
          [class.switching]="switching()"
          [disabled]="loading() || switching()"
          aria-haspopup="listbox"
          aria-labelledby="semesterLabel semesterValue"
          aria-controls="semesterMenu"
          [attr.aria-expanded]="semMenuOpen()"
          (click)="toggleSemMenu()">
          <span class="semester-value" id="semesterValue">{{semester()}}</span>
          <svg class="semester-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        <div class="semester-menu" id="semesterMenu" role="listbox" aria-labelledby="semesterLabel" [class.open]="semMenuOpen()">
          <div class="semester-menu-inner">
            <div class="semester-list">
              <button type="button" class="semester-option" *ngFor="let sem of semesters" role="option"
                [class.on]="semester() === sem"
                [attr.aria-selected]="semester() === sem"
                (click)="pickSemester(sem)">
                <span>{{sem}}</span>
                <svg *ngIf="semester() === sem" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <div class="empty loading-state" *ngIf="loading()">
    <span class="spinner" aria-hidden="true"></span>
    Loading subjects...
  </div>
  <div class="empty" *ngIf="!loading() && !subjects().length">
    No subjects are mapped to {{course()}} {{yearLevel()}} {{semester()}} yet. Ask an admin to add them in Subjects &amp; Curriculum.
  </div>

  <div class="carousel-shell" *ngIf="!loading() && subjects().length">
    <button type="button" class="carousel-arrow left" (click)="scrollCarousel(-1)" aria-label="Scroll subjects left">
      <svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg>
    </button>
    <div class="carousel-viewport" #carousel (touchstart)="onTouchStart($event)" (touchmove)="onTouchMove($event)" (touchend)="onTouchEnd($event)">
      <div class="carousel-track" #track [class.centered]="centered()" [style.transform]="'translateX(' + (-offset()) + 'px)'">
        <article class="subject" *ngFor="let s of subjects(); let i = index" [class.on]="isEnrolled(s.id)"
          [style.animation-delay.ms]="i * 45"
          (click)="openSubject(s)" role="button" tabindex="0" (keydown.enter)="openSubject(s)"
          [attr.aria-label]="'Open tasks for ' + s.code + ' — ' + s.name">
          <div class="subject-top">
            <span class="code">{{s.code}}</span>
            <span class="state" [class.enrolled]="isEnrolled(s.id)">
              {{isEnrolled(s.id) ? 'Enrolled' : 'Not enrolled'}}
            </span>
          </div>
          <h3>{{s.name}}</h3>
          <p class="muted" *ngIf="s.description">{{s.description}}</p>
          <div class="subject-foot">
            <span class="meta">{{s.yearLevel}}<ng-container *ngIf="s.semester"> • {{s.semester}}</ng-container></span>
            <button class="btn" type="button"
              [class.btn-primary]="!isEnrolled(s.id)"
              [class.btn-outline]="isEnrolled(s.id)"
              [disabled]="busy() === s.id"
              (click)="toggleEnroll(s, $event)">
              {{busy() === s.id ? 'Saving...' : isEnrolled(s.id) ? 'Unenroll' : 'Enroll'}}
            </button>
          </div>
        </article>
      </div>
    </div>
    <button type="button" class="carousel-arrow right" (click)="scrollCarousel(1)" aria-label="Scroll subjects right">
      <svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>
    </button>
  </div>

  <div class="enrollment-indicator" *ngIf="!loading() && subjects().length">
    <div class="enrollment-text">
      <strong>{{enrolledCount()}}</strong>
      <span>/ {{subjects().length}} Subjects Enrolled</span>
    </div>
    <div class="enrollment-progress">
      <div class="enrollment-progress-bar" [style.width.%]="subjects().length ? (enrolledCount() / subjects().length * 100) : 0"></div>
    </div>
  </div>

  <div class="modal-backdrop" *ngIf="error()" (click)="dismissError()">
    <div class="app-dialog" role="alertdialog" aria-modal="true" aria-labelledby="enrollErrorTitle" (click)="$event.stopPropagation()">
      <header class="dialog-head">
        <div class="dialog-heading">
          <h3 id="enrollErrorTitle">Something went wrong</h3>
        </div>
        <button class="dialog-close" type="button" (click)="dismissError()" aria-label="Close">
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </header>
      <div class="dialog-body">
        <p class="dialog-text">{{error()}}</p>
      </div>
      <footer class="dialog-foot">
        <button class="dialog-btn primary" type="button" (click)="dismissError()">Close</button>
      </footer>
    </div>
  </div>

  <div class="modal-backdrop" *ngIf="confirmTarget() as s" (click)="cancelUnenroll()">
    <div class="app-dialog" role="dialog" aria-modal="true" aria-labelledby="unenrollTitle" (click)="$event.stopPropagation()">
      <header class="dialog-head">
        <div class="dialog-heading">
          <h3 id="unenrollTitle">Unenroll from {{s.code}}?</h3>
          <p>{{s.name}}</p>
        </div>
        <button class="dialog-close" type="button" (click)="cancelUnenroll()" aria-label="Close" [disabled]="busy() === s.id">
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </header>
      <footer class="dialog-foot">
        <button class="dialog-btn" type="button" (click)="cancelUnenroll()" [disabled]="busy() === s.id">Cancel</button>
        <button class="dialog-btn danger" type="button" (click)="confirmUnenroll()" [disabled]="busy() === s.id">{{busy() === s.id ? 'Unenrolling…' : 'Unenroll'}}</button>
      </footer>
    </div>
  </div>
  </div>
  `,
  styles: [`
    .intro { display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap; padding:1.25rem; margin-bottom:1rem; }
    .eyebrow { margin:0 0 .25rem; font-size:.68rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:#8DB8FF; }
    .intro h1 { margin:0; font-size:1.45rem; letter-spacing:-.03em; color:#F7FAFF; }
    .intro .muted { margin:.3rem 0 0; font-size:.85rem; color:#B9CAEB; }
    .semester-hint { margin:.35rem 0 0; font-size:.74rem; color:#8EA4CE; }
    .intro-side { display:flex; align-items:center; gap:1rem; flex-wrap:wrap; }
    .semester-picker { position:relative; display:flex; flex-direction:column; gap:.22rem; z-index:1001; overflow:visible; }
    .intro { overflow:visible; }
    .intro-side { overflow:visible; }
    .semester-label { font-size:.58rem; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:#9DB2D9; }
    .semester-select { display:inline-flex; align-items:center; justify-content:space-between; gap:.55rem; min-width:158px; padding:.55rem .7rem .55rem .8rem; border:1px solid rgba(148,163,255,.26); border-radius:10px; background:rgba(11,20,48,.52); font:inherit; font-size:.82rem; font-weight:700; color:#EEF4FF; cursor:pointer; box-shadow:inset 0 1px 0 rgba(255,255,255,.04), 0 1px 2px rgba(2,8,30,.2); transition:border-color .18s ease, box-shadow .18s ease, background .18s ease; }
    .semester-select:hover:not(:disabled) { border-color:rgba(129,140,248,.48); background:rgba(30,41,82,.72); }
    .semester-select:focus-visible { outline:0; border-color:#818cf8; box-shadow:0 0 0 3px rgba(129,140,248,.25); }
    .semester-select:disabled { opacity:.6; cursor:default; }
    .semester-select.open { border-color:#818cf8; box-shadow:0 0 0 3px rgba(129,140,248,.22); }
    .semester-value { display:inline-block; transition:opacity .2s ease, transform .2s ease; }
    .semester-select.switching .semester-value { opacity:.45; transform:translateY(1px); }
    .semester-caret { width:16px; height:16px; flex:0 0 auto; fill:none; stroke:#A9BEE6; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; transition:transform .28s cubic-bezier(.4,0,.2,1), stroke .18s ease; }
    .semester-select.open .semester-caret { transform:rotate(180deg); stroke:#93C5FD; }
    .semester-menu { position:absolute; left:0; top:calc(100% + .4rem); z-index:1000; width:100%; min-width:176px; display:grid; grid-template-rows:0fr; opacity:0; visibility:hidden; transform:translateY(-6px) scale(.98); transform-origin:top left; border:1px solid rgba(129,140,248,.3); border-radius:12px; background:rgba(12,20,46,.97); box-shadow:0 18px 40px rgba(2,6,23,.5); overflow:hidden; transition:grid-template-rows .3s cubic-bezier(.4,0,.2,1), opacity .2s ease, transform .3s cubic-bezier(.4,0,.2,1), visibility .3s; }
    .semester-menu.open { grid-template-rows:1fr; opacity:1; visibility:visible; transform:none; }
    .semester-menu-inner { min-height:0; overflow:hidden; }
    .semester-list { display:flex; flex-direction:column; gap:.15rem; padding:.3rem; }
    .semester-option { display:flex; align-items:center; justify-content:space-between; gap:.5rem; width:100%; padding:.5rem .6rem; border:1px solid transparent; border-radius:8px; background:none; font:inherit; font-size:.8rem; font-weight:600; color:#C4D3F0; cursor:pointer; text-align:left; transition:background .15s ease, border-color .15s ease, color .15s ease; }
    .semester-option:hover { background:rgba(96,165,250,.14); }
    .semester-option:focus-visible { outline:2px solid #93C5FD; outline-offset:-1px; }
    .semester-option.on { border-color:#818cf8; background:linear-gradient(180deg,rgba(79,70,229,.36),rgba(67,56,202,.28)); color:#fff; font-weight:700; }
    .semester-option svg { width:14px; height:14px; flex:0 0 auto; fill:none; stroke:#93C5FD; stroke-width:2.4; stroke-linecap:round; stroke-linejoin:round; }
    .count { display:flex; flex-direction:column; align-items:flex-end; }
    .count strong { font-size:1.5rem; line-height:1; color:#F7FAFF; font-variant-numeric:tabular-nums; }
    .count span { font-size:.74rem; color:#9DB2D9; margin-top:.2rem; }

    /* === Rich immersive lavender-blue background === */
    .subjects-page { position:relative; min-height:100%; padding:0 0 2rem; overflow:hidden; }
    .bg-layer { position:absolute; inset:0; z-index:0; pointer-events:none; overflow:hidden; }
    .bg-gradient { position:absolute; inset:0; background:radial-gradient(ellipse 75% 60% at 55% 100%, rgba(37,99,235,.55) 0%, rgba(37,99,235,0) 62%), radial-gradient(ellipse 55% 68% at 104% 86%, rgba(76,49,178,.58) 0%, rgba(76,49,178,0) 68%), radial-gradient(ellipse 48% 58% at 0% 42%, rgba(29,78,216,.38) 0%, rgba(29,78,216,0) 70%), linear-gradient(155deg, #0A132F 0%, #111E49 30%, #162A66 55%, #12225A 78%, #0B1435 100%); }
    .float-obj { position:absolute; color:rgba(165,196,255,.20); filter:drop-shadow(0 10px 22px rgba(59,114,255,.18)); animation:float 9s ease-in-out infinite; }
    .float-obj svg { width:100%; height:100%; fill:none; stroke:currentColor; stroke-width:1.5; stroke-linecap:round; stroke-linejoin:round; }
    .float-obj.book { width:52px; height:52px; }
    .float-obj.pencil { width:40px; height:40px; }
    .float-obj.cap { width:60px; height:60px; }
    .float-obj.clip { width:36px; height:36px; }
    .float-obj.eraser { width:38px; height:38px; }
    .float-obj.ruler { width:46px; height:46px; }
    .float-obj.note { width:40px; height:40px; }
    .o1 { top:9%; left:7%; animation-delay:0s; }
    .o2 { top:20%; left:24%; animation-delay:1.4s; }
    .o3 { top:11%; right:9%; animation-delay:.7s; }
    .o4 { top:34%; left:13%; animation-delay:2.2s; }
    .o5 { top:42%; right:15%; animation-delay:1.7s; }
    .o6 { top:60%; left:9%; animation-delay:.5s; }
    .o7 { top:64%; right:7%; animation-delay:2.6s; }
    .o8 { top:76%; left:20%; animation-delay:1.9s; }
    .o9 { top:82%; right:22%; animation-delay:.9s; }
    .o10 { top:26%; right:32%; animation-delay:3s; }
    @keyframes float { 0%,100% { transform:translateY(0) rotate(0deg); } 50% { transform:translateY(-22px) rotate(8deg); } }

    /* === Content above background === */
    .subjects-page > *:not(.bg-layer):not(.modal-backdrop):not(.intro) { position:relative; z-index:1; }
    .subjects-page .intro { position:relative; background:linear-gradient(180deg, rgba(30,41,80,.78) 0%, rgba(16,25,57,.80) 100%); backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px); border:1px solid rgba(129,140,248,.26); color:#EAF1FF; box-shadow:0 12px 32px rgba(2,8,30,.28), inset 0 1px 0 rgba(255,255,255,.05); z-index:30; }
    .subjects-page .intro h1 { color:#F7FAFF; }
    .subjects-page .intro .muted { color:#B9CAEB; }
    .subjects-page .intro .semester-hint { color:#8EA4CE; }
    .subjects-page .intro .eyebrow { color:#8DB8FF; }
    .subjects-page .semester-select { background:rgba(11,20,48,.52); color:#EEF4FF; border-color:rgba(148,163,255,.26); box-shadow:inset 0 1px 0 rgba(255,255,255,.04), 0 1px 2px rgba(2,8,30,.2); }
    .subjects-page .semester-select:hover:not(:disabled) { background:rgba(30,41,82,.72); border-color:rgba(129,140,248,.48); }
    .subjects-page .semester-label { color:#9DB2D9; }
    .subjects-page .semester-menu { background:rgba(12,20,46,.97); border-color:rgba(129,140,248,.3); box-shadow:0 18px 40px rgba(2,6,23,.5); }
    .subjects-page .semester-option { color:#C4D3F0; }
    .subjects-page .semester-option:hover { background:rgba(96,165,250,.14); }
    .subjects-page .semester-option.on { background:linear-gradient(180deg,rgba(79,70,229,.36),rgba(67,56,202,.28)); color:#fff; border-color:#818cf8; }
    .subjects-page .empty { background:rgba(15,24,52,.72); border-color:rgba(129,140,248,.26); color:#C4D3F0; }
    .subjects-page .spinner { border-color:rgba(129,140,248,.25); border-top-color:#93C5FD; }

    /* === Centered transform carousel (no scrollbar) === */
    .carousel-shell { position:relative; display:flex; align-items:center; justify-content:center; gap:1rem; margin-top:1.25rem; padding:0 1rem; }
    .carousel-arrow { flex:0 0 auto; width:44px; height:44px; display:grid; place-items:center; border-radius:50%; border:1px solid rgba(148,163,255,.28); background:rgba(12,21,49,.58); color:#DCE8FF; cursor:pointer; backdrop-filter:blur(10px); transition:background .2s ease, transform .2s ease, color .2s ease, box-shadow .2s ease; z-index:2; }
    .carousel-arrow:hover { background:rgba(37,99,235,.38); color:#fff; transform:scale(1.08); box-shadow:0 6px 18px rgba(37,99,235,.34); }
    .carousel-arrow:active { transform:scale(.95); }
    .carousel-arrow svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }
    .carousel-viewport { flex:0 1 auto; max-width:100%; overflow:hidden; padding:.5rem 0 1.5rem; }
    .carousel-track { display:flex; gap:1.25rem; transition:transform 900ms cubic-bezier(0.22, 1, 0.36, 1); will-change:transform; }
    .carousel-track.centered { justify-content:center; }

    /* === Floating glass subject cards === */
    .subject { flex:0 0 290px; min-width:290px; max-width:290px; display:flex; flex-direction:column; padding:1.15rem 1.2rem; background:linear-gradient(180deg, rgba(31,42,84,.82) 0%, rgba(16,26,60,.88) 100%); border:1px solid rgba(129,140,248,.34); border-radius:16px; color:#EAF2FF; cursor:pointer; box-shadow:0 8px 24px rgba(2,8,30,.35); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); transition:transform .3s ease, box-shadow .3s ease, border-color .3s ease; animation:card-float 5s ease-in-out infinite; position:relative; overflow:hidden; }
    .subject::before { content:''; position:absolute; inset:0; background:linear-gradient(135deg, rgba(255,255,255,.10) 0%, transparent 48%); pointer-events:none; }
    .subject:hover { transform:translateY(-10px) scale(1.03); border-color:rgba(165,180,252,.62); box-shadow:0 14px 32px rgba(2,8,30,.45), 0 0 24px rgba(99,102,241,.22); }
    .subject:focus-visible { outline:2px solid #93C5FD; outline-offset:2px; }
    .subject.on { border-color:rgba(139,124,246,.58); background:linear-gradient(180deg, rgba(34,45,92,.86) 0%, rgba(18,28,68,.90) 100%); box-shadow:0 12px 30px rgba(2,8,30,.42), 0 0 22px rgba(99,102,241,.16); color:#EAF2FF; }
    .subject-top { display:flex; align-items:center; justify-content:space-between; gap:.6rem; margin-bottom:.5rem; position:relative; z-index:1; }
    .code { font-size:.68rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#C3D4FF; background:rgba(109,128,214,.22); padding:.2rem .5rem; border-radius:6px; border:1px solid rgba(160,180,255,.35); }
    .state { font-size:.64rem; font-weight:700; letter-spacing:.04em; text-transform:uppercase; padding:.2rem .5rem; border-radius:6px; background:rgba(148,163,184,.15); color:#B7C4DC; }
    .state.enrolled { background:rgba(52,211,153,.14); color:#6EE7B7; }
    .subject h3 { margin:0; font-size:1.08rem; letter-spacing:-.01em; color:#F5F8FF; }
    .subject p { margin:.4rem 0 0; font-size:.8rem; line-height:1.5; color:#B9C9EA; }
    .subject-foot { display:flex; align-items:center; justify-content:space-between; gap:.6rem; margin-top:auto; padding-top:1rem; position:relative; z-index:1; }
    .meta { font-size:.72rem; color:#9FB4DC; }
    .subject-foot .btn { padding:.45rem .85rem; font-size:.8rem; border-radius:10px; }
    .btn-primary { background:#7C3AED; border:none; color:#fff; box-shadow:0 4px 12px rgba(124,58,237,.4); }
    .btn-primary:hover:not(:disabled) { background:#6D28D9; }
    .btn-outline { background:rgba(15,23,51,.45); border:1px solid rgba(148,163,255,.28); color:#E2EAFF; transition:background .25s ease, border-color .25s ease, color .25s ease, box-shadow .25s ease; }
    .btn-outline:hover:not(:disabled) { background:rgba(59,74,120,.65); border-color:rgba(165,180,252,.5); color:#fff; box-shadow:0 4px 12px rgba(2,8,30,.28); }
    @keyframes card-float { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-8px); } }

    /* === Enrollment indicator (below carousel) === */
    .enrollment-indicator { display:flex; flex-direction:column; align-items:center; gap:.6rem; margin-top:1.5rem; padding:1rem 1.5rem; }
    .enrollment-text { display:flex; align-items:baseline; gap:.3rem; font-size:1rem; color:#DCE8FF; }
    .enrollment-text strong { font-size:1.5rem; font-weight:800; color:#F7FAFF; text-shadow:0 0 18px rgba(96,165,250,.4); font-variant-numeric:tabular-nums; }
    .enrollment-text span { font-size:.9rem; color:#C4D4F2; }
    .enrollment-progress { width:min(320px, 80%); height:6px; background:rgba(148,163,255,.20); border-radius:999px; overflow:hidden; }
    .enrollment-progress-bar { height:100%; background:linear-gradient(90deg,#6366F1,#38BDF8); border-radius:999px; transition:width .4s ease; }

    /* === Responsive === */
    @media (max-width:900px) {
      .carousel-shell { padding:0 .5rem; }
      .carousel-arrow { width:38px; height:38px; }
      .subject { flex:0 0 260px; min-width:260px; max-width:260px; }
    }
    @media (max-width:640px) {
      .carousel-arrow { display:none; }
      .subject { flex:0 0 82%; min-width:82%; max-width:82%; }
    }
    @media (prefers-reduced-motion:reduce) {
      .float-obj { animation:none; }
      .subject { animation:none; }
      .carousel-track { transition:none; }
    }

    /* === Modal overlay positioning (centered, above all page content) === */
    .modal-backdrop { position:fixed; inset:0; z-index:9999; display:flex; align-items:center; justify-content:center; padding:1.25rem; background:rgba(3,8,23,.68); backdrop-filter:blur(4px); -webkit-backdrop-filter:blur(4px); }

    /* === Existing dialog styles (unchanged) === */
    .app-dialog { width:min(420px,100%); max-height:90vh; overflow-y:auto; background:#fff; border:1px solid #dbe3ee; border-radius:12px; box-shadow:0 24px 56px -16px rgba(15,23,42,.32); animation:dialog-pop .16s ease-out; }
    .app-dialog.wide { width:min(480px,100%); }
    .dialog-head { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; padding:20px 24px 0; }
    .dialog-heading { min-width:0; }
    .dialog-heading h3 { margin:0; font-size:1rem; font-weight:650; letter-spacing:-.012em; line-height:1.4; color:#15283f; }
    .dialog-heading p { margin:4px 0 0; font-size:.8rem; line-height:1.45; color:#738398; }
    .dialog-close { flex:0 0 auto; width:28px; height:28px; margin:-2px -4px 0 0; display:grid; place-items:center; border:0; border-radius:6px; background:transparent; color:#8796aa; cursor:pointer; }
    .dialog-close:hover:not(:disabled) { background:#f1f5f9; color:#334155; }
    .dialog-close:disabled { opacity:.5; cursor:not-allowed; }
    .dialog-close svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; }
    .dialog-body { padding:16px 24px 4px; }
    .dialog-text { margin:0; font-size:.85rem; line-height:1.6; color:#4b5f77; }
    .dialog-foot { display:flex; justify-content:flex-end; gap:8px; padding:18px 24px 20px; }
    .dialog-btn { min-width:84px; height:36px; padding:0 14px; border:1px solid #d6dfeb; border-radius:8px; background:#fff; color:#3a4e66; font:inherit; font-size:.82rem; font-weight:600; cursor:pointer; transition:background .14s ease, border-color .14s ease; }
    .dialog-btn:hover:not(:disabled) { background:#f6f8fb; border-color:#c4d2e4; }
    .dialog-btn.primary { background:#2563eb; border-color:#2563eb; color:#fff; }
    .dialog-btn.primary:hover:not(:disabled) { background:#1d4ed8; border-color:#1d4ed8; }
    .dialog-btn.danger { background:#dc2626; border-color:#dc2626; color:#fff; }
    .dialog-btn.danger:hover:not(:disabled) { background:#b91c1c; border-color:#b91c1c; }
    .dialog-btn:disabled { opacity:.55; cursor:not-allowed; }
    .empty { padding:2rem 1.4rem; text-align:center; font-size:.86rem; color:#C4D3F0; border:1px dashed rgba(129,140,248,.26); border-radius:12px; background:rgba(15,24,52,.72); animation:card-in .28s ease both; }
    .loading-state { display:flex; align-items:center; justify-content:center; gap:.55rem; }
    .spinner { width:15px; height:15px; border:2px solid rgba(129,140,248,.25); border-top-color:#93C5FD; border-radius:50%; animation:spin .7s linear infinite; }
    @keyframes card-in { from { opacity:0; transform:translateY(8px) scale(.985); } to { opacity:1; transform:none; } }
    @keyframes spin { to { transform:rotate(360deg); } }
    .error { margin:0 0 .8rem; padding:.6rem .8rem; border:1px solid #f6d5d0; background:#fdf3f2; border-radius:9px; color:#b3261e; font-size:.82rem; }
    @keyframes dialog-pop { from { opacity:0; transform:translateY(4px); } to { opacity:1; transform:none; } }
    @media (max-width:560px){ .intro-side{align-items:flex-start; flex-direction:column;} }
  `]
})
export class StudentSubjectsComponent implements OnInit, OnDestroy {
  subjects = signal<Subject[]>([]);
  enrollments = signal<Enrollment[]>([]);
  enrollmentBySubject = computed(() => new Map(this.enrollments().map(e => [e.subjectId, e])));
  loading = signal(true);
  busy = signal('');
  confirmTarget = signal<Subject | null>(null);
  error = signal('');
  readonly semesters = SEMESTERS;
  semester = signal<Semester>('1st Semester');
  switching = signal(false);
  semMenuOpen = signal(false);
  course = computed(() => this.auth.studentProfile()?.course || '');
  yearLevel = computed(() => this.auth.studentProfile()?.yearLevel || '');
  enrolledCount = computed(() => this.subjects().filter(s => this.isEnrolled(s.id)).length);

  // Carousel state
  offset = signal(0);
  containerWidth = signal(0);
  centered = computed(() => {
    const total = this.subjects().length;
    const w = this.containerWidth();
    if (w === 0) return false;
    const cardWidth = 304; // 290 + 14 gap approx
    return total * cardWidth <= w;
  });

  private enrollmentUnsub?: () => void;
  @ViewChild('carousel') carouselRef?: ElementRef<HTMLDivElement>;
  @ViewChild('track') trackRef?: ElementRef<HTMLDivElement>;
  private touchStartX = 0;

  constructor(public auth: AuthService, private data: DataService, private notice: NoticeService, private router: Router, private loadingService: LoadingService) {}

  async ngOnInit() {
    this.semester.set(this.auth.studentProfile()?.semester || '1st Semester');
    const uid = this.auth.profile()?.uid;
    if (uid) this.listenEnrollments(uid);
    await this.load();
    this.loadingService.complete();
    // Measure after render
    setTimeout(() => this.measureContainer(), 0);
  }

  ngAfterViewInit() {
    this.measureContainer();
  }

  ngOnDestroy() {
    if (this.enrollmentUnsub) this.enrollmentUnsub();
  }

  @HostListener('window:resize')
  onResize() {
    this.measureContainer();
    this.clampOffset();
  }

  private measureContainer() {
    const el = this.carouselRef?.nativeElement;
    if (el) this.containerWidth.set(el.clientWidth);
  }

  private clampOffset() {
    const total = this.subjects().length;
    const w = this.containerWidth();
    const cardWidth = 304;
    const visible = Math.max(1, Math.floor((w + 20) / cardWidth));
    const maxOffset = Math.max(0, (total - visible) * cardWidth);
    this.offset.set(Math.max(0, Math.min(this.offset(), maxOffset)));
  }

  scrollCarousel(direction: number) {
    const total = this.subjects().length;
    const w = this.containerWidth() || (this.carouselRef?.nativeElement?.clientWidth ?? 0);
    const cardWidth = 304;
    const visible = Math.max(1, Math.floor((w + 20) / cardWidth));
    const maxOffset = Math.max(0, (total - visible) * cardWidth);
    const step = cardWidth;
    const next = this.offset() + direction * step;
    this.offset.set(Math.max(0, Math.min(next, maxOffset)));
  }

  onTouchStart(event: TouchEvent) {
    if (!event.touches.length) return;
    this.touchStartX = event.touches[0].clientX;
  }

  onTouchMove(event: TouchEvent) {
    // Let native feel; handled on end
  }

  onTouchEnd(event: TouchEvent) {
    // Determine swipe direction from changedTouches
    const t = (event as any).changedTouches;
    if (!t || !t.length) return;
    const dx = this.touchStartX - t[0].clientX;
    if (Math.abs(dx) > 40) {
      this.scrollCarousel(dx > 0 ? 1 : -1);
    }
  }

  /** Live enrollment updates so the cards and sidebar stay in sync. */
  private listenEnrollments(uid: string) {
    if (this.enrollmentUnsub) this.enrollmentUnsub();
    const q = query(collection(db, 'enrollments'), where('studentId', '==', uid));
    this.enrollmentUnsub = onSnapshot(q, (snap) => {
      this.enrollments.set(snap.docs.map(d => ({ id: d.id, ...d.data() } as Enrollment)));
    }, () => { /* keep the last loaded statuses */ });
  }

  toggleSemMenu() {
    if (this.loading() || this.switching()) return;
    this.semMenuOpen.update(v => !v);
  }

  pickSemester(sem: Semester) {
    this.semMenuOpen.set(false);
    if (sem !== this.semester()) this.selectSemester(sem);
  }

  async selectSemester(sem: Semester) {
    this.semMenuOpen.set(false);
    if (sem === this.semester() || this.switching() || this.loading()) return;
    const previous = this.semester();
    this.switching.set(true);
    this.error.set('');
    this.semester.set(sem);
    try {
      const uid = this.auth.profile()?.uid;
      if (uid) await this.auth.updateOwnProfile({ semester: sem } as any);
      await this.load();
      this.notice.success(`Showing ${sem} subjects.`);
    } catch (e: any) {
      this.semester.set(previous);
      await this.load();
      this.error.set(this.friendlyError(e, 'Could not switch semester.'));
    } finally {
      this.switching.set(false);
      this.offset.set(0);
      setTimeout(() => this.measureContainer(), 0);
    }
  }

  private async load() {
    const p = this.auth.studentProfile();
    const uid = this.auth.profile()?.uid;
    if (!p || !uid) { this.loading.set(false); return; }
    this.loading.set(true); this.error.set(''); this.offset.set(0);
    try {
      const [subjects, enrollments] = await Promise.all([
        this.data.getSubjectsFor(p.course, p.yearLevel, this.semester()),
        this.data.getEnrollments(uid),
      ]);
      this.subjects.set(subjects);
      this.enrollments.set(enrollments);
    } catch (e: any) {
      this.error.set(this.friendlyError(e, 'Could not load subjects. Please try again.'));
    } finally {
      this.loading.set(false);
      setTimeout(() => this.measureContainer(), 0);
    }
  }

  private friendlyError(e: any, fallback: string) {
    const msg = e?.message || '';
    if (e?.code === 'permission-denied' || /insufficient permissions/i.test(msg)) {
      return 'We could not complete that request because access was denied. Please try again or contact the administrator.';
    }
    return msg || fallback;
  }

  dismissError() { this.error.set(''); }

  isEnrolled(subjectId: string) {
    const e = this.enrollmentBySubject().get(subjectId);
    return !!e && isApprovedEnrollment(e);
  }

  openSubject(s: Subject) {
    if (!this.isEnrolled(s.id)) return;
    this.router.navigate(['/student/tasks'], { queryParams: { subject: s.id } });
  }

  async toggleEnroll(s: Subject, event: Event) {
    event.stopPropagation();
    const uid = this.auth.profile()?.uid;
    if (!uid || this.busy()) return;
    if (this.isEnrolled(s.id)) {
      this.confirmTarget.set(s);
      return;
    }
    this.busy.set(s.id);
    this.error.set('');
    try {
      const profile = this.auth.studentProfile();
      if (!profile) throw new Error('Student profile not loaded.');
      await this.data.enrollSubject(profile, s, this.semester());
      this.enrollments.update(list => [
        ...list.filter(e => e.subjectId !== s.id),
        {
          id: `${uid}_${s.id}`,
          studentId: uid,
          subjectId: s.id,
          course: s.course,
          yearLevel: s.yearLevel,
          semester: this.semester(),
          status: 'approved',
          approvedAt: Date.now(),
          createdAt: Date.now(),
        },
      ]);
      this.notice.success(`Enrolled in ${s.code}.`);
    } catch (e: any) {
      this.error.set(this.friendlyError(e, 'Could not save your enrollment.'));
    } finally {
      this.busy.set('');
    }
  }

  cancelUnenroll() {
    if (!this.busy()) this.confirmTarget.set(null);
  }

  async confirmUnenroll() {
    const s = this.confirmTarget();
    const uid = this.auth.profile()?.uid;
    if (!s || !uid || this.busy()) return;
    this.busy.set(s.id);
    this.error.set('');
    try {
      await this.data.unenrollSubject(uid, s.id);
      this.enrollments.update(list => list.filter(e => e.subjectId !== s.id));
      this.notice.success(`Unenrolled from ${s.code}.`);
      this.confirmTarget.set(null);
    } catch (e: any) {
      this.error.set(this.friendlyError(e, 'Could not save your enrollment.'));
    } finally {
      this.busy.set('');
    }
  }

  @HostListener('document:click')
  onDocumentClick() { this.semMenuOpen.set(false); }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.semMenuOpen()) this.semMenuOpen.set(false);
    else if (this.error()) this.dismissError();
    else if (this.confirmTarget()) this.cancelUnenroll();
  }
}
