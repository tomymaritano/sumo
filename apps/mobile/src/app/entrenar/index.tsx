import {Text, View} from 'react-native';
import {useDiary} from '../../state';
import {dias, plan} from '../../data/guia';
import {
  Badge,
  colors,
  fonts,
  Heading,
  LinkButton,
  LinkRow,
  Page,
  styles,
} from '../../components/ui';

/** Semana: el plan de 8 semanas y los cinco días de la rutina. */
export default function Week() {
  const {plan: routine, state} = useDiary();
  const week = Math.min(state?.week ?? 1, plan.weeks);
  const finished = (state?.week ?? 1) > plan.weeks;
  return (
    <Page>
      <Heading title="Tu semana" subtitle={`${plan.name} · Plan de ${plan.weeks} semanas`} />
      <View style={styles.dark}>
        <View style={[styles.row, {justifyContent: 'space-between'}]}>
          <Text style={{fontFamily: fonts.display, fontSize: 22, color: colors.warm}}>
            {finished ? 'Plan completo' : `Semana ${week} de ${plan.weeks}`}
          </Text>
          <Badge label="5 días" />
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={`Semana ${week} de ${plan.weeks}`}
          style={{flexDirection: 'row', gap: 4}}
        >
          {Array.from({length: plan.weeks}, (_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 8,
                borderRadius: 4,
                backgroundColor:
                  i + 1 < week || finished ? colors.lime : i + 1 === week ? colors.warm : '#35553F',
              }}
            />
          ))}
        </View>
        <Text style={[styles.body, {color: colors.onForest}]}>{plan.minutes}</Text>
      </View>
      <View>
        {routine.map((d) => (
          <LinkRow key={d.id} href={`/entrenar/${d.id}`}>
            <View style={[styles.row, {alignItems: 'flex-start', gap: 14}]}>
              <Text style={[styles.mono, {width: 40, fontSize: 14, marginTop: 3}]}>
                {d.name.slice(0, 3).toUpperCase()}
              </Text>
              <View style={{flex: 1, gap: 3}}>
                <View style={[styles.row, {gap: 8}]}>
                  <Text style={[styles.title, {fontSize: 17}]}>{d.label}</Text>
                  {d.id === state?.planDay ? <Badge label="Hoy" /> : null}
                </View>
                <Text style={styles.small}>{dias[d.id]?.summary ?? d.title}</Text>
              </View>
            </View>
          </LinkRow>
        ))}
        <View
          style={[
            styles.row,
            styles.divider,
            {
              justifyContent: 'space-between',
              paddingVertical: 14,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.title, {fontSize: 16}]}>Sábado y domingo</Text>
          <Text style={styles.small}>{plan.weekend}</Text>
        </View>
      </View>
      <View style={{flexDirection: 'row', gap: 10}}>
        <LinkButton label="Ejercicios" href="/entrenar/ejercicios" style={{flex: 1}} />
        <LinkButton label="Cargas" href="/entrenar/cargas" variant="soft" style={{flex: 1}} />
      </View>
      <LinkButton label="Ver calendario" href="/entrenar/calendario" variant="outline" />
    </Page>
  );
}
