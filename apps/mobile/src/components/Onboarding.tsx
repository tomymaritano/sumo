import {ReactNode} from 'react';
import {ScrollView, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useAuth} from '../auth';
import {useDiary} from '../state';
import {ProfileForm} from './ProfileForm';
import {Heading, T} from './ui';

/**
 * Primer uso con cuenta: hasta cargar el objetivo, en lugar de las pestañas se
 * ve el formulario. En modo local el objetivo es opcional (desde «Tu meta»).
 */
export function ProfileGate({children}: Readonly<{children: ReactNode}>) {
  const {enabled} = useAuth();
  const {state} = useDiary();
  if (!enabled || !state || state.profile) return children;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-surface">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="w-full max-w-[760px] gap-4 self-center px-5 pb-9 pt-8"
      >
        <View className="flex-row gap-1.5">
          <View className="h-1.5 flex-1 rounded bg-accent" />
          <View className="h-1.5 flex-1 rounded bg-track" />
        </View>
        <Heading
          title="¿Qué querés lograr?"
          subtitle="Con esto armamos tus metas. Lo podés cambiar cuando quieras."
        />
        <ProfileForm />
        <T variant="small">
          Usamos tu año de nacimiento, peso y altura solo para calcular las metas.
        </T>
      </ScrollView>
    </SafeAreaView>
  );
}
