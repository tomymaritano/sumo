import {useEffect} from 'react';
import '../../global.css';
import {Tabs} from 'expo-router';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {KeyboardProvider} from 'react-native-keyboard-controller';
import {StatusBar} from 'expo-status-bar';
import {ColorValue, Text, View} from 'react-native';
import {useFonts} from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {SpaceGrotesk_500Medium, SpaceGrotesk_700Bold} from '@expo-google-fonts/space-grotesk';
import {JetBrainsMono_500Medium} from '@expo-google-fonts/jetbrains-mono';
import {DiaryProvider} from '../state';
import {AuthProvider, useAuth} from '../auth';
import {SignIn} from '../components/SignIn';
import {ProfileGate} from '../components/Onboarding';
import {Toaster} from '../components/feedback';
import {colors as brand, fonts, loadAppearance, useTheme} from '../components/theme';
import {ChatIcon, ProgressIcon, TodayIcon, TrainIcon} from '../components/icons';

// Keep the native splash up until the fonts are ready, so the first frame
// is the real UI instead of a blank screen.
void SplashScreen.preventAutoHideAsync();

type IconComponent = (props: {color: string}) => React.JSX.Element;
function tab(title: string, Icon: IconComponent) {
  return {
    title,
    tabBarIcon: ({color, focused}: {color: ColorValue; focused: boolean}) => (
      <View
        style={{
          width: 56,
          height: 32,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: focused ? brand.lime : 'transparent',
        }}
      >
        <Icon color={focused ? brand.forestDeep : String(color)} />
      </View>
    ),
    tabBarLabel: ({color, focused}: {color: ColorValue; focused: boolean}) => (
      <Text
        style={{color, fontSize: 13, fontFamily: focused ? fonts.bold : fonts.medium, marginTop: 2}}
      >
        {title}
      </Text>
    ),
  };
}

export default function Layout() {
  const [loaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    JetBrainsMono_500Medium,
  });
  const {isDark, vars} = useTheme();
  useEffect(() => {
    void loadAppearance();
  }, []);
  const ready = loaded || !!fontError;
  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);
  if (!ready) return <View style={[{flex: 1}, vars]} className="bg-surface" />;
  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <View style={[{flex: 1}, vars]} className="bg-surface">
        <KeyboardProvider>
          <AuthProvider>
            <StatusBar style={isDark ? 'light' : 'dark'} />
            <Gate />
          </AuthProvider>
        </KeyboardProvider>
      </View>
    </GestureHandlerRootView>
  );
}

/** Shows sign-in until there is a session; local mode skips it. */
function Gate() {
  const {enabled, ready, session} = useAuth();
  const insets = useSafeAreaInsets();
  const {palette: colors} = useTheme();
  if (!ready) return <View className="flex-1 bg-surface" />;
  if (enabled && !session) return <SignIn />;
  // Keyed by user so switching accounts never shows the previous diary.
  return (
    <DiaryProvider key={session?.user.id ?? 'local'}>
      <ProfileGate>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: colors.ink,
            tabBarInactiveTintColor: colors.muted,
            tabBarStyle: {
              backgroundColor: colors.paper,
              borderTopColor: colors.border,
              paddingTop: 8,
              height: 72 + insets.bottom,
            },
            tabBarItemStyle: {gap: 2},
          }}
        >
          <Tabs.Screen name="(hoy)" options={tab('Hoy', TodayIcon)} />
          <Tabs.Screen name="entrenar" options={tab('Entrenar', TrainIcon)} />
          <Tabs.Screen name="progreso" options={tab('Progreso', ProgressIcon)} />
          <Tabs.Screen name="chat" options={tab('Chat', ChatIcon)} />
          <Tabs.Screen name="ajustes" options={{href: null, title: 'Ajustes'}} />
        </Tabs>
      </ProfileGate>
      <Toaster />
    </DiaryProvider>
  );
}
