import {Tabs} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {Text} from 'react-native';
import {DiaryProvider} from '../state';
import {colors} from '../components/ui';

export default function Layout(){
  return <DiaryProvider>
    <StatusBar style="dark"/>
    <Tabs screenOptions={{headerShown:false,tabBarActiveTintColor:colors.green,tabBarInactiveTintColor:colors.dim,tabBarStyle:{backgroundColor:colors.paper,borderTopColor:colors.border},tabBarLabelStyle:{fontWeight:'700',fontSize:12}}}>
      <Tabs.Screen name="index" options={{title:'Hoy',tabBarIcon:({color})=><Text style={{color,fontSize:17}}>◷</Text>}}/>
      <Tabs.Screen name="entrenar" options={{title:'Entrenar',tabBarIcon:({color})=><Text style={{color,fontSize:17}}>▤</Text>}}/>
      <Tabs.Screen name="chat" options={{title:'Chat',tabBarIcon:({color})=><Text style={{color,fontSize:17}}>◫</Text>}}/>
    </Tabs>
  </DiaryProvider>;
}
