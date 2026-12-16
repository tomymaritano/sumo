import {useState} from 'react';
import {Linking, Pressable, View} from 'react-native';
import Constants from 'expo-constants';
import {router} from 'expo-router';
import {useMutation} from '@tanstack/react-query';
import {goalNames, trimTrailingSlashes} from '@sumo/shared';
import {api, format, message} from '../api';
import {supabase, useAuth} from '../auth';
import {haptic} from '../haptics';
import {useDiary} from '../state';
import {deletePhoto, listPhotos, storedOnDevice} from '../photos';
import {Button, Card, cx, Field, Heading, LinkRow, Page, Row, Sheet, T} from '../components/ui';
import {confirm} from '../components/confirm';
import {Avatar, displayName} from '../components/Avatar';
import {notify} from '../components/feedback';
import {type Appearance, useAppearance} from '../components/theme';

const web = trimTrailingSlashes(process.env.EXPO_PUBLIC_WEB_URL || 'https://sumo-web.vercel.app');

/** Tu perfil: quién sos, tu objetivo, tu rutina y los ajustes de la app. */
export default function Profile() {
  const {enabled, session} = useAuth();
  const {state} = useDiary();
  const [editing, setEditing] = useState(false);
  const name = enabled ? displayName(session) : '';
  const p = state?.profile;
  const age = p ? new Date().getFullYear() - p.birthYear : null;

  return (
    <Page back={{label: 'Hoy', href: '/'}}>
      <Heading title="Tu perfil" />
      <Card className="flex-row items-center gap-3.5">
        <Avatar name={name || 'Sumo'} size={56} />
        <View className="min-w-0 flex-1 gap-0.5">
          <T variant="title" numberOfLines={1}>
            {enabled ? name || 'Sin nombre' : 'Modo local'}
          </T>
          <T variant="small" numberOfLines={1}>
            {enabled
              ? (session?.user.email ?? 'Sesión con Apple')
              : 'Sin cuenta, en esta computadora'}
          </T>
        </View>
        {enabled ? (
          <Button label="Editar" variant="outline" compact onPress={() => setEditing(true)} />
        ) : null}
      </Card>

      <Section title="Tu objetivo">
        {p ? (
          <>
            <Row className="justify-between">
              <T variant="label" className="text-base">
                {goalNames[p.goal]}
              </T>
              <T variant="small">
                {format(p.calories)} kcal · {p.protein} g proteína
              </T>
            </Row>
            <T variant="small">
              {format(p.weightKg)} kg al empezar · {format(p.heightCm)} cm · {age} años
            </T>
            <Row>
              <Button
                label="Ver tu meta"
                variant="soft"
                compact
                className="flex-1"
                onPress={() => router.push('/meta')}
              />
              <Button
                label="Editar datos"
                variant="outline"
                compact
                className="flex-1"
                onPress={() => router.push('/perfil')}
              />
            </Row>
          </>
        ) : (
          <>
            <T>Cargá tu objetivo para calcular tus calorías y proteína del día.</T>
            <Button label="Cargar mi objetivo" compact onPress={() => router.push('/perfil')} />
          </>
        )}
      </Section>

      <Section title="Tu rutina">
        <Row className="justify-between">
          <View className="min-w-0 flex-1">
            <T variant="label" className="text-base" numberOfLines={1}>
              {state?.routine?.name ?? 'Sin rutina elegida'}
            </T>
            {state?.routine ? (
              <T variant="small">
                Semana {Math.min(state.week, state.planWeeks)} de {state.planWeeks} ·{' '}
                {state.routine.days.length} días
              </T>
            ) : null}
          </View>
          <Button
            label="Cambiar"
            variant="outline"
            compact
            onPress={() => router.push('/entrenar/rutinas')}
          />
        </Row>
      </Section>

      <AppearanceCard />
      <PhotosCard />

      <Section title="Ayuda">
        <View>
          <LinkRow href="/objetivo">
            <T variant="label" className="text-base">
              Cómo leer tu proteína
            </T>
          </LinkRow>
          <ExternalRow label="Soporte" url={web + '/soporte'} />
          <ExternalRow label="Política de privacidad" url={web + '/privacidad'} />
          <ExternalRow label="Términos" url={web + '/terminos'} last />
        </View>
      </Section>

      <AccountCard enabled={enabled} />

      <T variant="small" className="text-center">
        Sumo {Constants.expoConfig?.version ?? ''}
      </T>
      {editing ? <NameSheet initial={name} onClose={() => setEditing(false)} /> : null}
    </Page>
  );
}

function Section({title, children}: Readonly<{title: string; children: React.ReactNode}>) {
  return (
    <Card className="gap-3">
      <T variant="title" accessibilityRole="header">
        {title}
      </T>
      {children}
    </Card>
  );
}

function ExternalRow({label, url, last}: Readonly<{label: string; url: string; last?: boolean}>) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint="Se abre en el navegador"
      onPress={() => void Linking.openURL(url)}
      className={cx(
        'min-h-12 flex-row items-center justify-between border-t border-border py-3 active:opacity-70',
        last && 'border-b',
      )}
    >
      <T variant="label" className="text-base">
        {label}
      </T>
      <T variant="small">↗</T>
    </Pressable>
  );
}

/** Cambia el nombre que se muestra (se guarda en la cuenta de Supabase). */
function NameSheet({initial, onClose}: Readonly<{initial: string; onClose: () => void}>) {
  const [value, setValue] = useState(initial);
  const save = useMutation({
    mutationFn: async () => {
      const {error} = await supabase!.auth.updateUser({data: {full_name: value.trim()}});
      if (error) throw error;
    },
    onSuccess: () => {
      haptic.success();
      notify('Nombre guardado');
      onClose();
    },
    onError: () => haptic.error(),
  });
  return (
    <Sheet title="Tu nombre" onClose={() => !save.isPending && onClose()}>
      <Field
        label="Nombre"
        value={value}
        onChangeText={setValue}
        maxLength={60}
        autoFocus
        placeholder="Cómo te llamamos"
      />
      <Button
        label="Guardar"
        loading={save.isPending}
        disabled={!value.trim()}
        onPress={() => save.mutate()}
      />
      {save.error ? <T variant="error">No se pudo guardar el nombre. Probá de nuevo.</T> : null}
    </Sheet>
  );
}

const appearances: [Appearance, string][] = [
  ['system', 'Automático'],
  ['light', 'Claro'],
  ['dark', 'Oscuro'],
];

/** Claro, oscuro o el mismo modo que el teléfono. */
function AppearanceCard() {
  const [value, set] = useAppearance();
  return (
    <Section title="Apariencia">
      <View accessibilityRole="radiogroup" className="flex-row gap-1 rounded-[14px] bg-track p-1">
        {appearances.map(([v, label]) => (
          <Pressable
            key={v}
            accessibilityRole="radio"
            accessibilityState={{checked: value === v}}
            onPress={() => {
              haptic.tap();
              set(v);
            }}
            className={cx(
              'min-h-11 flex-1 items-center justify-center rounded-[10px]',
              value === v && 'bg-paper',
            )}
          >
            <T
              className={cx(
                'text-[15px] text-ink',
                value === v ? 'font-sans-bold' : 'font-sans-semibold',
              )}
            >
              {label}
            </T>
          </Pressable>
        ))}
      </View>
      <T variant="small">Automático sigue el modo de tu teléfono.</T>
    </Section>
  );
}

/** Las fotos al espejo viven solo en este teléfono; se pueden borrar todas. */
function PhotosCard() {
  const [count, setCount] = useState(() => {
    try {
      return listPhotos().length;
    } catch {
      return 0;
    }
  });
  return (
    <Section title="Fotos al espejo">
      <T>
        {storedOnDevice
          ? `${count} ${count === 1 ? 'foto guardada' : 'fotos guardadas'} solo en este teléfono. Nunca se suben.`
          : 'En la web las fotos no se guardan al cerrar la pestaña.'}
      </T>
      {count ? (
        <Button
          label="Borrar todas las fotos"
          variant="outline"
          compact
          onPress={() =>
            confirm(
              'Borrar fotos',
              `¿Borrar las ${count} fotos al espejo de este teléfono? No se puede deshacer.`,
              'Borrar',
              () => {
                listPhotos().forEach(deletePhoto);
                setCount(0);
                notify('Fotos borradas');
              },
            )
          }
        />
      ) : null}
    </Section>
  );
}

function AccountCard({enabled}: Readonly<{enabled: boolean}>) {
  const remove = useMutation({
    mutationFn: async () => {
      await api('/account', 'DELETE');
      await supabase?.auth.signOut();
    },
    onError: () => haptic.error(),
  });
  return (
    <Section title="Cuenta">
      {enabled ? (
        <Button
          label="Cerrar sesión"
          variant="outline"
          compact
          disabled={remove.isPending}
          onPress={() => void supabase?.auth.signOut()}
        />
      ) : null}
      <T variant="small">
        {enabled
          ? 'Eliminar la cuenta borra tus registros del servidor. Las fotos al espejo siguen en este teléfono hasta que desinstales la app. No se puede deshacer.'
          : 'Borrar los registros elimina todo lo guardado en este servidor. No se puede deshacer.'}
      </T>
      <Pressable
        accessibilityRole="button"
        disabled={remove.isPending}
        onPress={() =>
          confirm(
            'Eliminar cuenta',
            'Se borran tu cuenta y todos tus registros. No se puede deshacer.',
            'Eliminar',
            () => remove.mutate(),
          )
        }
        className="min-h-11 items-center justify-center active:opacity-70"
      >
        <T className="font-sans-semibold text-[15px] text-warning">
          {remove.isPending
            ? 'Eliminando…'
            : enabled
              ? 'Eliminar mi cuenta'
              : 'Borrar mis registros'}
        </T>
      </Pressable>
      {remove.error ? <T variant="error">{message(remove.error)}</T> : null}
    </Section>
  );
}
