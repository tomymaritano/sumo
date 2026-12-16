import {useState} from 'react';
import {Alert, Platform, Pressable, View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {Controller, Resolver, useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {setSchema, sides, SetValues} from '@sumo/shared';
import {Day, Exercise, format, message, Series} from '../../api';
import {useAddSet, useDiary, useRemove} from '../../state';
import {haptic} from '../../haptics';
import {fichaFor} from '../../data/guia';
import {
  Button,
  Card,
  DayPills,
  Field,
  Heading,
  ListItem,
  Page,
  Row,
  Sheet,
  T,
} from '../../components/ui';
import {CheckIcon} from '../../components/icons';

type Side = (typeof sides)[number];
type SetInput = {load: string; quantity: string; side: '' | Side};

const sideOptions: ['' | Side, string][] = [
  ['', 'Sin lado'],
  ['izquierda', 'Izquierda'],
  ['derecha', 'Derecha'],
  ['ambos', 'Ambos'],
];

const unitLabel = (e: Exercise) => (e.unit === 'reps' ? 'reps' : e.unit);

/**
 * Validates with the shared set schema. An empty load means bodyweight or no
 * load (0), and "Sin lado" means no side at all.
 */
function resolverFor(unit: Exercise['unit']): Resolver<SetInput, unknown, SetValues> {
  const resolve = zodResolver(setSchema(unit));
  return (values, context, options) =>
    resolve(
      {...values, load: values.load.trim() || '0', side: values.side || undefined},
      context,
      options as unknown as Parameters<typeof resolve>[2],
    ) as unknown as ReturnType<Resolver<SetInput, unknown, SetValues>>;
}

/** Sheet to log one set (or block) of the selected exercise. */
function SetSheet({
  exercise,
  day,
  last,
  onClose,
}: Readonly<{exercise: Exercise; day: Day; last?: Series; onClose: () => void}>) {
  const addSet = useAddSet();
  const {control, handleSubmit} = useForm<SetInput, unknown, SetValues>({
    resolver: resolverFor(exercise.unit),
    defaultValues: {
      load: last?.load ? String(last.load) : '',
      quantity: last ? String(last.quantity) : '',
      side: (last?.side as Side | undefined) ?? '',
    },
  });
  const save = handleSubmit(async (v) => {
    try {
      await addSet.mutateAsync({
        day: day.id,
        exercise: exercise.id,
        load: v.load,
        quantity: v.quantity,
        side: v.side,
      });
      onClose();
    } catch {
      // The error is shown from addSet.error below.
    }
  });
  const quantityLabel =
    exercise.unit === 'reps' ? 'Repeticiones' : exercise.unit === 'min' ? 'Minutos' : 'Metros';

  return (
    <Sheet
      title={exercise.name}
      onClose={() => {
        if (!addSet.isPending) onClose();
      }}
    >
      <T>
        {exercise.target} · {exercise.note}
      </T>
      <Row className="items-start">
        {exercise.unit !== 'min' ? (
          <Controller
            control={control}
            name="load"
            render={({field, fieldState}) => (
              <Field
                ref={field.ref}
                label="Carga"
                suffix="kg"
                keyboardType="decimal-pad"
                placeholder="0"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
              />
            )}
          />
        ) : null}
        <Controller
          control={control}
          name="quantity"
          render={({field, fieldState}) => (
            <Field
              ref={field.ref}
              label={quantityLabel}
              keyboardType={exercise.unit === 'reps' ? 'number-pad' : 'decimal-pad'}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
            />
          )}
        />
      </Row>
      {exercise.unit !== 'min' ? (
        <Controller
          control={control}
          name="side"
          render={({field}) => (
            <View className="flex-row flex-wrap items-center gap-2">
              {sideOptions.map(([value, label]) => (
                <Button
                  key={label}
                  label={label}
                  compact
                  variant={field.value === value ? 'primary' : 'outline'}
                  onPress={() => field.onChange(value)}
                />
              ))}
            </View>
          )}
        />
      ) : null}
      <T variant="small">
        Para comparar sesiones, anotá la carga siempre igual. En mancuernas, usá kilos por mano. Sin
        carga o con tu peso, dejá 0.
      </T>
      {addSet.error ? <T variant="error">{message(addSet.error)}</T> : null}
      <Button label="Guardar serie" loading={addSet.isPending} onPress={() => void save()} />
    </Sheet>
  );
}

/** A logged set inside an exercise card; animates in when added. */
function SetRow({
  set,
  index,
  exercise,
  disabled,
  onRemove,
}: Readonly<{
  set: Series;
  index: number;
  exercise: Exercise;
  disabled: boolean;
  onRemove: () => void;
}>) {
  const isMain = set.exercise === exercise.id;
  return (
    <ListItem>
      <Row className="min-h-[52px] rounded-md border border-border px-3.5">
        <T variant="mono" className="w-[22px] text-[15px] text-muted">
          {index + 1}
        </T>
        <T className="flex-1 font-sans-semibold text-[17px] text-ink">
          {isMain ? '' : 'Alt. · '}
          {set.load ? format(set.load) + ' kg × ' : ''}
          {format(set.quantity)} {unitLabel(isMain ? exercise : (exercise.alternative ?? exercise))}
          {set.side ? ' · ' + set.side : ''}
        </T>
        <CheckIcon size={24} />
        <Button variant="outline" compact label="Quitar" disabled={disabled} onPress={onRemove} />
      </Row>
    </ListItem>
  );
}

function ExerciseCard({
  e,
  last,
  saved,
  busy,
  canLog,
  onLog,
  onRemove,
}: Readonly<{
  e: Exercise;
  last?: Series;
  saved: Series[];
  busy: boolean;
  canLog: boolean;
  onLog: (e: Exercise) => void;
  onRemove: (s: Series) => void;
}>) {
  const ficha = fichaFor(e.id);
  return (
    <Card className="gap-2.5">
      <Row className="items-start">
        <View className="flex-1 gap-0.5">
          <T variant="title" className="text-[17px]">
            {e.name}
          </T>
          <T className="font-sans-semibold text-[15px] text-ink">{e.target}</T>
        </View>
        {ficha ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={'Técnica de ' + e.name}
            hitSlop={8}
            onPress={() => router.push(`/entrenar/ficha/${ficha.id}`)}
            className="min-h-8 justify-center active:opacity-70"
          >
            <T variant="label" className="underline">
              Técnica
            </T>
          </Pressable>
        ) : null}
      </Row>
      <T variant="small">{e.note}</T>
      {last ? (
        <T variant="small" className="font-sans-medium">
          Última vez · {format(last.load)} kg × {format(last.quantity)} {unitLabel(e)}
          {last.side ? ' · ' + last.side : ''}
        </T>
      ) : null}
      {saved.length ? (
        <View className="gap-2">
          {saved.map((s, i) => (
            <SetRow
              key={s.id}
              set={s}
              index={i}
              exercise={e}
              // Optimistic rows have a temporary ID the server doesn't know yet.
              disabled={busy || s.id.startsWith('tmp-')}
              onRemove={() => onRemove(s)}
            />
          ))}
        </View>
      ) : null}
      <View className="flex-row flex-wrap items-center gap-2">
        <Button
          label={e.unit === 'reps' ? 'Anotar serie' : 'Anotar bloque'}
          compact
          disabled={!canLog}
          onPress={() => onLog(e)}
        />
        {e.alternative ? (
          <Button
            label={e.alternative.name}
            compact
            variant="outline"
            disabled={!canLog}
            onPress={() => onLog(e.alternative!)}
          />
        ) : null}
      </View>
    </Card>
  );
}

/** Sesión en curso: anotar series, pesos y repeticiones del día elegido. */
export default function Session() {
  const {dia} = useLocalSearchParams<{dia?: string}>();
  const {plan, state} = useDiary();
  const remove = useRemove('sets');
  const [selected, setSelected] = useState<Exercise>();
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
  function confirmRemove(s: Series) {
    const removeSet = () => remove.mutate(s.id);
    haptic.warning();
    if (Platform.OS === 'web') {
      if (globalThis.confirm('¿Eliminar este registro?')) removeSet();
    } else
      Alert.alert('Eliminar registro', '¿Querés quitar esta serie del diario?', [
        {text: 'Cancelar', style: 'cancel'},
        {text: 'Eliminar', style: 'destructive', onPress: removeSet},
      ]);
  }
  const card = (e: Exercise) => (
    <ExerciseCard
      key={e.id + e.target}
      e={e}
      last={history(e, true).at(-1)}
      saved={today.filter((s) => s.exercise === e.id || s.exercise === e.alternative?.id)}
      busy={remove.isPending}
      canLog={!!state && !remove.isPending}
      onLog={(x) => {
        remove.reset();
        setSelected(x);
      }}
      onRemove={confirmRemove}
    />
  );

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
        <View className="gap-1 rounded-lg bg-lime p-4">
          <T className="font-display text-[24px] text-forestDeep">{active.title}</T>
          <T className="font-sans-semibold text-[15px] text-forestDeep">
            {today.length === 0
              ? 'Todavía no anotaste series hoy.'
              : `${today.length} ${today.length === 1 ? 'registro' : 'registros'} en la sesión de hoy.`}
          </T>
        </View>
      ) : null}
      {active?.id === 4 ? (
        <T>Semana 1 · Probá la prensa con dos series livianas y en un recorrido sin dolor.</T>
      ) : null}
      {active?.id === 2 ? (
        <T>Semana 1 · Dos series de goblet y omití la prensa del martes.</T>
      ) : null}
      {primary.map(card)}
      {extra.length ? (
        <T variant="title" accessibilityRole="header">
          Extras si tenés tiempo
        </T>
      ) : null}
      {extra.map(card)}
      {remove.error && !selected ? <T variant="error">{message(remove.error)}</T> : null}
      {selected && active ? (
        <SetSheet
          key={selected.id}
          exercise={selected}
          day={active}
          last={history(selected).at(-1)}
          onClose={() => setSelected(undefined)}
        />
      ) : null}
    </Page>
  );
}
