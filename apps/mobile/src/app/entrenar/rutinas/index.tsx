import {useState} from 'react';
import {ScrollView, View} from 'react-native';
import {router} from 'expo-router';
import {goalNames, goals} from '@sumo/shared';
import {type Goal, message, type Routine} from '../../../api';
import {useRoutines} from '../../../state';
import {newDraft} from '../../../routineDraft';
import {
  Button,
  Card,
  Chip,
  Heading,
  ListItem,
  Page,
  PressableScale,
  Row,
  T,
} from '../../../components/ui';
import {GoalTag, routineMeta} from '../../../components/RoutineBits';

function RoutineCard({r, active}: Readonly<{r: Routine; active?: boolean}>) {
  return (
    <ListItem>
      <PressableScale
        accessibilityRole="link"
        onPress={() => router.push(`/entrenar/rutinas/${r.id}`)}
        className="gap-1.5 rounded-lg border border-border bg-paper p-4"
      >
        <Row className="justify-between">
          <GoalTag goal={r.goal} />
          {active ? <T variant="label">Activa</T> : null}
        </Row>
        <T variant="title">{r.name}</T>
        <T variant="small">{routineMeta(r)}</T>
        {r.summary ? <T>{r.summary}</T> : null}
      </PressableScale>
    </ListItem>
  );
}

/** Rutinas: la activa, las listas para usar por objetivo y las propias. */
export default function RoutinesScreen() {
  const {data, error} = useRoutines();
  const [filter, setFilter] = useState<Goal | 'todas'>('todas');
  const active = data?.mine.find((r) => r.id === data.active);
  const templates = data?.templates.filter((t) => filter === 'todas' || t.goal === filter) ?? [];
  return (
    <Page back={{label: 'Semana', href: '/entrenar'}}>
      <Heading title="Rutinas" subtitle="Elegí una lista o armá la tuya" />
      {active ? (
        <PressableScale
          accessibilityRole="link"
          onPress={() => router.push(`/entrenar/rutinas/${active.id}`)}
          className="gap-1.5 rounded-xl bg-forest p-[18px]"
        >
          <T variant="label" className="uppercase tracking-wide text-lime">
            Tu rutina activa
          </T>
          <T className="font-display text-2xl text-warm">{active.name}</T>
          <T variant="small" className="text-onForest">
            {routineMeta(active)}
          </T>
        </PressableScale>
      ) : data ? (
        <T>Todavía no elegiste una rutina.</T>
      ) : null}
      <Row>
        <Button
          label="Crear rutina"
          variant="lime"
          className="flex-1"
          onPress={() => {
            newDraft();
            router.push('/entrenar/rutinas/editar');
          }}
        />
        <Button
          label="Importar"
          variant="outline"
          className="flex-1"
          onPress={() => router.push('/entrenar/rutinas/importar')}
        />
      </Row>
      <T variant="title" accessibilityRole="header">
        Listas para usar
      </T>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2"
      >
        <Chip label="Todas" active={filter === 'todas'} onPress={() => setFilter('todas')} />
        {goals.map((g) => (
          <Chip key={g} label={goalNames[g]} active={filter === g} onPress={() => setFilter(g)} />
        ))}
      </ScrollView>
      <View className="gap-3">
        {templates.map((t) => (
          <RoutineCard key={t.id} r={t} />
        ))}
      </View>
      {data?.mine.length ? (
        <>
          <T variant="title" accessibilityRole="header">
            Mis rutinas
          </T>
          <View className="gap-3">
            {data.mine.map((r) => (
              <RoutineCard key={r.id} r={r} active={r.id === data.active} />
            ))}
          </View>
        </>
      ) : null}
      {error ? (
        <Card>
          <T variant="error">{message(error)}</T>
        </Card>
      ) : null}
    </Page>
  );
}
