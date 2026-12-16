import {useMemo, useState} from 'react';
import {Pressable, Text, View} from 'react-native';
import {Day, format, Series} from '../../api';
import {useDiary} from '../../state';
import {Button, colors, fonts, Heading, Page, styles} from '../../components/ui';
import {ChevronLeft, ChevronRight} from '../../components/icons';

type Kind = 'fuerza' | 'cardio';
type DayLog = {date: string; strength: Series[]; cardio: Series[]};
const weekdays = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const monthName = new Intl.DateTimeFormat('es-AR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const longDate = new Intl.DateTimeFormat('es-AR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** Unidad de cada ejercicio de la rutina, incluidas las alternativas. */
function unitsOf(plan: Day[]) {
  const units = new Map<string, string>();
  const names = new Map<string, string>();
  for (const d of plan)
    for (const e of d.exercises)
      for (const x of [e, e.alternative]) {
        if (!x) continue;
        units.set(x.id, x.unit);
        names.set(x.id, x.name);
      }
  return {units, names};
}

/** Agrupa las series por fecha: minutos = cardio, el resto = fuerza. */
function logsByDate(sets: Series[], units: Map<string, string>) {
  const out = new Map<string, DayLog>();
  for (const s of sets) {
    const log = out.get(s.date) ?? {date: s.date, strength: [], cardio: []};
    (units.get(s.exercise) === 'min' ? log.cardio : log.strength).push(s);
    out.set(s.date, log);
  }
  return out;
}

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const kindOf = (log?: DayLog): Kind | undefined =>
  !log ? undefined : log.strength.length ? 'fuerza' : log.cardio.length ? 'cardio' : undefined;

/** Calendario: días entrenados del mes, fuerza en verde bosque y cardio en lima. */
export default function Calendar() {
  const {state, plan} = useDiary();
  const today = state?.date ?? new Date().toISOString().slice(0, 10);
  const [cursor, setCursor] = useState(() => ({
    y: Number(today.slice(0, 4)),
    m: Number(today.slice(5, 7)) - 1,
  }));
  const [selected, setSelected] = useState<string>();
  const {units, names} = useMemo(() => unitsOf(plan), [plan]);
  const logs = useMemo(() => logsByDate(state?.sets ?? [], units), [state?.sets, units]);

  const first = new Date(Date.UTC(cursor.y, cursor.m, 1));
  const days = new Date(Date.UTC(cursor.y, cursor.m + 1, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7; // lunes primero
  const cells: (number | null)[] = [
    ...Array(offset).fill(null),
    ...Array.from({length: days}, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);

  const prefix = iso(cursor.y, cursor.m, 1).slice(0, 7);
  const month = [...logs.values()].filter((l) => l.date.startsWith(prefix));
  const strengthDays = month.filter((l) => l.strength.length).length;
  const cardioDays = month.filter((l) => l.cardio.length).length;
  const minutes = month.reduce((sum, l) => sum + l.cardio.reduce((a, s) => a + s.quantity, 0), 0);
  const isCurrent = prefix === today.slice(0, 7);
  const title = monthName.format(first);

  function move(delta: number) {
    setSelected(undefined);
    setCursor((c) => {
      const d = new Date(Date.UTC(c.y, c.m + delta, 1));
      return {y: d.getUTCFullYear(), m: d.getUTCMonth()};
    });
  }
  const detail = selected ? logs.get(selected) : undefined;

  return (
    <Page back={{label: 'Semana', href: '/entrenar'}}>
      <Heading title="Calendario" subtitle="Tus días de entrenamiento" />
      <View style={[styles.card, {gap: 12}]}>
        <View style={[styles.row, {justifyContent: 'space-between'}]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mes anterior"
            hitSlop={10}
            onPress={() => move(-1)}
            style={{width: 44, height: 44, alignItems: 'center', justifyContent: 'center'}}
          >
            <ChevronLeft size={20} />
          </Pressable>
          <Text accessibilityRole="header" style={[styles.title, {fontSize: 18}]}>
            {title.charAt(0).toUpperCase() + title.slice(1)}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mes siguiente"
            disabled={isCurrent}
            hitSlop={10}
            onPress={() => move(1)}
            style={{
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: isCurrent ? 0.3 : 1,
            }}
          >
            <ChevronRight size={20} />
          </Pressable>
        </View>
        <View style={{flexDirection: 'row'}}>
          {weekdays.map((d, i) => (
            <Text
              key={i}
              style={[
                styles.small,
                {flex: 1, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 13},
              ]}
            >
              {d}
            </Text>
          ))}
        </View>
        <View style={{flexDirection: 'row', flexWrap: 'wrap'}}>
          {cells.map((day, i) => {
            if (day === null)
              return <View key={i} style={{width: `${100 / 7}%`, aspectRatio: 1}} />;
            const date = iso(cursor.y, cursor.m, day);
            const log = logs.get(date);
            const kind = kindOf(log);
            const both = !!log?.strength.length && !!log?.cardio.length;
            const isToday = date === today,
              active = date === selected;
            const label = `${day}${kind ? `, ${kind === 'fuerza' ? 'fuerza' : 'cardio'}${both ? ' y cardio' : ''}` : ', sin entrenamiento'}${isToday ? ', hoy' : ''}`;
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{selected: active}}
                onPress={() => setSelected(active ? undefined : date)}
                style={{width: `${100 / 7}%`, aspectRatio: 1, padding: 3}}
              >
                <View
                  style={{
                    flex: 1,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 2,
                    backgroundColor:
                      kind === 'fuerza'
                        ? colors.forest
                        : kind === 'cardio'
                          ? colors.lime
                          : 'transparent',
                    borderWidth: active || isToday ? 2 : 0,
                    borderColor: active ? colors.limeStrong : colors.forest,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: kind ? fonts.bold : fonts.medium,
                      fontSize: 15,
                      color: kind === 'fuerza' ? colors.warm : colors.forest,
                    }}
                  >
                    {day}
                  </Text>
                  {both ? (
                    <View
                      style={{width: 6, height: 6, borderRadius: 3, backgroundColor: colors.lime}}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
        <View style={[styles.row, {gap: 16, flexWrap: 'wrap'}]}>
          <Legend color={colors.forest} label="Fuerza" />
          <Legend color={colors.lime} label="Solo cardio" />
          <View style={[styles.row, {gap: 6}]}>
            <View
              style={{width: 6, height: 6, borderRadius: 3, backgroundColor: colors.limeStrong}}
            />
            <Text style={styles.small}>Fuerza + cardio</Text>
          </View>
        </View>
      </View>
      {detail ? (
        <View style={[styles.card, {gap: 8}]}>
          <Text style={[styles.title, {fontSize: 17}]}>
            {((s) => s.charAt(0).toUpperCase() + s.slice(1))(
              longDate.format(new Date(detail.date + 'T12:00:00Z')),
            )}
          </Text>
          {[...group(detail.strength), ...group(detail.cardio)].map(([id, list]) => (
            <View key={id} style={[styles.row, {justifyContent: 'space-between', gap: 8}]}>
              <Text style={[styles.body, {flex: 1}]}>{names.get(id) ?? id}</Text>
              <Text style={styles.mono}>
                {units.get(id) === 'min'
                  ? `${format(list.reduce((a, s) => a + s.quantity, 0))} min`
                  : `${list.length} ${list.length === 1 ? 'serie' : 'series'} · ${format(Math.max(...list.map((s) => s.load)))} kg`}
              </Text>
            </View>
          ))}
        </View>
      ) : selected ? (
        <Text style={styles.body}>Ese día no anotaste entrenamiento.</Text>
      ) : null}
      <View style={{flexDirection: 'row', gap: 8}}>
        <Stat value={String(strengthDays)} label="días de fuerza" />
        <Stat value={String(cardioDays)} label="días con cardio" />
        <Stat value={format(minutes)} label="min de cardio" />
      </View>
      {month.length === 0 ? (
        <Text style={styles.small}>Cuando anotes series en una sesión, el día se marca acá.</Text>
      ) : null}
      {!isCurrent ? (
        <Button
          label="Volver a este mes"
          variant="outline"
          compact
          onPress={() => {
            setSelected(undefined);
            setCursor({y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1});
          }}
        />
      ) : null}
    </Page>
  );
}

function group(list: Series[]) {
  const map = new Map<string, Series[]>();
  for (const s of list) map.set(s.exercise, [...(map.get(s.exercise) ?? []), s]);
  return [...map.entries()];
}
function Legend({color, label}: {color: string; label: string}) {
  return (
    <View style={[styles.row, {gap: 6}]}>
      <View style={{width: 14, height: 14, borderRadius: 4, backgroundColor: color}} />
      <Text style={styles.small}>{label}</Text>
    </View>
  );
}
function Stat({value, label}: {value: string; label: string}) {
  return (
    <View
      style={{flex: 1, backgroundColor: colors.limeSoft, borderRadius: 14, padding: 12, gap: 2}}
    >
      <Text style={{fontFamily: fonts.display, fontSize: 26, color: colors.forest}}>{value}</Text>
      <Text style={[styles.small, {fontSize: 13}]}>{label}</Text>
    </View>
  );
}
