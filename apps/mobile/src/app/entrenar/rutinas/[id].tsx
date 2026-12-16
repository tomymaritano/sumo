import {View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {message, type Routine} from '../../../api';
import {useActivateRoutine, useDeleteRoutine, useRoutines} from '../../../state';
import {draftFromRoutine} from '../../../routineDraft';
import {Button, Card, Heading, Page, Row, T, Tip} from '../../../components/ui';
import {GoalTag} from '../../../components/RoutineBits';
import {confirm} from '../../../components/confirm';

function Stat({v, l}: Readonly<{v: string; l: string}>) {
  return (
    <Card className="flex-1 items-center gap-0.5 py-2.5">
      <T className="font-display text-[22px] text-forest">{v}</T>
      <T variant="small">{l}</T>
    </Card>
  );
}

/** Detalle de una rutina (lista para usar o propia). */
export default function RoutineDetail() {
  const {id} = useLocalSearchParams<{id: string}>();
  const {data, error} = useRoutines();
  const activate = useActivateRoutine();
  const remove = useDeleteRoutine();
  const r: Routine | undefined =
    data?.templates.find((t) => t.id === id) ?? data?.mine.find((m) => m.id === id);
  const mine = !!data?.mine.find((m) => m.id === id);
  const active = data?.active === id;
  if (!r)
    return (
      <Page back={{label: 'Rutinas', href: '/entrenar/rutinas'}}>
        {error ? (
          <T variant="error">{message(error)}</T>
        ) : (
          <T>{data ? 'No encontramos esa rutina.' : 'Cargando…'}</T>
        )}
      </Page>
    );
  return (
    <Page back={{label: 'Rutinas', href: '/entrenar/rutinas'}}>
      <Heading
        title={r.name}
        subtitle={active ? 'Tu rutina activa' : mine ? 'Tuya' : 'Lista para usar'}
      />
      <GoalTag goal={r.goal} />
      {r.summary ? <T>{r.summary}</T> : null}
      <Row className="gap-2">
        <Stat v={String(r.days.length)} l="días" />
        {r.minutes ? <Stat v={String(r.minutes)} l="min" /> : null}
        <Stat v="8" l="semanas" />
      </Row>
      {r.days.map((d) => (
        <Card key={d.id} className="gap-0">
          <T variant="title" className="pb-2 text-[17px]">
            {d.label} · {d.name}
          </T>
          {d.exercises.map((e, i) => (
            <Row key={e.id + i} className="justify-between gap-3 border-t border-border py-2.5">
              <T className="flex-1">{e.name}</T>
              <T variant="mono">{e.target}</T>
            </Row>
          ))}
        </Card>
      ))}
      {r.source === 'template' ? (
        <Tip
          title="Cómo avanzar"
          body="Cuando completes todas las series con buena técnica, subí un poco el peso la semana siguiente."
        />
      ) : null}
      {!active ? (
        <View className="gap-2">
          <Button
            label="Usar esta rutina"
            loading={activate.isPending}
            onPress={() => activate.mutate(r.id, {onSuccess: () => router.dismissTo('/entrenar')})}
          />
          <T variant="small" className="text-center">
            El plan de 8 semanas empieza hoy. Tu rutina actual queda guardada en Mis rutinas.
          </T>
        </View>
      ) : null}
      <Button
        label={mine ? 'Editar' : 'Copiar y editar'}
        variant="outline"
        onPress={() => {
          draftFromRoutine(r, mine);
          router.push('/entrenar/rutinas/editar');
        }}
      />
      {mine && r.source !== 'builtin' ? (
        <Button
          label="Borrar rutina"
          variant="outline"
          loading={remove.isPending}
          onPress={() =>
            confirm(
              'Borrar rutina',
              '¿Borrar la rutina? Tus series anotadas se conservan.',
              'Borrar',
              () => remove.mutate(r.id, {onSuccess: () => router.back()}),
            )
          }
        />
      ) : null}
      {activate.error || remove.error ? (
        <T variant="error">{message(activate.error ?? remove.error)}</T>
      ) : null}
    </Page>
  );
}
