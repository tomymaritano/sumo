import {View} from 'react-native';
import {Controller, type Resolver, useForm, useWatch} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {mealSchema, type MealValues} from '@sumo/shared';
import type {Food, Macro, Unit} from '../api';
import type {NewMeal} from '../state';
import {Button, Field, T} from './ui';

export const macroKeys: Macro[] = ['calories', 'protein', 'carbs', 'fat'];
const macroNames: Record<Macro, string> = {
  calories: 'Calorías (kcal)',
  protein: 'Proteína (g)',
  carbs: 'Carbohidratos (g)',
  fat: 'Grasas (g)',
};
const manualUnits = ['porción', 'g', 'ml'] as const;

/** Form state: everything is typed text until mealSchema parses it. */
type EditorValues = Record<'name' | 'amount' | Macro, string> & {unit: Unit};
// mealSchema's input type is `unknown` for its preprocessed number fields;
// the editor always feeds it strings, so narrow the resolver to that.
const resolver = zodResolver(mealSchema) as Resolver<EditorValues, unknown, MealValues>;

const toValues = (food: Food): EditorValues => ({
  name: food.name,
  amount: String(food.amount),
  unit: food.unit,
  calories: food.calories === null ? '' : String(food.calories),
  protein: food.protein === null ? '' : String(food.protein),
  carbs: food.carbs === null ? '' : String(food.carbs),
  fat: food.fat === null ? '' : String(food.fat),
});

/**
 * Turns the parsed form into the meal to save. Manual foods in g/ml are
 * entered per 100 units (like a label); everything else is entered per the
 * draft's reference amount. Values are scaled to what was eaten.
 */
function toMeal(draft: Food, form: MealValues): NewMeal {
  const per = draft.source === 'manual' && form.unit !== 'porción' ? 100 : draft.amount;
  const macros = {} as Record<Macro, number | null>;
  for (const k of macroKeys) {
    const value = form[k];
    macros[k] = value === undefined ? null : Math.round(((value * form.amount) / per) * 10) / 10;
  }
  return {
    name: form.name,
    amount: form.amount,
    unit: form.unit,
    source: draft.source,
    barcode: draft.barcode,
    ...macros,
  };
}

/** Checks a meal about to be saved against the same limits as the server. */
export function mealProblem(meal: NewMeal): string | undefined {
  const result = mealSchema.safeParse({
    name: meal.name,
    amount: meal.amount,
    unit: meal.unit,
    calories: meal.calories ?? undefined,
    protein: meal.protein ?? undefined,
    carbs: meal.carbs ?? undefined,
    fat: meal.fat ?? undefined,
  });
  return result.success ? undefined : result.error.issues[0]?.message;
}

function hint(draft: Food, unit: Unit) {
  if (draft.source !== 'manual')
    return `Valores de referencia por ${draft.amount} ${draft.unit}. ${draft.note ?? ''}`;
  return unit === 'porción'
    ? 'Ingresá los valores por una porción.'
    : `Ingresá valores por 100 ${unit}, como en la etiqueta.`;
}

/** Name, amount, unit and nutrition of a meal; prefilled from a scanned or estimated food. */
export function MealEditor({
  draft,
  saving,
  onSave,
}: Readonly<{draft: Food; saving: boolean; onSave: (meal: NewMeal) => void}>) {
  const {control, handleSubmit, setError, formState} = useForm<EditorValues, unknown, MealValues>({
    defaultValues: toValues(draft),
    resolver,
  });
  const unit = useWatch({control, name: 'unit'});

  const submit = handleSubmit((form) => {
    const meal = toMeal(draft, form);
    // Scaling can push the totals past the server's limits; catch that here.
    const problem = mealProblem(meal);
    if (problem) setError('root', {message: problem});
    else onSave(meal);
  });

  return (
    <>
      <Controller
        control={control}
        name="name"
        render={({field, fieldState}) => (
          <Field
            ref={field.ref}
            label="Nombre de la comida"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            maxLength={120}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="amount"
        render={({field, fieldState}) => (
          <Field
            ref={field.ref}
            label="Cuánto comiste"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            keyboardType="decimal-pad"
            error={fieldState.error?.message}
          />
        )}
      />
      {draft.source === 'manual' ? (
        <Controller
          control={control}
          name="unit"
          render={({field}) => (
            <View className="flex-row flex-wrap items-center gap-2">
              {manualUnits.map((u) => (
                <Button
                  key={u}
                  label={u}
                  variant={field.value === u ? 'primary' : 'outline'}
                  compact
                  onPress={() => field.onChange(u)}
                />
              ))}
            </View>
          )}
        />
      ) : (
        <T>Unidad: {draft.unit}</T>
      )}
      <T>{hint(draft, unit)}</T>
      {macroKeys.map((k) => (
        <Controller
          key={k}
          control={control}
          name={k}
          render={({field, fieldState}) => (
            <Field
              ref={field.ref}
              label={macroNames[k]}
              keyboardType="decimal-pad"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
            />
          )}
        />
      ))}
      {formState.errors.root ? <T variant="error">{formState.errors.root.message}</T> : null}
      <Button label="Guardar comida" loading={saving} onPress={() => void submit()} />
    </>
  );
}
