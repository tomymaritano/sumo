import {useState} from 'react';
import {TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {FlashList} from '@shopify/flash-list';
import {Ficha, fichas} from '../../data/guia';
import {useDiary} from '../../state';
import {BackLink, Button, Card, Chip, Heading, LinkRow, Row, T} from '../../components/ui';
import {useTheme} from '../../components/theme';

const filters = ['Todos', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie'];
const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

type Item = {kind: 'ficha'; ficha: Ficha} | {kind: 'section'; title: string};

function ExerciseRow({f}: Readonly<{f: Ficha}>) {
  return (
    <LinkRow href={`/entrenar/ficha/${f.id}`}>
      <Row className="gap-3">
        <T variant="mono" className="w-6 text-[14px] text-muted">
          {f.id}
        </T>
        <T className="flex-1 font-sans-semibold text-base text-ink">{f.name}</T>
        <T variant="small" className="text-[13px]">
          {f.days.replace(' · alternativa', '')}
        </T>
      </Row>
    </LinkRow>
  );
}

/** Connection notice that Page shows on every screen; this one has no Page. */
function ConnectionNotice() {
  const {problem, refresh} = useDiary();
  if (!problem) return null;
  return (
    <Card>
      <T variant="error">{problem}</T>
      <Button label="Reintentar conexión" onPress={() => void refresh()} variant="outline" />
    </Card>
  );
}

/** Índice de las 33 fichas, con búsqueda y filtro por día. */
export default function Exercises() {
  const {palette} = useTheme();
  const [query, setQuery] = useState('');
  const [day, setDay] = useState('Todos');
  const matches = fichas.filter(
    (f) => (day === 'Todos' || f.days.includes(day)) && plain(f.name).includes(plain(query.trim())),
  );
  const main = matches.filter((f) => !f.days.includes('alternativa')),
    alternatives = matches.filter((f) => f.days.includes('alternativa'));
  const items: Item[] = [
    ...main.map((ficha) => ({kind: 'ficha' as const, ficha})),
    ...(alternatives.length
      ? [{kind: 'section' as const, title: 'Alternativas del miércoles'}]
      : []),
    ...alternatives.map((ficha) => ({kind: 'ficha' as const, ficha})),
  ];

  // An element, not a component, so the search input keeps focus while typing.
  const header = (
    <View className="gap-4 pb-4 pt-5">
      <BackLink label="Semana" href="/entrenar" />
      <ConnectionNotice />
      <Heading title="Ejercicios" subtitle="33 fichas con técnica y músculos" />
      <TextInput
        accessibilityLabel="Buscar ejercicio"
        placeholder="Buscar ejercicio"
        placeholderTextColor={palette.muted}
        value={query}
        onChangeText={setQuery}
        className="min-h-[52px] rounded-md border border-borderStrong bg-paper px-3.5 py-3 font-sans-medium text-base text-ink"
      />
      <View className="flex-row flex-wrap items-center gap-2">
        {filters.map((f) => (
          <Chip key={f} label={f} active={f === day} onPress={() => setDay(f)} />
        ))}
      </View>
      {matches.length === 0 ? <T>No hay ejercicios con ese nombre.</T> : null}
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-surface">
      <View className="w-full max-w-[760px] flex-1 self-center px-5">
        <FlashList
          data={items}
          keyboardShouldPersistTaps="handled"
          keyExtractor={(item) => (item.kind === 'ficha' ? item.ficha.id : item.title)}
          getItemType={(item) => item.kind}
          ListHeaderComponent={header}
          ListFooterComponent={<View className="h-9" />}
          renderItem={({item}) =>
            item.kind === 'ficha' ? (
              <ExerciseRow f={item.ficha} />
            ) : (
              <T variant="label" className="pb-1.5 pt-4 text-muted">
                {item.title}
              </T>
            )
          }
        />
      </View>
    </SafeAreaView>
  );
}
