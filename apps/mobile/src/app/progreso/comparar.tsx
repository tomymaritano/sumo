import {useCallback, useState} from 'react';
import {Alert, Image, Platform, Text, View} from 'react-native';
import {useFocusEffect} from 'expo-router';
import {format, message} from '../../api';
import {useDiary} from '../../state';
import {deletePhoto, listPhotos, Photo, Pose, poses} from '../../photos';
import {Button, Chip, colors, fonts, Heading, LinkButton, Page, styles} from '../../components/ui';

/** Comparar: dos semanas lado a lado, misma pose. */
export default function Compare() {
  const {state} = useDiary();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [pose, setPose] = useState<Pose>('frente');
  const [pick, setPick] = useState<{a?: number; b?: number}>({});
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      try {
        setPhotos(listPhotos());
      } catch (err) {
        setError(message(err));
      }
    }, []),
  );

  const ofPose = photos.filter((p) => p.pose === pose);
  const weeks = [...new Set(ofPose.map((p) => p.week))].sort((x, y) => x - y);
  const a = pick.a ?? weeks[0],
    b = pick.b ?? weeks[weeks.length - 1];
  const left = ofPose.find((p) => p.week === a),
    right = ofPose.find((p) => p.week === b);
  const checkin = (w?: number) => state?.checkins.find((c) => c.week === w);
  const ca = checkin(a),
    cb = checkin(b);
  const diff = (x?: number | null, y?: number | null) =>
    x != null && y != null ? Math.round((y - x) * 10) / 10 : null;
  const dw = diff(ca?.weight, cb?.weight),
    dc = diff(ca?.waist, cb?.waist);

  function remove(photo: Photo) {
    const run = () => {
      try {
        deletePhoto(photo);
        setPhotos(listPhotos());
        setPick({});
      } catch (err) {
        setError(message(err));
      }
    };
    const text = `¿Borrar la foto de ${photo.pose} de la semana ${photo.week}?`;
    if (Platform.OS === 'web') {
      if (globalThis.confirm(text)) run();
    } else
      Alert.alert('Borrar foto', text, [
        {text: 'Cancelar', style: 'cancel'},
        {text: 'Borrar', style: 'destructive', onPress: run},
      ]);
  }

  return (
    <Page back={{label: 'Fotos', href: '/progreso/espejo'}}>
      <Heading title="Comparar" subtitle="Misma pose, dos semanas" />
      <View style={{flexDirection: 'row', gap: 8}}>
        {poses.map((p) => (
          <Chip
            key={p.id}
            label={p.label}
            active={pose === p.id}
            onPress={() => {
              setPose(p.id);
              setPick({});
            }}
          />
        ))}
      </View>
      {weeks.length < 2 ? (
        <View style={[styles.card, {gap: 10}]}>
          <Text style={styles.title}>Falta una semana</Text>
          <Text style={styles.body}>
            {weeks.length ? `Tenés la semana ${weeks[0]}. ` : ''}Sacá la misma foto la semana que
            viene para compararlas.
          </Text>
          <LinkButton label="Sacar fotos" href="/progreso/espejo" />
        </View>
      ) : (
        <>
          <View style={{flexDirection: 'row', gap: 8}}>
            {[
              {photo: left, slot: 'a' as const},
              {photo: right, slot: 'b' as const},
            ].map(({photo, slot}) => (
              <View key={slot} style={{flex: 1, gap: 6}}>
                <View
                  style={{
                    aspectRatio: 3 / 4,
                    borderRadius: 14,
                    overflow: 'hidden',
                    backgroundColor: colors.track,
                  }}
                >
                  {photo ? (
                    <Image
                      source={{uri: photo.uri}}
                      accessibilityLabel={`${pose}, semana ${photo.week}`}
                      style={{width: '100%', height: '100%'}}
                    />
                  ) : null}
                  <View
                    style={{
                      position: 'absolute',
                      top: 8,
                      left: 8,
                      backgroundColor: slot === 'b' ? colors.lime : colors.paper,
                      borderRadius: 999,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                    }}
                  >
                    <Text style={{fontFamily: fonts.bold, fontSize: 13, color: colors.forest}}>
                      Semana {photo?.week}
                    </Text>
                  </View>
                </View>
                {photo ? (
                  <Button label="Borrar" variant="outline" compact onPress={() => remove(photo)} />
                ) : null}
              </View>
            ))}
          </View>
          <View style={{gap: 6}}>
            <Text style={styles.label}>Antes</Text>
            <View style={{flexDirection: 'row', gap: 6, flexWrap: 'wrap'}}>
              {weeks
                .filter((w) => w !== b)
                .map((w) => (
                  <Chip
                    key={w}
                    label={`S${w}`}
                    active={w === a}
                    onPress={() => setPick((p) => ({...p, a: w}))}
                  />
                ))}
            </View>
            <Text style={styles.label}>Después</Text>
            <View style={{flexDirection: 'row', gap: 6, flexWrap: 'wrap'}}>
              {weeks
                .filter((w) => w !== a)
                .map((w) => (
                  <Chip
                    key={w}
                    label={`S${w}`}
                    active={w === b}
                    onPress={() => setPick((p) => ({...p, b: w}))}
                  />
                ))}
            </View>
          </View>
          {dw != null || dc != null ? (
            <View style={[styles.dark, {flexDirection: 'row', gap: 16}]}>
              {dw != null ? (
                <View style={{flex: 1}}>
                  <Text style={{fontFamily: fonts.medium, fontSize: 13, color: colors.lime}}>
                    Peso
                  </Text>
                  <Text style={{fontFamily: fonts.display, fontSize: 24, color: colors.warm}}>
                    {dw > 0 ? '+' : dw < 0 ? '−' : ''}
                    {format(Math.abs(dw))} kg
                  </Text>
                </View>
              ) : null}
              {dc != null ? (
                <View style={{flex: 1}}>
                  <Text style={{fontFamily: fonts.medium, fontSize: 13, color: colors.lime}}>
                    Cintura
                  </Text>
                  <Text style={{fontFamily: fonts.display, fontSize: 24, color: colors.warm}}>
                    {dc > 0 ? '+' : dc < 0 ? '−' : ''}
                    {format(Math.abs(dc))} cm
                  </Text>
                </View>
              ) : null}
            </View>
          ) : (
            <Text style={styles.small}>
              Anotá peso y cintura en esas semanas para ver la diferencia junto a las fotos.
            </Text>
          )}
        </>
      )}
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </Page>
  );
}
