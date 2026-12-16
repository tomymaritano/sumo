import {ReactNode, useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {AccessibilityInfo, View} from 'react-native';
import Animated, {FadeInDown, FadeOutDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Circle, Path} from 'react-native-svg';
import {colors} from './theme';
import {T} from './ui';

// ---------------------------------------------------------------- Toast

type Toast = {id: number; text: string};
let toast: Toast | null = null;
let seq = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Shows a short confirmation at the bottom of the screen. */
export function notify(text: string) {
  toast = {id: ++seq, text};
  emit();
  AccessibilityInfo.announceForAccessibility(text);
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    toast = null;
    emit();
  }, 2200);
}

/** Renders the current toast above the tab bar. */
export function Toaster() {
  const current = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => toast,
    () => toast,
  );
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="none"
      className="absolute inset-x-0 items-center px-5"
      style={{bottom: insets.bottom + 88}}
    >
      {current ? (
        <Animated.View
          key={current.id}
          entering={FadeInDown.springify().damping(18)}
          exiting={FadeOutDown.duration(160)}
          className="flex-row items-center gap-2.5 rounded-pill bg-forestDeep py-3 pl-3 pr-5"
          style={{
            shadowColor: '#000',
            shadowOpacity: 0.18,
            shadowRadius: 12,
            shadowOffset: {width: 0, height: 6},
            elevation: 6,
          }}
        >
          <Svg width={22} height={22} viewBox="0 0 22 22">
            <Circle cx={11} cy={11} r={11} fill={colors.lime} />
            <Path
              d="M6.5 11.5l3 3 6-7"
              fill="none"
              stroke={colors.forestDeep}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          <T className="font-sans-semibold text-[15px] text-warm">{current.text}</T>
        </Animated.View>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------- Numbers

/** Animates a number from its previous value to the new one (about 0,6 s). */
export function useCountUp(value: number, duration = 600) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    let frame = 0;
    const t0 = Date.now();
    const tick = () => {
      const k = Math.min(1, (Date.now() - t0) / duration);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(start + (value - start) * eased);
      if (k < 1) frame = requestAnimationFrame(tick);
      else from.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      from.current = value;
    };
  }, [value, duration]);
  return shown;
}

// ---------------------------------------------------------------- Empty states

/** A friendly placeholder for lists without data, with an optional action. */
export function EmptyState({
  title,
  body,
  icon,
  children,
}: Readonly<{title: string; body: string; icon?: ReactNode; children?: ReactNode}>) {
  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      className="items-center gap-2 rounded-lg border border-dashed border-borderStrong px-5 py-7"
    >
      {icon ? (
        <View className="mb-1 h-14 w-14 items-center justify-center rounded-full bg-limeSoft">
          {icon}
        </View>
      ) : null}
      <T variant="title" className="text-center text-[17px]">
        {title}
      </T>
      <T variant="small" className="text-center">
        {body}
      </T>
      {children ? <View className="mt-2 w-full gap-2">{children}</View> : null}
    </Animated.View>
  );
}
