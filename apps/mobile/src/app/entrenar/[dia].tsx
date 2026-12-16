import {Pressable, View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {Exercise} from '../../api';
import {useDiary} from '../../state';
import {dias, fichaFor} from '../../data/guia';
import {Heading, LinkButton, NumberTag, Page, Row, T, Tip} from '../../components/ui';

function ExerciseRow({e}: Readonly<{e: Exercise}>) {
  const ficha = fichaFor(e.id);
  const content = (
    <View className="gap-1">
      <Row className="items-start gap-2">
        <NumberTag value={ficha?.id ?? '··'} />
        <T variant="title" className="flex-1 text-base leading-[21px]">
          {e.name}
        </T>
        <T className="max-w-[120px] text-right font-display text-base leading-[21px] text-forest">
          {e.target}
        </T>
      </Row>
      {e.note ? <T variant="small">{e.note}</T> : null}
    </View>
  );
  if (!ficha) return <View className="border-t border-border py-3">{content}</View>;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint="Abre la ficha con la técnica"
      onPress={() => router.push(`/entrenar/ficha/${ficha.id}`)}
      className="border-t border-border py-3 active:opacity-70"
    >
      {content}
    </Pressable>
  );
}

/** Detalle de un día: bloque base, extras y consejo. */
export default function Day() {
  const {dia} = useLocalSearchParams<{dia: string}>();
  const {plan, state} = useDiary();
  const day = plan.find((d) => String(d.id) === dia);
  const builtin = state?.routine?.source === 'builtin';
  const extra = builtin ? dias[Number(dia)] : undefined;
  if (!day)
    return (
      <Page back={{label: 'Semana', href: '/entrenar'}}>
        <T>No encontramos ese día.</T>
      </Page>
    );
  const base = day.exercises.filter((e) => !e.optional),
    extras = day.exercises.filter((e) => e.optional);
  return (
    <Page back={{label: 'Semana', href: '/entrenar'}}>
      <Heading title={day.title} subtitle={`${day.name} · ${day.label}`} />
      {builtin ? (
        <View className="flex-row flex-wrap items-center gap-2">
          <View className="rounded-pill bg-forest px-3 py-1.5">
            <T className="font-sans-bold text-[13px] text-warm">Base 40 min</T>
          </View>
          <View className="rounded-pill border-[1.5px] border-forest px-3 py-[5px]">
            <T className="font-sans-bold text-[13px] text-forest">Extras hasta 75 min</T>
          </View>
        </View>
      ) : null}
      {extra ? <T>{extra.intro}</T> : null}
      <View>
        {base.map((e) => (
          <ExerciseRow key={e.id + e.target} e={e} />
        ))}
      </View>
      {extras.length ? (
        <Row className="justify-between rounded-[12px] bg-forest px-3.5 py-2.5">
          <T variant="mono" className="text-lime">
            EXTRAS · HASTA 75 MIN
          </T>
          <T variant="mono" className="text-warm">
            EN ORDEN
          </T>
        </Row>
      ) : null}
      <View className="-mt-3">
        {extras.map((e) => (
          <ExerciseRow key={e.id + e.target} e={e} />
        ))}
      </View>
      {extra ? <Tip {...extra.tip} /> : null}
      <LinkButton label="Empezar sesión" href={`/entrenar/sesion?dia=${day.id}`} />
    </Page>
  );
}
