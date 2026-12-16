import {View} from 'react-native';
import {goalNames} from '@sumo/shared';
import {format} from '../../api';
import {useDiary} from '../../state';
import {Card, Heading, LinkButton, LinkRow, Page, Row, T, Tip} from '../../components/ui';

const steps = [
  'Promediamos tu peso de cada semana.',
  'Lo comparamos con lo que comiste.',
  'Si vas más lento o más rápido, movemos la meta hasta 150 kcal por semana.',
];

/** Tu meta: calorías y proteína del día, y por qué cambian. */
export default function Goal() {
  const {state} = useDiary();
  const p = state?.profile;
  const history = [...(p?.history ?? [])].reverse();
  return (
    <Page back={{label: 'Hoy', href: '/'}}>
      <Heading
        title="Tu meta"
        subtitle={
          p
            ? `${goalNames[p.goal]} · se ajusta sola cada semana`
            : 'Cargá tu objetivo para calcularla'
        }
      />
      {p ? (
        <>
          <Card tone="dark">
            <T variant="label" className="uppercase tracking-wide text-lime">
              Calorías por día
            </T>
            <T className="font-display text-[44px] leading-[50px] text-warm">
              {format(p.calories)} kcal
            </T>
            {state?.goalNote ? <T className="text-onForest">{state.goalNote}</T> : null}
          </Card>
          <Row>
            <Card className="flex-1">
              <T variant="small">Proteína</T>
              <T className="font-display text-[26px] text-forest">{p.protein} g</T>
            </Card>
            <Card className="flex-1">
              <T variant="small">Peso al empezar</T>
              <T className="font-display text-[26px] text-forest">{format(p.weightKg)} kg</T>
            </Card>
          </Row>
          <Card>
            <T variant="title" className="text-base">
              Cómo la calculamos
            </T>
            {steps.map((s, i) => (
              <Row key={s} className="items-start">
                <T variant="mono">{i + 1}</T>
                <T className="flex-1">{s}</T>
              </Row>
            ))}
          </Card>
          <Tip
            title="Necesitamos 2 semanas de datos"
            body="Para ajustar bien, anotá tu peso en Progreso cada semana y cargá la mayoría de tus comidas."
          />
          {history.length > 1 ? (
            <View className="gap-1.5">
              <T variant="title" accessibilityRole="header">
                Cambios de la meta
              </T>
              {history.map((h) => (
                <View key={h.date + h.calories} className="gap-0.5 border-t border-border py-2.5">
                  <Row className="justify-between">
                    <T variant="label">{format(h.calories)} kcal</T>
                    <T variant="mono">{h.date}</T>
                  </Row>
                  <T variant="small">{h.reason}</T>
                </View>
              ))}
            </View>
          ) : null}
          <LinkButton label="Cambiar mis datos" href="/perfil" variant="outline" />
        </>
      ) : (
        <LinkButton label="Cargar mi objetivo" href="/perfil" />
      )}
      <LinkRow href="/objetivo" last>
        <T variant="label" className="text-base">
          Cómo leer tu proteína
        </T>
      </LinkRow>
    </Page>
  );
}
