import {ReactNode, useMemo, useState} from 'react';
import {Pressable, View} from 'react-native';
import {Day, format, Series} from '../../api';
import {useDiary} from '../../state';
import {Button, Card, cx, Heading, Page, PressableScale, Row, T} from '../../components/ui';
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
      <Card className="gap-3">
        <Row className="justify-between">
          <MonthArrow label="Mes anterior" onPress={() => move(-1)}>
            <ChevronLeft size={20} />
          </MonthArrow>
          <T variant="title" accessibilityRole="header">
            {capitalize(title)}
          </T>
          <MonthArrow label="Mes siguiente" disabled={isCurrent} onPress={() => move(1)}>
            <ChevronRight size={20} />
          </MonthArrow>
        </Row>
        <View className="flex-row">
          {weekdays.map((d, i) => (
            <T
              key={i}
              variant="small"
              className="flex-1 text-center font-sans-semibold text-[13px]"
            >
              {d}
            </T>
          ))}
        </View>
        <View className="flex-row flex-wrap">
          {cells.map((day, i) => {
            if (day === null) return <View key={i} className="aspect-square w-[14.2857%]" />;
            const date = iso(cursor.y, cursor.m, day);
            const active = date === selected;
            return (
              <DayCell
                key={i}
                day={day}
                log={logs.get(date)}
                isToday={date === today}
                active={active}
                onPress={() => setSelected(active ? undefined : date)}
              />
            );
          })}
        </View>
        <Row className="flex-wrap gap-4">
          <Legend swatch="bg-strength" label="Fuerza" />
          <Legend swatch="bg-lime" label="Solo cardio" />
          <Row className="gap-1.5">
            <View className="h-1.5 w-1.5 rounded-full bg-limeStrong" />
            <T variant="small">Fuerza + cardio</T>
          </Row>
        </Row>
      </Card>
      {detail ? (
        <Card>
          <T variant="title" className="text-[17px]">
            {capitalize(longDate.format(new Date(detail.date + 'T12:00:00Z')))}
          </T>
          {[...group(detail.strength), ...group(detail.cardio)].map(([id, list]) => (
            <Row key={id} className="justify-between gap-2">
              <T className="flex-1">{names.get(id) ?? id}</T>
              <T variant="mono">
                {units.get(id) === 'min'
                  ? `${format(list.reduce((a, s) => a + s.quantity, 0))} min`
                  : `${list.length} ${list.length === 1 ? 'serie' : 'series'} · ${format(Math.max(...list.map((s) => s.load)))} kg`}
              </T>
            </Row>
          ))}
        </Card>
      ) : selected ? (
        <T>Ese día no anotaste entrenamiento.</T>
      ) : null}
      <Row className="gap-2">
        <Stat value={String(strengthDays)} label="días de fuerza" />
        <Stat value={String(cardioDays)} label="días con cardio" />
        <Stat value={format(minutes)} label="min de cardio" />
      </Row>
      {month.length === 0 ? (
        <T variant="small">Cuando anotes series en una sesión, el día se marca acá.</T>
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

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function group(list: Series[]) {
  const map = new Map<string, Series[]>();
  for (const s of list) map.set(s.exercise, [...(map.get(s.exercise) ?? []), s]);
  return [...map.entries()];
}

function MonthArrow({
  label,
  disabled = false,
  onPress,
  children,
}: Readonly<{label: string; disabled?: boolean; onPress: () => void; children: ReactNode}>) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={10}
      onPress={onPress}
      className={cx(
        'h-11 w-11 items-center justify-center active:opacity-70',
        disabled && 'opacity-30',
      )}
    >
      {children}
    </Pressable>
  );
}

/** A day of the month: forest for strength, lime for cardio only, a dot when both. */
function DayCell({
  day,
  log,
  isToday,
  active,
  onPress,
}: Readonly<{day: number; log?: DayLog; isToday: boolean; active: boolean; onPress: () => void}>) {
  const kind = kindOf(log);
  const both = !!log?.strength.length && !!log?.cardio.length;
  const label = `${day}${kind ? `, ${kind === 'fuerza' ? 'fuerza' : 'cardio'}${both ? ' y cardio' : ''}` : ', sin entrenamiento'}${isToday ? ', hoy' : ''}`;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{selected: active}}
      onPress={onPress}
      className="aspect-square w-[14.2857%] p-[3px]"
    >
      <View
        className={cx(
          'flex-1 items-center justify-center gap-0.5 rounded-[12px]',
          kind === 'fuerza' ? 'bg-strength' : kind === 'cardio' ? 'bg-lime' : 'bg-transparent',
          (active || isToday) && 'border-2',
          active ? 'border-limeStrong' : 'border-ink',
        )}
      >
        <T
          className={cx(
            'text-[15px]',
            kind ? 'font-sans-bold' : 'font-sans-medium',
            kind === 'fuerza' ? 'text-warm' : kind === 'cardio' ? 'text-forestDeep' : 'text-ink',
          )}
        >
          {day}
        </T>
        {both ? <View className="h-1.5 w-1.5 rounded-full bg-lime" /> : null}
      </View>
    </PressableScale>
  );
}

function Legend({swatch, label}: Readonly<{swatch: string; label: string}>) {
  return (
    <Row className="gap-1.5">
      <View className={cx('h-3.5 w-3.5 rounded', swatch)} />
      <T variant="small">{label}</T>
    </Row>
  );
}

function Stat({value, label}: Readonly<{value: string; label: string}>) {
  return (
    <View className="flex-1 gap-0.5 rounded-md bg-limeSoft p-3">
      <T className="font-display text-[26px] text-ink">{value}</T>
      <T variant="small" className="text-[13px]">
        {label}
      </T>
    </View>
  );
}
