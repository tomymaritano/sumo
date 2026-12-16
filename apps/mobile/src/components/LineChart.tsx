import {useState} from 'react';
import {LayoutChangeEvent, View} from 'react-native';
import Svg, {Circle, Line, Path, Text as SvgText} from 'react-native-svg';
import {format} from '../api';
import {fonts, useTheme} from './theme';
import {cx, T} from './ui';

export type Point = {x: number; y: number};

/** Gráfico de líneas simple: eje x = semana del plan, eje y = valor. */
export function LineChart({
  points,
  unit,
  label,
  height = 170,
}: Readonly<{
  points: Point[];
  unit: string;
  label: string;
  height?: number;
}>) {
  const [width, setWidth] = useState(0);
  const {palette: colors} = useTheme();
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));
  const description =
    `${label}. ` + points.map((p) => `semana ${p.x}: ${format(p.y)} ${unit}`).join('; ');
  if (points.length === 0) return null;

  const padL = 8,
    padR = 8,
    padT = 26,
    padB = 26;
  const ys = points.map((p) => p.y),
    xs = points.map((p) => p.x);
  let min = Math.min(...ys),
    max = Math.max(...ys);
  if (max - min < 1) {
    min -= 1;
    max += 1;
  }
  const minX = Math.min(...xs),
    maxX = Math.max(...xs);
  const px = (x: number) =>
    maxX === minX
      ? width / 2
      : padL + 14 + ((x - minX) / (maxX - minX)) * (width - padL - padR - 28);
  const py = (y: number) => padT + (1 - (y - min) / (max - min)) * (height - padT - padB);
  const path = points
    .map((p, i) => `${i ? 'L' : 'M'}${px(p.x).toFixed(1)} ${py(p.y).toFixed(1)}`)
    .join(' ');
  const last = points[points.length - 1];

  return (
    <View
      onLayout={onLayout}
      accessible
      accessibilityRole="image"
      accessibilityLabel={description}
      // Height is a prop; the SVG below uses the same value.
      style={{height}}
    >
      {width > 0 ? (
        <Svg width={width} height={height}>
          {[0, 0.5, 1].map((t) => (
            <Line
              key={t}
              x1={0}
              x2={width}
              y1={padT + t * (height - padT - padB)}
              y2={padT + t * (height - padT - padB)}
              stroke={colors.border}
              strokeWidth={1}
            />
          ))}
          <Path
            d={path}
            stroke={colors.accent}
            strokeWidth={3}
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {points.map((p) => (
            <Circle
              key={p.x}
              cx={px(p.x)}
              cy={py(p.y)}
              r={p === last ? 6 : 4}
              fill={p === last ? colors.lime : colors.accent}
              stroke={colors.accent}
              strokeWidth={2}
            />
          ))}
          <SvgText
            x={Math.min(Math.max(px(last.x), 30), width - 30)}
            y={py(last.y) - 12}
            fill={colors.ink}
            fontSize={14}
            fontFamily={fonts.bold}
            textAnchor="middle"
          >{`${format(last.y)} ${unit}`}</SvgText>
          {points.map((p) => (
            <SvgText
              key={'l' + p.x}
              x={px(p.x)}
              y={height - 6}
              fill={colors.muted}
              fontSize={12}
              fontFamily={fonts.medium}
              textAnchor="middle"
            >{`S${p.x}`}</SvgText>
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

export function Delta({
  points,
  unit,
  goodWhen,
}: Readonly<{
  points: Point[];
  unit: string;
  goodWhen: 'down' | 'up';
}>) {
  if (points.length < 2)
    return <T variant="small">Con dos semanas anotadas vas a ver la diferencia.</T>;
  const diff = Math.round((points[points.length - 1].y - points[0].y) * 10) / 10;
  const good = goodWhen === 'down' ? diff < 0 : diff > 0;
  const sign = diff > 0 ? '+' : diff < 0 ? '−' : '';
  return (
    <View className="flex-row items-center gap-2">
      <View
        className={cx(
          'rounded-pill px-2.5 py-1',
          diff === 0 ? 'bg-track' : good ? 'bg-lime' : 'bg-[#F1E3D3]',
          diff !== 0 && 'text-forestDeep',
        )}
      >
        <T className={cx('font-sans-bold text-sm', diff === 0 ? 'text-ink' : 'text-forestDeep')}>
          {sign}
          {format(Math.abs(diff))} {unit}
        </T>
      </View>
      <T variant="small">desde la semana {points[0].x}</T>
    </View>
  );
}
