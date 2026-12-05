import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DemoSession, Feedback } from '../core/ui-state';
import { Icon, Modal, PageState } from '../shared/ui';

@Component({
  selector: 'cc-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Modal, PageState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  readonly session = inject(DemoSession);
  readonly feedback = inject(Feedback);
  readonly navOpen = signal(false);
  readonly links = [
    { path: '/dashboard', label: 'Dashboard', icon: 'house' },
    { path: '/food-base', label: 'Food Base', icon: 'database' },
    { path: '/diary', label: 'Diary', icon: 'calendar-days' },
    { path: '/analytics', label: 'Form & Analytics', icon: 'chart-no-axes-column-increasing' },
    { path: '/profile', label: 'Profile & Settings', icon: 'settings' },
  ];
  private readonly document = inject(DOCUMENT);
  constructor() {
    effect(() => {
      this.document.documentElement.dataset['theme'] = this.session.state().value?.dark ? 'dark' : 'light';
    });
  }
  reset(): void {
    this.feedback.confirm(
      'Reset local demo?',
      'This replaces the saved workspace on this browser with a fresh demo.',
      'Reset demo',
      () => this.feedback.run(this.session.reset(), 'Demo workspace restored.'),
    );
  }
}
