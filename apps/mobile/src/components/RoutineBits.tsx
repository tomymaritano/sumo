import {View} from 'react-native';
import {goalNames} from '@sumo/shared';
import type {Goal, Routine} from '../api';
import {T} from './ui';

export function GoalTag({goal}: Readonly<{goal: Goal}>) {
  return (
    <View className="self-start rounded-pill bg-lime px-2.5 py-[3px]">
      <T className="font-sans-bold text-xs text-forestDeep">{goalNames[goal]}</T>
    </View>
  );
}

export function routineMeta(r: Routine) {
  return [
    `${r.days.length} ${r.days.length === 1 ? 'día' : 'días'}`,
    r.minutes ? `${r.minutes} min` : null,
    r.level,
  ]
    .filter(Boolean)
    .join(' · ');
}
