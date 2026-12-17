import {Alert, Platform} from 'react-native';
import {haptic} from '../haptics';

/**
 * Asks before a destructive action: Alert on native, the browser dialog on
 * web. Fires a warning haptic first.
 */
export function confirm(title: string, text: string, confirmLabel: string, action: () => void) {
  haptic.warning();
  if (Platform.OS === 'web') {
    if (globalThis.confirm(text)) action();
  } else
    Alert.alert(title, text, [
      {text: 'Cancelar', style: 'cancel'},
      {text: confirmLabel, style: 'destructive', onPress: action},
    ]);
}
