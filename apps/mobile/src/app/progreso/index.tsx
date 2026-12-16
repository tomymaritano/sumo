import {useState} from 'react';
import {Pressable, View} from 'react-native';
import {Controller, useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {CheckinForm, checkinSchema, CheckinValues} from '@sumo/shared';
import {Checkin, format, Knee, message, Series, State} from '../../api';
import {useDiary, useRemove, useRestartPlan, useSaveCheckin} from '../../state';
import {plan} from '../../data/guia';
import {
  Button,
  Card,
  cx,
  Field,
  Heading,
  LinkButton,
  LinkRow,
  ListItem,
  Page,
  Row,
  T,
} from '../../components/ui';
import {confirm} from '../../components/confirm';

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

function PressChart({state}: Readonly<{state: State}>) {
  const points = pressByWeek(state);
  if (points.length === 0)
    return (
      <T variant="small">
        Cuando anotes el press inclinado del lunes, acá vas a ver tu mejor serie de cada semana.
      </T>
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
      className="h-[170px] flex-row items-end gap-3"
    >
      {points.map((p, i) => (
        <View key={p.week} className="h-full flex-1 justify-end gap-1.5">
          <T className="text-center font-display text-lg text-forest">{format(p.load)} kg</T>
          <View
            className={cx('rounded-[8px]', i === points.length - 1 ? 'bg-forest' : 'bg-limeStrong')}
            // Bar height scales with the load.
            style={{height: 36 + (max === min ? 50 : ((p.load - min) / (max - min)) * 70)}}
          />
          <T variant="small" className="text-center text-[13px]">
            Sem {p.week} · {format(p.reps)} reps
          </T>
        </View>
      ))}
    </View>
  );
}

const asText = (n?: number | null) => (n == null ? '' : String(n));

function KneePicker({value, onChange}: Readonly<{value?: Knee; onChange: (k?: Knee) => void}>) {
  return (
    <View className="gap-1.5">
      <T variant="label">Rodilla al día siguiente</T>
      <View accessibilityRole="radiogroup" className="flex-row gap-1 rounded-md bg-[#ECEBE2] p-1">
        {knees.map(([k, label]) => {
          const on = value === k;
          return (
            <Pressable
              key={k}
              accessibilityRole="radio"
              accessibilityState={{checked: on}}
              onPress={() => onChange(on ? undefined : k)}
              className={cx(
                'min-h-11 flex-1 items-center justify-center rounded-sm active:opacity-70',
                on ? 'bg-paper' : 'bg-transparent',
              )}
            >
              <T
                className={cx(
                  'text-[15px] text-forest',
                  on ? 'font-sans-bold' : 'font-sans-semibold',
                )}
              >
                {label}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Formulario semanal. Se vuelve a montar cuando cambia el registro guardado. */
function WeekForm({current, ready}: Readonly<{current?: Checkin; ready: boolean}>) {
  const save = useSaveCheckin();
  const [saved, setSaved] = useState(false);
  const {control, handleSubmit} = useForm<CheckinForm, unknown, CheckinValues>({
    resolver: zodResolver(checkinSchema),
    defaultValues: {
      weight: asText(current?.weight),
      waist: asText(current?.waist),
      knee: current?.knee,
    },
  });
  const submit = handleSubmit((v) => {
    setSaved(false);
    save.mutate(
      {weight: v.weight ?? null, waist: v.waist ?? null, knee: v.knee},
      {onSuccess: () => setSaved(true)},
    );
  });
  return (
    <View className="gap-3.5">
      <T variant="title" accessibilityRole="header">
        Registro de esta semana
      </T>
      <View className="flex-row gap-2.5">
        <Controller
          control={control}
          name="weight"
          render={({field, fieldState}) => (
            <Field
              label="Peso"
              suffix="kg"
              hint="Promedio de 3 pesajes"
              keyboardType="decimal-pad"
              placeholder="—"
              value={typeof field.value === 'string' ? field.value : ''}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              error={fieldState.error?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="waist"
          render={({field, fieldState}) => (
            <Field
              label="Cintura"
              suffix="cm"
              hint="Mismo punto y hora"
              keyboardType="decimal-pad"
              placeholder="—"
              value={typeof field.value === 'string' ? field.value : ''}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              error={fieldState.error?.message}
            />
          )}
        />
      </View>
      <Controller
        control={control}
        name="knee"
        render={({field}) => <KneePicker value={field.value} onChange={field.onChange} />}
      />
      <Button
        label={current ? 'Actualizar semana' : 'Guardar semana'}
        disabled={!ready}
        loading={save.isPending}
        onPress={() => void submit()}
      />
      {saved ? (
        <T
          variant="small"
          accessibilityLiveRegion="polite"
          className="font-sans-semibold text-forest"
        >
          Semana guardada.
        </T>
      ) : null}
      {save.error ? <T variant="error">{message(save.error)}</T> : null}
    </View>
  );
}

function History({checkins}: Readonly<{checkins: Checkin[]}>) {
  const remove = useRemove('checkins');
  if (!checkins.length) return null;
  return (
    <View className="gap-2">
      <T variant="title" accessibilityRole="header">
        Historial semanal
      </T>
      {checkins.map((c) => (
        <ListItem key={c.id}>
          <Row className="border-t border-border py-2.5">
            <T variant="mono" className="w-14">
              SEM {c.week}
            </T>
            <T className="flex-1">
              {[
                c.weight != null ? format(c.weight) + ' kg' : null,
                c.waist != null ? format(c.waist) + ' cm' : null,
                c.knee ? 'rodilla ' + c.knee : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </T>
            <Button
              label="Quitar"
              variant="outline"
              compact
              onPress={() =>
                confirm(
                  'Quitar semana',
                  `¿Quitar el registro de la semana ${c.week}?`,
                  'Confirmar',
                  () => remove.mutate(c.id),
                )
              }
            />
          </Row>
        </ListItem>
      ))}
      {remove.error ? <T variant="error">{message(remove.error)}</T> : null}
    </View>
  );
}

/** Progreso: diario semanal y mejor serie del press. */
export default function Progress() {
  const {state} = useDiary();
  const restart = useRestartPlan();
  const current = state?.checkins.find((c) => c.week === state.week);
  const week = Math.min(state?.week ?? 1, plan.weeks);
  const history = [...(state?.checkins ?? [])].sort((a, b) => b.week - a.week);

  return (
    <Page>
      <Heading title="Progreso" subtitle={`Semana ${week} de ${plan.weeks} · ${plan.name}`} />
      <Card className="gap-3">
        <Row className="justify-between">
          <T variant="label" className="text-muted">
            Press inclinado · 1ª serie
          </T>
          <T variant="small" className="text-[13px]">
            por mano
          </T>
        </Row>
        {state ? <PressChart state={state} /> : null}
      </Card>
      <View className="flex-row gap-2.5">
        <LinkButton
          label="Tendencias"
          href="/progreso/tendencias"
          variant="soft"
          className="flex-1"
        />
        <LinkButton
          label="Fotos al espejo"
          href="/progreso/espejo"
          variant="soft"
          className="flex-1"
        />
      </View>
      <WeekForm
        key={`${state?.week}-${current?.id ?? 'nueva'}`}
        current={current}
        ready={!!state}
      />
      <History checkins={history} />
      <LinkRow href="/progreso/avances">
        <T variant="label" className="text-base">
          Cuándo ver avances
        </T>
      </LinkRow>
      <LinkRow href="/ajustes" last>
        <T variant="label" className="text-base">
          Ajustes y cuenta
        </T>
      </LinkRow>
      <Button
        label="Reiniciar el plan desde hoy"
        variant="outline"
        compact
        disabled={!state}
        loading={restart.isPending}
        onPress={() =>
          confirm(
            'Reiniciar plan',
            'La semana 1 empieza hoy. Tus registros se conservan.',
            'Confirmar',
            () => restart.mutate(),
          )
        }
      />
      {restart.error ? <T variant="error">{message(restart.error)}</T> : null}
    </Page>
  );
}
