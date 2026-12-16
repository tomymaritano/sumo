import {Linking, Pressable, View} from 'react-native';
import Constants from 'expo-constants';
import {useMutation} from '@tanstack/react-query';
import {trimTrailingSlashes} from '@sumo/shared';
import {api, message} from '../api';
import {supabase, useAuth} from '../auth';
import {haptic} from '../haptics';
import {Button, Card, cx, Heading, Page, T} from '../components/ui';
import {confirm} from '../components/confirm';
import {type Appearance, useAppearance} from '../components/theme';

const web = trimTrailingSlashes(process.env.EXPO_PUBLIC_WEB_URL || 'https://sumo-web.vercel.app');

export default function Settings() {
  const {enabled, session} = useAuth();
  const remove = useMutation({
    mutationFn: async () => {
      await api('/account', 'DELETE');
      await supabase?.auth.signOut();
    },
    onError: () => haptic.error(),
  });

  return (
    <Page back={{label: 'Hoy', href: '/'}}>
      <Heading title="Ajustes" />
      <AppearanceCard />
      {enabled ? (
        <Card className="gap-3">
          <T variant="title">Cuenta</T>
          <T>{session?.user.email ?? 'Sesión con Apple'}</T>
          <Button
            label="Cerrar sesión"
            variant="outline"
            compact
            disabled={remove.isPending}
            onPress={() => void supabase?.auth.signOut()}
          />
        </Card>
      ) : null}
      <Card className="gap-3">
        <T variant="title">Ayuda y privacidad</T>
        <Button
          label="Política de privacidad"
          variant="soft"
          compact
          onPress={() => void Linking.openURL(web + '/privacidad')}
        />
        <Button
          label="Soporte"
          variant="soft"
          compact
          onPress={() => void Linking.openURL(web + '/soporte')}
        />
      </Card>
      <Card className="gap-3">
        <T variant="title">Eliminar cuenta</T>
        <T>
          {enabled
            ? 'Se borran tu cuenta y todos tus registros del servidor. Las fotos al espejo siguen en este teléfono hasta que desinstales la app. No se puede deshacer.'
            : 'Se borran todos los registros de este servidor. No se puede deshacer.'}
        </T>
        <Button
          label={enabled ? 'Eliminar mi cuenta' : 'Borrar mis registros'}
          variant="outline"
          compact
          loading={remove.isPending}
          onPress={() =>
            confirm(
              'Eliminar cuenta',
              'Se borran tu cuenta y todos tus registros. No se puede deshacer.',
              'Eliminar',
              () => remove.mutate(),
            )
          }
        />
        {remove.error ? <T variant="error">{message(remove.error)}</T> : null}
      </Card>
      <T variant="small" className="text-center">
        Sumo {Constants.expoConfig?.version ?? ''}
      </T>
    </Page>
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
    <Card className="gap-3">
      <T variant="title">Apariencia</T>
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
    </Card>
  );
}
