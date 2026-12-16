import {Pressable, Text, View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {Exercise} from '../../api';
import {useDiary} from '../../state';
import {dias, fichaFor} from '../../data/guia';
import {
  colors,
  fonts,
  Heading,
  LinkButton,
  NumberTag,
  Page,
  styles,
  Tip,
} from '../../components/ui';

function Row({e}: {e: Exercise}) {
  const ficha = fichaFor(e.id);
  const content = (
    <View style={{gap: 4}}>
      <View style={[styles.row, {gap: 8, alignItems: 'flex-start'}]}>
        <NumberTag value={ficha?.id ?? '··'} />
        <Text style={[styles.title, {flex: 1, fontSize: 16, lineHeight: 21}]}>{e.name}</Text>
        <Text
          style={{
            fontFamily: fonts.display,
            fontSize: 16,
            lineHeight: 21,
            color: colors.forest,
            maxWidth: 120,
            textAlign: 'right',
          }}
        >
          {e.target}
        </Text>
      </View>
      <Text style={styles.small}>{e.note}</Text>
    </View>
  );
  if (!ficha) return <View style={[styles.divider, {paddingVertical: 12}]}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint="Abre la ficha con la técnica"
      onPress={() => router.push(`/entrenar/ficha/${ficha.id}`)}
      style={({pressed}) => [styles.divider, {paddingVertical: 12, opacity: pressed ? 0.7 : 1}]}
    >
      {content}
    </Pressable>
  );
}

/** Detalle de un día: bloque base, extras y consejo. */
export default function Day() {
  const {dia} = useLocalSearchParams<{dia: string}>();
  const {plan} = useDiary();
  const day = plan.find((d) => String(d.id) === dia);
  const extra = dias[Number(dia)];
  if (!day)
    return (
      <Page back={{label: 'Semana', href: '/entrenar'}}>
        <Text style={styles.body}>No encontramos ese día.</Text>
      </Page>
    );
  const base = day.exercises.filter((e) => !e.optional),
    extras = day.exercises.filter((e) => e.optional);
  return (
    <Page back={{label: 'Semana', href: '/entrenar'}}>
      <Heading title={day.title} subtitle={`${day.name} · ${day.label}`} />
      <View style={styles.wrap}>
        <View
          style={{
            backgroundColor: colors.forest,
            borderRadius: 999,
            paddingHorizontal: 12,
            paddingVertical: 6,
          }}
        >
          <Text style={{fontFamily: fonts.bold, fontSize: 13, color: colors.warm}}>
            Base 40 min
          </Text>
        </View>
        <View
          style={{
            borderWidth: 1.5,
            borderColor: colors.forest,
            borderRadius: 999,
            paddingHorizontal: 12,
            paddingVertical: 5,
          }}
        >
          <Text style={{fontFamily: fonts.bold, fontSize: 13, color: colors.forest}}>
            Extras hasta 75 min
          </Text>
        </View>
      </View>
      {extra ? <Text style={styles.body}>{extra.intro}</Text> : null}
      <View>
        {base.map((e) => (
          <Row key={e.id + e.target} e={e} />
        ))}
      </View>
      {extras.length ? (
        <View
          style={{
            backgroundColor: colors.forest,
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 10,
            flexDirection: 'row',
            justifyContent: 'space-between',
          }}
        >
          <Text style={[styles.mono, {color: colors.lime}]}>EXTRAS · HASTA 75 MIN</Text>
          <Text style={[styles.mono, {color: colors.warm}]}>EN ORDEN</Text>
        </View>
      ) : null}
      <View style={{marginTop: -12}}>
        {extras.map((e) => (
          <Row key={e.id + e.target} e={e} />
        ))}
      </View>
      {extra ? <Tip {...extra.tip} /> : null}
      <LinkButton label="Empezar sesión" href={`/entrenar/sesion?dia=${day.id}`} />
    </Page>
  );
}
