import {View} from 'react-native';
import {useDiary} from '../../state';
import {dias, plan} from '../../data/guia';
import {Badge, Card, cx, Heading, LinkButton, LinkRow, Page, Row, T} from '../../components/ui';

/** One segment per plan week: done, current or upcoming. */
function WeekBar({week, finished}: Readonly<{week: number; finished: boolean}>) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={`Semana ${week} de ${plan.weeks}`}
      className="flex-row gap-1"
    >
      {Array.from({length: plan.weeks}, (_, i) => (
        <View
          key={i}
          className={cx(
            'h-2 flex-1 rounded',
            i + 1 < week || finished ? 'bg-lime' : i + 1 === week ? 'bg-warm' : 'bg-[#35553F]',
          )}
        />
      ))}
    </View>
  );
}

/** Semana: el plan de 8 semanas y los cinco días de la rutina. */
export default function Week() {
  const {plan: routine, state} = useDiary();
  const week = Math.min(state?.week ?? 1, plan.weeks);
  const finished = (state?.week ?? 1) > plan.weeks;
  return (
    <Page>
      <Heading title="Tu semana" subtitle={`${plan.name} · Plan de ${plan.weeks} semanas`} />
      <Card tone="dark">
        <Row className="justify-between">
          <T className="font-display text-[22px] text-warm">
            {finished ? 'Plan completo' : `Semana ${week} de ${plan.weeks}`}
          </T>
          <Badge label="5 días" />
        </Row>
        <WeekBar week={week} finished={finished} />
        <T className="text-onForest">{plan.minutes}</T>
      </Card>
      <View>
        {routine.map((d) => (
          <LinkRow key={d.id} href={`/entrenar/${d.id}`}>
            <Row className="items-start gap-3.5">
              <T variant="mono" className="mt-[3px] w-10 text-[14px]">
                {d.name.slice(0, 3).toUpperCase()}
              </T>
              <View className="flex-1 gap-[3px]">
                <Row className="gap-2">
                  <T variant="title" className="text-[17px]">
                    {d.label}
                  </T>
                  {d.id === state?.planDay ? <Badge label="Hoy" /> : null}
                </Row>
                <T variant="small">{dias[d.id]?.summary ?? d.title}</T>
              </View>
            </Row>
          </LinkRow>
        ))}
        <Row className="justify-between border-y border-border py-3.5">
          <T variant="title" className="text-base">
            Sábado y domingo
          </T>
          <T variant="small">{plan.weekend}</T>
        </Row>
      </View>
      <Row>
        <LinkButton label="Ejercicios" href="/entrenar/ejercicios" className="flex-1" />
        <LinkButton label="Cargas" href="/entrenar/cargas" variant="soft" className="flex-1" />
      </Row>
      <LinkButton label="Ver calendario" href="/entrenar/calendario" variant="outline" />
    </Page>
  );
}
