import {View} from 'react-native';
import {useVideoPlayer, VideoView} from 'expo-video';

/** Video de la técnica. Solo se muestra cuando la ficha tiene uno. */
export function ExerciseVideo({uri, label}: Readonly<{uri: string; label: string}>) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
  });
  return (
    <View
      accessible
      accessibilityLabel={`Video: ${label}`}
      className="aspect-[16/10] w-full overflow-hidden rounded-lg bg-forestDeep"
    >
      <VideoView player={player} style={{flex: 1}} nativeControls contentFit="contain" />
    </View>
  );
}
