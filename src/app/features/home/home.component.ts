import { Component, HostListener, OnInit, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { DataService } from '../../core/services/data.service';
import { EmailService } from '../../core/services/email.service';
import { COURSES, SECTIONS, YEAR_LEVELS } from '../../core/models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="page">
    <header class="topbar">
      <div class="topbar-inner container">
        <a class="brand" href="#top" aria-label="AcadSync home"><img class="logo" src="acadsync-logo.png" alt="AcadSync logo" /><div><strong>AcadSync</strong><small>Collaborative Academic Workspace</small></div></a>
        <nav class="nav" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#roles">Roles</a>
          <span class="nav-sep" aria-hidden="true"></span>
          <button class="btn btn-outline nav-btn" (click)="openLogin()">Sign In</button>
          <button class="btn btn-primary nav-btn" (click)="showRegister.set(true)">Register</button>
        </nav>
      </div>
    </header>

    <section id="top" class="hero container">
      <div class="hero-glow" aria-hidden="true"></div>
      <span class="hero-shape shape-1" aria-hidden="true"></span>
      <span class="hero-shape shape-2" aria-hidden="true"></span>
      <span class="hero-shape shape-3" aria-hidden="true"></span>
      <div class="hero-copy reveal">
        <p class="eyebrow"><span class="eyebrow-dot"></span>Architected for focused learning</p>
        <h1>Your academic life, <span class="grad">synchronized.</span></h1>
        <p class="lead">AcadSync brings students, subjects, tasks, notes, and study buddies into one calm workspace. Admins govern access and curriculum while students stay organized and connected.</p>
        <div class="hero-actions">
          <button class="btn btn-primary btn-lg" (click)="showRegister.set(true)">Create Student Account
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>
          </button>
          <button class="btn btn-outline btn-lg" (click)="openLogin()">Explore Workspace</button>
        </div>
        <p class="error" *ngIf="error()">{{error()}}</p>
        <div class="hero-points">
          <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>Student ID sign-in</span>
          <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>Real-time sync</span>
          <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>Instant subject enrollment</span>
        </div>
      </div>
      <div class="hero-preview reveal delay-2">
        <div class="preview-shell">
          <div class="preview-top">
            <div class="preview-title"><span class="preview-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg></span><div><strong>Live Workspace Preview</strong><p class="muted">Synchronized across tasks, notes, and progress</p></div></div>
            <span class="sync-pill"><i></i>Synced</span>
          </div>
          <div class="preview-grid">
            <div class="preview-panel">
              <div class="panel-head"><span>Today's Tasks</span><span class="muted">3 due soon</span></div>
              <div class="task-row" *ngFor="let t of previewTasks">
                <span class="dot" [class.done]="t.done" aria-hidden="true"><svg *ngIf="t.done" viewBox="0 0 24 24"><path d="m5 12 4 4 10-10"/></svg></span>
                <div><strong>{{t.title}}</strong><small>{{t.meta}}</small></div>
              </div>
            </div>
            <div class="preview-panel">
              <div class="panel-head"><span>Progress Analytics</span><span class="muted">Real-time</span></div>
              <div class="chart-wrap">
                <div class="donut-wrap">
                  <svg viewBox="0 0 120 120" class="donut" aria-hidden="true"><circle cx="60" cy="60" r="46" class="donut-bg"/><circle cx="60" cy="60" r="46" class="donut-fg"/></svg>
                  <span class="donut-value">72%</span>
                </div>
                <div class="bars"><div class="bar" *ngFor="let b of previewBars"><div class="bar-top"><span>{{b.name}}</span><span>{{b.value}}%</span></div><div class="track"><div class="fill" [style.--w.%]="b.value"></div></div></div></div>
              </div>
            </div>
            <div class="preview-panel wide">
              <div class="panel-head"><span>Study Buddy Board</span><span class="muted">Open requests</span></div>
              <div class="note-cards"><div class="note-card" *ngFor="let n of previewNotes"><span class="note-tag">{{n.tag}}</span><strong>{{n.title}}</strong><p>{{n.desc}}</p></div></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="features" class="container section">
      <div class="section-head reveal">
        <p class="eyebrow"><span class="eyebrow-dot"></span>Platform overview</p>
        <h2 class="section-title">Everything in one Bento-grid workspace</h2>
        <p class="section-sub">Designed for clarity: governance for admins, focus for students, and shared knowledge for the whole class.</p>
      </div>
      <div class="bento">
        <article class="bento-item large reveal"><div class="bento-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.6.3 5 1.9 5 4.8"/></svg></div><h3>Student Directory &amp; Governance</h3><p>Track registered students by course and year, open any account, and suspend with documented reasons visible at login.</p></article>
        <article class="bento-item reveal delay-1"><div class="bento-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5.5h6a3 3 0 0 1 3 3V20a2.5 2.5 0 0 0-2.5-2.5H4z"/><path d="M20 5.5h-6a3 3 0 0 0-3 3V20a2.5 2.5 0 0 1 2.5-2.5H20z"/></svg></div><h3>Curriculum Mapping</h3><p>Create subjects mapped to specific courses and year levels.</p></article>
        <article class="bento-item reveal delay-2"><div class="bento-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0-6 6v3.2c0 .8-.3 1.5-.8 2.1L4 16.3h16l-1.2-2c-.5-.6-.8-1.3-.8-2.1V9a6 6 0 0 0-6-6Z"/><path d="M9.8 19a2.2 2.2 0 0 0 4.4 0"/></svg></div><h3>Deadlines &amp; Alerts</h3><p>48-hour deadline alerts in a focused bell menu, with a saved history of past reminders.</p></article>
        <article class="bento-item reveal delay-1"><div class="bento-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg></div><h3>Progress Analytics</h3><p>Overall donut chart and per-subject progress bars update in real time.</p></article>
        <article class="bento-item large reveal delay-2"><div class="bento-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5.5h16v10H9l-5 4z"/><path d="M8.5 10.5h7"/><path d="M8.5 13h4"/></svg></div><h3>Study Buddy Board</h3><p>Post a request per subject, set your preferred mode and time, and let classmates who want to study the same thing find you.</p></article>
      </div>
    </section>

    <section id="how" class="container section">
      <div class="section-head reveal">
        <p class="eyebrow"><span class="eyebrow-dot"></span>How it works</p>
        <h2 class="section-title">From sign-up to a synchronized semester</h2>
        <p class="section-sub">Three simple steps. No setup, no spreadsheets.</p>
      </div>
      <div class="steps">
        <article class="step reveal">
          <span class="step-no">01</span>
          <h3>Create your account</h3>
          <p>Register with your Gmail and academic details. Admin accounts use the same sign-in form.</p>
        </article>
        <article class="step reveal delay-1">
          <span class="step-no">02</span>
          <h3>Get your Student ID</h3>
          <p>We generate a unique Student ID and email it to you. Use it to sign in anytime.</p>
        </article>
        <article class="step reveal delay-2">
          <span class="step-no">03</span>
          <h3>Enroll and organize</h3>
          <p>Request subjects by semester, then track tasks, notes, analytics, and study buddies in one place.</p>
        </article>
      </div>
    </section>

    <section id="roles" class="container section">
      <div class="section-head reveal">
        <p class="eyebrow"><span class="eyebrow-dot"></span>Built for both sides</p>
        <h2 class="section-title">Role-based portals</h2>
        <p class="section-sub">One secure sign-in. The account role sends you to the right workspace.</p>
      </div>
      <div class="grid-2 role-grid">
        <article class="role-card reveal">
          <div class="role-head"><span class="role-badge admin">Admin</span><h3>Govern and curate</h3></div>
          <ul>
            <li>Filter student directory by course, year, section, status</li>
            <li>Suspend and lift suspensions with reasons</li>
            <li>Create curriculum subjects by course and year level</li>
            <li>Manage admin profile and photo</li>
          </ul>
          <p class="role-note">Admin and students use the same sign-in form.</p>
        </article>
        <article class="role-card accent reveal delay-1">
          <div class="role-head"><span class="role-badge student">Student</span><h3>Organize and collaborate</h3></div>
          <ul>
            <li>Sign in with the Student ID we generate and email to you</li>
            <li>See subjects matched to your course and year level</li>
            <li>Track tasks, deadlines, module-tagged notes</li>
            <li>Inspect real-time progress analytics</li>
            <li>Post study requests and find study buddies</li>
          </ul>
          <button class="btn btn-primary" (click)="openRegister()">Register as Student</button>
        </article>
      </div>
    </section>

    <footer class="footer">
      <div class="footer-inner container">
        <div class="brand"><img class="logo" src="acadsync-logo.png" alt="AcadSync logo" /><div><strong>AcadSync</strong><small>Angular + Firebase academic workspace</small></div></div>
        <p class="muted">Built for organized learning and collaborative growth.</p>
      </div>
    </footer>
  </div>

  <div class="auth-page" [class.register-mode]="showRegister()" [class.login-mode]="showLogin() || showForgot() || showForgotId() || showForgotAdminId() || auth.googleLinkPrompt()" *ngIf="showLogin() || showRegister() || showForgot() || showForgotId() || showForgotAdminId() || showCompleteProfile() || googleAccount() || auth.googleLinkPrompt()">
    <div class="toast" *ngIf="toast()" role="status" aria-live="polite">
      <span class="toast-icon">✓</span>
      <p>{{toast()!.text}}</p>
      <button type="button" class="toast-close" (click)="dismissToast()" aria-label="Dismiss">×</button>
    </div>
    <div class="auth-left">
      <div class="auth-brand-ambience" aria-hidden="true">
        <span class="auth-grid-pattern"></span>
        <span class="auth-glow-orb auth-glow-orb-one"></span>
        <span class="auth-glow-orb auth-glow-orb-two"></span>
        <span class="auth-ring auth-ring-one"></span>
        <span class="auth-ring auth-ring-two"></span>
        <span class="auth-line-art auth-line-art-one"></span>
        <span class="auth-line-art auth-line-art-two"></span>
        <span class="auth-dot-field"></span>
      </div>
      <div class="auth-hero">
        <div class="auth-logo-stage">
          <span class="auth-logo-halo" aria-hidden="true"></span>
          <span class="auth-logo-orbit" aria-hidden="true"></span>
          <span class="auth-logo-glass" aria-hidden="true"></span>
          <img class="auth-hero-logo" src="acadsync-logo.png" alt="AcadSync logo" />
        </div>
        <div class="auth-brand-copy">
          <span class="auth-brand-kicker">Architected for focused learning</span>
          <span class="auth-hero-title">AcadSync</span>
          <span class="auth-brand-rule" aria-hidden="true"></span>
        </div>
        <p class="auth-quote"><span class="auth-quote-mark" aria-hidden="true">“</span>Success is the sum of small efforts, repeated day in and day out.<span class="auth-quote-mark auth-quote-mark-end" aria-hidden="true">”</span></p>
      </div>
      <div class="auth-left-bottom">
        <span class="auth-tagline-mark" aria-hidden="true">✦</span>
        <h2>Learn together, grow together.</h2>
      </div>
    </div>
    <div class="auth-right">
      <div class="auth-form-wrap">
        <div class="auth-panel">
        <ng-container *ngIf="showLogin()">
          <div class="login-panel">
          <h1>Login to your account</h1>
          <p class="login-sub">Please enter your credentials to access your account.</p>
          <form class="auth-form login-form" (ngSubmit)="login()">
            <div class="auth-field">
              <label>Student ID or Email</label>
              <div class="input-wrap">
                <svg class="input-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5.2 19.4a6.9 6.9 0 0 1 13.6 0"/></svg>
                <input [(ngModel)]="loginForm.email" name="email" type="text" required placeholder="10-digit ID or name@student.edu.ph" />
              </div>
            </div>
            <div class="auth-field">
              <label>Password</label>
              <div class="input-wrap pw-field">
                <svg class="input-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.4"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.2"/></svg>
                <input [(ngModel)]="loginForm.password" name="password" [type]="showLoginPw() ? 'text' : 'password'" required placeholder="Enter your password" />
                <button class="pw-toggle" type="button" (click)="showLoginPw.set(!showLoginPw())" [attr.aria-label]="showLoginPw() ? 'Hide password' : 'Show password'" [attr.aria-pressed]="!showLoginPw()" [disabled]="busy()">
                  <svg *ngIf="!showLoginPw()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg *ngIf="showLoginPw()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                </button>
              </div>
            </div>
            <div class="auth-forgot login-forgot">
              <button type="button" class="forgot-link" (click)="openForgot()">Forgot Password?</button>
              <span class="forgot-sep">•</span>
              <button type="button" class="forgot-link" (click)="openForgotId()">Forgot Student ID?</button>
            </div>
            <button class="signin-btn" type="submit" [disabled]="busy()">
              <span>{{busy() ? 'Signing in...' : 'Sign in'}}</span>
              <svg class="signin-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15"/><path d="m13 6 6 6-6 6"/></svg>
            </button>
            <p class="error" *ngIf="error()">{{error()}}</p>
            <p class="success" *ngIf="success()">{{success()}}</p>
          </form>
          <div class="auth-divider">OR CONTINUE WITH STUDENT ID</div>
          <button type="button" class="google-btn" (click)="loginGoogle()" [disabled]="busy()">
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 0"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
            Continue with Google
          </button>
          <p class="signup-link">Don't have an account? <a href="javascript:void(0)" (click)="openRegister()">Sign up</a></p>
          </div>
        </ng-container>
        <ng-container *ngIf="showRegister()">
          <h1>Create an account</h1>
          <form class="auth-form" (ngSubmit)="register()" novalidate>
            <div class="auth-row">
              <div class="auth-field" [class.invalid]="fieldError('firstName')">
                <label>First Name</label>
                <input [ngModel]="reg.firstName" (ngModelChange)="reg.firstName = $event; onRegInput('firstName')" (blur)="blurReg('firstName')" name="firstName" required placeholder="Enter your first name" />
                <small class="field-warn" *ngIf="fieldError('firstName')">{{fieldError('firstName')}}</small>
              </div>
              <div class="auth-field" [class.invalid]="fieldError('lastName')">
                <label>Last Name</label>
                <input [ngModel]="reg.lastName" (ngModelChange)="reg.lastName = $event; onRegInput('lastName')" (blur)="blurReg('lastName')" name="lastName" required placeholder="Enter your last name" />
                <small class="field-warn" *ngIf="fieldError('lastName')">{{fieldError('lastName')}}</small>
              </div>
            </div>
            <div class="auth-field" [class.invalid]="fieldError('email')">
              <label>Gmail</label>
              <input [ngModel]="reg.email" (ngModelChange)="reg.email = $event; onRegInput('email')" (blur)="blurReg('email')" name="regEmail" type="email" required placeholder="you@gmail.com" />
              <small class="muted" *ngIf="!fieldError('email')">Your Student ID is generated automatically and emailed here.</small>
              <small class="field-warn" *ngIf="fieldError('email')">{{fieldError('email')}}</small>
            </div>
            <div class="auth-field" [class.invalid]="fieldError('password')">
              <label>Password</label>
              <div class="pw-field">
                <input [ngModel]="reg.password" (ngModelChange)="reg.password = $event; onRegInput('password')" (blur)="blurReg('password')" name="regPassword" [type]="showRegPw() ? 'text' : 'password'" minlength="6" required placeholder="Create a password (at least 6 characters)" />
                <button class="pw-toggle" type="button" (click)="showRegPw.set(!showRegPw())" [attr.aria-label]="showRegPw() ? 'Hide password' : 'Show password'" [attr.aria-pressed]="!showRegPw()" [disabled]="busy()">
                  <svg *ngIf="!showRegPw()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg *ngIf="showRegPw()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                </button>
              </div>
              <small class="field-warn" *ngIf="fieldError('password')">{{fieldError('password')}}</small>
            </div>
            <div class="auth-row three">
              <div class="auth-field"><label>Course</label><select [(ngModel)]="reg.course" name="course"><option *ngFor="let c of courses" [value]="c">{{c}}</option></select></div>
              <div class="auth-field"><label>Year Level</label><select [(ngModel)]="reg.yearLevel" name="yearLevel"><option *ngFor="let y of years" [value]="y">{{y}}</option></select></div>
              <div class="auth-field"><label>Section</label><select [(ngModel)]="reg.section" name="section"><option *ngFor="let s of sections" [value]="s">{{s}}</option></select></div>
            </div>
            <p class="error" *ngIf="error()">{{error()}}</p>
            <p class="success" *ngIf="success()">{{success()}}</p>
            <button class="auth-submit" type="submit" [disabled]="busy()">{{busy() ? 'Creating...' : 'Create account'}}</button>
          </form>
          <p class="auth-sub auth-bottom">Already have an account? <button type="button" class="link-btn" (click)="openLogin()">Log in</button>.</p>
        </ng-container>

        <ng-container *ngIf="showForgot()">
          <h1>Reset password</h1>
          <p class="auth-sub">Enter your Gmail or @student.edu.ph email (or your 10-digit Student ID) and we'll send a password reset link to your email account.</p>
          <form class="auth-form" (ngSubmit)="sendReset()">
            <div class="auth-field"><label>Gmail or Student ID</label><input [(ngModel)]="forgotEmail" name="forgotEmail" type="text" required placeholder="you@gmail.com or 10-digit Student ID" /></div>
            <p class="error" *ngIf="error()">{{error()}}</p>
            <p class="success" *ngIf="success()">{{success()}}</p>
            <button class="auth-submit" type="submit" [disabled]="busy()">{{busy() ? 'Sending...' : 'Send reset email'}}</button>
          </form>
          <div class="auth-back"><button class="link-btn" (click)="openLogin()">← Back to sign in</button></div>
        </ng-container>

        <ng-container *ngIf="showForgotId()">
          <h1>Find your Student ID</h1>
          <p class="auth-sub">Enter your Gmail or @student.edu.ph email and we'll email your Student ID to your Gmail.</p>
          <form class="auth-form" (ngSubmit)="sendStudentIdReminder()">
            <div class="auth-field"><label>Gmail or Student Email</label><input [(ngModel)]="forgotIdEmail" name="forgotIdEmail" type="email" required placeholder="you@gmail.com or name@student.edu.ph" /></div>
            <p class="error" *ngIf="error()">{{error()}}</p>
            <button class="auth-submit" type="submit" [disabled]="busy()">{{busy() ? 'Sending...' : 'Email my Student ID'}}</button>
          </form>
          <div class="auth-back"><button class="link-btn" (click)="openLogin()">← Back to sign in</button></div>
        </ng-container>

        <ng-container *ngIf="showForgotAdminId()">
          <div class="auth-badge">🛡️ Admin portal</div>
          <h1>Find your Admin ID</h1>
          <p class="auth-sub">Enter the email you use to sign in as an administrator and we'll email your 10-digit Admin ID to it.</p>
          <form class="auth-form" (ngSubmit)="sendAdminIdReminder()">
            <div class="auth-field"><label>Admin email</label><input [(ngModel)]="forgotAdminIdEmail" name="forgotAdminIdEmail" type="email" required placeholder="you@example.com" /></div>
            <p class="error" *ngIf="error()">{{error()}}</p>
            <button class="auth-submit" type="submit" [disabled]="busy()">{{busy() ? 'Sending...' : 'Email my Admin ID'}}</button>
          </form>
          <div class="auth-back"><button class="link-btn" (click)="openLogin()">← Back to sign in</button></div>
        </ng-container>

        <ng-container *ngIf="googleAccount()">
          <h1>Account created</h1>
          <p class="auth-sub">Welcome to AcadSync! We generated your Student ID and linked it to your Google account.</p>
          <div class="id-reveal">
            <span>Your Student ID</span>
            <strong>{{googleAccount()!.studentId}}</strong>
          </div>
          <p class="auth-sub" *ngIf="googleAccount()!.emailSent">We emailed it to <strong>{{googleAccount()!.email}}</strong>. You can also sign in with Google anytime.</p>
          <p class="error" *ngIf="!googleAccount()!.emailSent">We could not email the ID right now. Save the ID above and contact the administrator if needed.</p>
          <button class="auth-submit" type="button" (click)="continueAfterGoogle()">Continue to dashboard</button>
        </ng-container>

        <ng-container *ngIf="auth.googleLinkPrompt() as gl">
          <h1>Connect your Google account</h1>
          <p class="auth-sub">Your Gmail <strong>{{gl.email}}</strong> is already linked to Student ID <strong>{{gl.studentId}}</strong>. Enter your password once to connect Google. After this, "Continue with Google" signs you in directly.</p>
          <form class="auth-form" (ngSubmit)="linkGoogle()">
            <div class="auth-field"><label>Password</label><input [(ngModel)]="googleLinkPw" name="googleLinkPw" type="password" required placeholder="Enter your account password" /></div>
            <p class="error" *ngIf="error()">{{error()}}</p>
            <button class="auth-submit" type="submit" [disabled]="busy()">{{busy() ? 'Connecting...' : 'Connect Google & sign in'}}</button>
          </form>
          <div class="auth-back"><button class="link-btn" type="button" (click)="cancelGoogleLink()" [disabled]="busy()">← Back to sign in</button></div>
        </ng-container>

        <ng-container *ngIf="showCompleteProfile()">
          <h1>Complete your profile</h1>
          <p class="auth-sub">Your Google account was verified. Add your student details and we’ll generate your Student ID and email it to you.</p>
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
    .toast { position:fixed; top:1.1rem; left:50%; transform:translateX(-50%); z-index:300; display:flex; align-items:flex-start; gap:.7rem; width:fit-content; max-width:min(640px, calc(100vw - 2rem)); padding:.85rem 1rem; border-radius:14px; background:#ecfdf5; border:1px solid #a7f3d0; color:#065f46; box-shadow:0 18px 40px rgba(6,78,59,.18); animation:toast-in .28s ease; }
    .toast p { margin:0; font-size:.92rem; line-height:1.45; }
    .toast-icon { flex:0 0 auto; width:22px; height:22px; border-radius:50%; background:#10b981; color:#fff; display:grid; place-items:center; font-size:.8rem; font-weight:800; }
    .toast-close { background:none; border:0; color:#047857; font-size:1.15rem; line-height:1; cursor:pointer; padding:0 .1rem; transition:color .18s ease, transform .18s ease; }
    .toast-close:hover { color:#065f46; transform:scale(1.06); }
    @keyframes toast-in { from { opacity:0; transform:translate(-50%,-12px); } to { opacity:1; transform:translate(-50%,0); } }
    .auth-left { position:relative; overflow:hidden; padding:clamp(1.5rem,3vw,2.75rem); display:flex; flex-direction:column; color:#fff; isolation:isolate; animation:brandIn .6s cubic-bezier(.22,.61,.36,1) both;
      background:
        radial-gradient(circle at 78% 10%, rgba(14,165,233,.30), transparent 28%),
        linear-gradient(135deg, rgba(5,18,48,.94) 0%, rgba(12,42,100,.88) 34%, rgba(20,74,170,.78) 68%, rgba(14,116,195,.66) 100%),
        url('/auth-bg.jpg') center / cover no-repeat,
        #061634; }
    .auth-left::before { content:''; position:absolute; inset:-14%; z-index:0; pointer-events:none;
      background:
        radial-gradient(ellipse at 78% 18%, rgba(34,211,238,.22), transparent 42%),
        radial-gradient(ellipse at 18% 82%, rgba(37,99,235,.32), transparent 46%),
        linear-gradient(115deg, transparent 0%, rgba(125,211,252,.10) 46%, rgba(37,99,235,.22) 72%, rgba(8,47,115,.10) 100%);
      animation:brandDrift 20s ease-in-out infinite alternate; }
    .auth-left::after { content:''; position:absolute; inset:0; z-index:0; pointer-events:none;
      background:linear-gradient(180deg, rgba(3,12,34,.30) 0%, transparent 25%, transparent 68%, rgba(3,12,34,.46) 100%);
      box-shadow:inset 0 0 140px rgba(2,12,38,.55); }
    .auth-brand-ambience { position:absolute; inset:0; z-index:1; pointer-events:none; overflow:hidden; }
    .auth-grid-pattern { position:absolute; inset:0; opacity:.22;
      background-image:linear-gradient(rgba(147,197,253,.18) 1px, transparent 1px), linear-gradient(90deg, rgba(147,197,253,.18) 1px, transparent 1px);
      background-size:64px 64px; transform:perspective(720px) rotateX(58deg) scale(1.7); transform-origin:bottom center; top:auto; height:46%; bottom:-16%;
      -webkit-mask-image:linear-gradient(to top, #000 5%, transparent 85%); mask-image:linear-gradient(to top, #000 5%, transparent 85%); }
    .auth-glow-orb { position:absolute; display:block; border-radius:50%; filter:blur(2px); }
    .auth-glow-orb-one { width:280px; height:280px; left:-110px; top:12%; background:radial-gradient(circle, rgba(56,189,248,.32), rgba(14,165,233,.10) 48%, transparent 72%); }
    .auth-glow-orb-two { width:340px; height:340px; right:-150px; bottom:6%; background:radial-gradient(circle, rgba(37,99,235,.34), rgba(99,102,241,.10) 50%, transparent 74%); }
    .auth-ring { position:absolute; display:block; border-radius:50%; border:1px solid rgba(186,230,253,.18); }
    .auth-ring-one { width:360px; height:360px; left:-120px; bottom:-110px; }
    .auth-ring-two { width:220px; height:220px; right:-70px; top:8%; border-color:rgba(103,232,249,.16); }
    .auth-line-art { position:absolute; display:block; width:220px; height:220px; opacity:.35; transform:rotate(32deg);
      background:linear-gradient(135deg, rgba(125,211,252,.42) 0 1px, transparent 1px 100%) 0 0 / 26px 26px;
      -webkit-mask-image:linear-gradient(120deg, transparent, #000 40%, transparent 80%); mask-image:linear-gradient(120deg, transparent, #000 40%, transparent 80%); }
    .auth-line-art-one { top:10%; right:8%; }
    .auth-line-art-two { bottom:10%; left:12%; transform:rotate(-18deg); opacity:.22; }
    .auth-dot-field { position:absolute; right:12%; bottom:18%; width:160px; height:100px; opacity:.28;
      background-image:radial-gradient(rgba(224,242,254,.8) 1.2px, transparent 1.2px); background-size:18px 18px;
      -webkit-mask-image:linear-gradient(90deg, transparent, #000 30%, transparent 90%); mask-image:linear-gradient(90deg, transparent, #000 30%, transparent 90%); }
    .auth-hero { position:relative; z-index:2; flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:clamp(.9rem,2vh,1.35rem); padding:clamp(1.6rem,5vh,4rem) 0 1.25rem; text-align:center; }
    .auth-logo-stage { position:relative; display:grid; place-items:center; width:clamp(190px,18vw,252px); aspect-ratio:1; isolation:isolate; flex:0 0 auto; animation:logoStageIn .7s .05s cubic-bezier(.22,.61,.36,1) both; }
    .auth-logo-stage::before { content:''; position:absolute; inset:5%; border-radius:36%; background:radial-gradient(circle at 50% 42%, rgba(125,211,252,.48), rgba(37,99,235,.18) 55%, transparent 74%); filter:blur(16px); z-index:-2; }
    .auth-logo-halo { position:absolute; inset:9%; border-radius:34%; border:1px solid rgba(186,230,253,.38); box-shadow:inset 0 0 26px rgba(125,211,252,.16), 0 0 36px rgba(14,165,233,.20); z-index:-1; }
    .auth-logo-orbit { position:absolute; inset:1%; border-radius:42% 58% 46% 54% / 52% 44% 56% 48%; border:1px solid rgba(224,242,254,.24); transform:rotate(-18deg); z-index:-1; animation:logoOrbit 14s ease-in-out infinite alternate; }
    .auth-logo-glass { position:absolute; inset:15%; border-radius:30%; background:linear-gradient(150deg, rgba(255,255,255,.20), rgba(125,211,252,.08) 45%, rgba(37,99,235,.12)); border:1px solid rgba(255,255,255,.28); box-shadow:inset 0 1px 1px rgba(255,255,255,.38), 0 18px 42px rgba(2,20,60,.28); backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px); z-index:-1; }
    .auth-hero-logo { position:relative; z-index:1; height:clamp(138px,13.5vw,190px); width:auto; max-width:90%; object-fit:contain; filter:drop-shadow(0 18px 32px rgba(2,20,60,.55)) drop-shadow(0 0 22px rgba(34,211,238,.28)); animation:logoIn .65s .12s cubic-bezier(.22,.61,.36,1) both, logoFloat 8s ease-in-out 1s infinite; }
    .auth-brand-copy { display:flex; flex-direction:column; align-items:center; gap:.35rem; }
    .auth-brand-kicker { font-family:var(--font-display); font-size:clamp(.62rem,.78vw,.74rem); font-weight:700; letter-spacing:.24em; text-transform:uppercase; color:rgba(186,230,253,.82); text-shadow:0 2px 12px rgba(2,20,60,.38); animation:quoteIn .6s .16s cubic-bezier(.22,.61,.36,1) both; }
    .auth-hero-title { font-family:var(--font-display); font-size:clamp(2.75rem,4.4vw,4.4rem); font-weight:800; line-height:1; letter-spacing:-.035em; background:linear-gradient(120deg,#ffffff 0%,#e0f2fe 26%,#7dd3fc 58%,#22d3ee 100%); background-size:200% auto; -webkit-background-clip:text; background-clip:text; color:transparent; filter:drop-shadow(0 6px 24px rgba(2,20,60,.44)); animation:titleIn .7s .22s cubic-bezier(.22,.61,.36,1) both, titleShimmer 12s linear 1.2s infinite; }
    .auth-brand-rule { width:min(220px,60%); height:1px; margin-top:.25rem; background:linear-gradient(90deg, transparent, rgba(125,211,252,.78), transparent); box-shadow:0 0 12px rgba(34,211,238,.35); animation:quoteIn .6s .3s cubic-bezier(.22,.61,.36,1) both; }
    .auth-quote { position:relative; margin:.15rem 0 0; max-width:40ch; text-align:center; font-family:var(--font-display); font-weight:500; font-style:italic; font-size:clamp(.98rem,1.15vw,1.12rem); line-height:1.72; letter-spacing:-.01em; color:rgba(255,255,255,.9); text-shadow:0 2px 14px rgba(2,20,60,.42); animation:quoteIn .7s .28s cubic-bezier(.22,.61,.36,1) both; }
    .auth-quote-mark { position:relative; display:inline-block; font-family:Georgia, 'Times New Roman', serif; font-style:normal; font-size:1.8em; line-height:0; vertical-align:-.28em; color:rgba(103,232,249,.78); text-shadow:0 0 18px rgba(34,211,238,.45); }
    .auth-quote-mark:first-child { margin-right:.12em; }
    .auth-quote-mark-end { margin-left:.12em; vertical-align:-.42em; }
    .auth-left-bottom { position:relative; z-index:2; display:flex; align-items:center; gap:.9rem; margin-top:auto; padding:1.15rem 1.3rem; border:1px solid rgba(186,230,253,.22); border-radius:18px; background:linear-gradient(120deg, rgba(8,35,83,.42), rgba(14,116,195,.16)); box-shadow:0 18px 42px rgba(2,12,38,.22), inset 0 1px 0 rgba(255,255,255,.10); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); }
    .auth-tagline-mark { display:grid; place-items:center; flex:0 0 auto; width:32px; height:32px; border-radius:50%; font-size:.82rem; color:#bae6fd; background:rgba(14,165,233,.2); border:1px solid rgba(125,211,252,.36); box-shadow:0 0 18px rgba(34,211,238,.18); }
    .auth-left-bottom h2 { font-family:var(--font-display); font-size:clamp(1.28rem,1.72vw,1.78rem); font-weight:700; line-height:1.18; margin:0; letter-spacing:-.02em; color:rgba(255,255,255,.96); text-shadow:0 3px 14px rgba(2,20,60,.35); animation:quoteIn .7s .36s cubic-bezier(.22,.61,.36,1) both; }

    .auth-right { display:grid; place-items:center; padding:3rem 2rem; background:#F5F6F8; }
    .auth-form-wrap { width:min(340px,100%); padding:0; background:transparent; border:none; box-shadow:none; backdrop-filter:none; -webkit-backdrop-filter:none; animation:none; transition:none; }
    .auth-form-wrap::before { display:none; }
    .auth-form-wrap h1 { font-size:clamp(2.1rem,2.7vw,2.8rem); margin:0 0 .55rem; letter-spacing:-.03em; color:#0f172a; }
    .auth-sub { color:#5f6f82; margin:0 0 1.75rem; font-size:1.02rem; }
    .id-reveal { display:flex; flex-direction:column; gap:.3rem; margin:0 0 1.1rem; padding:1rem 1.15rem; border-radius:14px; border:1.5px solid #2563eb; background:#eff6ff; }
    .id-reveal span { font-size:.68rem; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:#3b82f6; }
    .id-reveal strong { font-size:1.5rem; letter-spacing:.06em; color:#1d4ed8; }
    .auth-bottom { margin:1.1rem 0 0; padding-top:1rem; border-top:1px solid #e4edf9; text-align:center; font-size:.95rem; }
    .google-btn { width:100%; display:flex; align-items:center; justify-content:center; gap:.65rem; padding:.95rem 1.1rem; border-radius:12px; border:1px solid #a0aec0; background:#fff; color:#1e293b; font-weight:600; font-size:.98rem; transition:transform .18s ease, border-color .18s ease, background .18s ease; }
    .google-btn:hover:not(:disabled) { transform:translateY(-1px); border-color:#7f8c8d; background:#f8f9fa; }
    .google-btn:active:not(:disabled) { transform:translateY(0); }
    .google-btn:disabled { opacity:.65; cursor:progress; }
    .google-btn svg { width:18px; height:18px; }
    .signin-btn { width:100%; padding:.95rem 1.1rem; border-radius:10px; background:#214C9A; color:#fff; font-weight:700; font-size:1rem; border:none; cursor:pointer; transition:transform .18s ease, background .18s ease; }
    .signin-btn:hover:not(:disabled) { background:#1e438e; transform:translateY(-1px); }
    .signin-btn:active:not(:disabled) { transform:translateY(0); }
    .signin-btn:disabled { opacity:.65; cursor:progress; }

    .auth-submit { display:flex; align-items:center; justify-content:center; gap:.55rem; width:100%; padding:.85rem 1.25rem; border-radius:12px; border:0; color:#fff; font-weight:700; font-size:1.05rem; background:linear-gradient(135deg,#2563eb,#1d4ed8); box-shadow:0 8px 20px rgba(37,99,235,.28); transition:transform .18s ease, box-shadow .2s ease; }
    .auth-submit:hover:not(:disabled) { transform:translateY(-1px); box-shadow:0 12px 24px rgba(37,99,235,.32); }
    .auth-submit:active:not(:disabled) { transform:translateY(0) scale(.995); box-shadow:0 6px 14px rgba(37,99,235,.24); }
    .auth-submit:disabled { opacity:.7; cursor:progress; }
    .auth-submit:disabled::before { content:''; flex:0 0 auto; width:14px; height:14px; border:2px solid rgba(255,255,255,.4); border-top-color:#fff; border-radius:50%; animation:spin .65s linear infinite; }

    .auth-alt { width:100%; margin-top:.6rem; padding:.7rem 1rem; border-radius:10px; border:1px solid #e2e8f0; background:rgba(255,255,255,.72); color:#2563eb; font-weight:600; font-size:.95rem; transition:transform .18s ease, border-color .18s ease, background .18s ease; }
    .auth-alt:hover:not(:disabled) { transform:translateY(-1px); border-color:#bfdbfe; background:#f8faff; }
    .auth-alt:active:not(:disabled) { transform:translateY(0); }
    .auth-divider { display:flex; align-items:center; gap:.5rem; margin:1rem 0; color:#9ca3af; font-size:.82rem; }
    .auth-divider::before, .auth-divider::after { content:''; flex:1; height:1px; background:#e2e8f0; }
    .auth-form { display:flex; flex-direction:column; gap:1.05rem; }
    .auth-row { display:grid; grid-template-columns:1fr 1fr; gap:.9rem; }
    .auth-row.three { grid-template-columns:1.5fr 1fr .8fr; }
    .auth-field { display:flex; flex-direction:column; gap:.4rem; }
    .auth-field label { font-size:.88rem; font-weight:700; color:#334155; }
    .auth-field input, .auth-field select { width:100%; padding:.85rem 1rem; border-radius:10px; border:1px solid #d1d5db; background:#fff; color:#182230; font-size:1rem; transition:border-color .18s ease, box-shadow .18s ease, background-color .18s ease; }
    .auth-field input:hover, .auth-field select:hover { border-color:#9ca3af; }
    .auth-field input:focus, .auth-field select:focus { outline:none; border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,.10); }
    .auth-page.register-mode .auth-field:not(.invalid) input:user-valid:not(:focus) { border-color:#9ed7b6; }
    .auth-field.invalid input, .auth-field.invalid select { border-color:#dc2626; background:#fff5f5; }
    .auth-field.invalid input:focus, .auth-field.invalid select:focus { outline:none; border-color:#dc2626; box-shadow:0 0 0 4px rgba(220,38,38,.13); }
    .field-warn { color:#dc2626; font-size:.78rem; font-weight:600; line-height:1.4; animation:messageIn .22s ease both; }
    .auth-section-title { display:flex; align-items:center; gap:.6rem; margin:.2rem 0 1.1rem; font-size:.72rem; font-weight:800; letter-spacing:.12em; text-transform:uppercase; color:#2563eb; }
    .auth-section-title::after { content:''; flex:1; height:1px; background:#dbe5f0; }
    .auth-forgot { display:flex; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:.5rem; margin:-.05rem 0 .1rem; font-size:.8rem; }
    .auth-forgot .link-btn { font-size:.8rem; font-weight:600; line-height:1.2; }
    .forgot-sep { color:#9fb0c6; font-size:.75rem; line-height:1; }
    .auth-submit { display:flex; align-items:center; justify-content:center; gap:.55rem; width:100%; padding:1rem 1.1rem; border-radius:14px; border:0; color:#fff; font-weight:700; font-size:1.02rem; background:linear-gradient(135deg,#2563eb,#1d4ed8); box-shadow:0 10px 24px rgba(37,99,235,.28); transition:transform .18s ease, box-shadow .2s ease, filter .2s ease; }
    .auth-submit:hover:not(:disabled) { transform:translateY(-1px); filter:brightness(1.05); box-shadow:0 14px 30px rgba(37,99,235,.32); }
    .auth-submit:active:not(:disabled) { transform:translateY(0) scale(.995); box-shadow:0 8px 18px rgba(37,99,235,.26); }
    .auth-submit:disabled { opacity:.7; cursor:progress; }
    .auth-submit:disabled::before { content:''; flex:0 0 auto; width:15px; height:15px; border:2px solid rgba(255,255,255,.4); border-top-color:#fff; border-radius:50%; animation:spin .65s linear infinite; }
    .auth-alt { width:100%; margin-top:.85rem; padding:.9rem 1.1rem; border-radius:14px; border:1px solid #c3d5f0; background:rgba(255,255,255,.72); color:#1d4ed8; font-weight:700; font-size:1rem; transition:transform .18s ease, background .18s ease, border-color .18s ease, box-shadow .18s ease; }
    .auth-alt:hover:not(:disabled) { transform:translateY(-1px); background:#eff6ff; border-color:#93c5fd; box-shadow:0 6px 14px rgba(37,99,235,.12); }
    .auth-alt:active:not(:disabled) { transform:translateY(0); }
    .auth-divider { display:flex; align-items:center; gap:.5rem; margin:1rem 0; color:#9ca3af; font-size:.82rem; }
    .auth-divider::before, .auth-divider::after { content:''; flex:1; height:1px; background:#e2e8f0; }
    .auth-page .pw-toggle { transition:background .18s ease, color .18s ease, transform .18s ease; }
    .auth-page .pw-toggle svg { animation:iconFade .18s ease both; }
    .auth-page .pw-toggle:hover:not(:disabled) { background:#eef4ff; color:#2563eb; }
    .auth-page .pw-toggle:active:not(:disabled) { transform:translateY(-50%) scale(.94); }
    .auth-page .link-btn { transition:color .18s ease; }
    .auth-page .link-btn:hover { color:#1d4ed8; }
    .auth-page .error, .auth-page .success { animation:messageIn .22s ease both; }
    .auth-badge { display:inline-flex; align-items:center; gap:.4rem; padding:.35rem .7rem; border-radius:999px; background:#eff6ff; border:1px solid #bfdbfe; color:#1d4ed8; font-size:.72rem; font-weight:800; letter-spacing:.06em; text-transform:uppercase; margin-bottom:.85rem; }
    .auth-page { animation:authFade .4s ease both; }
    @keyframes authFade { from { opacity:0 } to { opacity:1 } }
    @keyframes brandIn { from { opacity:0; transform:translateX(-18px) } to { opacity:1; transform:none } }
    @keyframes cardIn { from { opacity:0; transform:translateY(18px) } to { opacity:1; transform:none } }
    @keyframes logoStageIn { from { opacity:0; transform:translateY(12px) scale(.94) } to { opacity:1; transform:none } }
    @keyframes logoIn { from { opacity:0; transform:translateY(10px) scale(.94) } to { opacity:1; transform:none } }
    @keyframes logoFloat { 0%, 100% { transform:translateY(0) } 50% { transform:translateY(-5px) } }
    @keyframes logoOrbit { from { transform:rotate(-18deg) } to { transform:rotate(10deg) } }
    @keyframes titleIn { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:none } }
    @keyframes titleShimmer { 0%, 100% { background-position:0% 50% } 50% { background-position:100% 50% } }
    @keyframes quoteIn { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:none } }
    @keyframes brandDrift { from { transform:translate3d(-2%,0,0) } to { transform:translate3d(2%,0,0) } }
    @keyframes panelInLeft { from { opacity:0; transform:translateX(-18px) } to { opacity:1; transform:none } }
    @keyframes panelInRight { from { opacity:0; transform:translateX(18px) } to { opacity:1; transform:none } }
    @keyframes contentFade { from { opacity:0 } to { opacity:1 } }
    @keyframes iconFade { from { opacity:0; transform:scale(.9) } to { opacity:1; transform:none } }
    @keyframes messageIn { from { opacity:0; transform:translateY(-4px) } to { opacity:1; transform:none } }
    @keyframes spin { to { transform:rotate(360deg) } }
    @media (prefers-reduced-motion: reduce) {
      .auth-page, .auth-left, .auth-left::before, .auth-left::after, .auth-brand-ambience, .auth-logo-stage, .auth-logo-orbit, .auth-hero-logo, .auth-brand-kicker, .auth-brand-rule, .auth-hero-title, .auth-quote, .auth-tagline-mark, .auth-left-bottom h2,
      .auth-form-wrap, .auth-panel, .auth-panel > *, .toast, .field-warn, .auth-page .error, .auth-page .success { animation:none !important; }
      .auth-page *, .auth-page *::before, .auth-page *::after { transition-duration:.01ms !important; }
      .auth-submit:disabled::before { animation:none !important; display:none; }
    }
    .auth-back { margin-top:1.25rem; }
    .redirect-btn { background:#eff6ff; border:1px dashed #93c5fd; color:#1d4ed8; border-radius:10px; padding:.65rem .8rem; font-weight:600; font-size:.85rem; transition:transform .18s ease, background .18s ease, border-color .18s ease; }
    .redirect-btn:hover:not(:disabled) { transform:translateY(-1px); background:#dbeafe; }
    .redirect-btn:active:not(:disabled) { transform:translateY(0); }
    .link-btn { background:none; border:0; color:#2563eb; font-weight:700; padding:0; cursor:pointer; font-size:inherit; }
    .link-btn:hover { text-decoration:underline; }
    /* ===== Register mode: compact, no page scroll ===== */
    .auth-page.register-mode { overflow:hidden; }
    .auth-page.register-mode .auth-right { padding:1.5rem 1.75rem; }
    .auth-page.register-mode .auth-form-wrap { width:min(660px,100%); padding:1.6rem 2rem; }
    .auth-page.register-mode .auth-form-wrap h1 { font-size:clamp(1.65rem,2vw,2rem); margin:0 0 .25rem; }
    .auth-page.register-mode .auth-section-title { margin:.1rem 0 .7rem; }
    .auth-page.register-mode .auth-sub { margin:0 0 .9rem; font-size:.92rem; }
    .auth-page.register-mode .auth-form { gap:.6rem; }
    .auth-page.register-mode .auth-row { gap:.7rem; }
    .auth-page.register-mode .auth-field { gap:.24rem; }
    .auth-page.register-mode .auth-field label { font-size:.78rem; }
    .auth-page.register-mode .auth-field input,
    .auth-page.register-mode .auth-field select { padding:.55rem .8rem; border-radius:10px; font-size:.92rem; }
    .auth-page.register-mode .auth-submit { padding:.72rem 1rem; border-radius:12px; font-size:.95rem; }
    .auth-page.register-mode .auth-bottom { margin-top:.8rem; padding-top:.7rem; font-size:.9rem; }
    .auth-page.register-mode .auth-divider { margin:.85rem 0; font-size:.78rem; }
    .auth-page.register-mode .google-btn { padding:.68rem 1rem; border-radius:11px; font-size:.92rem; }
    /* ===== Login mode: compact, no page scroll ===== */
    .auth-page.login-mode { overflow:hidden; }
    .auth-page.login-mode .auth-right { padding:1.5rem 1.75rem; }
    .auth-page.login-mode .auth-form-wrap { width:min(480px,100%); padding:1.7rem 2rem; }
    .auth-page.login-mode .auth-form-wrap h1 { font-size:clamp(1.7rem,2vw,2rem); margin:0 0 .3rem; }
    .auth-page.login-mode .auth-sub { margin:0 0 .9rem; font-size:.92rem; }
    .auth-page.login-mode .auth-badge { margin-bottom:.55rem; }
    .auth-page.login-mode .google-btn { padding:.7rem 1rem; border-radius:11px; font-size:.92rem; }
    .auth-page.login-mode .auth-divider { margin:.8rem 0; font-size:.8rem; }
    .auth-page.login-mode .auth-form { gap:.6rem; }
    .auth-page.login-mode .auth-field { gap:.24rem; }
    .auth-page.login-mode .auth-field label { font-size:.8rem; }
    .auth-page.login-mode .auth-field input,
    .auth-page.login-mode .auth-field select { padding:.6rem .85rem; border-radius:10px; font-size:.94rem; }
    .auth-page.login-mode .auth-forgot { margin:.05rem 0 .1rem; }
    .auth-page.login-mode .auth-submit { padding:.78rem 1rem; border-radius:12px; font-size:.95rem; }
    .auth-page.login-mode .auth-alt { margin-top:.6rem; padding:.7rem 1rem; border-radius:12px; font-size:.95rem; }

    /* ===== Login panel style ===== */
    .auth-page.login-mode .auth-right { background:linear-gradient(160deg,#ffffff 0%,#f3f7fd 55%,#eaf1fb 100%); }
    .auth-page.login-mode .login-panel h1 { font-size:clamp(1.9rem,2.4vw,2.25rem); font-weight:800; letter-spacing:-.03em; margin:0 0 .45rem; color:#0b1a3a; text-align:center; }
    .auth-page.login-mode .login-panel .login-sub { margin:0 0 1.55rem; font-size:.95rem; color:#5b6b82; text-align:center; }
    .auth-page.login-mode .login-panel .login-form { gap:.95rem; }
    .auth-page.login-mode .login-panel .auth-field { gap:.4rem; }
    .auth-page.login-mode .login-panel .auth-field label { font-size:.86rem; font-weight:700; color:#15233d; }
    .auth-page.login-mode .login-panel .input-wrap { position:relative; display:block; }
    .auth-page.login-mode .login-panel .input-ico { position:absolute; left:.9rem; top:50%; transform:translateY(-50%); width:18px; height:18px; fill:none; stroke:#64748b; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; pointer-events:none; z-index:1; }
    .auth-page.login-mode .login-panel .input-wrap input { width:100%; height:48px; padding:0 1rem 0 2.75rem; border:1px solid #d6dfeb; border-radius:10px; background:#fff; font-size:.92rem; color:#16233d; }
    .auth-page.login-mode .login-panel .pw-field > input { padding-right:2.75rem; }
    .auth-page.login-mode .login-panel .input-wrap input::placeholder { color:#8c99ab; }
    .auth-page.login-mode .login-panel .input-wrap input:hover { border-color:#aebed4; }
    .auth-page.login-mode .login-panel .input-wrap input:focus { outline:none; border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,.14); }
    .auth-page.login-mode .login-panel .pw-toggle { color:#64748b; }
    .auth-page.login-mode .login-panel .login-forgot { justify-content:flex-start; gap:.55rem; margin:0; }
    .auth-page.login-mode .login-panel .forgot-link { background:none; border:0; padding:0; color:#2563eb; font:inherit; font-size:.86rem; font-weight:600; cursor:pointer; }
    .auth-page.login-mode .login-panel .forgot-link:hover { text-decoration:underline; }
    .auth-page.login-mode .login-panel .forgot-sep { color:#94a3b8; }
    .auth-page.login-mode .login-panel .signin-btn { display:flex; align-items:center; justify-content:center; gap:.5rem; height:52px; padding:0 1rem; margin-top:.15rem; border-radius:10px; border:0; background:linear-gradient(180deg,#2563eb 0%,#1d4ed8 100%); color:#fff; font-size:1.02rem; font-weight:700; cursor:pointer; box-shadow:0 10px 22px rgba(29,78,216,.28); transition:filter .18s ease, transform .18s ease, box-shadow .18s ease; }
    .auth-page.login-mode .login-panel .signin-btn:hover:not(:disabled) { filter:brightness(1.06); transform:translateY(-1px); box-shadow:0 12px 26px rgba(29,78,216,.32); }
    .auth-page.login-mode .login-panel .signin-btn:active:not(:disabled) { transform:translateY(0); }
    .auth-page.login-mode .login-panel .signin-btn:disabled { opacity:.7; cursor:progress; }
    .auth-page.login-mode .login-panel .signin-arrow { width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    .auth-page.login-mode .login-panel .auth-divider { margin:1.15rem 0; color:#8b97a8; font-size:.76rem; font-weight:600; letter-spacing:.06em; }
    .auth-page.login-mode .login-panel .auth-divider::before, .login-panel .auth-divider::after { background:#dbe3ee; }
    .auth-page.login-mode .login-panel .google-btn { height:50px; padding:0 1rem; border-radius:10px; border:1.5px solid #3b82f6; background:#fff; color:#0f1e36; font-weight:700; font-size:.95rem; box-shadow:none; }
    .auth-page.login-mode .login-panel .google-btn:hover:not(:disabled) { background:#f5f9ff; border-color:#2563eb; transform:translateY(-1px); }
    .auth-page.login-mode .login-panel .signup-link { margin:1.1rem 0 0; text-align:center; font-size:.92rem; color:#334155; }
    .auth-page.login-mode .login-panel .signup-link a { color:#2563eb; font-weight:700; text-decoration:none; }
    .auth-page.login-mode .login-panel .signup-link a:hover { text-decoration:underline; }
    .auth-page.login-mode .login-panel .error { margin-top:.15rem; }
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
      .auth-page.register-mode .auth-hero { flex-direction:row; gap:.7rem; padding:0; justify-content:flex-start; text-align:left; }
      .auth-page.register-mode .auth-quote { display:none; }
      .auth-page.register-mode .auth-brand-kicker, .auth-page.register-mode .auth-brand-rule { display:none; }
      .auth-page.register-mode .auth-logo-stage { width:auto; aspect-ratio:auto; }
      .auth-page.register-mode .auth-logo-stage::before, .auth-page.register-mode .auth-logo-halo, .auth-page.register-mode .auth-logo-orbit, .auth-page.register-mode .auth-logo-glass { display:none; }
      .auth-page.register-mode .auth-hero-logo { height:44px; max-width:none; }
      .auth-page.register-mode .auth-hero-title { font-size:1.45rem; }
      .auth-page.register-mode .auth-left-bottom { display:none; }
      .auth-page.register-mode .auth-right { padding:1rem 1.25rem 1.25rem; align-items:start; }
      .auth-page.register-mode .auth-form-wrap { width:min(560px,100%); padding:1.5rem 1.35rem; border-radius:20px; }
      .auth-page.register-mode .auth-row { grid-template-columns:1fr 1fr; }
      .auth-page.register-mode .auth-row.three .auth-field:last-child { grid-column:1 / -1; }
      .auth-page.login-mode .auth-left { min-height:0; padding:1rem 1.25rem; }
      .auth-page.login-mode .auth-hero { flex-direction:row; gap:.7rem; padding:0; justify-content:flex-start; text-align:left; }
      .auth-page.login-mode .auth-quote { display:none; }
      .auth-page.login-mode .auth-brand-kicker, .auth-page.login-mode .auth-brand-rule { display:none; }
      .auth-page.login-mode .auth-logo-stage { width:auto; aspect-ratio:auto; }
      .auth-page.login-mode .auth-logo-stage::before, .auth-page.login-mode .auth-logo-halo, .auth-page.login-mode .auth-logo-orbit, .auth-page.login-mode .auth-logo-glass { display:none; }
      .auth-page.login-mode .auth-hero-logo { height:44px; max-width:none; }
      .auth-page.login-mode .auth-hero-title { font-size:1.45rem; }
      .auth-page.login-mode .auth-left-bottom { display:none; }
      .auth-page.login-mode .auth-right { padding:1rem 1.25rem 1.25rem; align-items:start; }
      .auth-page.login-mode .auth-form-wrap { width:min(480px,100%); padding:1.4rem 1.35rem; border-radius:20px; }
    }
    @media (max-height: 820px) {
      .auth-page.register-mode .auth-right { padding:1rem 1.5rem; }
      .auth-page.register-mode .auth-form-wrap { padding:1.15rem 1.8rem; }
      .auth-page.register-mode .auth-form-wrap h1 { font-size:1.6rem; margin-bottom:.2rem; }
      .auth-page.register-mode .auth-section-title { margin:.05rem 0 .55rem; }
      .auth-page.register-mode .auth-form { gap:.5rem; }
      .auth-page.register-mode .auth-row { gap:.6rem; }
      .auth-page.register-mode .auth-field { gap:.2rem; }
      .auth-page.register-mode .auth-field input,
      .auth-page.register-mode .auth-field select { padding:.5rem .78rem; font-size:.9rem; }
      .auth-page.register-mode .auth-submit { padding:.65rem 1rem; }
      .auth-page.register-mode .auth-bottom { margin-top:.6rem; padding-top:.55rem; }
      .auth-page.register-mode .field-warn { font-size:.72rem; line-height:1.25; }
      .auth-page.login-mode .auth-right { padding:1rem 1.5rem; }
      .auth-page.login-mode .auth-form-wrap { padding:1.15rem 1.8rem; }
      .auth-page.login-mode .auth-form-wrap h1 { font-size:1.55rem; margin-bottom:.2rem; }
      .auth-page.login-mode .auth-sub { margin-bottom:.6rem; }
      .auth-page.login-mode .auth-form { gap:.5rem; }
      .auth-page.login-mode .auth-field { gap:.2rem; }
      .auth-page.login-mode .auth-field input,
      .auth-page.login-mode .auth-field select { padding:.5rem .78rem; font-size:.9rem; }
      .auth-page.login-mode .auth-divider { margin:.6rem 0; }
      .auth-page.login-mode .auth-submit { padding:.65rem 1rem; }
      .auth-page.login-mode .auth-alt { margin-top:.5rem; padding:.6rem 1rem; }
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
      .auth-page.login-mode .auth-left { min-height:0; padding:.6rem 1.25rem; }
      .auth-page.login-mode .auth-hero-logo { height:34px; }
      .auth-page.login-mode .auth-hero-title { font-size:1.2rem; }
      .auth-page.login-mode .auth-form-wrap { padding:1rem 1.3rem; }
      .auth-page.login-mode .auth-form-wrap h1 { font-size:1.4rem; margin-bottom:.2rem; }
      .auth-page.login-mode .auth-sub { margin-bottom:.5rem; font-size:.86rem; }
      .auth-page.login-mode .auth-form { gap:.45rem; }
      .auth-page.login-mode .auth-field input,
      .auth-page.login-mode .auth-field select { padding:.45rem .75rem; font-size:.88rem; }
      .auth-page.login-mode .auth-divider { margin:.45rem 0; }
      .auth-page.login-mode .google-btn { padding:.5rem 1rem; }
    }
    /* ===== Landing page ===== */
    .page { min-height:100vh; overflow-x:clip; background:
      radial-gradient(1100px 560px at 8% -12%, #dbeafe 0%, transparent 62%),
      radial-gradient(900px 520px at 100% 0%, #e0f2fe 0%, transparent 55%),
      linear-gradient(180deg, #f7faff 0%, #eef4fc 100%); }

    /* ----- Navigation ----- */
    .topbar { position:sticky; top:0; z-index:60; background:rgba(13,27,63,.86); backdrop-filter:blur(16px) saturate(160%); -webkit-backdrop-filter:blur(16px) saturate(160%); border-bottom:1px solid rgba(255,255,255,.08); color:#e6eefc; }
    .topbar .brand strong { color:#fff; }
    .topbar .brand small { color:rgba(191,219,254,.72); }
    .topbar .logo { filter:drop-shadow(0 6px 14px rgba(2,10,30,.45)); }
    .topbar .nav a { color:rgba(219,234,254,.86); }
    .topbar .nav a:hover { color:#fff; }
    .topbar .nav-sep { background:linear-gradient(180deg,transparent,rgba(191,219,254,.4),transparent); }
    .topbar .btn-outline { background:rgba(255,255,255,.06); border-color:rgba(191,219,254,.36); color:#fff; }
    .topbar .btn-outline:hover:not(:disabled) { background:rgba(255,255,255,.14); border-color:rgba(191,219,254,.7); color:#fff; box-shadow:0 10px 22px rgba(2,10,30,.32); }
    .topbar-inner { display:flex; justify-content:space-between; align-items:center; gap:1rem; padding:.9rem 0; }
    .brand { display:flex; align-items:center; gap:.75rem; }
    .brand strong { display:block; font-size:1.12rem; letter-spacing:-.02em; }
    .brand small { color:var(--muted); font-size:.76rem; }
    .logo { height:46px; width:auto; object-fit:contain; display:block; filter:drop-shadow(0 6px 14px rgba(37,99,235,.22)); }
    .nav { display:flex; align-items:center; gap:.35rem; }
    .nav a { position:relative; color:#42536b; font-weight:600; font-size:.92rem; padding:.5rem .8rem; border-radius:8px; transition:color .25s ease, background-color .25s ease; }
    .nav a::after { content:''; position:absolute; left:.8rem; right:.8rem; bottom:.28rem; height:2px; border-radius:2px; background:linear-gradient(90deg,#3b82f6,#1d4ed8); transform:scaleX(0); transform-origin:left; transition:transform .28s cubic-bezier(.22,.61,.36,1); }
    .nav a:hover { color:#1d4ed8; }
    .nav a:hover::after { transform:scaleX(1); }
    .nav a:focus-visible, .btn:focus-visible { outline:2px solid #93c5fd; outline-offset:2px; }
    .nav-sep { width:1px; height:22px; margin:0 .5rem; background:linear-gradient(180deg,transparent,#c9d8ee,transparent); }
    .nav-btn { padding:.62rem 1.15rem; font-size:.9rem; }
    .btn { transition:transform .25s ease, box-shadow .25s ease, background-color .25s ease, border-color .25s ease, color .25s ease; }
    .btn-primary { background:linear-gradient(135deg,#3b82f6 0%,#1d4ed8 100%); box-shadow:0 10px 22px rgba(37,99,235,.28); }
    .btn-primary:hover:not(:disabled) { background:linear-gradient(135deg,#2563eb 0%,#1e40af 100%); box-shadow:0 14px 28px rgba(37,99,235,.36); transform:translateY(-2px); }
    .btn-primary:active:not(:disabled) { transform:translateY(0); box-shadow:0 6px 14px rgba(37,99,235,.28); }
    .btn-outline { background:#fff; border-color:#cddcef; color:#16294a; }
    .btn-outline:hover:not(:disabled) { border-color:#93c5fd; background:#eff6ff; color:#1d4ed8; transform:translateY(-2px); box-shadow:0 10px 22px rgba(37,99,235,.12); }
    .btn-outline:active:not(:disabled) { transform:translateY(0); }
    .btn-lg { padding:.95rem 1.45rem; border-radius:13px; font-size:1rem; font-weight:700; }
    .btn-lg svg { width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }

    /* ----- Shared section bits ----- */
    .eyebrow { display:inline-flex; align-items:center; gap:.5rem; color:#1d4ed8; font-weight:700; text-transform:uppercase; letter-spacing:.1em; font-size:.72rem; margin:0 0 .85rem; padding:.35rem .75rem; border-radius:999px; background:rgba(37,99,235,.08); border:1px solid rgba(37,99,235,.16); }
    .eyebrow-dot { width:6px; height:6px; border-radius:50%; background:linear-gradient(135deg,#3b82f6,#1d4ed8); box-shadow:0 0 0 3px rgba(37,99,235,.16); }
    .section { padding:4.5rem 0; }
    .section-head { max-width:680px; margin:0 auto; text-align:center; }
    .section-title { font-family:var(--font-display); font-size:clamp(1.7rem,2.6vw,2.45rem); line-height:1.14; letter-spacing:-.035em; color:#0d1b33; margin:0; }
    .section-sub { margin:.85rem auto 0; max-width:56ch; font-size:.98rem; line-height:1.7; color:#5b6b82; }

    /* ----- Hero ----- */
    .hero { position:relative; display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.08fr); gap:3rem; padding:4rem 0 3.5rem; align-items:center; }
    .hero-glow { position:absolute; inset:-10% -20% auto -10%; height:520px; background:radial-gradient(520px 320px at 18% 22%, rgba(59,130,246,.16), transparent 70%), radial-gradient(460px 300px at 82% 8%, rgba(14,165,233,.14), transparent 70%); filter:blur(10px); pointer-events:none; z-index:0; }
    .hero-copy { position:relative; z-index:1; }
    .hero-shape { position:absolute; border-radius:50%; pointer-events:none; z-index:0; filter:blur(2px); }
    .shape-1 { width:180px; height:180px; left:-90px; bottom:6%; background:radial-gradient(circle at 30% 30%, rgba(59,130,246,.22), rgba(59,130,246,.04) 65%, transparent 75%); border:1px solid rgba(59,130,246,.18); animation:floatSoft 9s ease-in-out infinite; }
    .shape-2 { width:90px; height:90px; right:44%; top:4%; background:linear-gradient(135deg,rgba(14,165,233,.16),rgba(37,99,235,.06)); border:1px solid rgba(14,165,233,.2); animation:floatSoft 11s ease-in-out 1.2s infinite reverse; }
    .shape-3 { width:34px; height:34px; left:44%; bottom:12%; border-radius:10px; transform:rotate(24deg); background:linear-gradient(135deg,rgba(37,99,235,.16),rgba(147,197,253,.08)); border:1px solid rgba(37,99,235,.2); animation:floatSoft 7s ease-in-out .6s infinite; }
    h1 { font-family:var(--font-display); font-size:clamp(2.5rem,5vw,4.1rem); line-height:1.05; margin:0; letter-spacing:-.045em; color:#0b1830; font-weight:800; }
    h1 .grad { background:linear-gradient(120deg,#2563eb 0%,#3b82f6 35%,#0ea5e9 75%,#2563eb 100%); background-size:200% auto; -webkit-background-clip:text; background-clip:text; color:transparent; animation:gradFlow 9s ease-in-out infinite alternate; }
    .lead { font-size:1.08rem; color:#54657d; line-height:1.75; max-width:53ch; margin:1.35rem 0 0; }
    .hero-actions { display:flex; gap:.8rem; margin-top:2rem; flex-wrap:wrap; }
    .hero-points { display:flex; flex-wrap:wrap; gap:.6rem 1.25rem; margin-top:1.9rem; font-size:.83rem; font-weight:600; color:#42536b; }
    .hero-points span { display:inline-flex; align-items:center; gap:.4rem; }
    .hero-points svg { width:15px; height:15px; fill:none; stroke:#2563eb; stroke-width:2.4; stroke-linecap:round; stroke-linejoin:round; }

    /* ----- Workspace preview ----- */
    .hero-preview { position:relative; z-index:1; }
    .preview-shell { position:relative; padding:1.25rem; border-radius:22px; background:linear-gradient(180deg,rgba(255,255,255,.96),rgba(246,250,255,.92)); border:1px solid rgba(214,226,243,.9); box-shadow:0 34px 70px -24px rgba(15,35,70,.28), 0 10px 26px rgba(37,99,235,.10); backdrop-filter:blur(8px); }
    .preview-shell::before { content:''; position:absolute; inset:-1px; border-radius:23px; padding:1px; background:linear-gradient(135deg,rgba(59,130,246,.5),rgba(14,165,233,.12) 40%,transparent 70%); -webkit-mask:linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite:xor; mask-composite:exclude; pointer-events:none; }
    .preview-top { display:flex; justify-content:space-between; gap:1rem; align-items:center; margin-bottom:1.1rem; }
    .preview-title { display:flex; align-items:center; gap:.7rem; min-width:0; }
    .preview-mark { flex:0 0 auto; width:36px; height:36px; border-radius:11px; display:grid; place-items:center; background:linear-gradient(135deg,#2563eb,#1d4ed8); color:#fff; box-shadow:0 8px 18px rgba(37,99,235,.3); }
    .preview-mark svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .preview-title strong { display:block; font-size:.95rem; color:#0f1e36; }
    .preview-top p { margin:.15rem 0 0; font-size:.78rem; }
    .sync-pill { display:inline-flex; align-items:center; gap:.4rem; color:#0f7a45; background:#e6f9ef; border:1px solid #b8ecd0; padding:.35rem .7rem; border-radius:999px; font-size:.72rem; font-weight:700; white-space:nowrap; }
    .sync-pill i { width:7px; height:7px; border-radius:50%; background:#16a34a; animation:pulseDot 2.4s ease-in-out infinite; }
    .preview-grid { display:grid; grid-template-columns:minmax(0,1.05fr) minmax(0,1fr); gap:.9rem; }
    .preview-panel { background:#fff; border:1px solid #e4ecf7; border-radius:16px; padding:1.05rem; box-shadow:0 8px 22px -14px rgba(15,35,70,.18); transition:transform .3s cubic-bezier(.22,.61,.36,1), box-shadow .3s ease, border-color .3s ease; }
    .preview-panel:hover { transform:translateY(-4px); border-color:#c9dcf5; box-shadow:0 22px 40px -18px rgba(15,35,70,.28); }
    .preview-panel.wide { grid-column:span 2; }
    .panel-head { display:flex; justify-content:space-between; align-items:baseline; font-size:.86rem; font-weight:700; color:#0f1e36; margin-bottom:.85rem; gap:.5rem; }
    .panel-head .muted { font-weight:600; font-size:.72rem; }
    .task-row { display:flex; gap:.7rem; padding:.62rem 0; border-bottom:1px solid #eef3fa; transition:transform .25s ease; }
    .task-row:hover { transform:translateX(3px); }
    .task-row:last-child { border-bottom:0; padding-bottom:0; }
    .task-row strong { display:block; font-size:.89rem; color:#13233d; font-weight:650; }
    .task-row small { color:var(--muted); font-size:.76rem; }
    .dot { width:16px; height:16px; border-radius:50%; border:1.5px solid #c9d7ea; background:#fff; margin-top:.12rem; flex:0 0 auto; display:grid; place-items:center; }
    .dot svg { width:9px; height:9px; fill:none; stroke:#fff; stroke-width:3; stroke-linecap:round; stroke-linejoin:round; }
    .dot.done { background:linear-gradient(135deg,#22c55e,#16a34a); border-color:#16a34a; }
    .chart-wrap { display:grid; grid-template-columns:104px minmax(0,1fr); gap:1rem; align-items:center; }
    .donut-wrap { position:relative; width:104px; height:104px; }
    .donut { width:104px; height:104px; display:block; }
    .donut-bg { fill:none; stroke:#e9f0f9; stroke-width:11; }
    .donut-fg { fill:none; stroke:url(#none); stroke:#2563eb; stroke-width:11; stroke-linecap:round; stroke-dasharray:289; stroke-dashoffset:289; transform:rotate(-90deg); transform-origin:60px 60px; animation:donutDraw 1.3s cubic-bezier(.22,.61,.36,1) .45s forwards; }
    .donut-value { position:absolute; inset:0; display:grid; place-items:center; font-size:1.15rem; font-weight:800; color:#0f1e36; letter-spacing:-.02em; }
    .bar { margin-bottom:.6rem; }
    .bar:last-child { margin-bottom:0; }
    .bar-top { display:flex; justify-content:space-between; font-size:.74rem; font-weight:600; color:var(--muted); margin-bottom:.28rem; }
    .track { height:7px; background:#e9f0f9; border-radius:999px; overflow:hidden; }
    .fill { height:100%; width:var(--w, 0%); background:linear-gradient(90deg,#2563eb,#60a5fa); border-radius:999px; animation:barGrow 1.1s cubic-bezier(.22,.61,.36,1) .35s both; }
    .note-cards { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.7rem; }
    .note-card { background:linear-gradient(180deg,#f9fbff,#f3f8ff); border:1px solid #e3edf8; border-radius:12px; padding:.8rem; transition:transform .28s cubic-bezier(.22,.61,.36,1), box-shadow .28s ease, border-color .28s ease; }
    .note-card:hover { transform:translateY(-3px); border-color:#c9dcf5; box-shadow:0 14px 26px -16px rgba(15,35,70,.26); }
    .note-tag { display:inline-block; padding:.12rem .45rem; margin-bottom:.4rem; border-radius:5px; font-size:.6rem; font-weight:800; letter-spacing:.07em; text-transform:uppercase; color:#1d4ed8; background:#e6efff; }
    .note-card strong { font-size:.83rem; display:block; color:#13233d; }
    .note-card p { margin:.3rem 0 0; font-size:.74rem; color:var(--muted); line-height:1.5; }

    /* ----- Features ----- */
    .bento { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1.05rem; margin-top:2.5rem; }
    .bento-item { position:relative; padding:1.7rem; border-radius:18px; background:linear-gradient(180deg,#ffffff,#f9fcff); border:1px solid #dde8f5; box-shadow:0 10px 28px -18px rgba(15,35,70,.22); transition:transform .3s cubic-bezier(.22,.61,.36,1), box-shadow .3s ease, border-color .3s ease; }
    .bento-item:hover { transform:translateY(-5px); border-color:#bfd6f2; box-shadow:0 24px 46px -22px rgba(15,35,70,.3); }
    .bento-item.large { grid-column:span 2; }
    .bento-icon { width:48px; height:48px; border-radius:14px; background:linear-gradient(135deg,#eff6ff,#dbeafe); border:1px solid #cfe0f7; display:grid; place-items:center; margin-bottom:1.05rem; color:#1d4ed8; }
    .bento-icon svg { width:22px; height:22px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .bento-item h3, .role-card h3 { margin:0 0 .5rem; font-size:1.12rem; letter-spacing:-.015em; color:#0f1e36; }
    .bento-item p, .role-card li { color:#5b6b82; line-height:1.68; font-size:.93rem; }
    .bento-item p { margin:0; }

    /* ----- How it works ----- */
    .steps { position:relative; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1.15rem; margin-top:2.5rem; }
    .steps::before { content:''; position:absolute; left:8%; right:8%; top:34px; height:1px; background:linear-gradient(90deg,transparent,#c9dcf5 15%,#c9dcf5 85%,transparent); z-index:0; }
    .step { position:relative; z-index:1; padding:1.6rem; border-radius:18px; background:linear-gradient(180deg,#ffffff,#f9fcff); border:1px solid #dde8f5; box-shadow:0 10px 28px -18px rgba(15,35,70,.22); transition:transform .3s cubic-bezier(.22,.61,.36,1), box-shadow .3s ease, border-color .3s ease; }
    .step:hover { transform:translateY(-5px); border-color:#bfd6f2; box-shadow:0 24px 46px -22px rgba(15,35,70,.3); }
    .step-no { display:inline-grid; place-items:center; width:46px; height:46px; margin-bottom:1rem; border-radius:14px; font-family:var(--font-display); font-size:.95rem; font-weight:800; letter-spacing:.02em; color:#fff; background:linear-gradient(135deg,#3b82f6,#1d4ed8); box-shadow:0 10px 20px -6px rgba(37,99,235,.45); }
    .step h3 { margin:0 0 .45rem; font-size:1.08rem; letter-spacing:-.015em; color:#0f1e36; }
    .step p { margin:0; font-size:.9rem; line-height:1.68; color:#5b6b82; }

    /* ----- Roles ----- */
    .role-grid { margin-top:2.5rem; gap:1.15rem; }
    .role-card { position:relative; padding:1.9rem; border-radius:18px; background:linear-gradient(180deg,#ffffff,#f9fcff); border:1px solid #dde8f5; box-shadow:0 10px 28px -18px rgba(15,35,70,.22); transition:transform .3s cubic-bezier(.22,.61,.36,1), box-shadow .3s ease, border-color .3s ease; }
    .role-card:hover { transform:translateY(-4px); border-color:#bfd6f2; box-shadow:0 24px 46px -22px rgba(15,35,70,.3); }
    .role-card.accent { background:linear-gradient(180deg,#ffffff 0%,#f1f7ff 100%); border-color:#cfe0f7; }
    .role-head { margin-bottom:1rem; }
    .role-badge { display:inline-flex; padding:.3rem .72rem; border-radius:999px; font-size:.7rem; font-weight:800; text-transform:uppercase; letter-spacing:.07em; margin-bottom:.75rem; }
    .role-badge.admin { background:#e6efff; color:#1e3a8a; }
    .role-badge.student { background:#e0f2fe; color:#0369a1; }
    .role-card ul { list-style:none; padding:0; margin:0 0 1.3rem; }
    .role-card li { position:relative; margin:.55rem 0; padding-left:1.45rem; }
    .role-card li::before { content:''; position:absolute; left:0; top:.48em; width:14px; height:14px; border-radius:50%; background:#e0edff; box-shadow:inset 0 0 0 1.5px #93c5fd; }
    .role-card li::after { content:''; position:absolute; left:4px; top:calc(.48em + 4px); width:6px; height:3.2px; border-left:1.8px solid #2563eb; border-bottom:1.8px solid #2563eb; transform:rotate(-45deg); }
    .role-note { margin:0; font-size:.82rem; font-weight:600; color:#1d4ed8; background:#eff6ff; border:1px solid #dbeafe; border-radius:10px; padding:.6rem .8rem; }
    .role-card .btn { margin-top:.1rem; }

    /* ----- Footer ----- */
    .footer { margin-top:1rem; border-top:1px solid rgba(255,255,255,.08); background:linear-gradient(135deg,#0f2a6b 0%,#17357a 45%,#0d1b3f 100%); color:#e6eefc; }
    .footer-inner { display:flex; justify-content:space-between; gap:1rem; align-items:center; padding:2rem 0 2.6rem; }
    .footer p { margin:0; font-size:.86rem; color:rgba(219,234,254,.78); }
    .footer .brand strong { color:#fff; }
    .footer .brand small { color:rgba(191,219,254,.72); }
    .footer .logo { filter:drop-shadow(0 6px 14px rgba(2,10,30,.45)); }

    /* ----- Existing auth helper classes ----- */
    .google-btn { width:100%; justify-content:center; gap:.6rem; font-weight:600; }
    .divider { display:flex; align-items:center; gap:.75rem; margin:1rem 0; color:var(--muted); font-size:.82rem; }
    .divider::before, .divider::after { content:''; flex:1; height:1px; background:var(--line); }
    .forgot-row { display:flex; justify-content:flex-end; margin:-.25rem 0 .75rem; }
    .link-btn { background:none; border:0; color:var(--primary); font-weight:600; padding:0; cursor:pointer; }
    .grid-1 { display:flex; flex-direction:column; gap:.9rem; }

    /* ----- Animations ----- */
    .reveal { animation:riseIn .7s cubic-bezier(.22,.61,.36,1) both; }
    .delay-1 { animation-delay:.12s; }
    .delay-2 { animation-delay:.24s; }
    @keyframes riseIn { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:none; } }
    @keyframes gradFlow { from { background-position:0% 50%; } to { background-position:100% 50%; } }
    @keyframes barGrow { from { width:0; } to { width:var(--w, 0%); } }
    @keyframes donutDraw { to { stroke-dashoffset:81; } }
    @keyframes pulseDot { 0%, 100% { opacity:1; transform:scale(1); } 50% { opacity:.55; transform:scale(.82); } }
    @keyframes floatSoft { 0%, 100% { transform:translateY(0) rotate(0deg); } 50% { transform:translateY(-12px) rotate(4deg); } }

    @media (prefers-reduced-motion: reduce) {
      .reveal, .fill, .donut-fg, .sync-pill i, h1 .grad, .hero-shape { animation:none !important; }
      .fill { width:var(--w, 0%); }
      .donut-fg { stroke-dashoffset:81; }
      .btn, .nav a, .preview-panel, .bento-item, .role-card, .note-card, .task-row, .step { transition:none !important; }
    }

    @media (max-width: 1000px) {
      .hero, .preview-grid { grid-template-columns:1fr; }
      .preview-panel.wide { grid-column:auto; }
      .bento-item.large { grid-column:auto; }
      .hero { gap:2.25rem; padding-top:3rem; }
      .bento { grid-template-columns:repeat(2,minmax(0,1fr)); }
    }
    @media (max-width: 760px) {
      .topbar-inner { flex-wrap:wrap; }
      .nav { width:100%; flex-wrap:wrap; justify-content:flex-start; }
      .nav-sep { display:none; }
      .nav-btn { padding:.55rem .95rem; font-size:.85rem; }
      .section { padding:3.25rem 0; }
      .bento { grid-template-columns:1fr; }
      .steps { grid-template-columns:1fr; }
      .steps::before { display:none; }
      .hero-shape { display:none; }
      .chart-wrap { grid-template-columns:1fr; }
      .donut-wrap { margin:0 auto; }
      .note-cards { grid-template-columns:1fr; }
      .footer-inner { flex-direction:column; align-items:flex-start; text-align:left; }
    }
    @media (max-width: 520px) {
      .hero { padding:2.25rem 0 2rem; }
      h1 { font-size:clamp(2.05rem,10vw,2.6rem); }
      .lead { font-size:1rem; }
      .hero-actions { flex-direction:column; align-items:stretch; }
      .hero-actions .btn { width:100%; }
      .preview-shell { padding:1rem; }
      .preview-top { flex-wrap:wrap; }
      .role-card { padding:1.4rem; }
      .bento-item { padding:1.4rem; }
    }
  `],
})
export class HomeComponent implements OnInit {
  courses = [...COURSES]; years = YEAR_LEVELS; sections = SECTIONS;
  showLogin = signal(false); showRegister = signal(false); showForgot = signal(false); showForgotId = signal(false); showForgotAdminId = signal(false); showCompleteProfile = signal(false);
  googleAccount = signal<{ studentId: string; email: string; emailSent: boolean } | null>(null);
  showLoginPw = signal(false); showRegPw = signal(false);
  busy = signal(false); error = signal(''); success = signal('');
  googleLinkPw = '';
  toast = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  showRedirectFallback = signal(false);
  loginForm = { email: '', password: '' };
  forgotEmail = '';
  forgotIdEmail = '';
  forgotAdminIdEmail = '';
  reg = { firstName: '', lastName: '', email: '', password: '', course: COURSES[0], yearLevel: YEAR_LEVELS[0], section: SECTIONS[0] };
  regErrors = signal<Record<string, string>>({});
  regTouched = signal<Record<string, boolean>>({});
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

  constructor(public auth: AuthService, private router: Router, private data: DataService, private email: EmailService) {
    effect(() => {
      const created = this.auth.googleRegistration();
      if (created) {
        this.auth.googleRegistration.set(null);
        this.showLogin.set(false);
        this.showRegister.set(false);
        this.showForgot.set(false);
        this.showForgotId.set(false);
        this.showForgotAdminId.set(false);
        this.showCompleteProfile.set(false);
        this.googleAccount.set(created);
      }
      if (this.auth.needsGoogleProfile()) {
        this.auth.needsGoogleProfile.set(false);
        this.showLogin.set(false);
        this.showRegister.set(false);
        this.showForgot.set(false);
        this.showCompleteProfile.set(true);
        this.googleReg.displayName = this.auth.firebaseUser()?.displayName || '';
      }
      if (this.auth.googleLinkPrompt()) {
        this.openGoogleLink();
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

  openLogin() { this.auth.cancelGoogleLink(); this.error.set(''); this.success.set(''); this.showLogin.set(true); this.showRegister.set(false); this.showForgot.set(false); this.showForgotId.set(false); this.showForgotAdminId.set(false); this.showCompleteProfile.set(false); this.showRedirectFallback.set(false); }
  openGoogleLink() {
    this.error.set(''); this.success.set(''); this.googleLinkPw = '';
    this.showLogin.set(false); this.showRegister.set(false); this.showForgot.set(false);
    this.showForgotId.set(false); this.showForgotAdminId.set(false); this.showCompleteProfile.set(false);
    this.googleAccount.set(null);
  }
  async linkGoogle() {
    const prompt = this.auth.googleLinkPrompt();
    if (!prompt) return;
    this.error.set('');
    if (!this.googleLinkPw) { this.error.set('Enter your password.'); return; }
    this.busy.set(true);
    try {
      await this.auth.linkGoogleWithPassword(prompt.studentId, this.googleLinkPw);
      this.googleLinkPw = '';
      await this.goByRole();
    } catch (e: any) { this.error.set(e?.message || 'Could not connect Google.'); }
    finally { this.busy.set(false); }
  }
  cancelGoogleLink() {
    if (this.busy()) return;
    this.auth.cancelGoogleLink();
    this.openLogin();
  }
  openRegister() { this.error.set(''); this.success.set(''); this.regErrors.set({}); this.regTouched.set({}); this.showRegister.set(true); this.showLogin.set(false); this.showForgot.set(false); this.showForgotId.set(false); this.showForgotAdminId.set(false); this.showCompleteProfile.set(false); }
  closeModals() { this.auth.cancelGoogleLink(); this.showLogin.set(false); this.showRegister.set(false); this.showForgot.set(false); this.showForgotId.set(false); this.showForgotAdminId.set(false); this.showCompleteProfile.set(false); this.error.set(''); this.success.set(''); this.dismissToast(); }
  showToast(type: 'success' | 'error', text: string) {
    this.toast.set({ type, text });
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(null), 7000);
  }
  dismissToast() {
    if (this.toastTimer) { clearTimeout(this.toastTimer); this.toastTimer = null; }
    this.toast.set(null);
  }
  @HostListener('document:keydown.escape')
  onEscape() { if (this.showLogin() || this.showRegister() || this.showForgot() || this.showForgotId() || this.showForgotAdminId() || this.showCompleteProfile() || this.auth.googleLinkPrompt()) this.closeModals(); }
  openForgot() { this.error.set(''); this.success.set(''); this.forgotEmail = this.loginForm.email.includes('@') ? this.loginForm.email : ''; this.showForgot.set(true); this.showForgotId.set(false); this.showForgotAdminId.set(false); this.showLogin.set(false); }
  openForgotId() { this.error.set(''); this.success.set(''); this.forgotIdEmail = this.loginForm.email.includes('@') ? this.loginForm.email : ''; this.showForgotId.set(true); this.showForgot.set(false); this.showForgotAdminId.set(false); this.showLogin.set(false); }
  openForgotAdminId() { this.error.set(''); this.success.set(''); this.forgotAdminIdEmail = this.loginForm.email.includes('@') ? this.loginForm.email : ''; this.showForgotAdminId.set(true); this.showForgot.set(false); this.showForgotId.set(false); this.showLogin.set(false); }

  async sendStudentIdReminder() {
    this.error.set(''); this.success.set('');
    const email = this.forgotIdEmail.trim().toLowerCase();
    if (!/^[^@\s]+@(gmail\.com|student\.edu\.ph)$/i.test(email)) {
      this.error.set('Enter the Gmail or @student.edu.ph email you used to register.');
      return;
    }
    this.busy.set(true);
    try {
      const match = await this.auth.findStudentIdByEmail(email);
      if (!match) {
        this.error.set('No Student ID was found for that email. If you signed up with Google, continue with Google instead.');
        return;
      }
      const registeredEmail = await this.auth.contactEmailForStudentLookup(email);
      const deliveryTo = registeredEmail || email;
      const delivery = await this.email.sendStudentIdEmail({
        toEmail: deliveryTo,
        toName: match.displayName || 'Student',
        studentId: match.studentId,
      });
      if (!delivery.sent) {
        this.error.set('We found your account but could not send the email. Please contact the administrator.');
        return;
      }
      this.showForgotId.set(false);
      this.showLogin.set(true);
      this.loginForm.email = '';
      this.showToast('success', `We emailed your Student ID to ${deliveryTo}. Check your inbox, then sign in with it.`);
    } catch (e: any) {
      this.error.set(e?.message || 'Could not send the Student ID email. Please try again.');
    } finally {
      this.busy.set(false);
    }
  }

  async sendAdminIdReminder() {
    this.error.set(''); this.success.set('');
    const email = this.forgotAdminIdEmail.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      this.error.set('Enter the email you use to sign in as an administrator.');
      return;
    }
    this.busy.set(true);
    try {
      const match = await this.auth.findAdminIdByEmail(email);
      if (!match) {
        this.error.set('No Admin ID was found for that email. Use the exact email on your administrator account.');
        return;
      }
      const delivery = await this.email.sendAdminIdEmail({
        toEmail: email,
        toName: match.displayName || 'Administrator',
        adminId: match.adminId,
      });
      if (!delivery.sent) {
        this.error.set('We found your account but could not send the email. Please try again later.');
        return;
      }
      this.showForgotAdminId.set(false);
      this.showLogin.set(true);
      this.loginForm.email = '';
      this.showToast('success', `We emailed your Admin ID to ${email}. Check your inbox.`);
    } catch (e: any) {
      this.error.set(e?.message || 'Could not send the Admin ID email. Please try again.');
    } finally {
      this.busy.set(false);
    }
  }

  async login() {
    this.busy.set(true); this.error.set('');
    try {
      await this.auth.login(this.loginForm.email, this.loginForm.password);
      await this.goByRole();
    } catch (e: any) { this.error.set(e?.message || 'Login failed.'); }
    finally { this.busy.set(false); }
  }

  onRegInput(field: string) {
    this.regTouched.update(t => ({ ...t, [field]: true }));
    this.regErrors.set(this.validateReg());
  }
  blurReg(field: string) {
    this.regTouched.update(t => ({ ...t, [field]: true }));
    this.regErrors.set(this.validateReg());
  }
  fieldError(field: string): string {
    return this.regTouched()[field] ? (this.regErrors()[field] || '') : '';
  }
  private validateReg(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!this.reg.firstName.trim()) errors['firstName'] = 'First name is required.';
    if (!this.reg.lastName.trim()) errors['lastName'] = 'Last name is required.';
    const email = this.reg.email.trim().toLowerCase();
    if (!email) errors['email'] = 'Gmail address is required.';
    else if (!/^[^@\s]+@gmail\.com$/.test(email)) errors['email'] = 'Enter a valid Gmail address (e.g. you@gmail.com).';
    if (!this.reg.password) errors['password'] = 'Password is required.';
    else if (this.reg.password.length < 6) errors['password'] = 'Password must be at least 6 characters.';
    return errors;
  }

  async register() {
    const errors = this.validateReg();
    this.regTouched.set({ firstName: true, lastName: true, email: true, password: true });
    this.regErrors.set(errors);
    this.error.set(''); this.success.set('');
    if (Object.keys(errors).length) {
      this.error.set('Please fix the highlighted fields before continuing.');
      return;
    }
    this.busy.set(true);
    try {
      const result = await this.auth.registerStudent({
        firstName: this.reg.firstName.trim(),
        lastName: this.reg.lastName.trim(),
        email: this.reg.email.trim().toLowerCase(),
        password: this.reg.password,
        course: this.reg.course,
        yearLevel: this.reg.yearLevel,
        section: this.reg.section,
      });
      this.reg.password = '';
      this.regTouched.set({});
      this.regErrors.set({});
      this.showRegister.set(false);
      this.showLogin.set(true);
      if (result.emailSent) {
        const schoolEmail = result.profile.studentEmail ? ` Your student email is ${result.profile.studentEmail}.` : '';
        this.showToast('success', `Account created.${schoolEmail} We sent your Student ID to ${result.profile.email}. Check your inbox, then sign in with it.`);
      } else {
        const schoolEmail = result.profile.studentEmail ? ` Your student email is ${result.profile.studentEmail}.` : '';
        this.error.set(`Your account was created, but we could not send the Student ID email.${schoolEmail} Please contact the administrator.`);
      }
    } catch (e: any) { this.error.set(e?.message || 'Registration failed.'); }
    finally { this.busy.set(false); }
  }

  async loginGoogle() {
    this.busy.set(true); this.error.set(''); this.success.set(''); this.showRedirectFallback.set(false);
    try {
      const res = await this.auth.loginWithGoogle();
      if (res.linkRequired) {
        this.openGoogleLink();
        return;
      }
      if (res.registered) {
        // Account was auto-created; show the Student ID page first.
        return;
      }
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
      const result = await this.auth.completeGoogleRegistration(this.googleReg);
      this.showCompleteProfile.set(false);
      this.showLogin.set(true);
      if (result.emailSent) {
        this.showToast('success', `Account created. We sent your Student ID (${result.profile.studentId}) to ${result.profile.email}. Check your inbox, then sign in with Google or your Student ID.`);
      } else {
        this.error.set(`Your account was created and your Student ID is ${result.profile.studentId || 'unavailable'}, but we could not send the email. Please contact the administrator.`);
      }
    } catch (e: any) { this.error.set(e?.message || 'Failed to complete registration.'); }
    finally { this.busy.set(false); }
  }

  async continueAfterGoogle() {
    this.busy.set(true);
    this.googleAccount.set(null);
    await this.goByRole();
    this.busy.set(false);
  }

  async sendReset() {
    this.error.set(''); this.success.set('');
    const identifier = this.forgotEmail.trim();
    if (!identifier) { this.error.set('Please enter your email address or Student ID.'); return; }
    this.busy.set(true);
    try {
      const result = await this.auth.resetPassword(identifier);
      this.success.set(`Password reset email sent to ${result.sentTo}. Check your inbox and spam folder.`);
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
