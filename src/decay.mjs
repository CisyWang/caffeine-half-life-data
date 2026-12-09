/**
 * Zero-dependency first-order caffeine decay and bedtime cutoff helpers.
 * Model used by CaffCutoff (https://caffcutoff.com).
 */

export const DEFAULT_HALF_LIFE_HOURS = 5;
export const BEDTIME_TARGET_MG = 25;
export const CLEARANCE_TARGET_MG = 5;

const MS_PER_HOUR = 60 * 60 * 1000;
const DEFAULT_DECAY_HOURS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 24];

function assertValidHalfLife(halfLifeHours) {
  if (!Number.isFinite(halfLifeHours) || halfLifeHours <= 0) {
    throw new RangeError("halfLifeHours must be a positive finite number");
  }
}

function toTimestamp(value) {
  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime();
  if (!Number.isFinite(ms)) {
    throw new TypeError("Invalid date/time value");
  }
  return ms;
}

/**
 * Estimate remaining caffeine (mg) after elapsedHours for a single dose.
 */
export function remainingCaffeine(
  doseMg,
  elapsedHours,
  halfLifeHours = DEFAULT_HALF_LIFE_HOURS,
) {
  assertValidHalfLife(halfLifeHours);
  if (!Number.isFinite(doseMg) || !Number.isFinite(elapsedHours)) {
    throw new TypeError("doseMg and elapsedHours must be finite numbers");
  }
  if (doseMg <= 0 || elapsedHours < 0) return 0;
  return doseMg * Math.pow(0.5, elapsedHours / halfLifeHours);
}

/**
 * Sum remaining caffeine (mg) at atTime across multiple { mg, time } intakes.
 */
export function totalRemainingAt(
  intakes,
  atTime,
  halfLifeHours = DEFAULT_HALF_LIFE_HOURS,
) {
  assertValidHalfLife(halfLifeHours);
  const targetMs = toTimestamp(atTime);
  return intakes.reduce((sum, intake) => {
    const intakeMs = toTimestamp(intake.time);
    const elapsedHours = (targetMs - intakeMs) / MS_PER_HOUR;
    return sum + remainingCaffeine(intake.mg, elapsedHours, halfLifeHours);
  }, 0);
}

/**
 * Estimate hours needed for currentMg to decay down to targetMg.
 */
export function hoursUntilThreshold(
  currentMg,
  targetMg = CLEARANCE_TARGET_MG,
  halfLifeHours = DEFAULT_HALF_LIFE_HOURS,
) {
  assertValidHalfLife(halfLifeHours);
  if (!Number.isFinite(targetMg) || targetMg <= 0) {
    throw new RangeError("targetMg must be a positive finite number");
  }
  if (!Number.isFinite(currentMg) || currentMg <= targetMg) return 0;
  return halfLifeHours * Math.log2(currentMg / targetMg);
}

/**
 * Solve how many hours before bedtime another dose of nextDoseMg can be taken
 * while staying within bedtimeTargetMg (given existing bedtimeRemainingMg).
 */
export function latestCutoffHoursBeforeBed(
  bedtimeRemainingMg,
  nextDoseMg,
  bedtimeTargetMg = BEDTIME_TARGET_MG,
  halfLifeHours = DEFAULT_HALF_LIFE_HOURS,
) {
  assertValidHalfLife(halfLifeHours);
  if (!Number.isFinite(nextDoseMg) || nextDoseMg <= 0) {
    return { status: "no-dose" };
  }
  const remainingBudget = bedtimeTargetMg - bedtimeRemainingMg;
  if (remainingBudget <= 0) {
    return { status: "target-exceeded" };
  }
  const hoursBeforeBed =
    remainingBudget >= nextDoseMg
      ? 0
      : halfLifeHours * Math.log2(nextDoseMg / remainingBudget);
  return { status: "ok", hoursBeforeBed };
}

/**
 * Build an hour-by-hour decay table for a single caffeine dose.
 */
export function buildHourlyDecayTable(
  doseMg,
  halfLifeHours = DEFAULT_HALF_LIFE_HOURS,
  hours = DEFAULT_DECAY_HOURS,
) {
  assertValidHalfLife(halfLifeHours);
  return hours.map((hour) => {
    const mgRemaining = remainingCaffeine(doseMg, hour, halfLifeHours);
    const shareRemaining = doseMg > 0 ? mgRemaining / doseMg : 0;
    return { hour, shareRemaining, mgRemaining };
  });
}
