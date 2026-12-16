import Svg, {Circle, Path, Rect} from 'react-native-svg';
import {colors} from './theme';
import {logoPaths} from '@sumo/shared';

/** Marca de Sumo: pesa rusa sobre fondo redondeado. */
export function Logo({
  size = 40,
  bg = colors.forest,
  fg = colors.lime,
}: {
  size?: number;
  bg?: string;
  fg?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" accessibilityLabel="Sumo">
      <Rect width={96} height={96} rx={24} fill={bg} />
      <Path d={logoPaths.handle} fill="none" stroke={fg} strokeWidth={7.5} strokeLinejoin="round" />
      <Path d={logoPaths.body} fill={fg} />
    </Svg>
  );
}

type IconProps = {color: string; size?: number};
const stroke = {
  fill: 'none',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export function TodayIcon({color, size = 24}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={4} y={5} width={16} height={15} rx={3} stroke={color} {...stroke} />
      <Path d="M4 10h16M9 3v4M15 3v4" stroke={color} {...stroke} />
    </Svg>
  );
}
export function TrainIcon({color, size = 24}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 12h10M4 8v8M7 6v12M17 6v12M20 8v8" stroke={color} {...stroke} />
    </Svg>
  );
}
export function ProgressIcon({color, size = 24}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 19h16M5 15l4-4 4 3 6-7" stroke={color} {...stroke} />
    </Svg>
  );
}
export function ChatIcon({color, size = 24}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"
        stroke={color}
        {...stroke}
      />
    </Svg>
  );
}
export function ChevronRight({color = colors.forest, size = 18}: Partial<IconProps>) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path d="M7.5 4.5L13 10l-5.5 5.5" stroke={color} {...stroke} strokeWidth={2.2} />
    </Svg>
  );
}
export function ChevronLeft({color = colors.forest, size = 20}: Partial<IconProps>) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path d="M12.5 4.5L7 10l5.5 5.5" stroke={color} {...stroke} strokeWidth={2.2} />
    </Svg>
  );
}
export function SendIcon({color = colors.lime, size = 22}: Partial<IconProps>) {
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22">
      <Path d="M11 18V4M5 10l6-6 6 6" stroke={color} {...stroke} strokeWidth={2.5} />
    </Svg>
  );
}
export function CheckIcon({size = 28}: {size?: number}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Circle cx={14} cy={14} r={14} fill={colors.forest} />
      <Path d="M8 14.5l4 4 8-9" stroke={colors.lime} {...stroke} strokeWidth={2.5} />
    </Svg>
  );
}
/** Visor del escáner de código de barras de la pantalla Hoy. */
export function ScannerArt({width = 300, height = 150}: {width?: number; height?: number}) {
  const bars = [
    [0, 6],
    [12, 3],
    [20, 9],
    [35, 3],
    [43, 6],
    [55, 3],
    [63, 10],
    [79, 4],
    [88, 3],
    [97, 8],
    [110, 3],
    [118, 6],
    [130, 3],
    [138, 12],
  ];
  const ox = (width - 150) / 2,
    oy = (height - 84) / 2;
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {bars.map(([x, w]) => (
        <Rect key={x} x={ox + x} y={oy} width={w} height={84} fill={colors.warm} />
      ))}
      <Rect x={18} y={height / 2 - 1.5} width={width - 36} height={3} rx={1.5} fill={colors.lime} />
      <Path
        d={`M16 40V24a8 8 0 0 1 8-8h16M${width - 40} 16h16a8 8 0 0 1 8 8v16M${width - 16} ${height - 40}v16a8 8 0 0 1-8 8h-16M40 ${height - 16}H24a8 8 0 0 1-8-8v-16`}
        stroke={colors.lime}
        {...stroke}
        strokeWidth={3}
      />
    </Svg>
  );
}
