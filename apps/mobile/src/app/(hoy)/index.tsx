import {ReactNode, useState} from 'react';
import {Alert, Linking, Platform, Pressable, Text, View} from 'react-native';
import {router} from 'expo-router';
import {Food, format, Macro, Meal, message} from '../../api';
import {NewMeal, useAddMeal, useDiary, useRemove} from '../../state';
import {haptic} from '../../haptics';
import {
  Card,
  Heading,
  ListItem,
  Page,
  PressableScale,
  ProgressBar,
  Row,
  Sheet,
  T,
} from '../../components/ui';
import {
  BarcodeIcon,
  CameraIcon,
  ChevronRight,
  PlateIcon,
  SearchIcon,
  TrashIcon,
} from '../../components/icons';
import {EmptyState, useCountUp} from '../../components/feedback';
import {Avatar, displayName} from '../../components/Avatar';
import {useAuth} from '../../auth';
import {MealEditor, macroKeys} from '../../components/hoy-meal-editor';
import {BarcodePanel, EstimatePanel, PhotoKind, PhotoPanel} from '../../components/hoy-scan';
import {blankFood, useTask} from '../../components/hoy-task';

type Panel = 'barcode' | 'photo' | 'editor' | 'estimate';
const panelTitles: Record<Panel, string> = {
  barcode: 'Escanear código',
  photo: 'Analizar comida',
  estimate: 'Estimación del plato',
  editor: 'Registrar comida',
};
type Totals = Record<Macro, number>;

function sumMeals(meals: Meal[]): Totals {
  const totals = {calories: 0, protein: 0, carbs: 0, fat: 0};
  for (const m of meals) for (const k of macroKeys) totals[k] += m[k] ?? 0;
  return totals;
}

function dateLabel(date?: string) {
  if (!date) return 'Tu objetivo diario';
  const label = new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
    timeZone: 'UTC',
  }).format(new Date(date + 'T12:00:00Z'));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function proteinStatus(loaded: boolean, left: number, unknown: number) {
  let status = 'Conectá el diario para ver tu total.';
  if (loaded)
    status =
      left > 0 ? `Te faltan ${format(left)} g según lo anotado.` : 'Llegaste a tu objetivo de hoy.';
  return status + (unknown ? ` ${unknown} sin dato de proteína.` : '');
}

/** Hoy: protein so far, ways to log a meal and today's meals. */
export default function Today() {
  const {state} = useDiary();
  const {enabled, session} = useAuth();
  const profileName = enabled ? displayName(session) : '';
  const task = useTask();
  const addMeal = useAddMeal();
  const removeMeal = useRemove('meals');
  const [panel, setPanel] = useState<Panel>();
  const [draft, setDraft] = useState<Food>(blankFood);
  // Remounts the editor so each new draft starts from fresh form values.
  const [draftRev, setDraftRev] = useState(0);
  const [estimate, setEstimate] = useState<Food>();
  const [photoKind, setPhotoKind] = useState<PhotoKind>('label');
  const meals = state?.meals.filter((m) => m.date === state.date) ?? [];
  const totals = sumMeals(meals);
  const goal = state?.goal ?? 160;

  function edit(food: Food) {
    setDraft(food);
    setDraftRev((r) => r + 1);
    task.fail('');
    setPanel('editor');
  }
  function open(next: Panel) {
    task.fail('');
    addMeal.reset();
    if (next === 'editor') edit(blankFood);
    else setPanel(next);
  }
  function close() {
    if (task.locked() || addMeal.isPending) return;
    setPanel(undefined);
    task.fail('');
  }
  function save(meal: NewMeal) {
    addMeal.mutate(meal, {
      onSuccess: () => {
        setPanel(undefined);
        setEstimate(undefined);
      },
    });
  }
  function scanned(food: Food) {
    if (food.source === 'plate') {
      setEstimate(food);
      setPanel('estimate');
    } else edit(food);
  }
  function remove(meal: Meal) {
    const doRemove = () => removeMeal.mutate(meal.id);
    haptic.warning();
    if (Platform.OS === 'web') {
      if (globalThis.confirm('¿Eliminar ' + meal.name + '?')) doRemove();
    } else
      Alert.alert('Eliminar comida', meal.name, [
        {text: 'Cancelar', style: 'cancel'},
        {text: 'Eliminar', style: 'destructive', onPress: doRemove},
      ]);
  }

  const sheetError = task.error || (addMeal.error ? message(addMeal.error) : '');
  return (
    <Page>
      <Row className="items-start justify-between">
        <Heading title="Hoy" subtitle={dateLabel(state?.date)} />
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Tu perfil y ajustes"
          hitSlop={8}
          onPress={() => router.push('/ajustes')}
          className="mt-1 active:opacity-70"
        >
          <Avatar name={profileName || 'Sumo'} size={44} />
        </Pressable>
      </Row>
      <ProteinSummary
        loaded={!!state}
        protein={totals.protein}
        goal={goal}
        unknown={meals.filter((m) => m.protein === null).length}
        calories={totals.calories}
        calorieGoal={state?.calorieGoal ?? null}
      />
      <View className="gap-2.5">
        <T variant="title" accessibilityRole="header">
          Agregar comida
        </T>
        <Row className="gap-2.5">
          <ActionTile
            label="Escanear"
            hint="Envases"
            icon={<BarcodeIcon size={26} />}
            disabled={!state}
            onPress={() => open('barcode')}
          />
          <ActionTile
            label="Buscar"
            hint="Platos caseros"
            icon={<SearchIcon size={26} />}
            disabled={!state}
            onPress={() => router.push('/buscar')}
          />
          <ActionTile
            label="Foto"
            hint="Plato o etiqueta"
            icon={<CameraIcon size={26} />}
            disabled={!state}
            onPress={() => open('photo')}
          />
        </Row>
        <Pressable
          accessibilityRole="button"
          disabled={!state}
          onPress={() => open('editor')}
          className="min-h-11 items-center justify-center self-center px-3 active:opacity-70"
        >
          <T variant="label" className="text-muted underline">
            O cargala a mano
          </T>
        </Pressable>
      </View>
      <MealList meals={meals} totals={totals} removing={removeMeal.isPending} onRemove={remove} />
      <FoodDataCredit />
      {removeMeal.error && !panel ? <T variant="error">{message(removeMeal.error)}</T> : null}
      {panel ? (
        <Sheet title={panelTitles[panel]} onClose={close}>
          {panel === 'barcode' ? <BarcodePanel task={task} onFound={edit} /> : null}
          {panel === 'photo' ? (
            <PhotoPanel
              task={task}
              enabled={!!state?.photoEnabled}
              kind={photoKind}
              onKind={setPhotoKind}
              onResult={scanned}
            />
          ) : null}
          {panel === 'estimate' && estimate ? (
            <EstimatePanel
              estimate={estimate}
              saving={addMeal.isPending}
              onSave={save}
              onAdjust={edit}
            />
          ) : null}
          {panel === 'editor' ? (
            <MealEditor key={draftRev} draft={draft} saving={addMeal.isPending} onSave={save} />
          ) : null}
          {sheetError ? <T variant="error">{sheetError}</T> : null}
        </Sheet>
      ) : null}
    </Page>
  );
}

function ProteinSummary({
  loaded,
  protein,
  goal,
  unknown,
  calories,
  calorieGoal,
}: Readonly<{
  loaded: boolean;
  protein: number;
  goal: number;
  unknown: number;
  calories: number;
  calorieGoal: number | null;
}>) {
  const shown = useCountUp(protein);
  return (
    <Card className="gap-3">
      <Row className="justify-between">
        <T variant="label" className="uppercase tracking-wide text-muted">
          Proteína
        </T>
        <Pressable
          accessibilityRole="link"
          hitSlop={10}
          onPress={() => router.push('/meta')}
          className="min-h-8 flex-row items-center gap-0.5 active:opacity-70"
        >
          <T variant="label">Tu meta</T>
          <ChevronRight size={16} />
        </Pressable>
      </Row>
      <Row className="items-end gap-1.5">
        <T variant="number" className="text-[40px] leading-[44px]">
          {loaded ? format(Math.round(shown * 10) / 10) : '—'}
        </T>
        <T variant="subtitle" className="mb-1.5">
          de {goal} g
        </T>
      </Row>
      <ProgressBar
        value={protein / goal}
        label={`Proteína: ${format(protein)} de ${goal} gramos`}
      />
      <T variant="small">{proteinStatus(loaded, Math.max(0, goal - protein), unknown)}</T>
      {calorieGoal ? (
        <View className="gap-1.5 border-t border-border pt-3">
          <Row className="justify-between">
            <T variant="label" className="uppercase tracking-wide text-muted">
              Calorías
            </T>
            <T variant="small">
              {format(calories)} de {format(calorieGoal)} kcal
            </T>
          </Row>
          <ProgressBar
            value={calories / calorieGoal}
            height={8}
            fill={calories > calorieGoal ? '#C9A46B' : undefined}
            label={`Calorías: ${format(calories)} de ${format(calorieGoal)}`}
          />
        </View>
      ) : null}
    </Card>
  );
}

/** One way of adding a meal: big icon, short label, a hint below. */
function ActionTile({
  label,
  hint,
  icon,
  disabled,
  onPress,
}: Readonly<{
  label: string;
  hint: string;
  icon: ReactNode;
  disabled: boolean;
  onPress: () => void;
}>) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${hint}`}
      accessibilityState={{disabled}}
      disabled={disabled}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      className="flex-1 items-center gap-1.5 rounded-lg border border-border bg-paper px-2 py-4"
    >
      <View className="h-12 w-12 items-center justify-center rounded-full bg-limeSoft">{icon}</View>
      <T variant="label" className="text-[15px]">
        {label}
      </T>
      <T variant="small" className="text-center text-xs leading-4">
        {hint}
      </T>
    </PressableScale>
  );
}

function MealList({
  meals,
  totals,
  removing,
  onRemove,
}: Readonly<{
  meals: Meal[];
  totals: Totals;
  removing: boolean;
  onRemove: (meal: Meal) => void;
}>) {
  return (
    <>
      <View className="gap-1">
        <T variant="title" accessibilityRole="header">
          Comidas de hoy
        </T>
        <T variant="small">
          {format(totals.calories)} kcal · {format(totals.carbs)} g carbohidratos ·{' '}
          {format(totals.fat)} g grasas
        </T>
      </View>
      {meals.length === 0 ? (
        <EmptyState
          title="Todavía no anotaste comidas"
          body="Escaneá un envase, buscá un plato o sacale una foto. Con eso ya ves cuánta proteína te falta."
          icon={<PlateIcon size={26} />}
        />
      ) : null}
      {[...meals].reverse().map((m) => (
        <ListItem key={m.id}>
          <MealRow meal={m} disabled={removing} onRemove={() => onRemove(m)} />
        </ListItem>
      ))}
    </>
  );
}

function MealRow({
  meal,
  disabled,
  onRemove,
}: Readonly<{meal: Meal; disabled: boolean; onRemove: () => void}>) {
  const unit = meal.unit === 'porción' && meal.amount !== 1 ? 'porciones' : meal.unit;
  const protein =
    meal.protein === null ? 'proteína sin dato' : format(meal.protein) + ' g de proteína';
  return (
    <View className="flex-row items-center justify-between gap-2.5 rounded-lg border border-border bg-paper px-4 py-3">
      <View className="flex-1 gap-[3px]">
        <T variant="label" className="text-[17px]">
          {meal.name}
        </T>
        <T variant="small">
          {format(meal.amount)} {unit} · {protein}
          {meal.source === 'plate' ? ' · estimado' : meal.source === 'dish' ? ' · aproximado' : ''}
        </T>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Eliminar ${meal.name}`}
        hitSlop={6}
        // An optimistic row has no server id yet, so it can't be deleted.
        disabled={disabled || meal.id.startsWith('tmp-')}
        onPress={onRemove}
        className="h-11 w-11 items-center justify-center rounded-full active:bg-limeSoft disabled:opacity-40"
      >
        <TrashIcon size={20} />
      </Pressable>
    </View>
  );
}

function FoodDataCredit() {
  return (
    <T variant="small">
      Datos de{' '}
      <Text
        accessibilityRole="link"
        onPress={() => void Linking.openURL('https://world.openfoodfacts.org/')}
        className="text-ink underline"
      >
        Open Food Facts
      </Text>{' '}
      (ODbL). Revisá la etiqueta antes de guardarlos.
    </T>
  );
}
