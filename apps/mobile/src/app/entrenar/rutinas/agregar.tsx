import {useMemo, useState} from 'react';
import {Pressable, ScrollView, TextInput, View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {message} from '../../../api';
import {useExercises} from '../../../state';
import {key, setDraft, useDraft, type DraftExercise} from '../../../routineDraft';
import {fichaFor} from '../../../data/guia';
import {useTheme} from '../../../components/theme';
import {Button, Card, Chip, cx, Field, Heading, Page, Row, T} from '../../../components/ui';

const groups: [string, RegExp][] = [
  ['Pecho', /pectoral/i],
  ['Espalda', /dorsal|espalda|romboide|trapecio/i],
  ['Piernas', /cuádriceps|glúteo|isquio|gemelo|aductor|abductor|pierna/i],
  ['Hombros', /deltoide|hombro/i],
  ['Brazos', /bíceps|tríceps|braquial/i],
  ['Abdomen', /abdomen|abdominal|recto|oblicuo|core/i],
];

/** Elegir ejercicios de las fichas (o crear uno propio) para un día. */
export default function AddExercise() {
  const {palette} = useTheme();
  const {dia} = useLocalSearchParams<{dia: string}>();
  const di = Number(dia) || 0;
  const draft = useDraft();
  const day = draft.days[di];
  const exercises = useExercises();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<string>();
  const [picked, setPicked] = useState<string[]>([]);
  const [sets, setSets] = useState('3');
  const [reps, setReps] = useState('10');
  const [own, setOwn] = useState('');
  const [problem, setProblem] = useState('');
  const list = useMemo(
    () => [
      ...(exercises.data?.catalog ?? []).filter(
        (e) => fichaFor(e.id)?.id === e.id || e.unit !== 'reps',
      ),
      ...(exercises.data?.custom ?? []),
    ],
    [exercises.data],
  );
  const shown = list.filter((e) => {
    const f = fichaFor(e.id);
    if (q && !e.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (group === 'Cardio') return e.unit === 'min';
    if (group) {
      const re = groups.find((g) => g[0] === group)?.[1];
      return !!f && !!re && re.test(f.primary + ' ' + f.secondary);
    }
    return true;
  });
  if (!day)
    return (
      <Page back={{label: 'Rutina', href: '/entrenar/rutinas/editar'}}>
        <T>Ese día no existe.</T>
      </Page>
    );
  const count = picked.length + (own.trim() ? 1 : 0);
  function add() {
    const target = (unit: string) =>
      unit === 'min' ? `${reps.replace(/\D+$/, '') || '15'} min` : `${sets} × ${reps}`;
    const items: DraftExercise[] = list
      .filter((e) => picked.includes(e.id))
      .map((e) => ({key: key(), id: e.id, name: e.name, unit: e.unit, target: target(e.unit)}));
    if (own.trim())
      items.push({key: key(), name: own.trim(), unit: 'reps', target: target('reps')});
    if (!items.length) return setProblem('Elegí al menos un ejercicio.');
    if (day.exercises.length + items.length > 15)
      return setProblem('Un día puede tener hasta 15 ejercicios.');
    setDraft((x) => ({
      ...x,
      days: x.days.map((y, i) => (i === di ? {...y, exercises: [...y.exercises, ...items]} : y)),
    }));
    router.back();
  }
  return (
    <Page back={{label: 'Rutina', href: '/entrenar/rutinas/editar'}}>
      <Heading title="Agregar ejercicio" subtitle={day.label} />
      <TextInput
        accessibilityLabel="Buscar ejercicio"
        value={q}
        onChangeText={setQ}
        placeholder="Buscar ejercicio"
        placeholderTextColor={palette.muted}
        className="min-h-[52px] rounded-md border border-borderStrong bg-paper px-3.5 font-sans-medium text-base text-ink"
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2"
      >
        <Chip label="Todos" active={!group} onPress={() => setGroup(undefined)} />
        {[...groups.map((g) => g[0]), 'Cardio'].map((g) => (
          <Chip key={g} label={g} active={group === g} onPress={() => setGroup(g)} />
        ))}
      </ScrollView>
      <View>
        {shown.map((e) => {
          const on = picked.includes(e.id);
          const f = fichaFor(e.id);
          return (
            <Pressable
              key={e.id}
              accessibilityRole="checkbox"
              accessibilityState={{checked: on}}
              onPress={() =>
                setPicked((p) => (p.includes(e.id) ? p.filter((x) => x !== e.id) : [...p, e.id]))
              }
              className="min-h-[54px] flex-row items-center gap-3 border-t border-border py-1.5 active:opacity-80"
            >
              <View
                className={cx(
                  'h-[26px] w-[26px] items-center justify-center rounded-[8px]',
                  on ? 'bg-accent' : 'border-2 border-borderStrong',
                )}
              >
                {on ? <T className="font-sans-bold text-onAccent">✓</T> : null}
              </View>
              <View className="flex-1">
                <T variant="label" className="text-base">
                  {e.name}
                </T>
                {f ? (
                  <T variant="small" numberOfLines={1}>
                    {f.primary}
                  </T>
                ) : e.id.startsWith('c-') ? (
                  <T variant="small">Ejercicio propio</T>
                ) : null}
              </View>
              <T variant="mono">{f?.id ?? ''}</T>
            </Pressable>
          );
        })}
      </View>
      <Field
        label="Crear un ejercicio propio"
        value={own}
        onChangeText={setOwn}
        maxLength={60}
        placeholder="Ej.: fondos en paralelas"
      />
      <Card>
        <T variant="title" className="text-base">
          {count === 1 ? 'Para el elegido' : `Para los ${count} elegidos`}
        </T>
        <Row className="items-start">
          <Field
            label="Series"
            keyboardType="number-pad"
            value={sets}
            onChangeText={setSets}
            maxLength={2}
          />
          <Field
            label="Repeticiones o minutos"
            value={reps}
            onChangeText={setReps}
            maxLength={12}
          />
        </Row>
      </Card>
      <Button
        label={count ? `Agregar ${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}` : 'Agregar'}
        disabled={!count}
        onPress={add}
      />
      {problem || exercises.error ? (
        <T variant="error">{problem || message(exercises.error)}</T>
      ) : null}
    </Page>
  );
}
