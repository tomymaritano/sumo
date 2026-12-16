import {Text, View} from 'react-native';
import {useDiary} from '../../state';
import {avances} from '../../data/guia';
import {Badge, colors, fonts, Heading, LinkButton, Page, styles, Tip} from '../../components/ui';

/** Cuándo esperar cambios en fuerza y en el cuerpo. */
export default function Milestones() {
  const {state} = useDiary();
  const week = state?.week ?? 1;
  return (
    <Page back={{label: 'Progreso', href: '/progreso'}}>
      <Heading title="Cuándo ver avances" subtitle="Recomposición corporal" />
      <Text style={styles.body}>{avances.intro}</Text>
      <View>
        {avances.stages.map((s) => {
          const now = week >= s.from && week <= s.to,
            done = week > s.to;
          return (
            <View key={s.from} style={[styles.divider, {paddingVertical: 14, gap: 6}]}>
              <View style={[styles.row, {gap: 10}]}>
                <View
                  style={{
                    backgroundColor: now ? colors.lime : done ? colors.limeSoft : 'transparent',
                    borderWidth: now || done ? 0 : 1.5,
                    borderColor: colors.borderStrong,
                    borderRadius: 8,
                    paddingHorizontal: 8,
                    paddingVertical: 5,
                  }}
                >
                  <Text style={styles.mono}>
                    SEM {s.from}-{s.to}
                  </Text>
                </View>
                <Text style={{flex: 1, fontFamily: fonts.bold, fontSize: 17, color: colors.forest}}>
                  {s.title}
                </Text>
                {now ? <Badge label="Estás acá" /> : null}
              </View>
              <Text style={styles.body}>{s.body}</Text>
            </View>
          );
        })}
      </View>
      <Tip {...avances.adjust} />
      <LinkButton label="Anotar en el diario" href="/progreso" />
    </Page>
  );
}
