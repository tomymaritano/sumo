import {useRef, useState} from 'react';
import {Alert, Platform, Pressable, Text, View} from 'react-native';
import {api, Checkin, decimal, format, Knee, message, Series, State} from '../../api';
import {useDiary} from '../../state';
import {plan} from '../../data/guia';
import {
  Button,
  colors,
  Field,
  fonts,
  Heading,
  LinkButton,
  LinkRow,
  Page,
  styles,
} from '../../components/ui';

const knees: [Knee, string][] = [
  ['mejor', 'Mejor'],
  ['igual', 'Igual'],
  ['peor', 'Peor'],
];
const DAY = 86400000;

function weekOf(date: string, start: string) {
  return (
    Math.floor((Date.parse(date + 'T12:00:00Z') - Date.parse(start + 'T12:00:00Z')) / DAY / 7) + 1
  );
}

/** Mejor serie del press inclinado (ficha 01) por semana del plan. */
function pressByWeek(state: State) {
  const best = new Map<number, Series>();
  for (const s of state.sets) {
    if (s.exercise !== '01') continue;
    const w = weekOf(s.date, state.planStart);
    const old = best.get(w);
    if (!old || s.load > old.load || (s.load === old.load && s.quantity > old.quantity))
      best.set(w, s);
  }
  return [...best.entries()]
    .sort((a, b) => a[0] - b[0])
    .slice(-4)
    .map(([week, s]) => ({week, load: s.load, reps: s.quantity}));
}

function PressChart({state}: {state: State}) {
  const points = pressByWeek(state);
  if (points.length === 0)
    return (
      <Text style={styles.small}>
        Cuando anotes el press inclinado del lunes, acá vas a ver tu mejor serie de cada semana.
      </Text>
    );
  const loads = points.map((p) => p.load),
    min = Math.min(...loads),
    max = Math.max(...loads);
  const label = points
    .map((p) => `semana ${p.week}: ${format(p.load)} kg por ${format(p.reps)}`)
    .join('; ');
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={'Press inclinado. ' + label}
      style={{flexDirection: 'row', gap: 12, height: 170, alignItems: 'flex-end'}}
    >
      {points.map((p, i) => (
        <View key={p.week} style={{flex: 1, gap: 6, justifyContent: 'flex-end', height: '100%'}}>
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 18,
              textAlign: 'center',
              color: colors.forest,
            }}
          >
            {format(p.load)} kg
          </Text>
          <View
            style={{
              height: 36 + (max === min ? 50 : ((p.load - min) / (max - min)) * 70),
              borderRadius: 8,
              backgroundColor: i === points.length - 1 ? colors.forest : colors.limeStrong,
            }}
          />
          <Text style={[styles.small, {fontSize: 13, textAlign: 'center'}]}>
            Sem {p.week} · {format(p.reps)} reps
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Formulario semanal. Se vuelve a montar cuando cambia el registro guardado. */
function WeekForm({
  current,
  ready,
  onSaved,
}: {
  current?: Checkin;
  ready: boolean;
  onSaved: () => Promise<void>;
}) {
  const [weight, setWeight] = useState(current?.weight != null ? String(current.weight) : '');
  const [waist, setWaist] = useState(current?.waist != null ? String(current.waist) : '');
  const [knee, setKnee] = useState<Knee | undefined>(current?.knee);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function save() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setSaved('');
    try {
      const w = weight.trim() ? decimal(weight) : null,
        c = waist.trim() ? decimal(waist) : null;
      if (Number.isNaN(w) || Number.isNaN(c)) throw new Error('Usá números, por ejemplo 95,8.');
      if (w === null && c === null && !knee)
        throw new Error('Anotá al menos el peso, la cintura o cómo sigue la rodilla.');
      await api<Checkin>('/checkins', 'POST', {weight: w, waist: c, knee});
      setSaved('Semana guardada.');
      await onSaved();
    } catch (err) {
      setError(message(err));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <View style={{gap: 14}}>
      <Text accessibilityRole="header" style={styles.title}>
        Registro de esta semana
      </Text>
      <View style={{flexDirection: 'row', gap: 10}}>
        <Field
          label="Peso"
          suffix="kg"
          hint="Promedio de 3 pesajes"
          keyboardType="decimal-pad"
          value={weight}
          onChangeText={setWeight}
          placeholder="—"
        />
        <Field
          label="Cintura"
          suffix="cm"
          hint="Mismo punto y hora"
          keyboardType="decimal-pad"
          value={waist}
          onChangeText={setWaist}
          placeholder="—"
        />
      </View>
      <View style={{gap: 6}}>
        <Text style={styles.label}>Rodilla al día siguiente</Text>
        <View
          accessibilityRole="radiogroup"
          style={{
            flexDirection: 'row',
            gap: 4,
            padding: 4,
            backgroundColor: '#ECEBE2',
            borderRadius: 14,
          }}
        >
          {knees.map(([value, label]) => (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{checked: knee === value}}
              onPress={() => setKnee(knee === value ? undefined : value)}
              style={{
                flex: 1,
                minHeight: 44,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: knee === value ? colors.paper : 'transparent',
              }}
            >
              <Text
                style={{
                  fontFamily: knee === value ? fonts.bold : fonts.semibold,
                  fontSize: 15,
                  color: colors.forest,
                }}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Button
        label={busy ? 'Guardando…' : current ? 'Actualizar semana' : 'Guardar semana'}
        disabled={!ready || busy}
        onPress={() => void save()}
      />
      {saved ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.small, {fontFamily: fonts.semibold, color: colors.forest}]}
        >
          {saved}
        </Text>
      ) : null}
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/** Progreso: diario semanal y mejor serie del press. */
export default function Progress() {
  const {state, refresh} = useDiary();
  const current = state?.checkins.find((c) => c.week === state.week);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const week = Math.min(state?.week ?? 1, plan.weeks);

  async function task(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(message(err));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function confirm(title: string, text: string, action: () => void) {
    if (Platform.OS === 'web') {
      if (globalThis.confirm(text)) action();
    } else
      Alert.alert(title, text, [
        {text: 'Cancelar', style: 'cancel'},
        {text: 'Confirmar', style: 'destructive', onPress: action},
      ]);
  }
  const history = [...(state?.checkins ?? [])].sort((a, b) => b.week - a.week);

  return (
    <Page>
      <Heading title="Progreso" subtitle={`Semana ${week} de ${plan.weeks} · ${plan.name}`} />
      <View style={[styles.card, {gap: 12}]}>
        <View style={[styles.row, {justifyContent: 'space-between'}]}>
          <Text style={styles.eyebrow}>Press inclinado · 1ª serie</Text>
          <Text style={[styles.small, {fontSize: 13}]}>por mano</Text>
        </View>
        {state ? <PressChart state={state} /> : null}
      </View>
      <View style={{flexDirection: 'row', gap: 10}}>
        <LinkButton
          label="Tendencias"
          href="/progreso/tendencias"
          variant="soft"
          style={{flex: 1}}
        />
        <LinkButton
          label="Fotos al espejo"
          href="/progreso/espejo"
          variant="soft"
          style={{flex: 1}}
        />
      </View>
      <WeekForm
        key={`${state?.week}-${current?.id ?? 'nueva'}`}
        current={current}
        ready={!!state}
        onSaved={refresh}
      />
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      {history.length ? (
        <View style={{gap: 8}}>
          <Text accessibilityRole="header" style={styles.title}>
            Historial semanal
          </Text>
          {history.map((c) => (
            <View key={c.id} style={[styles.row, styles.divider, {paddingVertical: 10}]}>
              <Text style={[styles.mono, {width: 56}]}>SEM {c.week}</Text>
              <Text style={[styles.body, {flex: 1}]}>
                {[
                  c.weight != null ? format(c.weight) + ' kg' : null,
                  c.waist != null ? format(c.waist) + ' cm' : null,
                  c.knee ? 'rodilla ' + c.knee : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              <Button
                label="Quitar"
                variant="outline"
                compact
                disabled={busy}
                onPress={() =>
                  confirm(
                    'Quitar semana',
                    `¿Quitar el registro de la semana ${c.week}?`,
                    () =>
                      void task(async () => {
                        await api('/checkins/' + c.id, 'DELETE');
                        await refresh();
                      }),
                  )
                }
              />
            </View>
          ))}
        </View>
      ) : null}
      <LinkRow href="/progreso/avances">
        <Text style={[styles.label, {fontSize: 16}]}>Cuándo ver avances</Text>
      </LinkRow>
      <LinkRow href="/ajustes" last>
        <Text style={[styles.label, {fontSize: 16}]}>Ajustes y cuenta</Text>
      </LinkRow>
      <Button
        label="Reiniciar el plan desde hoy"
        variant="outline"
        compact
        disabled={!state || busy}
        onPress={() =>
          confirm(
            'Reiniciar plan',
            'La semana 1 empieza hoy. Tus registros se conservan.',
            () =>
              void task(async () => {
                await api('/plan', 'POST', {});
                await refresh();
              }),
          )
        }
      />
    </Page>
  );
}
