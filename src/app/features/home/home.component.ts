import { Component, HostListener, OnInit, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { DataService } from '../../core/services/data.service';
import { COURSES, SECTIONS, YEAR_LEVELS } from '../../core/models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="page">
    <header class="topbar container">
      <div class="brand"><img class="logo" src="acadsync-logo.webp" alt="AcadSync logo" /><div><strong>AcadSync</strong><small>Collaborative Academic Workspace</small></div></div>
      <nav class="nav">
        <a href="#features">Features</a>
        <a href="#roles">Roles</a>
        <button class="btn btn-outline" (click)="openLogin()">Sign In</button>
        <button class="btn btn-primary" (click)="showRegister.set(true)">Register</button>
      </nav>
    </header>

    <section class="hero container">
      <div class="hero-copy">
        <p class="eyebrow">Architected for focused learning</p>
        <h1>Your academic life, <span>synchronized</span>.</h1>
        <p class="lead">AcadSync brings students, subjects, tasks, notes, and study buddies into one calm workspace. Admins govern access and curriculum while students stay organized and connected.</p>
        <div class="hero-actions">
          <button class="btn btn-primary" (click)="showRegister.set(true)">Create Student Account</button>
          <button class="btn btn-outline" (click)="openLogin()">Explore Workspace</button>
        </div>
        <p class="error" *ngIf="error()">{{error()}}</p>
      </div>
      <div class="hero-preview card">
        <div class="preview-top"><div><strong>Live Workspace Preview</strong><p class="muted">Synchronized across tasks, notes, and progress</p></div><span class="sync-pill">● Synced</span></div>
        <div class="preview-grid">
          <div class="preview-panel">
            <div class="panel-head"><span>Today's Tasks</span><span class="muted">3 due soon</span></div>
            <div class="task-row" *ngFor="let t of previewTasks"><span class="dot" [class.done]="t.done"></span><div><strong>{{t.title}}</strong><small>{{t.meta}}</small></div></div>
          </div>
          <div class="preview-panel">
            <div class="panel-head"><span>Progress Analytics</span><span class="muted">Real-time</span></div>
            <div class="chart-wrap">
              <svg viewBox="0 0 120 120" class="donut"><circle cx="60" cy="60" r="46" class="donut-bg"/><circle cx="60" cy="60" r="46" class="donut-fg"/><text x="60" y="64" text-anchor="middle" class="donut-text">72%</text></svg>
              <div class="bars"><div class="bar" *ngFor="let b of previewBars"><div class="bar-top"><span>{{b.name}}</span><span>{{b.value}}%</span></div><div class="track"><div class="fill" [style.width.%]="b.value"></div></div></div></div>
            </div>
          </div>
          <div class="preview-panel wide">
            <div class="panel-head"><span>Study Buddy Board</span><span class="muted">Open requests</span></div>
            <div class="note-cards"><div class="note-card" *ngFor="let n of previewNotes"><strong>{{n.title}}</strong><p>{{n.desc}}</p><span>{{n.tag}}</span></div></div>
          </div>
        </div>
      </div>
    </section>

    <section id="features" class="container section">
      <p class="eyebrow">Platform overview</p>
      <h2 class="section-title">Everything in a Bento-grid workspace</h2>
      <p class="section-sub">Designed for clarity: governance for admins, focus for students, and shared knowledge for the whole class.</p>
      <div class="bento">
        <article class="card bento-item large"><div class="bento-icon">📋</div><h3>Student Directory & Governance</h3><p>Approve accounts, group students by course/year/section, and suspend with documented reasons visible at login.</p></article>
        <article class="card bento-item"><div class="bento-icon">📚</div><h3>Curriculum Mapping</h3><p>Create subjects mapped to specific courses and year levels.</p></article>
        <article class="card bento-item"><div class="bento-icon">⏰</div><h3>Deadlines & Alerts</h3><p>48-hour deadline alerts in a focused bell menu, with a saved history of past reminders.</p></article>
        <article class="card bento-item"><div class="bento-icon">📈</div><h3>SVG Progress Analytics</h3><p>Overall donut chart and per-subject progress bars update in real time.</p></article>
        <article class="card bento-item large"><div class="bento-icon">🤝</div><h3>Study Buddy Board</h3><p>Post a request per subject, set your preferred mode and time, and let classmates who want to study the same thing find you.</p></article>
      </div>
    </section>

    <section id="roles" class="container section">
      <p class="eyebrow">Built for both sides</p>
      <h2 class="section-title">Role-based portals</h2>
      <div class="grid-2 role-grid">
        <article class="card role-card">
          <div class="role-head"><span class="role-badge admin">Admin</span><h3>Govern and curate</h3></div>
          <ul>
            <li>Filter student directory by course, year, section, status</li>
            <li>Approve, suspend, and lift suspensions with reasons</li>
            <li>Create curriculum subjects by course and year level</li>
            <li>Manage admin profile and photo</li>
          </ul>
          <p class="role-note">🔒 Private portal — admin sign-in is available here only.</p>
          <button class="btn btn-outline" (click)="openLogin('admin')">Admin Sign In</button>
        </article>
        <article class="card role-card">
          <div class="role-head"><span class="role-badge student">Student</span><h3>Organize and collaborate</h3></div>
          <ul>
            <li>See subjects matched to your course and year level</li>
            <li>Track tasks, deadlines, module-tagged notes</li>
            <li>Inspect real-time progress analytics</li>
            <li>Post study requests and find study buddies</li>
          </ul>
          <button class="btn btn-primary" (click)="openRegister()">Register as Student</button>
        </article>
      </div>
    </section>

    <footer class="footer container"><div class="brand"><img class="logo" src="acadsync-logo.webp" alt="AcadSync logo" /><div><strong>AcadSync</strong><small>Angular + Firebase academic workspace</small></div></div><p class="muted">Built for organized learning and collaborative growth.</p></footer>
  </div>

  <div class="auth-page" [class.register-mode]="showRegister()" *ngIf="showLogin() || showRegister() || showForgot() || showCompleteProfile()">
    <div class="auth-left">
      <div class="auth-hero">
        <img class="auth-hero-logo" src="acadsync-logo.webp" alt="AcadSync logo" />
        <span class="auth-hero-title">AcadSync</span>
        <p class="auth-quote">“Success is the sum of small efforts, repeated day in and day out.”</p>
      </div>
      <div class="auth-left-bottom">
        <h2>Learn together,<br>grow together.</h2>
      </div>
    </div>
    <div class="auth-right">
      <div class="auth-form-wrap">
        <ng-container *ngIf="showLogin()">
          <div class="auth-badge" *ngIf="loginRole() === 'admin'">🛡️ Admin portal</div>
          <h1>{{ loginRole() === 'admin' ? 'Admin sign in' : 'Login your account' }}</h1>
          <p class="auth-sub" *ngIf="loginRole() === 'student'">Don't have an account? <button class="link-btn" (click)="openRegister()">Sign up</button></p>
          <p class="auth-sub" *ngIf="loginRole() === 'admin'">Restricted access. Sign in with your administrator account.</p>
          <button type="button" class="google-btn" *ngIf="loginRole() === 'student'" (click)="loginGoogle()" [disabled]="busy()">
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
            Continue with Google
          </button>
          <div class="auth-divider" *ngIf="loginRole() === 'student'"><span>or continue with your Student ID</span></div>
          <form class="auth-form" (ngSubmit)="login()">
            <div class="auth-field">
              <label>{{ loginRole() === 'admin' ? 'Email' : 'Student ID' }}</label>
              <input [(ngModel)]="loginForm.email" name="email" [type]="loginRole() === 'admin' ? 'email' : 'text'" [attr.inputmode]="loginRole() === 'admin' ? null : 'numeric'" [placeholder]="loginRole() === 'admin' ? 'you@example.com' : 'e.g. 20261234'" required />
              <small class="muted" *ngIf="loginRole() === 'student'">Use your 8-digit Student ID. Older accounts can still enter their Gmail.</small>
            </div>
            <div class="auth-field"><label>Password</label>
              <div class="pw-field">
                <input [(ngModel)]="loginForm.password" name="password" [type]="showLoginPw() ? 'text' : 'password'" required placeholder="Enter your password" />
                <button class="pw-toggle" type="button" (click)="showLoginPw.set(!showLoginPw())" [attr.aria-label]="showLoginPw() ? 'Hide password' : 'Show password'" [attr.aria-pressed]="!showLoginPw()" [disabled]="busy()">
                  <svg *ngIf="!showLoginPw()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg *ngIf="showLoginPw()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                </button>
              </div>
            </div>
            <div class="auth-forgot"><button type="button" class="link-btn" (click)="openForgot()">Forgot password?</button></div>
            <p class="error" *ngIf="error()">{{error()}}</p>
            <p class="success" *ngIf="success()">{{success()}}</p>
            <button *ngIf="showRedirectFallback()" type="button" class="redirect-btn" (click)="loginGoogleRedirect()" [disabled]="busy()">Use redirect sign-in instead →</button>
            <button class="auth-submit" type="submit" [disabled]="busy()">{{busy() ? 'Signing in...' : 'Sign in as ' + (loginRole() === 'admin' ? 'Admin' : 'Student')}}</button>
          </form>
          <button type="button" class="auth-alt" *ngIf="loginRole() === 'student'" (click)="openRegister()">Create account</button>
        </ng-container>

        <ng-container *ngIf="showRegister()">
          <h1>Create an account</h1>
          <p class="auth-sub">Already have an account? <button class="link-btn" (click)="openLogin()">Log in</button>. You'll get an 8-digit Student ID after registering.</p>
          <form class="auth-form" (ngSubmit)="register()">
            <div class="auth-row">
              <div class="auth-field"><label>Full Name</label><input [(ngModel)]="reg.displayName" name="displayName" required placeholder="Enter your full name" /></div>
              <div class="auth-field"><label>Gmail</label><input [(ngModel)]="reg.email" name="regEmail" type="email" required placeholder="you@gmail.com" /><small class="muted">For contact only. You will sign in with a generated Student ID.</small></div>
            </div>
            <div class="auth-field"><label>Password</label>
              <div class="pw-field">
                <input [(ngModel)]="reg.password" name="regPassword" [type]="showRegPw() ? 'text' : 'password'" minlength="6" required placeholder="Create a password" />
                <button class="pw-toggle" type="button" (click)="showRegPw.set(!showRegPw())" [attr.aria-label]="showRegPw() ? 'Hide password' : 'Show password'" [attr.aria-pressed]="!showRegPw()" [disabled]="busy()">
                  <svg *ngIf="!showRegPw()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg *ngIf="showRegPw()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                </button>
              </div>
            </div>
            <div class="auth-row">
              <div class="auth-field"><label>Course</label><select [(ngModel)]="reg.course" name="course"><option *ngFor="let c of courses" [value]="c">{{c}}</option></select></div>
              <div class="auth-field"><label>Year Level</label><select [(ngModel)]="reg.yearLevel" name="yearLevel"><option *ngFor="let y of years" [value]="y">{{y}}</option></select></div>
            </div>
            <div class="auth-field"><label>Section</label><select [(ngModel)]="reg.section" name="section"><option *ngFor="let s of sections" [value]="s">{{s}}</option></select></div>
            <p class="error" *ngIf="error()">{{error()}}</p>
            <p class="success" *ngIf="success()">{{success()}}</p>
            <button class="auth-submit" type="submit" [disabled]="busy()">{{busy() ? 'Creating...' : 'Create account'}}</button>
          </form>
        </ng-container>

        <ng-container *ngIf="showForgot()">
          <h1>Reset password</h1>
          <p class="auth-sub">Enter your account email and we'll send a reset link. Students who sign in with a Student ID should ask their administrator to reset the password.</p>
          <form class="auth-form" (ngSubmit)="sendReset()">
            <div class="auth-field"><label>Email</label><input [(ngModel)]="forgotEmail" name="forgotEmail" type="email" required placeholder="you@example.com" /></div>
            <p class="error" *ngIf="error()">{{error()}}</p>
            <p class="success" *ngIf="success()">{{success()}}</p>
            <button class="auth-submit" type="submit" [disabled]="busy()">{{busy() ? 'Sending...' : 'Send reset email'}}</button>
          </form>
          <div class="auth-back"><button class="link-btn" (click)="openLogin()">← Back to sign in</button></div>
        </ng-container>

        <ng-container *ngIf="showCompleteProfile()">
          <h1>Complete your profile</h1>
          <p class="auth-sub">Your Google account was verified. Add your student details to continue.</p>
          <form class="auth-form" (ngSubmit)="completeGoogle()">
            <div class="auth-field"><label>Full Name</label><input [(ngModel)]="googleReg.displayName" name="gName" required /></div>
            <div class="auth-row">
              <div class="auth-field"><label>Course</label><select [(ngModel)]="googleReg.course" name="gCourse"><option *ngFor="let c of courses" [value]="c">{{c}}</option></select></div>
              <div class="auth-field"><label>Year Level</label><select [(ngModel)]="googleReg.yearLevel" name="gYear"><option *ngFor="let y of years" [value]="y">{{y}}</option></select></div>
            </div>
            <div class="auth-field"><label>Section</label><select [(ngModel)]="googleReg.section" name="gSection"><option *ngFor="let s of sections" [value]="s">{{s}}</option></select></div>
            <p class="error" *ngIf="error()">{{error()}}</p>
            <button class="auth-submit" type="submit" [disabled]="busy()">{{busy() ? 'Saving...' : 'Complete registration'}}</button>
          </form>
        </ng-container>
      </div>
    </div>
  </div>
  `,
  styles: [`
    /* ===== Auth page ===== */
    .auth-page { position:fixed; inset:0; z-index:100; display:grid; grid-template-columns:1fr 1fr; background:#fff; overflow:auto; }
    .auth-left { position:relative; overflow:hidden; padding:2rem; display:flex; flex-direction:column; color:#fff;
      background:
        linear-gradient(135deg, rgba(11,30,70,.90) 0%, rgba(18,58,134,.82) 48%, rgba(29,91,214,.72) 100%),
        url('/auth-bg.jpg') center / cover no-repeat,
        #0b1e46; }
    .auth-left::after { content:''; position:absolute; inset:0; background:radial-gradient(circle at 20% 15%, rgba(96,165,250,.35), transparent 45%), radial-gradient(circle at 85% 80%, rgba(56,189,248,.25), transparent 40%); pointer-events:none; }
    .auth-hero { position:relative; z-index:2; flex:1; display:flex; flex-direction:column; align-items:center; justify-content:flex-start; gap:1rem; padding-top:clamp(2rem,7vh,4.5rem); }
    .auth-hero-logo { height:120px; width:auto; object-fit:contain; filter:drop-shadow(0 16px 38px rgba(2,20,60,.5)); }
    .auth-hero-title { font-family:var(--font-display); font-size:clamp(2.6rem,4vw,4rem); font-weight:800; letter-spacing:-.03em; background:linear-gradient(120deg,#ffffff 0%,#dbeafe 32%,#7dd3fc 68%,#22d3ee 100%); -webkit-background-clip:text; background-clip:text; color:transparent; filter:drop-shadow(0 8px 28px rgba(37,99,235,.6)); }
    .auth-quote { margin:.2rem 0 0; max-width:38ch; text-align:center; font-family:var(--font-display); font-weight:500; font-size:clamp(.9rem,1.05vw,1.02rem); line-height:1.65; letter-spacing:-.01em; color:rgba(255,255,255,.86); text-shadow:0 2px 12px rgba(2,20,60,.35); }
    .auth-left-bottom { position:relative; z-index:2; text-align:left; }
    .auth-left-bottom h2 { font-family:var(--font-display); font-size:clamp(1.3rem,1.7vw,1.9rem); line-height:1.12; margin:0; letter-spacing:-.03em; color:rgba(255,255,255,.92); }

    .auth-right { display:grid; place-items:center; padding:2.5rem 2rem; background:
      radial-gradient(800px 420px at 85% 8%, #e6f0ff 0%, transparent 62%),
      radial-gradient(600px 320px at 10% 100%, #e0f2fe 0%, transparent 60%),
      linear-gradient(180deg,#f8faff,#eef4ff); }
    .auth-form-wrap { position:relative; width:min(560px,100%); padding:2.75rem 2.5rem; border-radius:26px;
      background:linear-gradient(160deg, rgba(255,255,255,.80), rgba(255,255,255,.46));
      border:1px solid rgba(255,255,255,.85);
      box-shadow:0 26px 64px rgba(30,64,175,.16), 0 2px 8px rgba(15,23,42,.05), inset 0 1px 0 rgba(255,255,255,.95);
      backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px); }
    .auth-form-wrap::before { content:''; position:absolute; inset:0; border-radius:inherit; padding:1px; pointer-events:none;
      background:linear-gradient(140deg, rgba(37,99,235,.42), rgba(125,211,252,.18) 48%, rgba(37,99,235,.30));
      -webkit-mask:linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      mask:linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      -webkit-mask-composite:xor; mask-composite:exclude; }
    .auth-form-wrap h1 { font-size:clamp(2.1rem,2.7vw,2.8rem); margin:0 0 .55rem; letter-spacing:-.03em; color:#0f172a; }
    .auth-sub { color:#5f6f82; margin:0 0 1.75rem; font-size:1.02rem; }
    .google-btn { width:100%; display:flex; align-items:center; justify-content:center; gap:.65rem; padding:.95rem 1.1rem; border-radius:14px; border:1px solid #d3ddeb; background:#fff; color:#1e293b; font-weight:600; font-size:.98rem; transition:.2s; }
    .google-btn:hover:not(:disabled) { border-color:#b9c9de; background:#f8fbff; }
    .google-btn:disabled { opacity:.6; cursor:not-allowed; }
    .auth-divider { display:flex; align-items:center; gap:.75rem; margin:1.3rem 0; color:#8494a8; font-size:.85rem; }
    .auth-divider::before, .auth-divider::after { content:''; flex:1; height:1px; background:#dbe5f0; }
    .auth-form { display:flex; flex-direction:column; gap:1.05rem; }
    .auth-row { display:grid; grid-template-columns:1fr 1fr; gap:.9rem; }
    .auth-field { display:flex; flex-direction:column; gap:.4rem; }
    .auth-field label { font-size:.88rem; font-weight:700; color:#334155; }
    .auth-field input, .auth-field select { width:100%; padding:.9rem 1rem; border-radius:12px; border:1px solid #ccd9e8; background:#fff; color:#182230; font-size:1rem; }
    .auth-field input:focus, .auth-field select:focus { outline:2px solid rgba(37,99,235,.18); border-color:#2563eb; }
    .auth-forgot { display:flex; justify-content:flex-end; margin:-.2rem 0 .2rem; }
    .auth-submit { width:100%; padding:1rem 1.1rem; border-radius:14px; border:0; color:#fff; font-weight:700; font-size:1.02rem; background:linear-gradient(135deg,#2563eb,#1d4ed8); box-shadow:0 10px 24px rgba(37,99,235,.28); transition:.2s; }
    .auth-submit:hover:not(:disabled) { filter:brightness(1.05); }
    .auth-submit:disabled { opacity:.65; cursor:not-allowed; }
    .auth-alt { width:100%; margin-top:.85rem; padding:.9rem 1.1rem; border-radius:14px; border:1px solid #c3d5f0; background:rgba(255,255,255,.72); color:#1d4ed8; font-weight:700; font-size:1rem; transition:.2s; }
    .auth-alt:hover { background:#eff6ff; border-color:#93c5fd; }
    .auth-badge { display:inline-flex; align-items:center; gap:.4rem; padding:.35rem .7rem; border-radius:999px; background:#eff6ff; border:1px solid #bfdbfe; color:#1d4ed8; font-size:.72rem; font-weight:800; letter-spacing:.06em; text-transform:uppercase; margin-bottom:.85rem; }
    .auth-page { animation: authFade .35s ease; }
    .auth-form-wrap > * { animation: authUp .35s ease both; }
    @keyframes authFade { from { opacity:0 } to { opacity:1 } }
    @keyframes authUp { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
    .auth-back { margin-top:1.25rem; }
    .redirect-btn { background:#eff6ff; border:1px dashed #93c5fd; color:#1d4ed8; border-radius:10px; padding:.65rem .8rem; font-weight:600; font-size:.85rem; }
    .redirect-btn:hover:not(:disabled) { background:#dbeafe; }
    .link-btn { background:none; border:0; color:#2563eb; font-weight:700; padding:0; cursor:pointer; font-size:inherit; }
    .link-btn:hover { text-decoration:underline; }
    /* ===== Register mode: compact, no page scroll ===== */
    .auth-page.register-mode { overflow:hidden; }
    .auth-page.register-mode .auth-form-wrap { width:min(600px,100%); padding:1.9rem 2.2rem; }
    .auth-page.register-mode .auth-form-wrap h1 { font-size:clamp(1.75rem,2.2vw,2.15rem); margin:0 0 .35rem; }
    .auth-page.register-mode .auth-sub { margin:0 0 1rem; font-size:.95rem; }
    .auth-page.register-mode .auth-form { gap:.7rem; }
    .auth-page.register-mode .auth-row { gap:.75rem; }
    .auth-page.register-mode .auth-field { gap:.28rem; }
    .auth-page.register-mode .auth-field label { font-size:.79rem; }
    .auth-page.register-mode .auth-field input,
    .auth-page.register-mode .auth-field select { padding:.62rem .85rem; border-radius:10px; font-size:.94rem; }
    .auth-page.register-mode .auth-submit { padding:.78rem 1rem; border-radius:12px; font-size:.97rem; }
    .auth-page.register-mode .auth-divider { margin:.85rem 0; font-size:.78rem; }
    .auth-page.register-mode .google-btn { padding:.68rem 1rem; border-radius:11px; font-size:.92rem; }
    @media (max-width: 1050px) {
      .auth-page { grid-template-columns:1fr; }
      .auth-left { min-height:400px; }
      .auth-right { padding:2rem 1.25rem 3rem; }
      .auth-form-wrap { padding:2rem 1.4rem; border-radius:22px; }
      .auth-row { grid-template-columns:1fr; }
      .auth-hero { padding-top:1rem; gap:.7rem; }
      .auth-hero-logo { height:90px; }
      .auth-quote { font-size:.88rem; max-width:34ch; }
      .auth-left-bottom { text-align:left; padding:1rem 0 .5rem; }
      .auth-page.register-mode .auth-left { min-height:0; padding:1rem 1.25rem; }
      .auth-page.register-mode .auth-hero { flex-direction:row; gap:.65rem; padding-top:0; }
      .auth-page.register-mode .auth-quote { display:none; }
      .auth-page.register-mode .auth-hero-logo { height:44px; }
      .auth-page.register-mode .auth-hero-title { font-size:1.45rem; }
      .auth-page.register-mode .auth-left-bottom { display:none; }
      .auth-page.register-mode .auth-right { padding:1rem 1.25rem 1.25rem; align-items:start; }
      .auth-page.register-mode .auth-form-wrap { width:min(560px,100%); padding:1.5rem 1.35rem; border-radius:20px; }
      .auth-page.register-mode .auth-row { grid-template-columns:1fr 1fr; }
    }
    @media (max-height: 700px) {
      .auth-page.register-mode .auth-left { min-height:0; padding:.6rem 1.25rem; }
      .auth-page.register-mode .auth-hero-logo { height:34px; }
      .auth-page.register-mode .auth-hero-title { font-size:1.2rem; }
      .auth-page.register-mode .auth-form-wrap { padding:1rem 1.3rem; }
      .auth-page.register-mode .auth-form-wrap h1 { font-size:1.45rem; margin-bottom:.2rem; }
      .auth-page.register-mode .auth-sub { margin-bottom:.6rem; font-size:.86rem; }
      .auth-page.register-mode .auth-form { gap:.55rem; }
      .auth-page.register-mode .auth-field input,
      .auth-page.register-mode .auth-field select { padding:.5rem .8rem; font-size:.9rem; }
      .auth-page.register-mode .auth-divider { margin:.5rem 0; }
      .auth-page.register-mode .google-btn { padding:.5rem 1rem; }
    }
    /* ===== Landing page ===== */
    .page { min-height: 100vh; background:
      radial-gradient(1200px 600px at 8% -10%, #dbeafe 0%, transparent 60%),
      radial-gradient(900px 520px at 100% 0%, #e0f2fe 0%, transparent 55%),
      linear-gradient(180deg, #f5f9ff 0%, #eef4fc 100%); }
    .topbar { display:flex; justify-content:space-between; align-items:center; padding:1.25rem 0; gap:1rem; }
    .brand { display:flex; align-items:center; gap:.75rem; }
    .brand strong { display:block; font-size:1.1rem; }
    .brand small { color:var(--muted); font-size:.78rem; }
    .logo { height:48px; width:auto; object-fit:contain; display:block; filter:drop-shadow(0 6px 14px rgba(37,99,235,.22)); }
    .nav { display:flex; align-items:center; gap:.75rem; }
    .nav a { color:var(--muted); font-weight:600; padding:.5rem .75rem; }
    .hero { display:grid; grid-template-columns: 1fr 1.1fr; gap:2rem; padding:2.5rem 0 2rem; align-items:center; }
    .eyebrow { color:var(--primary); font-weight:700; text-transform:uppercase; letter-spacing:.08em; font-size:.78rem; margin:0 0 .75rem; }
    h1 { font-size:clamp(2.4rem,5vw,4.5rem); line-height:1.02; margin:0; letter-spacing:-.04em; }
    h1 span { color:var(--primary); }
    .lead { font-size:1.05rem; color:var(--muted); line-height:1.7; max-width:62ch; margin:1.25rem 0 0; }
    .hero-actions { display:flex; gap:.75rem; margin-top:1.5rem; flex-wrap:wrap; }
    .hero-preview { padding:1.25rem; background:linear-gradient(180deg,#fff,#f9fcff); }
    .preview-top { display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; margin-bottom:1rem; }
    .preview-top p { margin:.2rem 0 0; font-size:.9rem; }
    .sync-pill { color:#166534; background:#dcfce7; padding:.35rem .7rem; border-radius:999px; font-size:.78rem; font-weight:700; white-space:nowrap; }
    .preview-grid { display:grid; grid-template-columns:1fr 1fr; gap:1rem; }
    .preview-panel { background:#fff; border:1px solid var(--line); border-radius:16px; padding:1rem; }
    .preview-panel.wide { grid-column: span 2; }
    .panel-head { display:flex; justify-content:space-between; font-size:.85rem; font-weight:700; margin-bottom:.85rem; gap:.5rem; }
    .task-row { display:flex; gap:.65rem; padding:.55rem 0; border-bottom:1px solid #edf3f9; }
    .task-row:last-child { border-bottom:0; padding-bottom:0; }
    .task-row strong { display:block; font-size:.9rem; }
    .task-row small { color:var(--muted); font-size:.78rem; }
    .dot { width:10px; height:10px; border-radius:50%; background:#f59e0b; margin-top:.35rem; flex:0 0 auto; }
    .dot.done { background:#16a34a; }
    .chart-wrap { display:grid; grid-template-columns:120px 1fr; gap:1rem; align-items:center; }
    .donut { width:120px; height:120px; }
    .donut-bg { fill:none; stroke:#e6eef7; stroke-width:12; }
    .donut-fg { fill:none; stroke:var(--primary); stroke-width:12; stroke-linecap:round; stroke-dasharray:289; stroke-dashoffset:81; transform:rotate(-90deg); transform-origin:60px 60px; }
    .donut-text { font-size:20px; font-weight:800; fill:var(--text); }
    .bar { margin-bottom:.6rem; }
    .bar-top { display:flex; justify-content:space-between; font-size:.75rem; color:var(--muted); margin-bottom:.25rem; }
    .track { height:8px; background:#e8eef6; border-radius:999px; overflow:hidden; }
    .fill { height:100%; background:linear-gradient(90deg,var(--primary),#60a5fa); border-radius:999px; }
    .note-cards { display:grid; grid-template-columns:repeat(3,1fr); gap:.75rem; }
    .note-card { background:#f8fbff; border:1px solid #e3edf8; border-radius:12px; padding:.85rem; }
    .note-card strong { font-size:.88rem; display:block; }
    .note-card p { margin:.35rem 0; font-size:.78rem; color:var(--muted); line-height:1.5; }
    .note-card span { font-size:.72rem; color:var(--primary); font-weight:700; }
    .section { padding:3.5rem 0; }
    .bento { display:grid; grid-template-columns:repeat(3,1fr); gap:1rem; margin-top:1.75rem; }
    .bento-item { padding:1.5rem; }
    .bento-item.large { grid-column: span 2; }
    .bento-icon { width:46px; height:46px; border-radius:14px; background:#eff6ff; display:grid; place-items:center; font-size:1.35rem; margin-bottom:1rem; }
    .bento-item h3, .role-card h3 { margin:0 0 .5rem; font-size:1.15rem; }
    .bento-item p, .role-card li { color:var(--muted); line-height:1.65; }
    .role-grid { margin-top:1.75rem; }
    .role-card { padding:1.75rem; }
    .role-head { margin-bottom:1rem; }
    .role-badge { display:inline-flex; padding:.3rem .7rem; border-radius:999px; font-size:.75rem; font-weight:800; text-transform:uppercase; letter-spacing:.05em; margin-bottom:.75rem; }
    .role-badge.admin { background:#dbeafe; color:#1e3a8a; }
    .role-badge.student { background:#e0f2fe; color:#0369a1; }
    .role-card ul { padding-left:1.2rem; margin:0 0 1.25rem; }
    .role-card li { margin:.45rem 0; }
    .role-note { margin:0 0 1rem; font-size:.85rem; font-weight:600; color:#1d4ed8; background:#eff6ff; border:1px solid #dbeafe; border-radius:10px; padding:.6rem .75rem; }
    .footer { padding:2rem 0 3rem; display:flex; justify-content:space-between; gap:1rem; align-items:center; border-top:1px solid var(--line); }
    .google-btn { width:100%; justify-content:center; gap:.6rem; font-weight:600; }
    .divider { display:flex; align-items:center; gap:.75rem; margin:1rem 0; color:var(--muted); font-size:.82rem; }
    .divider::before, .divider::after { content:''; flex:1; height:1px; background:var(--line); }
    .forgot-row { display:flex; justify-content:flex-end; margin:-.25rem 0 .75rem; }
    .link-btn { background:none; border:0; color:var(--primary); font-weight:600; padding:0; cursor:pointer; }
    .grid-1 { display:flex; flex-direction:column; gap:.9rem; }
    @media (max-width: 1000px) { .hero, .preview-grid { grid-template-columns:1fr; } .preview-panel.wide { grid-column:auto; } .bento-item.large { grid-column:auto; } }
    @media (max-width: 700px) { .topbar, .nav, .footer { flex-direction:column; align-items:flex-start; } .nav { width:100%; flex-wrap:wrap; } .chart-wrap, .note-cards, .bento { grid-template-columns:1fr; } .donut { margin:0 auto; } }
  `],
})
export class HomeComponent implements OnInit {
  courses = [...COURSES]; years = YEAR_LEVELS; sections = SECTIONS;
  showLogin = signal(false); showRegister = signal(false); showForgot = signal(false); showCompleteProfile = signal(false);
  showLoginPw = signal(false); showRegPw = signal(false);
  busy = signal(false); error = signal(''); success = signal('');
  showRedirectFallback = signal(false);
  loginRole = signal<'student' | 'admin'>('student');
  loginForm = { email: '', password: '' };
  forgotEmail = '';
  reg = { displayName: '', email: '', password: '', course: COURSES[0], yearLevel: YEAR_LEVELS[0], section: SECTIONS[0] };
  googleReg = { displayName: '', course: COURSES[0], yearLevel: YEAR_LEVELS[0], section: SECTIONS[0] };
  previewTasks = [
    { title: 'Data Structures - Lab 4', meta: 'Due today, 11:59 PM', done: false },
    { title: 'Read Module 3 Notes', meta: 'Completed', done: true },
    { title: 'Systems Analysis Quiz', meta: 'Due in 2 days', done: false },
  ];
  previewBars = [{ name: 'DSA', value: 82 }, { name: 'SAD', value: 64 }, { name: 'Ethics', value: 71 }];
  previewNotes = [
    { title: 'Binary Trees Cheatsheet', desc: 'Visual traversal guide with examples.', tag: 'Notes' },
    { title: 'ERD Diagram Pack', desc: 'Sample diagrams for database design.', tag: 'Image' },
    { title: 'SAD Case Template', desc: 'Reusable analysis document format.', tag: 'File' },
  ];

  constructor(private auth: AuthService, private router: Router, private data: DataService) {
    effect(() => {
      if (this.auth.needsGoogleProfile()) {
        this.auth.needsGoogleProfile.set(false);
        this.showLogin.set(false);
        this.showRegister.set(false);
        this.showForgot.set(false);
        this.showCompleteProfile.set(true);
        this.googleReg.displayName = this.auth.firebaseUser()?.displayName || '';
      }
    });
  }

  async ngOnInit() {
    try {
      const list = await this.data.getCourses();
      if (list.length) {
        this.courses = list.map(c => c.name);
        if (!this.courses.includes(this.reg.course)) this.reg.course = this.courses[0];
        if (!this.courses.includes(this.googleReg.course)) this.googleReg.course = this.courses[0];
      }
    } catch { /* keep the built-in fallback */ }
  }

  openLogin(role?: 'student' | 'admin') { this.error.set(''); this.success.set(''); this.showLogin.set(true); this.showRegister.set(false); this.showForgot.set(false); this.showCompleteProfile.set(false); this.showRedirectFallback.set(false); this.loginRole.set(role ?? 'student'); }
  openRegister() { this.error.set(''); this.success.set(''); this.showRegister.set(true); this.showLogin.set(false); this.showForgot.set(false); this.showCompleteProfile.set(false); }
  closeModals() { this.showLogin.set(false); this.showRegister.set(false); this.showForgot.set(false); this.showCompleteProfile.set(false); this.error.set(''); this.success.set(''); }
  @HostListener('document:keydown.escape')
  onEscape() { if (this.showLogin() || this.showRegister() || this.showForgot() || this.showCompleteProfile()) this.closeModals(); }
  openForgot() { this.error.set(''); this.success.set(''); this.forgotEmail = this.loginForm.email.includes('@') ? this.loginForm.email : ''; this.showForgot.set(true); this.showLogin.set(false); }

  async login() {
    this.busy.set(true); this.error.set('');
    try {
      await this.auth.login(this.loginForm.email, this.loginForm.password);
      const p = this.auth.profile();
      if (p && p.role !== this.loginRole()) {
        await this.auth.logoutSilent();
        this.error.set(this.loginRole() === 'admin'
          ? 'This is a student account. Please use the student sign-in.'
          : 'This is an administrator account. Use the Admin Sign In button on the homepage.');
        return;
      }
      await this.goByRole();
    } catch (e: any) { this.error.set(e?.message || 'Login failed.'); }
    finally { this.busy.set(false); }
  }

  async register() {
    const gmail = this.reg.email.trim().toLowerCase();
    this.error.set(''); this.success.set('');
    if (!/^[^@\s]+@gmail\.com$/.test(gmail)) {
      this.error.set('Please use a Gmail address (e.g. you@gmail.com).');
      return;
    }
    this.busy.set(true);
    try {
      const profile = await this.auth.registerStudent({ ...this.reg, email: gmail });
      const studentId = profile.studentId || '';
      this.loginForm.email = studentId;
      this.success.set(`Registration submitted. Your Student ID is ${studentId}. Use it to sign in after approval.`);
      this.showRegister.set(false);
      this.showLogin.set(true);
    } catch (e: any) { this.error.set(e?.message || 'Registration failed.'); }
    finally { this.busy.set(false); }
  }

  async loginGoogle() {
    this.busy.set(true); this.error.set(''); this.success.set(''); this.showRedirectFallback.set(false);
    try {
      const res = await this.auth.loginWithGoogle();
      if (res.needsProfile) {
        const u = this.auth.firebaseUser();
        this.googleReg.displayName = u?.displayName || '';
        this.showLogin.set(false);
        this.showCompleteProfile.set(true);
        return;
      }
      await this.goByRole();
    } catch (e: any) {
      const code = e?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        this.error.set('Google sign-in was cancelled. Retry, or use redirect sign-in below.');
        this.showRedirectFallback.set(true);
      } else if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        this.error.set('Popup was blocked. Redirecting to Google sign-in...');
        await this.auth.loginWithGoogleRedirect();
      } else {
        this.error.set(e?.message || 'Google sign-in failed.');
      }
    }
    finally { this.busy.set(false); }
  }

  async loginGoogleRedirect() {
    this.busy.set(true); this.error.set(''); this.showRedirectFallback.set(false);
    try { await this.auth.loginWithGoogleRedirect(); }
    catch (e: any) { this.error.set(e?.message || 'Google sign-in failed.'); this.busy.set(false); }
  }

  async completeGoogle() {
    this.busy.set(true); this.error.set(''); this.success.set('');
    try {
      await this.auth.completeGoogleRegistration(this.googleReg);
      this.showCompleteProfile.set(false);
      this.success.set('Google account registered. Your account is pending admin approval.');
      this.showLogin.set(true);
    } catch (e: any) { this.error.set(e?.message || 'Failed to complete registration.'); }
    finally { this.busy.set(false); }
  }

  async sendReset() {
    this.error.set(''); this.success.set('');
    const identifier = this.forgotEmail.trim();
    if (!identifier) { this.error.set('Please enter your email address.'); return; }
    if (/^\d{8}$/.test(identifier)) {
      this.error.set('Student passwords are reset by the administrator. Please contact your admin.');
      return;
    }
    this.busy.set(true);
    try {
      await this.auth.resetPassword(identifier);
      this.success.set('Password reset email sent. Check your inbox.');
    } catch (e: any) { this.error.set(e?.message || 'Failed to send reset email.'); }
    finally { this.busy.set(false); }
  }

  private async goByRole() {
    const p = this.auth.profile();
    if (p?.role === 'admin') await this.router.navigateByUrl('/admin');
    else if (p?.role === 'student') await this.router.navigateByUrl('/student');
    else this.error.set('Signed in, but your profile could not be loaded. Please contact the administrator.');
  }
}
