import type { Exercise, LastPerformance, WorkoutTemplate } from '@gym/shared';
import { describe, expect, it } from 'vitest';

import { countSets, liveReducer, parseLiveSet, startWorkout, toSessionInput } from './live-workout';
import type { LiveWorkout } from './live-workout';

const exercise = (
  id: string,
  name: string,
  loadType: Exercise['loadType'] = 'EXTERNAL',
): Exercise => ({
  id,
  name,
  muscleGroup: 'CHEST',
  loadType,
  isCustom: false,
});
const BENCH = '01936f0e-8c2b-7a3e-9c4d-000000000001';
const DIP = '01936f0e-8c2b-7a3e-9c4d-000000000002';
const template: WorkoutTemplate = {
  id: '01936f0e-8c2b-7a3e-9c4d-0000000000aa',
  name: 'Push day',
  exercises: [
    { exercise: exercise(BENCH, 'Bench press'), targetSets: 3, targetReps: 5 },
    { exercise: exercise(DIP, 'Dip', 'BODYWEIGHT'), targetSets: 2, targetReps: 10 },
  ],
};
const lastBench: LastPerformance = {
  exerciseId: BENCH,
  date: '2026-11-30',
  sets: [
    { id: 'a', weightKg: 40, reps: 10, rpe: null, isWarmup: true },
    { id: 'b', weightKg: 80, reps: 5, rpe: 8, isWarmup: false },
  ],
};
const NOW = 1_000_000;

function start(): LiveWorkout {
  return startWorkout({ date: '2026-12-05', now: NOW, template, lastPerformances: [lastBench] });
}

describe('startWorkout', () => {
  it('repeats last time, or follows the template targets', () => {
    const workout = start();
    expect(workout).toMatchObject({ name: 'Push day', templateId: template.id, current: 0 });
    expect(workout.exercises[0]).toMatchObject({
      toBeat: { weightKg: 80, reps: 5 },
      sets: [
        { weightKg: 40, reps: 10, isWarmup: true, done: false },
        { weightKg: 80, reps: 5, isWarmup: false, done: false },
      ],
    });
    expect(workout.exercises[1]).toMatchObject({ toBeat: null, isBodyweight: true });
    expect(workout.exercises[1]?.sets).toEqual([
      { weightKg: null, reps: 10, isWarmup: false, done: false },
      { weightKg: null, reps: 10, isWarmup: false, done: false },
    ]);
  });

  it('starts empty without a template', () => {
    expect(startWorkout({ date: '2026-12-05', now: NOW })).toMatchObject({
      name: 'Workout',
      templateId: null,
      exercises: [],
    });
  });
});

describe('liveReducer', () => {
  it('starts a shorter rest after a warm-up, and can extend or stop it', () => {
    let workout = liveReducer(start(), { type: 'tick', exercise: 0, set: 0, now: NOW });
    expect(workout.restEndsAt).toBe(NOW + 60_000);
    workout = liveReducer(workout, { type: 'tick', exercise: 0, set: 1, now: NOW });
    expect(workout.restEndsAt).toBe(NOW + 120_000);
    workout = liveReducer(workout, { type: 'addRest', seconds: 30 });
    expect(workout.restEndsAt).toBe(NOW + 150_000);
    workout = liveReducer(workout, { type: 'stopRest' });
    expect(liveReducer(workout, { type: 'addRest', seconds: 30 }).restEndsAt).toBeNull();
  });

  it('adds a set like the last one, removes and restores it', () => {
    let workout = liveReducer(start(), { type: 'tick', exercise: 0, set: 1, now: NOW });
    workout = liveReducer(workout, { type: 'addSet', exercise: 0 });
    expect(workout.exercises[0]?.sets[2]).toEqual({
      weightKg: 80,
      reps: 5,
      isWarmup: false,
      done: false,
    });
    const removed = workout.exercises[0]?.sets[2];
    workout = liveReducer(workout, { type: 'removeLastSet', exercise: 0 });
    expect(workout.exercises[0]?.sets).toHaveLength(2);
    if (removed) workout = liveReducer(workout, { type: 'restoreSet', exercise: 0, set: removed });
    expect(workout.exercises[0]?.sets).toHaveLength(3);
  });

  it('edits one set and goes to an added exercise', () => {
    let workout = liveReducer(start(), {
      type: 'edit',
      exercise: 0,
      set: 1,
      changes: { weightKg: 82.5 },
    });
    expect(workout.exercises[0]?.sets[1]?.weightKg).toBe(82.5);
    expect(workout.exercises[0]?.sets[0]?.weightKg).toBe(40);
    workout = liveReducer(workout, {
      type: 'addExercise',
      exercise: { exerciseId: 'x', name: 'Fly', isBodyweight: false, toBeat: null, sets: [] },
    });
    expect(workout.current).toBe(2);
  });
});

describe('saving', () => {
  it('only takes ticked sets, and bodyweight sets need no weight', () => {
    let workout = start();
    workout = liveReducer(workout, { type: 'tick', exercise: 0, set: 1, now: NOW });
    workout = liveReducer(workout, { type: 'tick', exercise: 1, set: 0, now: NOW });
    expect(countSets(workout)).toEqual({ done: 2, open: 2 });
    expect(toSessionInput(workout)).toEqual({
      date: '2026-12-05',
      name: 'Push day',
      notes: '',
      templateId: template.id,
      exercises: [
        { exerciseId: BENCH, sets: [{ weightKg: 80, reps: 5, rpe: null, isWarmup: false }] },
        { exerciseId: DIP, sets: [{ weightKg: 0, reps: 10, rpe: null, isWarmup: false }] },
      ],
    });
  });

  it('explains a set that cannot be saved', () => {
    const set = { weightKg: 80, reps: null, isWarmup: false, done: false };
    expect(parseLiveSet(set, false)).toEqual({ error: 'Enter whole reps from 1 to 500' });
    expect(parseLiveSet({ ...set, reps: 5, weightKg: null }, false)).toHaveProperty('error');
  });
});
