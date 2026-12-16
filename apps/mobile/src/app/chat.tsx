import {useRef, useState} from 'react';
import {Pressable, ScrollView, Text, TextInput, View} from 'react-native';
import {Answer, api, message} from '../api';
import {useDiary} from '../state';
import {colors, fonts, Heading, Page, styles} from '../components/ui';
import {SendIcon} from '../components/icons';

const prompts = [
  '¿Mejoré en el press inclinado?',
  '¿Cuánta proteína me falta hoy?',
  '¿Cómo viene mi semana?',
  '¿Qué hago en vez de dominadas si llego cansado?',
];
type Reply = {question: string; response?: Answer; error?: string};

/** Chat sobre el historial: preguntas y respuestas en burbujas. */
export default function Chat() {
  const {state} = useDiary();
  const [question, setQuestion] = useState('');
  const [replies, setReplies] = useState<Reply[]>([]);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function send(text: string) {
    const q = text.trim();
    if (!q || lock.current) return;
    setQuestion('');
    lock.current = true;
    setBusy(true);
    try {
      const response = await api<Answer>('/chat', 'POST', {question: q});
      setReplies((prev) => [...prev, {question: q, response}]);
    } catch (err) {
      setReplies((prev) => [...prev, {question: q, error: message(err)}]);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const disabled = !state || busy;
  return (
    <Page>
      <Heading
        title="Chat"
        subtitle={
          state?.aiEnabled
            ? 'Preguntá por tu historial. El asistente usa los resúmenes de tu diario.'
            : 'Preguntá por tu historial. Responde con tus series, comidas y rutina.'
        }
      />
      {replies.length === 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{gap: 8}}
        >
          {prompts.map((p) => (
            <Pressable
              key={p}
              accessibilityRole="button"
              disabled={disabled}
              onPress={() => void send(p)}
              style={({pressed}) => ({
                borderWidth: 1.5,
                borderColor: colors.borderStrong,
                borderRadius: 999,
                paddingHorizontal: 14,
                minHeight: 40,
                justifyContent: 'center',
                opacity: disabled ? 0.5 : pressed ? 0.7 : 1,
              })}
            >
              <Text style={{fontFamily: fonts.semibold, fontSize: 14, color: colors.forest}}>
                {p}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      <View style={{gap: 12}}>
        {replies.map(({question: q, response, error}, i) => (
          <View key={i} style={{gap: 12}}>
            <View
              style={{
                alignSelf: 'flex-end',
                maxWidth: '82%',
                backgroundColor: colors.forest,
                borderRadius: 20,
                borderBottomRightRadius: 6,
                paddingHorizontal: 16,
                paddingVertical: 12,
              }}
            >
              <Text
                style={{fontFamily: fonts.medium, fontSize: 17, lineHeight: 23, color: colors.warm}}
              >
                {q}
              </Text>
            </View>
            <View
              style={{
                alignSelf: 'flex-start',
                maxWidth: '88%',
                backgroundColor: error ? colors.paper : colors.lime,
                borderWidth: error ? 1 : 0,
                borderColor: colors.border,
                borderRadius: 20,
                borderBottomLeftRadius: 6,
                padding: 16,
                gap: 6,
              }}
            >
              {error ? (
                <Text style={styles.error} accessibilityRole="alert">
                  {error}
                </Text>
              ) : (
                <>
                  <Text
                    accessibilityLiveRegion="polite"
                    style={{
                      fontFamily: fonts.medium,
                      fontSize: 17,
                      lineHeight: 23,
                      color: colors.forest,
                    }}
                  >
                    {response?.answer}
                  </Text>
                  {response?.mode !== 'ai' ? (
                    <Text style={[styles.small, {fontSize: 12, color: colors.forest}]}>
                      {response?.mode === 'local-fallback'
                        ? 'Respuesta local · el asistente no respondió'
                        : 'Respuesta local'}
                    </Text>
                  ) : null}
                </>
              )}
            </View>
          </View>
        ))}
        {busy ? (
          <Text style={styles.small} accessibilityLiveRegion="polite">
            Consultando…
          </Text>
        ) : null}
      </View>
      <View style={[styles.row, {gap: 8}]}>
        <TextInput
          accessibilityLabel="Tu pregunta"
          placeholder="Preguntá algo…"
          placeholderTextColor={colors.muted}
          value={question}
          onChangeText={setQuestion}
          maxLength={600}
          onSubmitEditing={() => void send(question)}
          returnKeyType="send"
          style={[styles.input, {flex: 1}]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enviar pregunta"
          disabled={disabled || !question.trim()}
          onPress={() => void send(question)}
          style={{
            width: 52,
            height: 52,
            borderRadius: 16,
            backgroundColor: colors.forest,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: disabled || !question.trim() ? 0.5 : 1,
          }}
        >
          <SendIcon />
        </Pressable>
      </View>
    </Page>
  );
}
