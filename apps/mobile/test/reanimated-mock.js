// Minimal Reanimated stand-in for Jest. Reanimated 4.7's own setup needs the
// native worklet runtime; tests here cover behaviour, not animation.
const React = require('react');
const RN = require('react-native');

// Layout animation builders (FadeIn.duration(200).springify()...) chain freely.
const builder = new Proxy(function () {}, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => '' : builder),
  apply: () => builder,
});

const createAnimatedComponent = (Component) =>
  React.forwardRef(function Animated(
    {entering: _e, exiting: _x, layout: _l, style, ...props},
    ref,
  ) {
    return React.createElement(Component, {...props, ref, style: RN.StyleSheet.flatten(style)});
  });

const Animated = {
  View: createAnimatedComponent(RN.View),
  Text: createAnimatedComponent(RN.Text),
  ScrollView: createAnimatedComponent(RN.ScrollView),
  Image: createAnimatedComponent(RN.Image),
  createAnimatedComponent,
};

function useSharedValue(initial) {
  const ref = React.useRef(null);
  if (!ref.current) {
    let value = initial;
    ref.current = {
      get: () => value,
      set: (next) => {
        value = typeof next === 'function' ? next(value) : next;
      },
      get value() {
        return value;
      },
      set value(next) {
        value = next;
      },
    };
  }
  return ref.current;
}

const instant = (to, _config, done) => {
  done?.(true);
  return to;
};

module.exports = {
  __esModule: true,
  default: Animated,
  ...Animated,
  useSharedValue,
  useAnimatedStyle: (fn) => fn(),
  useDerivedValue: (fn) => ({get: fn, value: fn()}),
  useReducedMotion: () => false,
  withTiming: instant,
  withSpring: instant,
  withDelay: (_ms, anim) => anim,
  withSequence: (...anims) => anims[anims.length - 1],
  runOnJS: (fn) => fn,
  interpolate: (v) => v,
  Easing: builder,
  ReduceMotion: {System: 'system', Always: 'always', Never: 'never'},
  FadeIn: builder,
  FadeInDown: builder,
  FadeInUp: builder,
  FadeOut: builder,
  FadeOutUp: builder,
  SlideInDown: builder,
  SlideOutDown: builder,
  SlideInRight: builder,
  ZoomIn: builder,
  LinearTransition: builder,
  Layout: builder,
};
