import {Pressable, View} from 'react-native';
import {Controller, type Resolver, useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {goalNames, goals, profileSchema, type ProfileValues} from '@sumo/shared';
import type {Goal, Profile} from '../api';
import {message} from '../api';
import {useSaveProfile} from '../state';
import {Button, cx, Field, Row, T} from './ui';

const goalHints: Record<Goal, string> = {
  'bajar-grasa': 'Comer un poco menos y mantener la fuerza',
  'ganar-musculo': 'Comer un poco más y entrenar más series',
  'ganar-fuerza': 'Levantar más peso en los básicos',
  empezar: 'Crear el hábito, sin apuro',
};

type Values = {goal: Goal; sex?: 'f' | 'm'; birthYear: string; weightKg: string; heightCm: string};
const resolver = zodResolver(profileSchema()) as unknown as Resolver<
  Values,
  unknown,
  ProfileValues
>;

/** Objetivo y datos para calcular las metas de calorías y proteína. */
export function ProfileForm({
  initial,
  submitLabel = 'Seguir',
  onSaved,
}: Readonly<{initial?: Profile | null; submitLabel?: string; onSaved?: () => void}>) {
  const save = useSaveProfile();
  const {control, handleSubmit, formState} = useForm<Values, unknown, ProfileValues>({
    resolver,
    defaultValues: {
      goal: initial?.goal ?? 'bajar-grasa',
      sex: initial?.sex,
      birthYear: initial ? String(initial.birthYear) : '',
      weightKg: initial ? String(initial.weightKg).replace('.', ',') : '',
      heightCm: initial ? String(initial.heightCm) : '',
    },
  });
  const submit = handleSubmit((v) => save.mutate(v, {onSuccess: () => onSaved?.()}));
  const e = formState.errors;
  return (
    <View className="gap-3.5">
      <Controller
        control={control}
        name="goal"
        render={({field}) => (
          <View accessibilityRole="radiogroup" className="gap-2">
            {goals.map((g) => (
              <Pressable
                key={g}
                accessibilityRole="radio"
                accessibilityState={{checked: field.value === g}}
                onPress={() => field.onChange(g)}
                className={cx(
                  'flex-row items-center gap-3 rounded-md bg-paper p-3.5 active:opacity-80',
                  field.value === g ? 'border-2 border-forest' : 'border border-border',
                )}
              >
                <View className="h-5 w-5 items-center justify-center rounded-full border-2 border-forest">
                  {field.value === g ? (
                    <View className="h-2.5 w-2.5 rounded-full bg-forest" />
                  ) : null}
                </View>
                <View className="flex-1 gap-0.5">
                  <T variant="label" className="font-sans-bold text-[15px]">
                    {goalNames[g]}
                  </T>
                  <T variant="small">{goalHints[g]}</T>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      />
      <Controller
        control={control}
        name="sex"
        render={({field}) => (
          <View className="gap-1.5">
            <T variant="label">Para calcular tus calorías</T>
            <Row className="gap-1 rounded-[14px] bg-[#ECEBE2] p-1">
              {(
                [
                  ['f', 'Mujer'],
                  ['m', 'Hombre'],
                ] as const
              ).map(([v, l]) => (
                <Pressable
                  key={v}
                  accessibilityRole="radio"
                  accessibilityState={{checked: field.value === v}}
                  onPress={() => field.onChange(v)}
                  className={cx(
                    'min-h-11 flex-1 items-center justify-center rounded-[10px]',
                    field.value === v && 'bg-paper',
                  )}
                >
                  <T
                    className={cx(
                      'text-[15px] text-forest',
                      field.value === v ? 'font-sans-bold' : 'font-sans-semibold',
                    )}
                  >
                    {l}
                  </T>
                </Pressable>
              ))}
            </Row>
            {e.sex ? <T variant="error">{e.sex.message}</T> : null}
          </View>
        )}
      />
      <Controller
        control={control}
        name="birthYear"
        render={({field}) => (
          <Field
            label="Año de nacimiento"
            keyboardType="number-pad"
            maxLength={4}
            placeholder="1990"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={e.birthYear?.message}
          />
        )}
      />
      <Row className="items-start">
        <Controller
          control={control}
          name="weightKg"
          render={({field}) => (
            <Field
              label="Peso"
              suffix="kg"
              keyboardType="decimal-pad"
              placeholder="—"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={e.weightKg?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="heightCm"
          render={({field}) => (
            <Field
              label="Altura"
              suffix="cm"
              keyboardType="number-pad"
              placeholder="—"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={e.heightCm?.message}
            />
          )}
        />
      </Row>
      <Button label={submitLabel} loading={save.isPending} onPress={() => void submit()} />
      {save.error ? <T variant="error">{message(save.error)}</T> : null}
    </View>
  );
}
