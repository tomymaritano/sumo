import {useState} from 'react';
import {Text, TextInput, View} from 'react-native';
import {fichas} from '../../data/guia';
import {Chip, colors, fonts, Heading, LinkRow, Page, styles} from '../../components/ui';

const filters = ['Todos', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie'];
const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Índice de las 33 fichas, con búsqueda y filtro por día. */
export default function Exercises() {
  const [query, setQuery] = useState('');
  const [day, setDay] = useState('Todos');
  const matches = fichas.filter(
    (f) => (day === 'Todos' || f.days.includes(day)) && plain(f.name).includes(plain(query.trim())),
  );
  const main = matches.filter((f) => !f.days.includes('alternativa')),
    alternatives = matches.filter((f) => f.days.includes('alternativa'));
  const row = (f: (typeof fichas)[number]) => (
    <LinkRow key={f.id} href={`/entrenar/ficha/${f.id}`}>
      <View style={[styles.row, {gap: 12}]}>
        <Text style={[styles.mono, {width: 24, color: colors.muted, fontSize: 14}]}>{f.id}</Text>
        <Text style={{flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.forest}}>
          {f.name}
        </Text>
        <Text style={[styles.small, {fontSize: 13}]}>{f.days.replace(' · alternativa', '')}</Text>
      </View>
    </LinkRow>
  );
  return (
    <Page back={{label: 'Semana', href: '/entrenar'}}>
      <Heading title="Ejercicios" subtitle="33 fichas con técnica y músculos" />
      <TextInput
        accessibilityLabel="Buscar ejercicio"
        placeholder="Buscar ejercicio"
        placeholderTextColor={colors.muted}
        value={query}
        onChangeText={setQuery}
        style={styles.input}
      />
      <View style={styles.wrap}>
        {filters.map((f) => (
          <Chip key={f} label={f} active={f === day} onPress={() => setDay(f)} />
        ))}
      </View>
      {matches.length === 0 ? (
        <Text style={styles.body}>No hay ejercicios con ese nombre.</Text>
      ) : null}
      <View>{main.map(row)}</View>
      {alternatives.length ? (
        <View style={{gap: 6}}>
          <Text style={styles.eyebrow}>Alternativas del miércoles</Text>
          <View>{alternatives.map(row)}</View>
        </View>
      ) : null}
    </Page>
  );
}
