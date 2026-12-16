import {ComponentRef, useRef, useState} from 'react';
import {ActivityIndicator, Pressable, ScrollView, TextInput, View} from 'react-native';
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Answer, api, message} from '../api';
import {useDiary} from '../state';
import {Button, Card, cx, Heading, ListItem, PressableScale, T} from '../components/ui';
import {useTheme} from '../components/theme';
import {SendIcon} from '../components/icons';

const prompts = [
  '¿Mejoré en el press inclinado?',
  '¿Cuánta proteína me falta hoy?',
  '¿Cómo viene mi semana?',
  '¿Qué hago en vez de dominadas si llego cansado?',
];
type Reply = {id: number; question: string; response?: Answer; error?: string};

function Question({text}: Readonly<{text: string}>) {
  return (
    <View className="max-w-[82%] self-end rounded-[20px] rounded-br-[6px] bg-accent px-4 py-3">
      <T className="font-sans-medium text-[17px] leading-[23px] text-onAccent">{text}</T>
    </View>
  );
}

function Response({response, error}: Readonly<Pick<Reply, 'response' | 'error'>>) {
  return (
    <View
      className={cx(
        'max-w-[88%] gap-1.5 self-start rounded-[20px] rounded-bl-[6px] p-4',
        error ? 'border border-border bg-paper' : 'bg-lime',
      )}
    >
      {error ? (
        <T variant="error">{error}</T>
      ) : (
        <>
          <T
            accessibilityLiveRegion="polite"
            className="font-sans-medium text-[17px] leading-[23px] text-forestDeep"
          >
            {response?.answer}
          </T>
          {response?.mode === 'ai' ? null : (
            <T variant="small" className="text-xs text-ink">
              {response?.mode === 'local-fallback'
                ? 'Respuesta local · el asistente no respondió'
                : 'Respuesta local'}
            </T>
          )}
        </>
      )}
    </View>
  );
}

function Prompts({disabled, onPick}: Readonly<{disabled: boolean; onPick: (p: string) => void}>) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
      {prompts.map((p) => (
        <PressableScale
          key={p}
          accessibilityRole="button"
          disabled={disabled}
          onPress={() => onPick(p)}
          className="min-h-10 justify-center rounded-pill border-[1.5px] border-borderStrong px-3.5"
        >
          <T className="font-sans-semibold text-sm text-ink">{p}</T>
        </PressableScale>
      ))}
    </ScrollView>
  );
}

/** Chat sobre el historial: preguntas y respuestas en burbujas. */
export default function Chat() {
  const {palette} = useTheme();
  const {state, problem, refresh, busy: loading} = useDiary();
  const [question, setQuestion] = useState('');
  const [replies, setReplies] = useState<Reply[]>([]);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const nextId = useRef(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  async function send(text: string) {
    const q = text.trim();
    if (!q || lock.current) return;
    setQuestion('');
    lock.current = true;
    setBusy(true);
    // Show the question right away; the answer fills in when it arrives.
    const id = nextId.current++;
    setReplies((prev) => [...prev, {id, question: q}]);
    const settle = (patch: Partial<Reply>) =>
      setReplies((prev) => prev.map((r) => (r.id === id ? {...r, ...patch} : r)));
    try {
      settle({response: await api<Answer>('/chat', 'POST', {question: q})});
    } catch (err) {
      settle({error: message(err)});
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const disabled = !state || busy;
  const canSend = !disabled && !!question.trim();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-surface">
      <KeyboardAvoidingView behavior="padding" automaticOffset className="flex-1">
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          onContentSizeChange={() => scroll.current?.scrollToEnd({animated: true})}
          contentContainerClassName="w-full max-w-[760px] gap-4 self-center px-5 pb-4 pt-5"
        >
          <Heading
            title="Chat"
            subtitle={
              state?.aiEnabled
                ? 'Preguntá por tu historial. El asistente usa los resúmenes de tu diario.'
                : 'Preguntá por tu historial. Responde con tus series, comidas y rutina.'
            }
          />
          {problem ? (
            <Card>
              <T variant="error">{problem}</T>
              <Button
                label="Reintentar conexión"
                onPress={() => void refresh()}
                variant="outline"
              />
            </Card>
          ) : null}
          {loading && !state ? (
            <ActivityIndicator color={palette.ink} accessibilityLabel="Cargando diario" />
          ) : null}
          {replies.length === 0 ? (
            <Prompts disabled={disabled} onPick={(p) => void send(p)} />
          ) : null}
          <View className="gap-3">
            {replies.map((r) => (
              <ListItem key={r.id} className="gap-3">
                <Question text={r.question} />
                {r.response || r.error ? (
                  <ListItem>
                    <Response response={r.response} error={r.error} />
                  </ListItem>
                ) : null}
              </ListItem>
            ))}
            {busy ? (
              <ListItem>
                <T variant="small" accessibilityLiveRegion="polite">
                  Consultando…
                </T>
              </ListItem>
            ) : null}
          </View>
        </ScrollView>
        <View className="w-full max-w-[760px] flex-row items-center gap-2 self-center border-t border-border bg-surface px-5 py-3">
          <TextInput
            accessibilityLabel="Tu pregunta"
            placeholder="Preguntá algo…"
            placeholderTextColor={palette.muted}
            value={question}
            onChangeText={setQuestion}
            maxLength={600}
            onSubmitEditing={() => void send(question)}
            returnKeyType="send"
            submitBehavior="submit"
            className="min-h-[52px] flex-1 rounded-md border border-borderStrong bg-paper px-3.5 py-3 font-sans-medium text-base text-ink"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enviar pregunta"
            accessibilityState={{disabled: !canSend, busy}}
            disabled={!canSend}
            onPress={() => void send(question)}
            className={cx(
              'h-[52px] w-[52px] items-center justify-center rounded-2xl bg-accent active:opacity-70',
              !canSend && 'opacity-50',
            )}
          >
            {busy ? <ActivityIndicator color={palette.onAccent} /> : <SendIcon />}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
