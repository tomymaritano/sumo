import {useCallback, useRef, useState} from 'react';
import {Platform, Pressable, View} from 'react-native';
import {CameraType, CameraView, useCameraPermissions} from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import Svg, {Ellipse, Path} from 'react-native-svg';
import {useFocusEffect} from 'expo-router';
import {message} from '../../api';
import {useDiary} from '../../state';
import {listPhotos, Photo, Pose, poses, savePhoto, storedOnDevice} from '../../photos';
import {Button, Card, Chip, colors, Heading, LinkButton, Page, T} from '../../components/ui';
import {PhotoImage} from '../../components/progreso-media';

/** Silueta guía para pararse siempre en el mismo lugar. */
function Silhouette({pose}: Readonly<{pose: Pose}>) {
  const side = pose === 'perfil';
  return (
    <View pointerEvents="none" className="absolute inset-0">
      <Svg width="100%" height="100%" viewBox="0 0 200 400" preserveAspectRatio="xMidYMid meet">
        <Ellipse
          cx={100}
          cy={52}
          rx={side ? 24 : 28}
          ry={32}
          stroke={colors.lime}
          strokeWidth={3}
          strokeDasharray="8 6"
          fill="none"
        />
        <Path
          d={
            side
              ? 'M90 84 Q72 96 74 136 Q70 180 82 222 L80 300 L76 380 M112 84 Q138 100 136 140 Q140 186 124 222 L122 300 L130 380 M104 120 Q110 160 104 200'
              : 'M86 86 Q60 92 48 110 L36 210 M114 86 Q140 92 152 110 L164 210 M62 118 Q64 170 70 210 L74 300 L72 380 M138 118 Q136 170 130 210 L126 300 L128 380'
          }
          stroke={colors.lime}
          strokeWidth={3}
          strokeDasharray="8 6"
          fill="none"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

/** Fotos frente al espejo: frente, perfil y espalda, una vez por semana. */
export default function Mirror() {
  const {state} = useDiary();
  const week = state?.week ?? 1;
  const [permission, requestPermission] = useCameraPermissions();
  const [pose, setPose] = useState<Pose>('frente');
  const [facing, setFacing] = useState<CameraType>('front');
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const camera = useRef<CameraView>(null);

  useFocusEffect(
    useCallback(() => {
      try {
        setPhotos(listPhotos());
      } catch (err) {
        setError(message(err));
      }
    }, []),
  );

  const thisWeek = photos.filter((p) => p.week === week);
  const current = poses.find((p) => p.id === pose)!;

  async function start() {
    setError('');
    if (Platform.OS === 'web') {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
      if (!result.canceled && result.assets[0]) setPreview(result.assets[0].uri);
      return;
    }
    const p = permission?.granted ? permission : await requestPermission();
    if (!p.granted) {
      setError('Activá el permiso de cámara para sacar la foto.');
      return;
    }
    setOpen(true);
  }
  async function shoot() {
    if (!camera.current || busy) return;
    setBusy(true);
    try {
      const pic = await camera.current.takePictureAsync({quality: 0.7, shutterSound: false});
      setPreview(pic.uri);
      setOpen(false);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  async function keep() {
    if (!preview) return;
    setBusy(true);
    setError('');
    try {
      await savePhoto(preview, week, pose);
      setPreview(undefined);
      setPhotos(listPhotos());
      const next = poses.find((p) => !thisWeek.some((t) => t.pose === p.id) && p.id !== pose);
      if (next) setPose(next.id);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page back={{label: 'Progreso', href: '/progreso'}}>
      <Heading
        title="Fotos al espejo"
        subtitle={`Semana ${week} · ${thisWeek.length} de 3 fotos`}
      />
      <View accessibilityRole="radiogroup" className="flex-row gap-2">
        {poses.map((p) => (
          <Chip
            key={p.id}
            label={`${p.label}${thisWeek.some((t) => t.pose === p.id) ? ' ✓' : ''}`}
            active={pose === p.id}
            onPress={() => {
              setPose(p.id);
              setPreview(undefined);
            }}
          />
        ))}
      </View>
      <View className="aspect-[3/4] items-center justify-center overflow-hidden rounded-xl bg-forest">
        {open ? (
          <View className="absolute inset-0">
            {/* CameraView has no className support; flex fills the wrapper. */}
            <CameraView
              ref={camera}
              style={{flex: 1}}
              facing={facing}
              mirror={facing === 'front'}
            />
          </View>
        ) : null}
        {preview ? (
          <PhotoImage
            source={{uri: preview}}
            accessibilityLabel={`Vista previa, ${current.label}`}
            className="absolute inset-0"
          />
        ) : null}
        {!preview ? <Silhouette pose={pose} /> : null}
        {!open && !preview ? (
          <T className="absolute bottom-4 font-sans-semibold text-[15px] text-lime">
            {current.label}
          </T>
        ) : null}
      </View>
      <T>{current.hint} Misma luz, misma distancia y mismo horario cada semana.</T>
      {open ? (
        <View className="flex-row gap-2.5">
          <Button
            label="Sacar foto"
            loading={busy}
            onPress={() => void shoot()}
            className="flex-1"
          />
          <Button
            label="Girar"
            variant="outline"
            onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))}
          />
        </View>
      ) : preview ? (
        <View className="flex-row gap-2.5">
          <Button
            label="Guardar foto"
            loading={busy}
            onPress={() => void keep()}
            className="flex-1"
          />
          <Button
            label="Repetir"
            variant="outline"
            disabled={busy}
            onPress={() => {
              setPreview(undefined);
              void start();
            }}
          />
        </View>
      ) : (
        <Button
          label={Platform.OS === 'web' ? 'Elegir foto' : 'Abrir cámara'}
          onPress={() => void start()}
        />
      )}
      {error ? <T variant="error">{error}</T> : null}
      <Card className="border-limeSoft bg-limeSoft">
        <T variant="label">Tus fotos son privadas</T>
        <T variant="small">
          {storedOnDevice
            ? 'Se guardan solo en este teléfono. No se suben a ningún servidor.'
            : 'En la versión web las fotos no se guardan al cerrar la pestaña.'}
        </T>
      </Card>
      {photos.length ? (
        <LinkButton label="Comparar semanas" href="/progreso/comparar" variant="soft" />
      ) : null}
      {thisWeek.length ? (
        <View className="flex-row gap-2">
          {poses.map((p) => {
            const ph = thisWeek.find((t) => t.pose === p.id);
            return (
              <Pressable
                key={p.id}
                onPress={() => setPose(p.id)}
                accessibilityLabel={`${p.label}${ph ? ', guardada' : ', falta'}`}
                className="aspect-[3/4] flex-1 items-center justify-center overflow-hidden rounded-[12px] bg-track active:opacity-70"
              >
                {ph ? (
                  <PhotoImage source={{uri: ph.uri}} className="h-full w-full" />
                ) : (
                  <T variant="small">{p.label}</T>
                )}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </Page>
  );
}
