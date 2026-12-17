import {useState} from 'react';
import {Pressable, TextInput, View} from 'react-native';
import {router} from 'expo-router';
import {goalNames, goals} from '@sumo/shared';
import {message} from '../../../api';
import {useSaveRoutine} from '../../../state';
import {resizeDays, setDraft, toInput, useDraft, type DraftDay} from '../../../routineDraft';
import {fichaFor} from '../../../data/guia';
import {useTheme} from '../../../components/theme';
import {
  Button,
  Card,
  Chip,
  cx,
  Field,
  Heading,
  ListItem,
  NumberTag,
  Page,
  Row,
  T,
} from '../../../components/ui';

/** Crear o editar una rutina. También revisa lo que vino de una importación. */
export default function EditRoutine() {
  const {palette} = useTheme();
  const d = useDraft();
  const save = useSaveRoutine();
  const [problem, setProblem] = useState('');
  const unmatched = d.days.reduce(
    (n, day) => n + day.exercises.filter((e) => e.matched === false).length,
    0,
  );
  const total = d.days.reduce((n, day) => n + day.exercises.length, 0);
  const update = (di: number, fn: (day: DraftDay) => DraftDay) =>
    setDraft((x) => ({...x, days: x.days.map((day, i) => (i === di ? fn(day) : day))}));

  function submit() {
    if (!d.name.trim()) return setProblem('Poné un nombre a la rutina.');
    if (d.days.some((day) => day.exercises.length === 0))
      return setProblem('Cada día necesita al menos un ejercicio.');
    setProblem('');
    save.mutate(
      {id: d.editId, input: toInput(d, !d.editId)},
      {
        onSuccess: (saved) =>
          router.dismissTo(d.editId ? `/entrenar/rutinas/${saved.id}` : '/entrenar'),
      },
    );
  }

  return (
    <Page
      back={
        d.fromImport
          ? {label: 'Importar', href: '/entrenar/rutinas/importar'}
          : {label: 'Rutinas', href: '/entrenar/rutinas'}
      }
    >
      <Heading
        title={d.fromImport ? 'Revisá tu rutina' : d.editId ? 'Editar rutina' : 'Nueva rutina'}
        subtitle={
          d.fromImport
            ? `Encontramos ${d.days.length} ${d.days.length === 1 ? 'día' : 'días'} y ${total} ejercicios`
            : 'Armala a tu medida'
        }
      />
      <Field
        label="Nombre"
        value={d.name}
        onChangeText={(name) => setDraft((x) => ({...x, name}))}
        maxLength={60}
        placeholder="Mi rutina de 4 días"
      />
      <View className="gap-1.5">
        <T variant="label">Objetivo</T>
        <View className="flex-row flex-wrap gap-2">
          {goals.map((g) => (
            <Chip
              key={g}
              label={goalNames[g]}
              active={d.goal === g}
              onPress={() => setDraft((x) => ({...x, goal: g}))}
            />
          ))}
        </View>
      </View>
      <View className="gap-1.5">
        <T variant="label">Días por semana</T>
        <View accessibilityRole="radiogroup" className="flex-row items-center gap-1.5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Pressable
              key={n}
              accessibilityRole="radio"
              accessibilityLabel={String(n)}
              accessibilityState={{checked: d.days.length === n}}
              onPress={() => resizeDays(n)}
              className={cx(
                'h-11 flex-1 items-center justify-center rounded-[12px]',
                d.days.length === n ? 'bg-accent' : 'border-[1.5px] border-border bg-paper',
              )}
            >
              <T
                className={cx(
                  'font-sans-bold text-base',
                  d.days.length === n ? 'text-onAccent' : 'text-ink',
                )}
              >
                {n}
              </T>
            </Pressable>
          ))}
        </View>
      </View>
      {d.days.map((day, di) => (
        <Card key={day.key} className="gap-1.5">
          <TextInput
            accessibilityLabel={`Nombre del día ${di + 1}`}
            value={day.label}
            onChangeText={(label) => update(di, (x) => ({...x, label}))}
            maxLength={40}
            className="py-1 font-sans-bold text-[17px] text-ink"
          />
          {day.exercises.map((e, ei) => (
            <ListItem key={e.key}>
              <Row className="gap-2 border-t border-border py-2">
                <NumberTag value={fichaFor(e.id ?? '')?.id ?? '··'} />
                <View className="flex-1 gap-0.5">
                  <T variant="label">{e.name}</T>
                  {e.matched === false ? (
                    <View className="self-start rounded-pill bg-[#F1E3D3] px-2 py-0.5 dark:bg-[#4A3328]">
                      <T
                        numberOfLines={1}
                        className="font-sans-bold text-[11px] leading-4 text-ink"
                      >
                        Ejercicio propio
                      </T>
                    </View>
                  ) : null}
                </View>
                <TextInput
                  accessibilityLabel={`Series de ${e.name}`}
                  value={e.target}
                  onChangeText={(target) =>
                    update(di, (x) => ({
                      ...x,
                      exercises: x.exercises.map((y, j) => (j === ei ? {...y, target} : y)),
                    }))
                  }
                  placeholder="3 × 10"
                  placeholderTextColor={palette.muted}
                  maxLength={40}
                  className="h-[38px] w-[104px] rounded-[10px] border border-border px-2 text-center font-mono text-[13px] text-ink"
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar ${e.name}`}
                  hitSlop={8}
                  onPress={() =>
                    update(di, (x) => ({...x, exercises: x.exercises.filter((_, j) => j !== ei)}))
                  }
                  className="h-8 w-8 items-center justify-center"
                >
                  <T className="text-xl text-muted">×</T>
                </Pressable>
              </Row>
            </ListItem>
          ))}
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/entrenar/rutinas/agregar?dia=${di}`)}
            className="mt-1.5 h-[46px] items-center justify-center rounded-[12px] border-[1.5px] border-dashed border-limeStrong active:opacity-70"
          >
            <T className="font-sans-bold text-[15px] text-ink">+ Agregar ejercicio</T>
          </Pressable>
        </Card>
      ))}
      {unmatched ? (
        <View className="rounded-md bg-[#F1E3D3] p-3.5 dark:bg-[#4A3328]">
          <T>
            <T className="font-sans-bold text-body">
              {unmatched} {unmatched === 1 ? 'ejercicio no está' : 'ejercicios no están'} en
              nuestras fichas.
            </T>{' '}
            Los guardamos como ejercicios propios, sin pasos de técnica.
          </T>
        </View>
      ) : null}
      <Button label="Guardar rutina" loading={save.isPending} onPress={submit} />
      {!d.editId ? (
        <T variant="small" className="text-center">
          Al guardarla queda como tu rutina activa y el plan empieza hoy.
        </T>
      ) : null}
      {problem || save.error ? <T variant="error">{problem || message(save.error)}</T> : null}
    </Page>
  );
}
