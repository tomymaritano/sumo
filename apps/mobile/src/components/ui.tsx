import {ReactNode} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Href, router} from 'expo-router';
import {useDiary} from '../state';
import {colors, fonts, radius} from './theme';
import {ChevronLeft, ChevronRight} from './icons';

export {colors, fonts, radius};

export const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  content: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 36,
    gap: 16,
  },
  heading: {
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.4,
    color: colors.forest,
  },
  subtitle: {fontFamily: fonts.regular, fontSize: 15, lineHeight: 20, color: colors.muted},
  body: {fontFamily: fonts.regular, color: colors.body, fontSize: 15, lineHeight: 22},
  small: {fontFamily: fonts.regular, color: colors.muted, fontSize: 14, lineHeight: 19},
  title: {fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, color: colors.forest},
  label: {fontFamily: fonts.semibold, fontSize: 14, color: colors.forest},
  eyebrow: {
    fontFamily: fonts.semibold,
    color: colors.muted,
    fontSize: 13,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  mono: {fontFamily: fonts.mono, fontSize: 13, color: colors.forest},
  card: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 16,
    gap: 8,
  },
  dark: {backgroundColor: colors.forest, borderRadius: radius.xl, padding: 18, gap: 10},
  row: {flexDirection: 'row', alignItems: 'center', gap: 10},
  wrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center'},
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: colors.paper,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.forest,
    fontSize: 16,
    fontFamily: fonts.medium,
    minHeight: 52,
  },
  error: {fontFamily: fonts.medium, color: colors.warning, fontSize: 14, lineHeight: 20},
  divider: {borderTopWidth: 1, borderTopColor: colors.border},
  overlay: {flex: 1, backgroundColor: '#14261BD9', justifyContent: 'center', padding: 14},
  sheet: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 570,
    maxHeight: '93%',
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
});

/** Pantalla con scroll, aviso de conexión y vuelta atrás opcional. */
export function Page({children, back}: {children: ReactNode; back?: {label: string; href: Href}}) {
  const {busy, state, problem, refresh} = useDiary();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {back ? <BackLink {...back} /> : null}
        {problem ? (
          <View style={styles.card}>
            <Text accessibilityRole="alert" style={styles.error}>
              {problem}
            </Text>
            <Button label="Reintentar conexión" onPress={() => void refresh()} variant="outline" />
          </View>
        ) : null}
        {busy && !state ? (
          <ActivityIndicator color={colors.forest} accessibilityLabel="Cargando diario" />
        ) : null}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function BackLink({label, href}: {label: string; href: Href}) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={'Volver a ' + label}
      hitSlop={8}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(href))}
      style={{
        alignSelf: 'flex-start',
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        marginLeft: -6,
        marginBottom: -6,
      }}
    >
      <ChevronLeft />
      <Text style={{fontFamily: fonts.semibold, fontSize: 16, color: colors.forest}}>{label}</Text>
    </Pressable>
  );
}

export function Heading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <View style={{gap: 4}}>
      <Text accessibilityRole="header" style={styles.heading}>
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {children}
    </View>
  );
}

type Variant = 'primary' | 'lime' | 'soft' | 'outline';
const variants: Record<Variant, {bg: string; fg: string; border: string}> = {
  primary: {bg: colors.forest, fg: colors.warm, border: colors.forest},
  lime: {bg: colors.lime, fg: colors.forest, border: colors.lime},
  soft: {bg: colors.limeSoft, fg: colors.forest, border: colors.limeSoft},
  outline: {bg: 'transparent', fg: colors.forest, border: colors.forest},
};
function buttonStyle(
  variant: Variant,
  compact: boolean,
  disabled: boolean,
  pressed: boolean,
): ViewStyle {
  const v = variants[variant];
  return {
    backgroundColor: v.bg,
    borderWidth: 1.5,
    borderColor: v.border,
    minHeight: compact ? 44 : 52,
    paddingHorizontal: compact ? 14 : 18,
    borderRadius: compact ? 12 : 16,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
  };
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  compact = false,
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  compact?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{disabled}}
      disabled={disabled}
      onPress={onPress}
      style={({pressed}) => [buttonStyle(variant, compact, disabled, pressed), style]}
    >
      <Text
        style={{
          color: variants[variant].fg,
          fontFamily: fonts.bold,
          fontSize: compact ? 15 : 17,
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function LinkButton({
  label,
  href,
  variant = 'primary',
  style,
}: {
  label: string;
  href: Href;
  variant?: Variant;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(href)}
      style={({pressed}) => [buttonStyle(variant, false, false, pressed), style]}
    >
      <Text
        style={{
          color: variants[variant].fg,
          fontFamily: fonts.bold,
          fontSize: 17,
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Fila navegable con flecha, para listas. */
export function LinkRow({href, children, last}: {href: Href; children: ReactNode; last?: boolean}) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(href)}
      style={({pressed}) => [
        {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 48},
        styles.divider,
        last ? {borderBottomWidth: 1, borderBottomColor: colors.border} : null,
        {opacity: pressed ? 0.7 : 1},
      ]}
    >
      <View style={{flex: 1, minWidth: 0}}>{children}</View>
      <ChevronRight />
    </Pressable>
  );
}

export function Chip({
  label,
  active = false,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
}) {
  const content = (
    <Text
      style={{
        fontFamily: fonts.semibold,
        fontSize: 14,
        color: active ? colors.warm : colors.forest,
      }}
    >
      {label}
    </Text>
  );
  const style: ViewStyle = {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    justifyContent: 'center',
    backgroundColor: active ? colors.forest : 'transparent',
    borderWidth: 1.5,
    borderColor: active ? colors.forest : colors.borderStrong,
  };
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{selected: active}}
      onPress={onPress}
      hitSlop={4}
      style={style}
    >
      {content}
    </Pressable>
  );
}

export function Badge({label, tone = 'lime'}: {label: string; tone?: 'lime' | 'forest'}) {
  return (
    <View
      style={{
        backgroundColor: tone === 'lime' ? colors.lime : colors.forest,
        borderRadius: radius.pill,
        paddingHorizontal: 9,
        paddingVertical: 3,
        alignSelf: 'center',
      }}
    >
      <Text
        style={{
          fontFamily: fonts.bold,
          fontSize: 12,
          color: tone === 'lime' ? colors.forest : colors.warm,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export function NumberTag({value}: {value: string}) {
  return (
    <View
      style={{
        backgroundColor: colors.limeSoft,
        borderRadius: 6,
        paddingHorizontal: 6,
        paddingVertical: 4,
      }}
    >
      <Text style={styles.mono}>{value}</Text>
    </View>
  );
}

export function ProgressBar({
  value,
  height = 14,
  track = colors.track,
  fill = colors.forest,
  label,
}: {
  value: number;
  height?: number;
  track?: string;
  fill?: string;
  label?: string;
}) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{min: 0, max: 100, now: Math.round(pct * 100)}}
      style={{height, borderRadius: radius.pill, backgroundColor: track, overflow: 'hidden'}}
    >
      <View
        style={{
          width: `${pct * 100}%`,
          height: '100%',
          borderRadius: radius.pill,
          backgroundColor: fill,
        }}
      />
    </View>
  );
}

export function Tip({
  title,
  body,
  tone = 'soft',
}: {
  title: string;
  body: string;
  tone?: 'soft' | 'dark';
}) {
  const dark = tone === 'dark';
  return (
    <View
      style={{
        backgroundColor: dark ? colors.forest : colors.limeSoft,
        borderRadius: radius.lg,
        padding: 16,
        gap: 6,
      }}
    >
      <Text
        style={{
          fontFamily: fonts.bold,
          fontSize: 17,
          lineHeight: 22,
          color: dark ? colors.lime : colors.forest,
        }}
      >
        {title}
      </Text>
      <Text style={[styles.body, {color: dark ? colors.warm : colors.forest}]}>{body}</Text>
    </View>
  );
}

export function Section({title, body}: {title: string; body: string}) {
  return (
    <View style={{gap: 6}}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}

/** Selector de días L M Mi J V. */
export function DayPills({
  days,
  active,
  onSelect,
}: {
  days: {id: number; name: string}[];
  active?: number;
  onSelect: (id: number) => void;
}) {
  return (
    <View
      accessibilityRole="tablist"
      style={{flexDirection: 'row', justifyContent: 'space-between'}}
    >
      {days.map((d) => {
        const on = d.id === active;
        const short = d.name.startsWith('Mi') ? 'Mi' : d.name.slice(0, 1);
        return (
          <Pressable
            key={d.id}
            accessibilityRole="tab"
            accessibilityLabel={d.name}
            accessibilityState={{selected: on}}
            onPress={() => onSelect(d.id)}
            style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? colors.forest : 'transparent',
              borderWidth: 1.5,
              borderColor: on ? colors.forest : colors.borderStrong,
            }}
          >
            <Text
              style={{
                fontFamily: on ? fonts.bold : fonts.semibold,
                fontSize: 16,
                color: on ? colors.warm : colors.muted,
              }}
            >
              {short}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({
  label,
  hint,
  suffix,
  ...props
}: TextInputProps & {label: string; hint?: string; suffix?: string}) {
  return (
    <View style={{gap: 6, flexShrink: 1, flexGrow: 1}}>
      <Text style={styles.label}>{label}</Text>
      <View style={{justifyContent: 'center'}}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          {...props}
          style={[
            styles.input,
            suffix ? {paddingRight: 44} : null,
            props.style as StyleProp<TextStyle>,
          ]}
        />
        {suffix ? (
          <Text style={[styles.small, {position: 'absolute', right: 14}]}>{suffix}</Text>
        ) : null}
      </View>
      {hint ? <Text style={[styles.small, {fontSize: 12, lineHeight: 16}]}>{hint}</Text> : null}
    </View>
  );
}

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.sheet} accessibilityViewIsModal>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{padding: 20, gap: 14}}
          >
            <View style={[styles.row, {justifyContent: 'space-between'}]}>
              <Text accessibilityRole="header" style={[styles.title, {flex: 1, fontSize: 20}]}>
                {title}
              </Text>
              <Button label="Cerrar" onPress={onClose} variant="outline" compact />
            </View>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
