import {useCallback, useState} from 'react';
import {View} from 'react-native';
import {useFocusEffect} from 'expo-router';
import {format, message} from '../../api';
import {useDiary} from '../../state';
import {deletePhoto, listPhotos, Photo, Pose, poses} from '../../photos';
import {Button, Card, Chip, cx, Heading, LinkButton, Page, T} from '../../components/ui';
import {confirm} from '../../components/confirm';
import {PhotoImage} from '../../components/progreso-media';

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
    confirm(
      'Borrar foto',
      `¿Borrar la foto de ${photo.pose} de la semana ${photo.week}?`,
      'Borrar',
      run,
    );
  }

  return (
    <Page back={{label: 'Fotos', href: '/progreso/espejo'}}>
      <Heading title="Comparar" subtitle="Misma pose, dos semanas" />
      <View className="flex-row gap-2">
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
        <Card className="gap-2.5">
          <T variant="title">Falta una semana</T>
          <T>
            {weeks.length ? `Tenés la semana ${weeks[0]}. ` : ''}Sacá la misma foto la semana que
            viene para compararlas.
          </T>
          <LinkButton label="Sacar fotos" href="/progreso/espejo" />
        </Card>
      ) : (
        <>
          <View className="flex-row gap-2">
            {[
              {photo: left, slot: 'a' as const},
              {photo: right, slot: 'b' as const},
            ].map(({photo, slot}) => (
              <View key={slot} className="flex-1 gap-1.5">
                <View className="aspect-[3/4] overflow-hidden rounded-md bg-track">
                  {photo ? (
                    <PhotoImage
                      source={{uri: photo.uri}}
                      accessibilityLabel={`${pose}, semana ${photo.week}`}
                      className="h-full w-full"
                    />
                  ) : null}
                  <View
                    className={cx(
                      'absolute left-2 top-2 rounded-pill px-2.5 py-1',
                      slot === 'b' ? 'bg-lime' : 'bg-paper',
                    )}
                  >
                    <T
                      className={cx(
                        'font-sans-bold text-[13px]',
                        slot === 'b' ? 'text-forestDeep' : 'text-ink',
                      )}
                    >
                      Semana {photo?.week}
                    </T>
                  </View>
                </View>
                {photo ? (
                  <Button label="Borrar" variant="outline" compact onPress={() => remove(photo)} />
                ) : null}
              </View>
            ))}
          </View>
          <View className="gap-1.5">
            <T variant="label">Antes</T>
            <View className="flex-row flex-wrap gap-1.5">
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
            <T variant="label">Después</T>
            <View className="flex-row flex-wrap gap-1.5">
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
            <Card tone="dark" className="flex-row gap-4">
              {dw != null ? <DiffStat label="Peso" value={dw} unit="kg" /> : null}
              {dc != null ? <DiffStat label="Cintura" value={dc} unit="cm" /> : null}
            </Card>
          ) : (
            <T variant="small">
              Anotá peso y cintura en esas semanas para ver la diferencia junto a las fotos.
            </T>
          )}
        </>
      )}
      {error ? <T variant="error">{error}</T> : null}
    </Page>
  );
}

function DiffStat({label, value, unit}: Readonly<{label: string; value: number; unit: string}>) {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return (
    <View className="flex-1">
      <T className="font-sans-medium text-[13px] text-lime">{label}</T>
      <T className="font-display text-2xl text-warm">
        {sign}
        {format(Math.abs(value))} {unit}
      </T>
    </View>
  );
}
