import {useState} from 'react';
import {Alert, Linking, Platform, Text, View} from 'react-native';
import Constants from 'expo-constants';
import {trimTrailingSlashes} from '@sumo/shared';
import {api, message} from '../api';
import {supabase, useAuth} from '../auth';
import {Button, Heading, Page, styles} from '../components/ui';

const web = trimTrailingSlashes(process.env.EXPO_PUBLIC_WEB_URL || 'https://sumo-web.vercel.app');

function confirm(title: string, text: string, action: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm(text)) action();
  } else
    Alert.alert(title, text, [
      {text: 'Cancelar', style: 'cancel'},
      {text: 'Eliminar', style: 'destructive', onPress: action},
    ]);
}

export default function Settings() {
  const {enabled, session} = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function deleteAccount() {
    setBusy(true);
    setError('');
    try {
      await api('/account', 'DELETE');
      await supabase?.auth.signOut();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page back={{label: 'Progreso', href: '/progreso'}}>
      <Heading title="Ajustes" />
      {enabled ? (
        <View style={[styles.card, {gap: 12}]}>
          <Text style={styles.title}>Cuenta</Text>
          <Text style={styles.body}>{session?.user.email ?? 'Sesión con Apple'}</Text>
          <Button
            label="Cerrar sesión"
            variant="outline"
            compact
            disabled={busy}
            onPress={() => void supabase?.auth.signOut()}
          />
        </View>
      ) : null}
      <View style={[styles.card, {gap: 12}]}>
        <Text style={styles.title}>Ayuda y privacidad</Text>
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
      </View>
      <View style={[styles.card, {gap: 12}]}>
        <Text style={styles.title}>Eliminar cuenta</Text>
        <Text style={styles.body}>
          {enabled
            ? 'Se borran tu cuenta y todos tus registros del servidor. Las fotos al espejo siguen en este teléfono hasta que desinstales la app. No se puede deshacer.'
            : 'Se borran todos los registros de este servidor. No se puede deshacer.'}
        </Text>
        <Button
          label={enabled ? 'Eliminar mi cuenta' : 'Borrar mis registros'}
          variant="outline"
          compact
          disabled={busy}
          onPress={() =>
            confirm(
              'Eliminar cuenta',
              'Se borran tu cuenta y todos tus registros. No se puede deshacer.',
              () => void deleteAccount(),
            )
          }
        />
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
      </View>
      <Text style={[styles.small, {textAlign: 'center'}]}>
        Sumo {Constants.expoConfig?.version ?? ''}
      </Text>
    </Page>
  );
}
