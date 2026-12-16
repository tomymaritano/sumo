import {Text, View} from 'react-native';
import {useLocalSearchParams} from 'expo-router';
import {fichas} from '../../../data/guia';
import {colors, Heading, LinkButton, Page, styles, Tip} from '../../../components/ui';

function Muscle({color, title, body}: {color: string; title: string; body: string}) {
  return (
    <View style={[styles.row, {alignItems: 'flex-start'}]}>
      <View
        style={{width: 14, height: 14, borderRadius: 4, backgroundColor: color, marginTop: 3}}
      />
      <View style={{flex: 1, gap: 2}}>
        <Text style={[styles.mono, {fontSize: 12, color: colors.muted}]}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
      </View>
    </View>
  );
}

/** Ficha técnica de un ejercicio. */
export default function Ficha() {
  const {id} = useLocalSearchParams<{id: string}>();
  const index = fichas.findIndex((f) => f.id === id);
  const f = fichas[index];
  if (!f)
    return (
      <Page back={{label: 'Ejercicios', href: '/entrenar/ejercicios'}}>
        <Text style={styles.body}>No encontramos esa ficha.</Text>
      </Page>
    );
  const next = fichas[(index + 1) % fichas.length];
  return (
    <Page back={{label: 'Volver', href: '/entrenar/ejercicios'}}>
      <Heading title={f.name} subtitle={`Ficha ${f.id} · ${f.days} · ${f.target}`} />
      <View style={{gap: 12}}>
        {f.steps.map((step, i) => (
          <View key={i} style={[styles.row, {alignItems: 'flex-start', gap: 12}]}>
            <View
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                backgroundColor: colors.limeSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={styles.label}>{i + 1}</Text>
            </View>
            <Text style={[styles.body, {flex: 1}]}>{step}</Text>
          </View>
        ))}
      </View>
      <View style={[styles.card, {gap: 14}]}>
        <Muscle color={colors.forest} title="ZONA PRINCIPAL" body={f.primary} />
        <Muscle color={colors.limeStrong} title="TAMBIÉN TRABAJA" body={f.secondary} />
      </View>
      <Tip title="Técnica" body={f.tip} />
      <View style={{flexDirection: 'row', gap: 10}}>
        <LinkButton label="Índice" href="/entrenar/ejercicios" variant="soft" style={{flex: 1}} />
        <LinkButton
          label={`Siguiente · ${next.id}`}
          href={`/entrenar/ficha/${next.id}`}
          style={{flex: 1}}
        />
      </View>
    </Page>
  );
}
