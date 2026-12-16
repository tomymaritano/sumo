import {View} from 'react-native';
import {useDiary} from '../../state';
import {meta, plan} from '../../data/guia';
import {Card, Heading, LinkButton, Page, Section, T, Tip} from '../../components/ui';

/** Objetivo de proteína y cómo leer la tendencia. */
export default function Goal() {
  const {state} = useDiary();
  return (
    <Page back={{label: 'Hoy', href: '/'}}>
      <Heading title="Tu objetivo" subtitle={plan.name} />
      <Card tone="dark">
        <View className="flex-row flex-wrap items-baseline gap-3">
          <T className="font-display text-[56px] leading-[60px] text-lime">
            {state?.goal ?? 160} g
          </T>
          <T className="font-sans-semibold text-[17px] text-warm">de proteína al día</T>
        </View>
        <T className="text-onForest">{meta.example}</T>
      </Card>
      {meta.sections.map((s) => (
        <Section key={s.title} {...s} />
      ))}
      <Tip {...meta.note} />
      <LinkButton label="Ver mi progreso" href="/progreso" variant="lime" />
    </Page>
  );
}
