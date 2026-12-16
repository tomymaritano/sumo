import {useRef, useState} from 'react';
import {Alert, Platform, Pressable, Text, View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {api, decimal, Exercise, format, message, Series} from '../../api';
import {useDiary} from '../../state';
import {fichaFor} from '../../data/guia';
import {
  Button,
  colors,
  DayPills,
  Field,
  fonts,
  Heading,
  Page,
  Sheet,
  styles,
} from '../../components/ui';
import {CheckIcon} from '../../components/icons';

const sides: [string, string][] = [
  ['', 'Sin lado'],
  ['izquierda', 'Izquierda'],
  ['derecha', 'Derecha'],
  ['ambos', 'Ambos'],
];

/** Sesión en curso: anotar series, pesos y repeticiones del día elegido. */
export default function Session() {
  const {dia} = useLocalSearchParams<{dia?: string}>();
  const {plan, state, refresh} = useDiary();
  const [selected, setSelected] = useState<Exercise>();
  const [load, setLoad] = useState('');
  const [quantity, setQuantity] = useState('');
  const [side, setSide] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const active =
    plan.find((d) => String(d.id) === dia) ?? plan.find((d) => d.id === state?.planDay) ?? plan[0];
  const today = state?.sets.filter((s) => s.date === state.date && s.day === active?.id) ?? [];
  const primary = active?.exercises.filter((e) => !e.optional) ?? [];
  const extra = active?.exercises.filter((e) => e.optional) ?? [];

  function history(e: Exercise, previous = false) {
    return (
      state?.sets.filter((s) => s.exercise === e.id && (!previous || s.date !== state.date)) ?? []
    );
  }
  function edit(e: Exercise) {
    const last = history(e).at(-1);
    setSelected(e);
    setError('');
    setLoad(last?.load ? String(last.load) : '');
    setQuantity(last ? String(last.quantity) : '');
    setSide(last?.side ?? '');
  }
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
  async function save() {
    if (!selected || !active) return;
    await task(async () => {
      const weight = load.trim() ? decimal(load) : 0;
      const qty = decimal(quantity);
      if (!Number.isFinite(weight) || !Number.isFinite(qty) || qty <= 0)
        throw new Error('Completá una cantidad válida y, si corresponde, los kilos.');
      await api<Series>('/sets', 'POST', {
        day: active.id,
        exercise: selected.id,
        load: weight,
        quantity: qty,
        side: side || undefined,
      });
      setSelected(undefined);
      await refresh();
    });
  }
  function remove(s: Series) {
    const removeSet = () =>
      void task(async () => {
        await api('/sets/' + s.id, 'DELETE');
        await refresh();
      });
    if (Platform.OS === 'web') {
      if (globalThis.confirm('¿Eliminar este registro?')) removeSet();
    } else
      Alert.alert('Eliminar registro', '¿Querés quitar esta serie del diario?', [
        {text: 'Cancelar', style: 'cancel'},
        {text: 'Eliminar', style: 'destructive', onPress: removeSet},
      ]);
  }
  function unitLabel(e: Exercise) {
    return e.unit === 'reps' ? 'reps' : e.unit;
  }

  function exerciseCard(e: Exercise) {
    const last = history(e, true).at(-1);
    const saved = today.filter((s) => s.exercise === e.id || s.exercise === e.alternative?.id);
    const ficha = fichaFor(e.id);
    return (
      <View key={e.id + e.target} style={[styles.card, {gap: 10}]}>
        <View style={[styles.row, {alignItems: 'flex-start'}]}>
          <View style={{flex: 1, gap: 2}}>
            <Text style={[styles.title, {fontSize: 17}]}>{e.name}</Text>
            <Text style={{fontFamily: fonts.semibold, fontSize: 15, color: colors.forest}}>
              {e.target}
            </Text>
          </View>
          {ficha ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={'Técnica de ' + e.name}
              hitSlop={8}
              onPress={() => router.push(`/entrenar/ficha/${ficha.id}`)}
              style={{minHeight: 32, justifyContent: 'center'}}
            >
              <Text style={[styles.label, {textDecorationLine: 'underline'}]}>Técnica</Text>
            </Pressable>
          ) : null}
        </View>
        <Text style={styles.small}>{e.note}</Text>
        {last ? (
          <Text style={[styles.small, {fontFamily: fonts.medium}]}>
            Última vez · {format(last.load)} kg × {format(last.quantity)} {unitLabel(e)}
            {last.side ? ' · ' + last.side : ''}
          </Text>
        ) : null}
        {saved.length ? (
          <View style={{gap: 8}}>
            {saved.map((s, i) => (
              <View
                key={s.id}
                style={[
                  styles.row,
                  {
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 14,
                    paddingHorizontal: 14,
                    minHeight: 52,
                  },
                ]}
              >
                <Text style={[styles.mono, {width: 22, color: colors.muted, fontSize: 15}]}>
                  {i + 1}
                </Text>
                <Text
                  style={{flex: 1, fontFamily: fonts.semibold, fontSize: 17, color: colors.forest}}
                >
                  {s.exercise !== e.id ? 'Alt. · ' : ''}
                  {s.load ? format(s.load) + ' kg × ' : ''}
                  {format(s.quantity)} {unitLabel(s.exercise === e.id ? e : (e.alternative ?? e))}
                  {s.side ? ' · ' + s.side : ''}
                </Text>
                <CheckIcon size={24} />
                <Button
                  variant="outline"
                  compact
                  label="Quitar"
                  disabled={busy}
                  onPress={() => remove(s)}
                />
              </View>
            ))}
          </View>
        ) : null}
        <View style={styles.wrap}>
          <Button
            label={e.unit === 'reps' ? 'Anotar serie' : 'Anotar bloque'}
            compact
            disabled={!state || busy}
            onPress={() => edit(e)}
          />
          {e.alternative ? (
            <Button
              label={e.alternative.name}
              compact
              variant="outline"
              disabled={!state || busy}
              onPress={() => edit(e.alternative!)}
            />
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <Page back={active ? {label: active.name, href: `/entrenar/${active.id}`} : undefined}>
      <Heading
        title="Entrenar"
        subtitle={active ? `${active.name} · ${active.label}` : 'Rutina de cinco días'}
      />
      <DayPills
        days={plan}
        active={active?.id}
        onSelect={(id) => router.setParams({dia: String(id)})}
      />
      {active ? (
        <View style={{backgroundColor: colors.lime, borderRadius: 18, padding: 16, gap: 4}}>
          <Text style={{fontFamily: fonts.display, fontSize: 24, color: colors.forest}}>
            {active.title}
          </Text>
          <Text style={{fontFamily: fonts.semibold, fontSize: 15, color: colors.forest}}>
            {today.length === 0
              ? 'Todavía no anotaste series hoy.'
              : `${today.length} ${today.length === 1 ? 'registro' : 'registros'} en la sesión de hoy.`}
          </Text>
        </View>
      ) : null}
      {active?.id === 4 ? (
        <Text style={styles.body}>
          Semana 1 · Probá la prensa con dos series livianas y en un recorrido sin dolor.
        </Text>
      ) : null}
      {active?.id === 2 ? (
        <Text style={styles.body}>
          Semana 1 · Dos series de goblet y omití la prensa del martes.
        </Text>
      ) : null}
      {primary.map(exerciseCard)}
      {extra.length ? (
        <Text accessibilityRole="header" style={styles.title}>
          Extras si tenés tiempo
        </Text>
      ) : null}
      {extra.map(exerciseCard)}
      {error && !selected ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      {selected ? (
        <Sheet
          title={selected.name}
          onClose={() => {
            if (!lock.current) {
              setSelected(undefined);
              setError('');
            }
          }}
        >
          <Text style={styles.body}>
            {selected.target} · {selected.note}
          </Text>
          <View style={{flexDirection: 'row', gap: 10}}>
            {selected.unit !== 'min' ? (
              <Field
                label="Carga"
                suffix="kg"
                keyboardType="decimal-pad"
                value={load}
                onChangeText={setLoad}
                placeholder="0"
              />
            ) : null}
            <Field
              label={
                selected.unit === 'reps'
                  ? 'Repeticiones'
                  : selected.unit === 'min'
                    ? 'Minutos'
                    : 'Metros'
              }
              keyboardType={selected.unit === 'reps' ? 'number-pad' : 'decimal-pad'}
              value={quantity}
              onChangeText={setQuantity}
            />
          </View>
          {selected.unit !== 'min' ? (
            <View style={styles.wrap}>
              {sides.map(([value, label]) => (
                <Button
                  key={label}
                  label={label}
                  compact
                  variant={side === value ? 'primary' : 'outline'}
                  onPress={() => setSide(value)}
                />
              ))}
            </View>
          ) : null}
          <Text style={styles.small}>
            Para comparar sesiones, anotá la carga siempre igual. En mancuernas, usá kilos por mano.
            Sin carga o con tu peso, dejá 0.
          </Text>
          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}
          <Button
            label={busy ? 'Guardando…' : 'Guardar serie'}
            disabled={busy}
            onPress={() => void save()}
          />
        </Sheet>
      ) : null}
    </Page>
  );
}
