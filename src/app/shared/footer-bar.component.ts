import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';

/**
 * Slim application footer shared by the admin and student portals.
 * Shows the school identity on the left and a live Philippine date/time
 * on the right so every page carries the same institutional context.
 */
@Component({
  selector: 'app-footer-bar',
  standalone: true,
  template: `
    <footer class="footer-bar" role="contentinfo">
      <div class="fb-left">
        <span class="fb-year">© {{yearText()}}</span>
        <span class="fb-sep" aria-hidden="true"></span>
        <span class="fb-uni" title="University of Science and Technology in Southern Philippines">University of Science and Technology in Southern Philippines</span>
      </div>
      <div class="fb-right">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/></svg>
        <span class="fb-date">{{dateText()}}</span>
        <span class="fb-sep" aria-hidden="true"></span>
        <span class="fb-time">{{timeText()}}</span>
      </div>
    </footer>
  `,
  styles: [`
    :host { display:block; flex:0 0 auto; position:sticky; bottom:0; z-index:15; }
    .footer-bar {
      display:flex; align-items:center; justify-content:space-between; gap:1rem;
      height:40px; padding:0 2rem; margin:0 -2rem;
      background:linear-gradient(90deg,#172554 0%,#1e3a8a 58%,#1e40af 100%);
      border-top:1px solid rgba(255,255,255,.12);
      box-shadow:0 -6px 18px rgba(15,32,70,.22);
      color:rgba(255,255,255,.7); font-size:.72rem; letter-spacing:.01em;
      overflow:hidden;
    }
    .fb-left { display:flex; align-items:center; gap:.55rem; min-width:0; }
    .fb-year { flex:0 0 auto; font-weight:800; color:#93c5fd; letter-spacing:.02em; }
    .fb-sep { width:1px; height:12px; flex:0 0 1px; background:rgba(255,255,255,.24); }
    .fb-uni { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:600; color:rgba(255,255,255,.8); }
    .fb-right { display:flex; align-items:center; gap:.5rem; flex:0 0 auto; white-space:nowrap; font-variant-numeric:tabular-nums; }
    .fb-right svg { width:13px; height:13px; flex:0 0 13px; fill:none; stroke:rgba(255,255,255,.58); stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .fb-date { color:rgba(255,255,255,.66); }
    .fb-time { color:rgba(255,255,255,.96); font-weight:700; }
    @media (max-width:900px){
      .footer-bar { padding:0 1rem; margin:0 -1rem; }
    }
    @media (max-width:640px){
      .fb-uni { max-width:46vw; }
      .fb-date { display:none; }
    }
    @media (max-width:460px){
      .fb-uni, .fb-left .fb-sep { display:none; }
      .footer-bar { gap:.6rem; }
    }
  `]
})
export class FooterBarComponent implements OnInit, OnDestroy {
  private readonly now = signal(new Date());
  private timer?: ReturnType<typeof setInterval>;

  private readonly dateFmt = new Intl.DateTimeFormat('en-PH', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Manila',
  });
  private readonly timeFmt = new Intl.DateTimeFormat('en-PH', {
    hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true, timeZone: 'Asia/Manila',
  });
  private readonly yearFmt = new Intl.DateTimeFormat('en-PH', { year: 'numeric', timeZone: 'Asia/Manila' });

  readonly dateText = computed(() => this.dateFmt.format(this.now()));
  readonly timeText = computed(() => this.timeFmt.format(this.now()));
  readonly yearText = computed(() => this.yearFmt.format(this.now()));

  ngOnInit() {
    this.timer = setInterval(() => this.now.set(new Date()), 1000);
  }

  ngOnDestroy() {
    if (this.timer) clearInterval(this.timer);
  }
}
