import {useState} from 'react';
import {Platform, Pressable, TextInput, View} from 'react-native';
import {router} from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import {useMutation} from '@tanstack/react-query';
import {api, type ImportedRoutine, message} from '../../../api';
import {useDiary} from '../../../state';
import {draftFromImport} from '../../../routineDraft';
import {haptic} from '../../../haptics';
import {useTheme} from '../../../components/theme';
import {Button, cx, Heading, Page, T, Tip} from '../../../components/ui';

type Kind = 'image' | 'pdf' | 'text';
const options: {k: Kind; t: string; b: string}[] = [
  {
    k: 'image',
    t: 'Sacale una foto',
    b: 'A la hoja impresa o a la pantalla. Leemos ejercicios, series y repeticiones.',
  },
  {k: 'pdf', t: 'Subí un PDF', b: 'Por ejemplo, la rutina que te mandaron por mail.'},
  {k: 'text', t: 'Pegá el texto', b: 'Copiá la rutina de un chat de WhatsApp o una nota.'},
];

/** Pide el archivo al usuario y lo devuelve en base64, o null si canceló. */
async function pick(kind: Kind, camera: boolean): Promise<string | null> {
  if (kind === 'image') {
    if (camera) {
      const p = await ImagePicker.requestCameraPermissionsAsync();
      if (!p.granted) throw new Error('Activá el permiso de cámara o elegí una foto.');
    }
    const opts: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      base64: true,
      quality: 0.6,
    };
    const r = camera
      ? await ImagePicker.launchCameraAsync(opts)
      : await ImagePicker.launchImageLibraryAsync(opts);
    return r.canceled ? null : (r.assets[0]?.base64 ?? null);
  }
  const r = await DocumentPicker.getDocumentAsync({
    type: 'application/pdf',
    base64: true,
    copyToCacheDirectory: true,
  });
  if (r.canceled) return null;
  const a = r.assets[0];
  if (a.base64) return a.base64;
  if (a.file)
    return new Promise<string>((ok, bad) => {
      const fr = new FileReader();
      fr.onload = () => ok(String(fr.result).split(',')[1] ?? '');
      fr.onerror = () => bad(new Error('No se pudo leer el PDF.'));
      fr.readAsDataURL(a.file!);
    });
  throw new Error('No se pudo leer el PDF.');
}

/** Importar la rutina del profe desde foto, PDF o texto. */
export default function ImportRoutine() {
  const {palette} = useTheme();
  const {state} = useDiary();
  const [kind, setKind] = useState<Kind>('image');
  const [text, setText] = useState('');
  const read = useMutation({
    mutationFn: async ({k, camera}: {k: Kind; camera?: boolean}) => {
      const data = k === 'text' ? text : await pick(k, !!camera);
      if (!data) return null;
      if (data.length > 11_000_000) throw new Error('El archivo supera 8 MB.');
      return api<ImportedRoutine>('/routines/import', 'POST', {kind: k, data});
    },
    onSuccess: (res) => {
      if (!res) return;
      haptic.success();
      draftFromImport(res);
      router.replace('/entrenar/rutinas/editar');
    },
    onError: () => haptic.error(),
  });
  const ready = !!state?.aiEnabled;
  return (
    <Page back={{label: 'Rutinas', href: '/entrenar/rutinas'}}>
      <Heading title="Importar rutina" subtitle="La que te pasó tu profe" />
      {!ready ? (
        <T>
          Importar necesita la clave de OpenAI en el servidor. Mientras tanto, podés armarla a mano
          desde «Crear rutina».
        </T>
      ) : null}
      <View accessibilityRole="radiogroup" className="gap-2.5">
        {options.map((o) => (
          <Pressable
            key={o.k}
            accessibilityRole="radio"
            accessibilityState={{checked: kind === o.k}}
            onPress={() => setKind(o.k)}
            className={cx(
              'flex-row gap-3 rounded-lg bg-paper p-4 active:opacity-80',
              kind === o.k ? 'border-2 border-ink' : 'border border-border',
            )}
          >
            <View className="mt-0.5 h-5 w-5 items-center justify-center rounded-full border-2 border-ink">
              {kind === o.k ? <View className="h-2.5 w-2.5 rounded-full bg-accent" /> : null}
            </View>
            <View className="flex-1 gap-1">
              <T variant="title" className="text-[17px]">
                {o.t}
              </T>
              <T variant="small">{o.b}</T>
            </View>
          </Pressable>
        ))}
      </View>
      {kind === 'image' ? (
        <View className="gap-2.5">
          {Platform.OS !== 'web' ? (
            <Button
              label="Sacar foto"
              loading={read.isPending}
              disabled={!ready}
              onPress={() => read.mutate({k: 'image', camera: true})}
            />
          ) : null}
          <Button
            label="Elegir foto"
            variant="outline"
            loading={read.isPending}
            disabled={!ready}
            onPress={() => read.mutate({k: 'image'})}
          />
        </View>
      ) : null}
      {kind === 'pdf' ? (
        <Button
          label="Elegir PDF"
          loading={read.isPending}
          disabled={!ready}
          onPress={() => read.mutate({k: 'pdf'})}
        />
      ) : null}
      {kind === 'text' ? (
        <View className="gap-2.5">
          <TextInput
            accessibilityLabel="Texto de la rutina"
            multiline
            value={text}
            onChangeText={setText}
            maxLength={20000}
            placeholder={'Lunes: press plano 4x10, remo 4x10…\nMiércoles: sentadilla 4x8…'}
            placeholderTextColor={palette.muted}
            textAlignVertical="top"
            className="min-h-40 rounded-md border border-borderStrong bg-paper p-3.5 font-sans text-base text-ink"
          />
          <Button
            label="Leer rutina"
            loading={read.isPending}
            disabled={!ready || !text.trim()}
            onPress={() => read.mutate({k: 'text'})}
          />
        </View>
      ) : null}
      {read.error ? <T variant="error">{message(read.error)}</T> : null}
      <Tip
        title="Revisás todo antes de guardar"
        body="Te mostramos los días y ejercicios que encontramos. Si algo no coincide con nuestras fichas, lo cargamos como ejercicio propio."
      />
      <T variant="small">El archivo se analiza para leer la rutina y no se guarda.</T>
    </Page>
  );
}
