import {View} from 'react-native';
import {useDiary} from '../../state';
import {avances} from '../../data/guia';
import {Badge, cx, Heading, LinkButton, Page, Row, T, Tip} from '../../components/ui';

/** Cuándo esperar cambios en fuerza y en el cuerpo. */
export default function Milestones() {
  const {state} = useDiary();
  const week = state?.week ?? 1;
  return (
    <Page back={{label: 'Progreso', href: '/progreso'}}>
      <Heading title="Cuándo ver avances" subtitle="Recomposición corporal" />
      <T>{avances.intro}</T>
      <View>
        {avances.stages.map((s) => {
          const now = week >= s.from && week <= s.to,
            done = week > s.to;
          return (
            <View key={s.from} className="gap-1.5 border-t border-border py-3.5">
              <Row>
                <View
                  className={cx(
                    'rounded-[8px] px-2 py-[5px]',
                    now && 'bg-lime',
                    done && 'bg-limeSoft',
                    !now && !done && 'border-[1.5px] border-borderStrong',
                  )}
                >
                  <T variant="mono">
                    SEM {s.from}-{s.to}
                  </T>
                </View>
                <T className="flex-1 font-sans-bold text-[17px] text-forest">{s.title}</T>
                {now ? <Badge label="Estás acá" /> : null}
              </Row>
              <T>{s.body}</T>
            </View>
          );
        })}
      </View>
      <Tip {...avances.adjust} />
      <LinkButton label="Anotar en el diario" href="/progreso" />
    </Page>
  );
}
