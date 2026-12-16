import {Tabs} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {ColorValue, Text, View} from 'react-native';
import {useFonts} from 'expo-font';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold} from '@expo-google-fonts/inter';
import {SpaceGrotesk_500Medium, SpaceGrotesk_700Bold} from '@expo-google-fonts/space-grotesk';
import {JetBrainsMono_500Medium} from '@expo-google-fonts/jetbrains-mono';
import {DiaryProvider} from '../state';
import {colors, fonts} from '../components/theme';
import {ChatIcon, ProgressIcon, TodayIcon, TrainIcon} from '../components/icons';

type IconComponent = (props: {color: string}) => React.JSX.Element;
function tab(title: string, Icon: IconComponent) {
  return {
    title,
    tabBarIcon: ({color, focused}: {color: ColorValue; focused: boolean}) => <View style={{width: 56, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? colors.lime : 'transparent'}}><Icon color={String(color)}/></View>,
    tabBarLabel: ({color, focused}: {color: ColorValue; focused: boolean}) => <Text style={{color, fontSize: 13, fontFamily: focused ? fonts.bold : fonts.medium, marginTop: 2}}>{title}</Text>,
  };
}

export default function Layout() {
  const [loaded, fontError] = useFonts({Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold, JetBrainsMono_500Medium});
  const insets = useSafeAreaInsets();
  if (!loaded && !fontError) return <View style={{flex: 1, backgroundColor: colors.surface}}/>;
  return <DiaryProvider>
    <StatusBar style="dark"/>
    <Tabs screenOptions={{headerShown: false, tabBarActiveTintColor: colors.forest, tabBarInactiveTintColor: colors.muted, tabBarStyle: {backgroundColor: colors.paper, borderTopColor: colors.border, paddingTop: 8, height: 72 + insets.bottom}, tabBarItemStyle: {gap: 2}}}>
      <Tabs.Screen name="(hoy)" options={tab('Hoy', TodayIcon)}/>
      <Tabs.Screen name="entrenar" options={tab('Entrenar', TrainIcon)}/>
      <Tabs.Screen name="progreso" options={tab('Progreso', ProgressIcon)}/>
      <Tabs.Screen name="chat" options={tab('Chat', ChatIcon)}/>
    </Tabs>
  </DiaryProvider>;
}
