import {useState} from 'react';
import {Platform, Text, View} from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import {SafeAreaView} from 'react-native-safe-area-context';
import {looksLikeEmail} from '@sumo/shared';
import {authMessage, supabase} from '../auth';
import {Logo} from './icons';
import {Button, Field, radius, T} from './ui';

/** Sign-in: Apple on iOS, and a 6-digit email code everywhere. */
export function SignIn() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  // Which action is running, so only its button shows a spinner.
  const [pending, setPending] = useState<'send' | 'verify' | 'apple'>();
  const busy = pending !== undefined;
  const [error, setError] = useState('');

  async function run(action: NonNullable<typeof pending>, task: () => Promise<void>) {
    setPending(action);
    setError('');
    try {
      await task();
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setPending(undefined);
    }
  }
  const sendCode = () =>
    run('send', async () => {
      const {error: err} = await supabase!.auth.signInWithOtp({
        email: email.trim(),
        options: {shouldCreateUser: true},
      });
      if (err) throw err;
      setSent(true);
    });
  const verify = () =>
    run('verify', async () => {
      const {error: err} = await supabase!.auth.verifyOtp({
        email: email.trim(),
        token: code.trim(),
        type: 'email',
      });
      if (err) throw err;
    });
  const apple = () =>
    run('apple', async () => {
      try {
        const credential = await AppleAuthentication.signInAsync({
          requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
        });
        if (!credential.identityToken) throw new Error('invalid');
        const {error: err} = await supabase!.auth.signInWithIdToken({
          provider: 'apple',
          token: credential.identityToken,
        });
        if (err) throw err;
      } catch (err) {
        if ((err as {code?: string}).code === 'ERR_REQUEST_CANCELED') return;
        throw err;
      }
    });

  return (
    <SafeAreaView className="flex-1 justify-center bg-surface">
      <View className="w-full max-w-[440px] gap-5 self-center px-5 py-9">
        <Logo size={56} />
        <View className="gap-1.5">
          <T variant="heading" accessibilityRole="header">
            Entrá a Sumo
          </T>
          <T variant="subtitle">
            Tu plan, tus comidas y tu progreso quedan guardados en tu cuenta.
          </T>
        </View>
        {Platform.OS === 'ios' && !sent ? (
          <>
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
              cornerRadius={radius.md}
              // Native button: no className support, and its style prop is typed.
              style={{height: 52}}
              onPress={() => void apple()}
            />
            <T variant="small" className="text-center">
              o con tu email
            </T>
          </>
        ) : null}
        {!sent ? (
          <>
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              inputMode="email"
              returnKeyType="send"
              onSubmitEditing={() => looksLikeEmail(email.trim()) && void sendCode()}
            />
            <Button
              label="Enviarme un código"
              onPress={() => void sendCode()}
              loading={pending === 'send'}
              disabled={busy || !looksLikeEmail(email.trim())}
            />
          </>
        ) : (
          <>
            <T>
              Te mandamos un código de 6 dígitos a{' '}
              <Text className="font-sans-semibold text-forest">{email.trim()}</Text>.
            </T>
            <Field
              label="Código"
              value={code}
              onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              inputMode="numeric"
              returnKeyType="done"
              onSubmitEditing={() => code.length === 6 && void verify()}
            />
            <Button
              label="Entrar"
              onPress={() => void verify()}
              loading={pending === 'verify'}
              disabled={busy || code.length !== 6}
            />
            <Button
              label="Usar otro email"
              variant="outline"
              compact
              onPress={() => {
                setSent(false);
                setCode('');
                setError('');
              }}
              disabled={busy}
            />
          </>
        )}
        {error ? <T variant="error">{error}</T> : null}
      </View>
    </SafeAreaView>
  );
}
