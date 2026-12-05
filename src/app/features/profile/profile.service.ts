import { Injectable, inject, signal } from '@angular/core';
import { forkJoin, map } from 'rxjs';
import { GoalsApi, ProfileApi, WeightApi } from '../../core/data-access/contracts';
import { ageOn, today } from '../../core/dates';
import { byDate, calorieEstimate, goalOn } from '../../core/domain/progress';
import { ActivityLevel, GoalInput, PersonalInfo } from '../../core/models';
import { loadView } from '../../core/ui-state';

@Injectable()
export class ProfileService {
  private readonly profile = inject(ProfileApi);
  private readonly goals = inject(GoalsApi);
  private readonly weights = inject(WeightApi);
  readonly view = loadView(signal(null), () =>
    forkJoin({
      profile: this.profile.getProfile(),
      goals: this.goals.getGoals(),
      weights: this.weights.getWeights(),
    }).pipe(
      map(({ profile, goals, weights }) => {
        const now = today(),
          latest = byDate(weights)
            .filter((w) => w.date <= now)
            .at(-1);
        return {
          profile,
          goal: goalOn(goals, now),
          history: [...goals].reverse().sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom)),
          latest,
          age: ageOn(profile.birthDate, now),
          estimate: calorieEstimate(profile, latest, now),
        };
      }),
    ),
  );
  updateProfile(input: PersonalInfo) {
    return this.profile.updateProfile(input);
  }
  updateGoals(input: GoalInput) {
    return this.goals.updateGoals(input);
  }
  setActivity(level: ActivityLevel) {
    return this.profile.setActivity(level);
  }
}
