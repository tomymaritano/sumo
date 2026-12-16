import {Text, View} from 'react-native';
import {useDiary} from '../../state';
import {meta, plan} from '../../data/guia';
import {colors, fonts, Heading, LinkButton, Page, Section, styles, Tip} from '../../components/ui';

/** Objetivo de proteína y cómo leer la tendencia. */
export default function Goal() {
  const {state} = useDiary();
  return (
    <Page back={{label: 'Hoy', href: '/'}}>
      <Heading title="Tu objetivo" subtitle={plan.name} />
      <View style={styles.dark}>
        <View style={{flexDirection: 'row', alignItems: 'baseline', gap: 12, flexWrap: 'wrap'}}>
          <Text
            style={{fontFamily: fonts.display, fontSize: 56, lineHeight: 60, color: colors.lime}}
          >
            {state?.goal ?? 160} g
          </Text>
          <Text style={{fontFamily: fonts.semibold, fontSize: 17, color: colors.warm}}>
            de proteína al día
          </Text>
        </View>
        <Text style={[styles.body, {color: colors.onForest}]}>{meta.example}</Text>
      </View>
      {meta.sections.map((s) => (
        <Section key={s.title} {...s} />
      ))}
      <Tip {...meta.note} />
      <LinkButton label="Ver mi progreso" href="/progreso" variant="lime" />
    </Page>
  );
}
