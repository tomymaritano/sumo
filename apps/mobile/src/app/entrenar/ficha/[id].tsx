import {View} from 'react-native';
import {useLocalSearchParams} from 'expo-router';
import {fichas} from '../../../data/guia';
import {Card, cx, Heading, LinkButton, Page, Row, T, Tip} from '../../../components/ui';
import {ExerciseVideo} from '../../../components/ExerciseVideo';

function Muscle({swatch, title, body}: Readonly<{swatch: string; title: string; body: string}>) {
  return (
    <Row className="items-start">
      <View className={cx('mt-[3px] h-3.5 w-3.5 rounded', swatch)} />
      <View className="flex-1 gap-0.5">
        <T variant="mono" className="text-[12px] text-muted">
          {title}
        </T>
        <T>{body}</T>
      </View>
    </Row>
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
        <T>No encontramos esa ficha.</T>
      </Page>
    );
  const next = fichas[(index + 1) % fichas.length];
  return (
    <Page back={{label: 'Volver', href: '/entrenar/ejercicios'}}>
      <Heading title={f.name} subtitle={`Ficha ${f.id} · ${f.days} · ${f.target}`} />
      {f.video ? <ExerciseVideo uri={f.video} label={f.name} /> : null}
      <View className="gap-3">
        {f.steps.map((step, i) => (
          <Row key={i} className="items-start gap-3">
            <View className="h-[26px] w-[26px] items-center justify-center rounded-[8px] bg-limeSoft">
              <T variant="label">{i + 1}</T>
            </View>
            <T className="flex-1">{step}</T>
          </Row>
        ))}
      </View>
      <Card className="gap-3.5">
        <Muscle swatch="bg-strength" title="ZONA PRINCIPAL" body={f.primary} />
        <Muscle swatch="bg-limeStrong" title="TAMBIÉN TRABAJA" body={f.secondary} />
      </Card>
      <Tip title="Técnica" body={f.tip} />
      <Row>
        <LinkButton label="Índice" href="/entrenar/ejercicios" variant="soft" className="flex-1" />
        <LinkButton
          label={`Siguiente · ${next.id}`}
          href={`/entrenar/ficha/${next.id}`}
          className="flex-1"
        />
      </Row>
    </Page>
  );
}
