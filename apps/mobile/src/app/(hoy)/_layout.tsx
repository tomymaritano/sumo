import {Stack} from 'expo-router';
import {useTheme} from '../../components/theme';

export default function StackLayout() {
  const {palette: colors} = useTheme();
  return (
    <Stack screenOptions={{headerShown: false, contentStyle: {backgroundColor: colors.surface}}} />
  );
}
