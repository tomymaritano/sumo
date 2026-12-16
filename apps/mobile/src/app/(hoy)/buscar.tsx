import {useState} from 'react';
import {Pressable, TextInput, View} from 'react-native';
import {router} from 'expo-router';
import {type Dish, format, message} from '../../api';
import {useTheme} from '../../components/theme';
import {useAddMeal, useFoods} from '../../state';
import {Button, Card, Chip, Heading, ListItem, Page, Row, Sheet, T} from '../../components/ui';

const portions = [
  {f: 0.5, l: 'Media'},
  {f: 1, l: '1'},
  {f: 1.5, l: '1 y media'},
  {f: 2, l: '2'},
];
const suggestions = ['Milanesa', 'Empanada', 'Asado', 'Pizza', 'Guiso', 'Tarta'];

/** Buscar platos caseros argentinos y guardarlos con su porción. */
export default function SearchFood() {
  const {palette} = useTheme();
  const [q, setQ] = useState('');
  const foods = useFoods(q.trim());
  const addMeal = useAddMeal();
  const [picked, setPicked] = useState<Dish>();
  const [factor, setFactor] = useState(1);
  const list = foods.data?.foods ?? [];
  function save() {
    if (!picked) return;
    const r = (v: number) => Math.round(v * factor * 10) / 10;
    addMeal.mutate(
      {
        name: picked.name,
        amount: factor,
        unit: 'porción',
        source: 'dish',
        calories: r(picked.calories),
        protein: r(picked.protein),
        carbs: r(picked.carbs),
        fat: r(picked.fat),
      },
      {
        onSuccess: () => {
          setPicked(undefined);
          if (router.canGoBack()) router.back();
          else router.replace('/');
        },
      },
    );
  }
  return (
    <Page back={{label: 'Hoy', href: '/'}}>
      <Heading title="Buscar comida" subtitle="Platos caseros con su porción típica" />
      <TextInput
        accessibilityLabel="Buscar plato"
        value={q}
        onChangeText={setQ}
        placeholder="Ej.: milanesa"
        placeholderTextColor={palette.muted}
        autoFocus
        className="min-h-[52px] rounded-md border-2 border-ink bg-paper px-3.5 font-sans-medium text-base text-ink"
      />
      {!q ? (
        <View className="flex-row flex-wrap gap-2">
          {suggestions.map((s) => (
            <Chip key={s} label={s} onPress={() => setQ(s.toLowerCase())} />
          ))}
        </View>
      ) : null}
      <View>
        {list.map((f) => (
          <ListItem key={f.id}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${f.name}, ${f.portion}, ${Math.round(f.calories)} kilocalorías aproximadas`}
              onPress={() => {
                setPicked(f);
                setFactor(1);
              }}
              className="flex-row items-center gap-3 border-t border-border py-3 active:opacity-70"
            >
              <View className="flex-1 gap-0.5">
                <T variant="label" className="text-base">
                  {f.name}
                </T>
                <T variant="small">
                  {f.portion} · {format(f.protein)} g de proteína
                </T>
              </View>
              <T variant="mono">~ {Math.round(f.calories)} kcal</T>
            </Pressable>
          </ListItem>
        ))}
        {q && foods.isSuccess && list.length === 0 ? (
          <T>No encontramos ese plato. Cargalo a mano desde Hoy.</T>
        ) : null}
      </View>
      <T variant="small">
        Valores aproximados para una porción típica. Pueden variar según la receta y el aceite.
      </T>
      {foods.error ? <T variant="error">{message(foods.error)}</T> : null}
      {picked ? (
        <Sheet title={picked.name} onClose={() => !addMeal.isPending && setPicked(undefined)}>
          <T>
            Porción: {picked.portion} (unos {picked.grams} g).
          </T>
          <T variant="label">¿Cuántas porciones?</T>
          <Row className="gap-2">
            {portions.map((p) => (
              <Button
                key={p.f}
                label={p.l}
                compact
                variant={factor === p.f ? 'primary' : 'outline'}
                onPress={() => setFactor(p.f)}
                className="flex-1"
              />
            ))}
          </Row>
          <Card tone="dark" className="gap-1">
            <T variant="label" className="uppercase tracking-wide text-lime">
              Aproximado
            </T>
            <T className="font-display text-[30px] text-warm">
              {format(Math.round(picked.calories * factor))} kcal
            </T>
            <T variant="small" className="text-onForest">
              {format(picked.protein * factor)} g proteína · {format(picked.carbs * factor)} g
              carbohidratos · {format(picked.fat * factor)} g grasas
            </T>
          </Card>
          <Button label="Guardar comida" loading={addMeal.isPending} onPress={save} />
          {addMeal.error ? <T variant="error">{message(addMeal.error)}</T> : null}
        </Sheet>
      ) : null}
    </Page>
  );
}
