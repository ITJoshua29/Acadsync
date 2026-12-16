import { Component, OnInit, signal, effect, inject, computed, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { LoadingService } from './loading.service';

type Stage = 'logo' | 'transition' | 'ready';

@Component({
  selector: 'app-loading-overlay',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="loading-overlay"
      [class.reduced-motion]="reducesMotion()"
      [ngClass]="{
        'loading-overlay--loading': stage() === 'logo',
        'loading-overlay--transition': stage() === 'transition',
        'loading-overlay--ready': stage() === 'ready'
      }"
    >
      <!-- Logo centered (moves to sidebar position during transition) -->
      <div
        class="loading-logo-container"
        #logoContainer
        *ngIf="stage() !== 'ready'"
      >
        <img
          class="loading-logo"
          #loadingLogo
          src="acadsync-logo.png"
          alt="AcadSync logo"
        />
      </div>

      <!-- Three animated dots under the logo -->
      <div class="loading-dots" *ngIf="stage() === 'logo'">
        <span class="dot dot-1"></span>
        <span class="dot dot-2"></span>
        <span class="dot dot-3"></span>
      </div>

      
    </div>
  `,
  styles: [`
    .loading-overlay {
      position: fixed;
      inset: 0;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: var(--acadsync-bg, #ffffff);
      transition: opacity 0.4s ease, visibility 0.4s ease;
      opacity: 1;
      visibility: visible;
    }

    .loading-overlay--loading { opacity: 1; }
    .loading-overlay--transition { opacity: 1; }
    .loading-overlay--ready {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.4s ease 0.3s, visibility 0.4s ease 0.3s;
    }

    .loading-dots {
      position: fixed;
      top: calc(50% + 70px);
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      gap: 8px;
      align-items: center;
      z-index: 10000;
    }

    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #2563eb;
      animation: dotWave 900ms ease-in-out infinite;
    }

    .dot-1 { animation-delay: 0ms; }
    .dot-2 { animation-delay: 300ms; }
    .dot-3 { animation-delay: 600ms; }

    @keyframes dotWave {
      0%, 60%, 100% {
        transform: translateY(0);
      }
      30% {
        transform: translateY(-12px);
      }
    }

    /* Logo container - centered initially, will animate to sidebar position */
    .loading-logo-container {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 120px;
      height: 120px;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10000;
      will-change: transform, width, height;
    }

    .loading-logo {
      width: 100%;
      height: 100%;
      object-fit: contain;
      filter: drop-shadow(0 4px 12px rgba(27, 68, 130, 0.3));
    }
  `]
})
export class LoadingOverlayComponent implements OnInit, AfterViewInit {
  private router = inject(Router);
  private loadingService = inject(LoadingService);

  @ViewChild('loadingLogo') loadingLogoRef!: ElementRef<HTMLImageElement>;
  @ViewChild('logoContainer') logoContainerRef!: ElementRef<HTMLDivElement>;

  private reducesMotion = computed(() => {
    const match = window.matchMedia('(prefers-reduced-motion: reduce)');
    return match.matches;
  });

  stage = this.loadingService.stage;
  hasContent = computed(() => this.loadingService.isReady());

  private logoAnimation: Animation | null = null;
  private hasAnimatedLogo = false;

  // Logo animation effect - runs in injection context
  private logoEffect = effect(() => {
    const currentStage = this.stage();
    if (currentStage === 'transition' && !this.hasAnimatedLogo) {
      this.hasAnimatedLogo = true;
      // Small delay to ensure DOM is ready
      setTimeout(() => this.animateLogoToTarget(), 50);
    }
  });

  ngOnInit() {
    // No-op: effect is created as a class field initializer in the injection context.
  }

  ngAfterViewInit() {
    // Ensure logo element is available
  }

  private animateLogoToTarget() {
    if (this.reducesMotion()) {
      // For reduced motion, just hide the logo container
      if (this.logoContainerRef?.nativeElement) {
        this.logoContainerRef.nativeElement.style.opacity = '0';
      }
      return;
    }

    const logoEl = this.loadingLogoRef?.nativeElement;
    const containerEl = this.logoContainerRef?.nativeElement;
    if (!logoEl || !containerEl) return;

    // Find the target logo in the sidebar
    const targetLogo = document.querySelector('.brand-mark .logo') as HTMLImageElement;
    if (!targetLogo) {
      // Fallback: hide logo
      containerEl.style.opacity = '0';
      return;
    }

    const targetRect = targetLogo.getBoundingClientRect();
    const containerRect = containerEl.getBoundingClientRect();

    // Calculate the center of the container
    const containerCenterX = containerRect.left + containerRect.width / 2;
    const containerCenterY = containerRect.top + containerRect.height / 2;

    // Calculate the center of the target
    const targetCenterX = targetRect.left + targetRect.width / 2;
    const targetCenterY = targetRect.top + targetRect.height / 2;

    // Calculate the difference
    const deltaX = targetCenterX - containerCenterX;
    const deltaY = targetCenterY - containerCenterY;

    // Calculate scale factor (target size / current size)
    const scaleX = targetRect.width / containerRect.width;
    const scaleY = targetRect.height / containerRect.height;
    const scale = Math.min(scaleX, scaleY);

    // Use Web Animations API for smooth animation
    this.logoAnimation = containerEl.animate(
      [
        {
          transform: 'translate(-50%, -50%) scale(1)',
          opacity: 1
        },
        {
          transform: `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) scale(${scale})`,
          opacity: 1
        }
      ],
      {
        duration: 700,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'forwards'
      }
    );

    // Hide the dots when transitioning
    const dotsEl = document.querySelector('.loading-dots') as HTMLElement;
    if (dotsEl) {
      dotsEl.style.opacity = '0';
      dotsEl.style.transition = 'opacity 0.2s ease';
    }

    // After animation, hide the loading logo container
    this.logoAnimation.onfinish = () => {
      if (containerEl) {
        containerEl.style.opacity = '0';
        containerEl.style.visibility = 'hidden';
      }
    };
  }
}