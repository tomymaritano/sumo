import {useSyncExternalStore} from 'react';
import type {Exercise, Goal, ImportedRoutine, Routine} from './api';
import type {RoutineInput} from './state';

type Unit2 = Exercise['unit'];

// Borrador compartido entre «Nueva rutina» y «Agregar ejercicio».
export type DraftExercise = {
  key: string;
  id?: string;
  name: string;
  target: string;
  unit: Unit2;
  matched?: boolean;
  source?: string;
};
export type DraftDay = {key: string; label: string; exercises: DraftExercise[]};
export type Draft = {
  editId?: string;
  name: string;
  goal: Goal;
  days: DraftDay[];
  fromImport?: boolean;
};

let n = 0;
export const key = () => `k${Date.now().toString(36)}${(n++).toString(36)}`;
const blankDay = (i: number): DraftDay => ({key: key(), label: `Día ${i + 1}`, exercises: []});

let draft: Draft = {name: '', goal: 'ganar-musculo', days: [0, 1, 2].map(blankDay)};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function useDraft() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => draft,
    () => draft,
  );
}
export function setDraft(fn: (d: Draft) => Draft) {
  draft = fn(draft);
  emit();
}
export function newDraft() {
  setDraft(() => ({name: '', goal: 'ganar-musculo', days: [0, 1, 2].map(blankDay)}));
}
export function draftFromRoutine(r: Routine, editable: boolean) {
  setDraft(() => ({
    editId: editable && r.source !== 'builtin' ? r.id : undefined,
    name: r.name,
    goal: r.goal,
    days: r.days.map((d) => ({
      key: key(),
      label: d.label,
      exercises: d.exercises.map((e) => ({
        key: key(),
        id: e.id,
        name: e.name,
        target: e.target,
        unit: e.unit,
      })),
    })),
  }));
}
export function draftFromImport(r: ImportedRoutine) {
  setDraft(() => ({
    name: r.name,
    goal: 'ganar-musculo',
    fromImport: true,
    days: r.days.slice(0, 6).map((d) => ({
      key: key(),
      label: d.label,
      exercises: d.exercises.map((e) => ({
        key: key(),
        id: e.id,
        name: e.name,
        target: e.target,
        unit: e.unit,
        matched: e.matched,
        source: e.source,
      })),
    })),
  }));
}
export function resizeDays(count: number) {
  setDraft((d) => {
    const days = d.days.slice(0, count);
    while (days.length < count) days.push(blankDay(days.length));
    return {...d, days};
  });
}
export function toInput(d: Draft, activate: boolean): RoutineInput {
  return {
    name: d.name.trim(),
    goal: d.goal,
    activate,
    source: d.fromImport ? 'import' : 'custom',
    days: d.days.map((day) => ({
      label: day.label.trim(),
      exercises: day.exercises.map((e) => ({
        id: e.matched === false ? undefined : e.id,
        name: e.name,
        target: e.target.trim(),
        unit: e.unit,
      })),
    })),
  };
}
