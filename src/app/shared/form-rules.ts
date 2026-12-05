import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { isDate } from '../core/dates';

export const requiredName = [Validators.required, Validators.pattern(/.*\S.*/), Validators.maxLength(120)];
export const positive: ValidatorFn = (c) =>
  typeof c.value === 'number' && Number.isFinite(c.value) && c.value > 0 ? null : { positive: true };
export const whole: ValidatorFn = (c) => (Number.isInteger(c.value) ? null : { whole: true });
export const nonnegative = [Validators.required, Validators.min(0)];
export function validDate(min?: string, max?: string): ValidatorFn {
  return (c: AbstractControl): ValidationErrors | null =>
    isDate(c.value) && (!min || c.value >= min) && (!max || c.value <= max) ? null : { date: true };
}
