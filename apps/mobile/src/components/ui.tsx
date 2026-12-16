import {ComponentProps, ComponentRef, ReactNode, Ref, useEffect} from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  PressableProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {scheduleOnRN} from 'react-native-worklets';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Href, router} from 'expo-router';
import {cssInterop} from 'nativewind';
import {useDiary} from '../state';
import {haptic} from '../haptics';
import {colors, fonts, radius} from './theme';
import {ChevronLeft, ChevronRight} from './icons';

export {colors, fonts, radius};

/** Joins class names, skipping falsy values. */
export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(' ');

/**
 * @deprecated Use Tailwind classes or the components below. Kept only while
 * screens migrate; remove once nothing imports it.
 */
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
});

// ---------------------------------------------------------------- Typography

export type TextVariant =
  'heading' | 'subtitle' | 'title' | 'body' | 'small' | 'label' | 'mono' | 'error' | 'number';

const textClass: Record<TextVariant, string> = {
  heading: 'font-display text-[34px] leading-[38px] tracking-tight text-forest',
  subtitle: 'font-sans text-[15px] leading-5 text-muted',
  title: 'font-sans-bold text-lg leading-6 text-forest',
  body: 'font-sans text-[15px] leading-[22px] text-body',
  small: 'font-sans text-sm leading-[19px] text-muted',
  label: 'font-sans-semibold text-sm text-forest',
  mono: 'font-mono text-[13px] text-forest',
  error: 'font-sans-medium text-sm leading-5 text-warning',
  number: 'font-display text-[32px] leading-[38px] text-forest',
};

type TProps = ComponentProps<typeof Text> & {variant?: TextVariant; className?: string};

/** Text in one of the type scale's variants; extra classes refine it. */
export function T({variant = 'body', className, ...props}: Readonly<TProps>) {
  return (
    <Text
      {...props}
      accessibilityRole={variant === 'error' ? 'alert' : props.accessibilityRole}
      className={cx(textClass[variant], className)}
    />
  );
}

// ---------------------------------------------------------------- Layout

/** Scrollable screen with the connection notice and an optional back link. */
export function Page({
  children,
  back,
}: Readonly<{children: ReactNode; back?: {label: string; href: Href}}>) {
  const {busy, state, problem, refresh} = useDiary();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-surface">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="w-full max-w-[760px] gap-4 self-center px-5 pb-9 pt-5"
      >
        {back ? <BackLink {...back} /> : null}
        {problem ? (
          <Animated.View entering={FadeIn} exiting={FadeOut}>
            <Card>
              <T variant="error">{problem}</T>
              <Button
                label="Reintentar conexión"
                onPress={() => void refresh()}
                variant="outline"
              />
            </Card>
          </Animated.View>
        ) : null}
        {busy && !state ? (
          <ActivityIndicator color={colors.forest} accessibilityLabel="Cargando diario" />
        ) : null}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function BackLink({label, href}: Readonly<{label: string; href: Href}>) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={'Volver a ' + label}
      hitSlop={8}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(href))}
      className="-mb-1.5 -ml-1.5 min-h-11 flex-row items-center gap-0.5 self-start active:opacity-70"
    >
      <ChevronLeft />
      <T className="font-sans-semibold text-base text-forest">{label}</T>
    </Pressable>
  );
}

export function Heading({
  title,
  subtitle,
  children,
}: Readonly<{title: string; subtitle?: string; children?: ReactNode}>) {
  return (
    <View className="gap-1">
      <T variant="heading" accessibilityRole="header">
        {title}
      </T>
      {subtitle ? <T variant="subtitle">{subtitle}</T> : null}
      {children}
    </View>
  );
}

export type CardTone = 'paper' | 'dark' | 'soft';
const cardClass: Record<CardTone, string> = {
  paper: 'gap-2 rounded-lg border border-border bg-paper p-4',
  dark: 'gap-2.5 rounded-xl bg-forest p-[18px]',
  soft: 'gap-1.5 rounded-lg bg-limeSoft p-4',
};

export function Card({
  tone = 'paper',
  className,
  children,
}: Readonly<{tone?: CardTone; className?: string; children: ReactNode}>) {
  return <View className={cx(cardClass[tone], className)}>{children}</View>;
}

export function Row({className, children}: Readonly<{className?: string; children: ReactNode}>) {
  return <View className={cx('flex-row items-center gap-2.5', className)}>{children}</View>;
}

/** A list row that animates in and out and slides when neighbours change. */
export function ListItem({
  children,
  className,
}: Readonly<{children: ReactNode; className?: string}>) {
  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      exiting={FadeOut.duration(160)}
      layout={LinearTransition.duration(220)}
      className={className}
    >
      {children}
    </Animated.View>
  );
}

// ---------------------------------------------------------------- Pressables

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
// NativeWind only maps className on components it knows; register ours.
cssInterop(AnimatedPressable, {className: 'style'});
cssInterop(Animated.View, {className: 'style'});

type PressableScaleProps = PressableProps & {className?: string; style?: StyleProp<ViewStyle>};

/** Pressable that scales down slightly while pressed. */
export function PressableScale({
  style,
  className,
  disabled,
  onPressIn,
  onPressOut,
  ...props
}: Readonly<PressableScaleProps>) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({transform: [{scale: scale.get()}]}));
  return (
    <AnimatedPressable
      {...props}
      disabled={disabled}
      onPressIn={(e) => {
        scale.set(withSpring(0.97, {damping: 20, stiffness: 400}));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withSpring(1, {damping: 15, stiffness: 300}));
        onPressOut?.(e);
      }}
      style={[animated, style]}
      className={cx(disabled && 'opacity-50', className)}
    />
  );
}

export type ButtonVariant = 'primary' | 'lime' | 'soft' | 'outline';
const buttonClass: Record<ButtonVariant, {box: string; text: string; spinner: string}> = {
  primary: {box: 'border-forest bg-forest', text: 'text-warm', spinner: colors.warm},
  lime: {box: 'border-lime bg-lime', text: 'text-forest', spinner: colors.forest},
  soft: {box: 'border-limeSoft bg-limeSoft', text: 'text-forest', spinner: colors.forest},
  outline: {box: 'border-forest bg-transparent', text: 'text-forest', spinner: colors.forest},
};

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  compact?: boolean;
  disabled?: boolean;
  /** Shows a spinner and blocks presses while an action runs. */
  loading?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  compact = false,
  disabled = false,
  loading = false,
  className,
  style,
}: Readonly<ButtonProps>) {
  const v = buttonClass[variant];
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{disabled: disabled || loading, busy: loading}}
      disabled={disabled || loading}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={style}
      className={cx(
        'items-center justify-center border-[1.5px]',
        compact ? 'min-h-11 rounded-[12px] px-3.5' : 'min-h-[52px] rounded-2xl px-[18px]',
        v.box,
        className,
      )}
    >
      {loading ? (
        <ActivityIndicator color={v.spinner} />
      ) : (
        <T
          className={cx(
            'text-center font-sans-bold',
            compact ? 'text-[15px]' : 'text-[17px]',
            v.text,
          )}
        >
          {label}
        </T>
      )}
    </PressableScale>
  );
}

export function LinkButton({
  label,
  href,
  variant = 'primary',
  className,
  style,
}: Readonly<{
  label: string;
  href: Href;
  variant?: ButtonVariant;
  className?: string;
  style?: StyleProp<ViewStyle>;
}>) {
  const v = buttonClass[variant];
  return (
    <PressableScale
      accessibilityRole="link"
      onPress={() => router.push(href)}
      style={style}
      className={cx(
        'min-h-[52px] items-center justify-center rounded-2xl border-[1.5px] px-[18px]',
        v.box,
        className,
      )}
    >
      <T className={cx('text-center font-sans-bold text-[17px]', v.text)}>{label}</T>
    </PressableScale>
  );
}

/** Navigable list row with a chevron. */
export function LinkRow({
  href,
  children,
  last,
}: Readonly<{href: Href; children: ReactNode; last?: boolean}>) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(href)}
      className={cx(
        'min-h-12 flex-row items-center gap-3 border-t border-border py-3 active:opacity-70',
        last && 'border-b',
      )}
    >
      <View className="min-w-0 flex-1">{children}</View>
      <ChevronRight />
    </Pressable>
  );
}

export function Chip({
  label,
  active = false,
  onPress,
}: Readonly<{label: string; active?: boolean; onPress?: () => void}>) {
  const box = cx(
    'min-h-9 justify-center rounded-pill border-[1.5px] px-3.5',
    active ? 'border-forest bg-forest' : 'border-borderStrong bg-transparent',
  );
  const content = (
    <T className={cx('font-sans-semibold text-sm', active ? 'text-warm' : 'text-forest')}>
      {label}
    </T>
  );
  if (!onPress) return <View className={box}>{content}</View>;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{selected: active}}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      hitSlop={4}
      className={box}
    >
      {content}
    </PressableScale>
  );
}

export function Badge({label, tone = 'lime'}: Readonly<{label: string; tone?: 'lime' | 'forest'}>) {
  return (
    <View
      className={cx(
        'self-center rounded-pill px-[9px] py-[3px]',
        tone === 'lime' ? 'bg-lime' : 'bg-forest',
      )}
    >
      <T className={cx('font-sans-bold text-xs', tone === 'lime' ? 'text-forest' : 'text-warm')}>
        {label}
      </T>
    </View>
  );
}

export function NumberTag({value}: Readonly<{value: string}>) {
  return (
    <View className="rounded-md bg-limeSoft px-1.5 py-1">
      <T variant="mono">{value}</T>
    </View>
  );
}

/** Progress bar whose fill animates to each new value. */
export function ProgressBar({
  value,
  height = 14,
  track = colors.track,
  fill = colors.forest,
  label,
}: Readonly<{value: number; height?: number; track?: string; fill?: string; label?: string}>) {
  const pct = Math.max(0, Math.min(1, value));
  const width = useSharedValue(0);
  useEffect(() => {
    width.set(withTiming(pct, {duration: 600}));
  }, [pct, width]);
  const animated = useAnimatedStyle(() => ({width: `${width.get() * 100}%`}));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{min: 0, max: 100, now: Math.round(pct * 100)}}
      className="overflow-hidden rounded-pill"
      style={{height, backgroundColor: track}}
    >
      <Animated.View className="h-full rounded-pill" style={[{backgroundColor: fill}, animated]} />
    </View>
  );
}

export function Tip({
  title,
  body,
  tone = 'soft',
}: Readonly<{title: string; body: string; tone?: 'soft' | 'dark'}>) {
  const dark = tone === 'dark';
  return (
    <View className={cx('gap-1.5 rounded-lg p-4', dark ? 'bg-forest' : 'bg-limeSoft')}>
      <T
        className={cx(
          'font-sans-bold text-[17px] leading-[22px]',
          dark ? 'text-lime' : 'text-forest',
        )}
      >
        {title}
      </T>
      <T className={dark ? 'text-warm' : 'text-forest'}>{body}</T>
    </View>
  );
}

export function Section({title, body}: Readonly<{title: string; body: string}>) {
  return (
    <View className="gap-1.5">
      <T variant="title" accessibilityRole="header">
        {title}
      </T>
      <T>{body}</T>
    </View>
  );
}

/** Day picker: L M Mi J V. */
export function DayPills({
  days,
  active,
  onSelect,
}: Readonly<{
  days: {id: number; name: string}[];
  active?: number;
  onSelect: (id: number) => void;
}>) {
  return (
    <View accessibilityRole="tablist" className="flex-row justify-between">
      {days.map((d) => {
        const on = d.id === active;
        const short = d.name.startsWith('Mi') ? 'Mi' : d.name.slice(0, 1);
        return (
          <PressableScale
            key={d.id}
            accessibilityRole="tab"
            accessibilityLabel={d.name}
            accessibilityState={{selected: on}}
            onPress={() => {
              haptic.tap();
              onSelect(d.id);
            }}
            className={cx(
              'h-[52px] w-[52px] items-center justify-center rounded-full border-[1.5px]',
              on ? 'border-forest bg-forest' : 'border-borderStrong bg-transparent',
            )}
          >
            <T
              className={cx(
                'text-base',
                on ? 'font-sans-bold text-warm' : 'font-sans-semibold text-muted',
              )}
            >
              {short}
            </T>
          </PressableScale>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------- Forms

export type FieldProps = TextInputProps & {
  label: string;
  hint?: string;
  suffix?: string;
  /** Validation message; also marks the input as invalid. */
  error?: string;
};

/** Labelled text input with optional suffix, hint and validation error. */
export function Field({
  label,
  hint,
  suffix,
  error,
  ref,
  ...props
}: Readonly<FieldProps & {ref?: Ref<ComponentRef<typeof TextInput>>}>) {
  return (
    <View className="shrink grow gap-1.5">
      <T variant="label">{label}</T>
      <View className="justify-center">
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error}
          placeholderTextColor={colors.muted}
          {...props}
          className={cx(
            'min-h-[52px] rounded-md border bg-paper px-3.5 py-3 font-sans-medium text-base text-forest',
            error ? 'border-warning' : 'border-borderStrong',
            suffix && 'pr-11',
          )}
        />
        {suffix ? (
          <T variant="small" className="absolute right-3.5">
            {suffix}
          </T>
        ) : null}
      </View>
      {error ? (
        <Animated.View entering={FadeIn.duration(150)}>
          <T variant="error" className="text-xs leading-4">
            {error}
          </T>
        </Animated.View>
      ) : hint ? (
        <T variant="small" className="text-xs leading-4">
          {hint}
        </T>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------- Sheet

/**
 * Bottom sheet: slides up, follows the keyboard and closes by dragging the
 * handle down, tapping the backdrop or pressing "Cerrar".
 */
export function Sheet({
  title,
  onClose,
  children,
}: Readonly<{title: string; onClose: () => void; children: ReactNode}>) {
  const offset = useSharedValue(0);
  const drag = Gesture.Pan()
    .activeOffsetY(10)
    .onChange((e) => {
      offset.set(Math.max(0, offset.get() + e.changeY));
    })
    .onEnd((e) => {
      if (offset.get() > 120 || e.velocityY > 900) {
        offset.set(withTiming(800, {duration: 180}, () => scheduleOnRN(onClose)));
      } else {
        offset.set(withSpring(0, {damping: 18}));
      }
    });
  const animated = useAnimatedStyle(() => ({transform: [{translateY: offset.get()}]}));
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" className="flex-1 justify-end">
        <Animated.View
          entering={FadeIn.duration(180)}
          className="absolute inset-0 bg-forestDeep/80"
        >
          <Pressable accessibilityLabel="Cerrar" onPress={onClose} className="flex-1" />
        </Animated.View>
        <Animated.View
          entering={SlideInDown.springify().damping(20)}
          style={animated}
          className="max-h-[93%] w-full max-w-[570px] self-center overflow-hidden rounded-t-xl bg-surface"
          accessibilityViewIsModal
        >
          <GestureDetector gesture={drag}>
            <View className="items-center pb-1 pt-2.5" accessibilityLabel="Arrastrá para cerrar">
              <View className="h-1.5 w-10 rounded-pill bg-borderStrong" />
            </View>
          </GestureDetector>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-3.5 px-5 pb-8 pt-2"
          >
            <Row className="justify-between">
              <T variant="title" accessibilityRole="header" className="flex-1 text-xl">
                {title}
              </T>
              <Button label="Cerrar" onPress={onClose} variant="outline" compact />
            </Row>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
