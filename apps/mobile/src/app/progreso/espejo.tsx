import {useCallback, useRef, useState} from 'react';
import {Image, Platform, Pressable, Text, View} from 'react-native';
import {CameraType, CameraView, useCameraPermissions} from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import Svg, {Ellipse, Path} from 'react-native-svg';
import {useFocusEffect} from 'expo-router';
import {message} from '../../api';
import {useDiary} from '../../state';
import {listPhotos, Photo, Pose, poses, savePhoto, storedOnDevice} from '../../photos';
import {Button, Chip, colors, fonts, Heading, LinkButton, Page, styles} from '../../components/ui';

/** Silueta guía para pararse siempre en el mismo lugar. */
function Silhouette({pose}: {pose: Pose}) {
  const side = pose === 'perfil';
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 200 400"
      preserveAspectRatio="xMidYMid meet"
      pointerEvents="none"
      style={{position: 'absolute'}}
    >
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
      <View accessibilityRole="radiogroup" style={{flexDirection: 'row', gap: 8}}>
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
      <View
        style={{
          aspectRatio: 3 / 4,
          borderRadius: 20,
          overflow: 'hidden',
          backgroundColor: colors.forest,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {open ? (
          <CameraView
            ref={camera}
            style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0}}
            facing={facing}
            mirror={facing === 'front'}
          />
        ) : null}
        {preview ? (
          <Image
            source={{uri: preview}}
            accessibilityLabel={`Vista previa, ${current.label}`}
            style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0}}
            resizeMode="cover"
          />
        ) : null}
        {!preview ? <Silhouette pose={pose} /> : null}
        {!open && !preview ? (
          <Text
            style={{
              fontFamily: fonts.semibold,
              fontSize: 15,
              color: colors.lime,
              position: 'absolute',
              bottom: 16,
            }}
          >
            {current.label}
          </Text>
        ) : null}
      </View>
      <Text style={styles.body}>
        {current.hint} Misma luz, misma distancia y mismo horario cada semana.
      </Text>
      {open ? (
        <View style={{flexDirection: 'row', gap: 10}}>
          <Button
            label={busy ? 'Sacando…' : 'Sacar foto'}
            disabled={busy}
            onPress={() => void shoot()}
            style={{flex: 1}}
          />
          <Button
            label="Girar"
            variant="outline"
            onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))}
          />
        </View>
      ) : preview ? (
        <View style={{flexDirection: 'row', gap: 10}}>
          <Button
            label={busy ? 'Guardando…' : 'Guardar foto'}
            disabled={busy}
            onPress={() => void keep()}
            style={{flex: 1}}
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
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <View style={[styles.card, {backgroundColor: colors.limeSoft, borderColor: colors.limeSoft}]}>
        <Text style={[styles.label, {fontFamily: fonts.semibold}]}>Tus fotos son privadas</Text>
        <Text style={styles.small}>
          {storedOnDevice
            ? 'Se guardan solo en este teléfono. No se suben a ningún servidor.'
            : 'En la versión web las fotos no se guardan al cerrar la pestaña.'}
        </Text>
      </View>
      {photos.length ? (
        <LinkButton label="Comparar semanas" href="/progreso/comparar" variant="soft" />
      ) : null}
      {thisWeek.length ? (
        <View style={{flexDirection: 'row', gap: 8}}>
          {poses.map((p) => {
            const ph = thisWeek.find((t) => t.pose === p.id);
            return (
              <Pressable
                key={p.id}
                onPress={() => setPose(p.id)}
                accessibilityLabel={`${p.label}${ph ? ', guardada' : ', falta'}`}
                style={{
                  flex: 1,
                  aspectRatio: 3 / 4,
                  borderRadius: 12,
                  overflow: 'hidden',
                  backgroundColor: colors.track,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {ph ? (
                  <Image source={{uri: ph.uri}} style={{width: '100%', height: '100%'}} />
                ) : (
                  <Text style={styles.small}>{p.label}</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </Page>
  );
}
