import {useState} from 'react';
import {Alert, Linking, Platform, Pressable, Text, View} from 'react-native';
import {router} from 'expo-router';
import {Food, format, Macro, Meal, message} from '../../api';
import {NewMeal, useAddMeal, useDiary, useRemove} from '../../state';
import {haptic} from '../../haptics';
import {
  Button,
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
import {ChevronRight, ScannerArt} from '../../components/icons';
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
      <Heading title="Hoy" subtitle={dateLabel(state?.date)} />
      <ProteinSummary
        loaded={!!state}
        protein={totals.protein}
        goal={goal}
        unknown={meals.filter((m) => m.protein === null).length}
        calories={totals.calories}
        calorieGoal={state?.calorieGoal ?? null}
      />
      <ScanCard disabled={!state} onPress={() => open('barcode')} />
      <View className="flex-row gap-2.5">
        <Button
          label="Buscar comida"
          variant="lime"
          onPress={() => router.push('/buscar')}
          disabled={!state}
          className="flex-1"
        />
        <Button label="Foto" variant="outline" onPress={() => open('photo')} disabled={!state} />
      </View>
      <Button
        label="Cargar a mano"
        variant="outline"
        compact
        onPress={() => open('editor')}
        disabled={!state}
      />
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
  return (
    <Card>
      <Row className="justify-between">
        <T variant="label" className="text-muted">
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
      <T variant="number">
        {loaded ? format(protein) : '—'} de {goal} g
      </T>
      <ProgressBar
        value={protein / goal}
        label={`Proteína: ${format(protein)} de ${goal} gramos`}
      />
      {calorieGoal ? (
        <T variant="small">
          {format(calories)} de {format(calorieGoal)} kcal
          {calorieGoal - calories > 0 ? ` · te quedan ${format(calorieGoal - calories)}` : ''}
        </T>
      ) : null}
      <T variant="small">{proteinStatus(loaded, Math.max(0, goal - protein), unknown)}</T>
    </Card>
  );
}

function ScanCard({disabled, onPress}: Readonly<{disabled: boolean; onPress: () => void}>) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel="Escanear código de barras"
      accessibilityState={{disabled}}
      disabled={disabled}
      onPress={onPress}
      className="h-[200px] items-center justify-center overflow-hidden rounded-lg bg-forest"
    >
      <ScannerArt width={350} height={200} />
      <View className="absolute bottom-3.5 rounded-pill bg-lime px-3.5 py-1.5">
        <T className="font-sans-bold text-sm text-forest">Escanear código</T>
      </View>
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
      {meals.length === 0 ? <T>Todavía no registraste comidas.</T> : null}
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
      <Button
        variant="outline"
        compact
        label="Eliminar"
        // An optimistic row has no server id yet, so it can't be deleted.
        disabled={disabled || meal.id.startsWith('tmp-')}
        onPress={onRemove}
      />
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
        className="text-forest underline"
      >
        Open Food Facts
      </Text>{' '}
      (ODbL). Revisá la etiqueta antes de guardarlos.
    </T>
  );
}
