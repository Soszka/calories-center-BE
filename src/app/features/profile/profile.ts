import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivityLevel, activityFactors } from '../../core/models';
import { formatDate } from '../../core/dates';
import { DemoSession, Feedback } from '../../core/ui-state';
import { Icon, Modal, PageState } from '../../shared/ui';
import { numberText } from '../../shared/format';
import { ProfileService } from './profile.service';
import { GoalEditor, PersonalEditor } from './profile-editors';

@Component({
  selector: 'cc-profile',
  providers: [ProfileService],
  imports: [Icon, Modal, PageState, GoalEditor, PersonalEditor, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class ProfilePage {
  readonly service = inject(ProfileService);
  readonly session = inject(DemoSession);
  readonly feedback = inject(Feedback);
  readonly dialog = signal<'personal' | 'goals' | 'history' | 'integration' | null>(null);
  readonly levels = Object.keys(activityFactors) as ActivityLevel[];
  readonly fmt = numberText;
  readonly date = formatDate;
  readonly activity = new FormControl<ActivityLevel>('Moderate', { nonNullable: true });
  private readonly savedActivity = computed(() => this.service.view().value?.profile.activity);
  readonly macros = [
    { key: 'protein', name: 'Protein', icon: 'biceps-flexed' },
    { key: 'carbs', name: 'Carbs', icon: 'wheat' },
    { key: 'fat', name: 'Fat', icon: 'droplet' },
  ] as const;
  constructor() {
    effect(() => {
      const level = this.savedActivity();
      if (level) this.activity.setValue(level, { emitEvent: false });
    });
  }
  recalculate(): void {
    this.feedback.run(this.service.setActivity(this.activity.value), 'Calorie estimates recalculated.');
  }
  theme(): void {
    this.feedback.run(
      this.session.update({ dark: !this.session.state().value?.dark }),
      'Appearance updated.',
    );
  }
  signOut(): void {
    this.feedback.confirm(
      'End this demo session?',
      'Your saved data will be available when you return to this browser.',
      'Sign out',
      () => this.feedback.run(this.session.update({ signedIn: false }), 'Signed out of the local demo.'),
    );
  }
}
