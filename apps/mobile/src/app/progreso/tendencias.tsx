import {Text, View} from 'react-native';
import {State} from '../../api';
import {useDiary} from '../../state';
import {Heading, LinkButton, Page, styles} from '../../components/ui';
import {Delta, LineChart, Point} from '../../components/LineChart';

const DAY = 86400000;
const weekOf = (date: string, start: string) =>
  Math.floor((Date.parse(date + 'T12:00:00Z') - Date.parse(start + 'T12:00:00Z')) / DAY / 7) + 1;

function checkinSeries(state: State, key: 'weight' | 'waist'): Point[] {
  return state.checkins
    .filter((c) => c[key] != null)
    .map((c) => ({x: c.week, y: c[key] as number}))
    .sort((a, b) => a.x - b.x);
}
/** Mejor carga semanal del press inclinado (ficha 01). */
function pressSeries(state: State): Point[] {
  const best = new Map<number, number>();
  for (const s of state.sets) {
    if (s.exercise !== '01') continue;
    const w = weekOf(s.date, state.planStart);
    if (w >= 1) best.set(w, Math.max(best.get(w) ?? 0, s.load));
  }
  return [...best.entries()].map(([x, y]) => ({x, y})).sort((a, b) => a.x - b.x);
}

/** Tendencias: peso, cintura y press por semana. */
export default function Trends() {
  const {state} = useDiary();
  const weight = state ? checkinSeries(state, 'weight') : [];
  const waist = state ? checkinSeries(state, 'waist') : [];
  const press = state ? pressSeries(state) : [];
  const empty = state && !weight.length && !waist.length && !press.length;

  return (
    <Page back={{label: 'Progreso', href: '/progreso'}}>
      <Heading title="Tendencias" subtitle="Cómo cambian tus números semana a semana" />
      {empty ? (
        <View style={[styles.card, {gap: 10}]}>
          <Text style={styles.title}>Todavía no hay datos</Text>
          <Text style={styles.body}>
            Anotá tu peso y cintura una vez por semana, y tus series del lunes. Con dos semanas ya
            se ve la línea.
          </Text>
          <LinkButton label="Anotar esta semana" href="/progreso" />
        </View>
      ) : null}
      <Card
        title="Peso"
        unit="kg"
        points={weight}
        goodWhen="down"
        hint="Promedio de 3 pesajes en ayunas."
      />
      <Card
        title="Cintura"
        unit="cm"
        points={waist}
        goodWhen="down"
        hint="Medí siempre en el mismo punto y a la misma hora."
      />
      <Card
        title="Press inclinado"
        unit="kg"
        points={press}
        goodWhen="up"
        hint="Mejor carga por mano de cada semana."
      />
      <Text style={styles.small}>
        El peso sube y baja día a día. Mirá la tendencia de 3 a 4 semanas, no un solo número.
      </Text>
    </Page>
  );
}

function Card({
  title,
  unit,
  points,
  goodWhen,
  hint,
}: {
  title: string;
  unit: string;
  points: Point[];
  goodWhen: 'up' | 'down';
  hint: string;
}) {
  if (!points.length) return null;
  return (
    <View style={[styles.card, {gap: 10}]}>
      <Text style={styles.eyebrow}>{title}</Text>
      <Delta points={points} unit={unit} goodWhen={goodWhen} />
      <LineChart points={points} unit={unit} label={title} />
      <Text style={[styles.small, {fontSize: 13}]}>{hint}</Text>
    </View>
  );
}
