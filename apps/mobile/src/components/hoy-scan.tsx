import {useState} from 'react';
import {Platform, View} from 'react-native';
import {CameraView, useCameraPermissions} from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import {cssInterop} from 'nativewind';
import {api, Food, format} from '../api';
import type {NewMeal} from '../state';
import {haptic} from '../haptics';
import {Badge, Button, Field, Row, T} from './ui';
import {mealProblem} from './hoy-meal-editor';
import {blankFood, type Task} from './hoy-task';

cssInterop(CameraView, {className: 'style'});

const barcodePattern = /^\d{8,14}$/;

/** Camera feed plus manual entry to look a product up by its barcode. */
export function BarcodePanel({
  task,
  onFound,
}: Readonly<{task: Task; onFound: (food: Food) => void}>) {
  const [permission, requestPermission] = useCameraPermissions();
  const [feed, setFeed] = useState(false);
  const [code, setCode] = useState('');

  async function lookup(value: string, scanned = false) {
    const barcode = value.trim();
    if (task.locked()) return;
    if (!barcodePattern.test(barcode)) {
      task.fail('Escribí un código de 8 a 14 dígitos.');
      return;
    }
    // The camera reports the same code many times; the lock above lets one through.
    if (scanned) haptic.success();
    setFeed(false);
    setCode(barcode);
    await task.run(async () => onFound(await api<Food>('/products/' + barcode)));
  }

  return (
    <>
      {feed && permission?.granted ? (
        <CameraView
          className="h-[230px] overflow-hidden rounded-[12px]"
          barcodeScannerSettings={{
            barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'itf14', 'code128'],
          }}
          onBarcodeScanned={({data}) => void lookup(data, true)}
        />
      ) : null}
      {feed ? null : (
        <Button
          label="Abrir cámara"
          disabled={task.busy}
          variant="outline"
          onPress={() =>
            void task.run(async () => {
              const p = permission?.granted ? permission : await requestPermission();
              if (p.granted) setFeed(true);
              else throw new Error('Activá el permiso de cámara o ingresá el código a mano.');
            })
          }
        />
      )}
      <Field
        label="Código de barras"
        placeholder="Ej. 3017620422003"
        value={code}
        onChangeText={setCode}
        keyboardType="number-pad"
        maxLength={14}
      />
      <Button
        label={task.busy ? 'Buscando…' : 'Buscar producto'}
        disabled={task.busy}
        onPress={() => void lookup(code)}
      />
      <Button
        label="Cargar los datos a mano"
        variant="outline"
        disabled={task.busy}
        onPress={() =>
          onFound({...blankFood, barcode: barcodePattern.test(code) ? code : undefined})
        }
      />
    </>
  );
}

export type PhotoKind = 'label' | 'plate';

/** Sends a photo of a nutrition label or a plate to be analysed. */
export function PhotoPanel({
  task,
  enabled,
  kind,
  onKind,
  onResult,
}: Readonly<{
  task: Task;
  enabled: boolean;
  kind: PhotoKind;
  onKind: (kind: PhotoKind) => void;
  onResult: (food: Food) => void;
}>) {
  async function photo(useCamera: boolean) {
    await task.run(async () => {
      if (useCamera) {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted) throw new Error('Activá el permiso de cámara o elegí una foto.');
      }
      const opts: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        base64: true,
        quality: 0.55,
      };
      const asset = useCamera
        ? await ImagePicker.launchCameraAsync(opts)
        : await ImagePicker.launchImageLibraryAsync(opts);
      if (asset.canceled) return;
      const image = asset.assets[0]?.base64;
      if (!image || image.length > 8 * 1024 * 1024)
        throw new Error('Elegí una foto JPEG, PNG o WebP de menos de 6 MB.');
      onResult(await api<Food>('/scan', 'POST', {image, kind}));
    });
  }

  return (
    <>
      <T>La foto se analiza y no se guarda. Revisá los resultados antes de guardar.</T>
      {enabled ? (
        <>
          <View className="flex-row flex-wrap items-center gap-2">
            <Button
              label="Etiqueta nutricional"
              variant={kind === 'label' ? 'primary' : 'outline'}
              disabled={task.busy}
              onPress={() => onKind('label')}
            />
            <Button
              label="Plato preparado"
              variant={kind === 'plate' ? 'primary' : 'outline'}
              disabled={task.busy}
              onPress={() => onKind('plate')}
            />
          </View>
          {Platform.OS === 'web' ? null : (
            <Button label="Sacar foto" disabled={task.busy} onPress={() => void photo(true)} />
          )}
          <Button
            label={task.busy ? 'Analizando…' : 'Elegir foto'}
            disabled={task.busy}
            onPress={() => void photo(false)}
            variant="outline"
          />
        </>
      ) : (
        <T>
          Disponible al configurar la clave de OpenAI en el servidor. Podés usar código de barras o
          cargar los datos a mano.
        </T>
      )}
    </>
  );
}

const portions = [
  {id: 'chica', label: 'Chica', factor: 0.75},
  {id: 'normal', label: 'Normal', factor: 1},
  {id: 'grande', label: 'Grande', factor: 1.3},
] as const;
type Portion = (typeof portions)[number]['id'];
const scale = (value: number | null | undefined, factor: number) =>
  value == null ? null : Math.round(value * factor * 10) / 10;
const macroTiles = [
  {key: 'protein', label: 'Proteína'},
  {key: 'carbs', label: 'Carbos'},
  {key: 'fat', label: 'Grasas'},
] as const;

function CaloriesRange({estimate, factor}: Readonly<{estimate: Food; factor: number}>) {
  const lo = scale(estimate.caloriesMin, factor);
  const hi = scale(estimate.caloriesMax, factor);
  const kcal = scale(estimate.calories, factor);
  const range =
    lo != null && hi != null ? `${format(Math.round(lo))}–${format(Math.round(hi))}` : undefined;
  return (
    <View
      accessible
      accessibilityLabel={
        lo != null && hi != null
          ? `Entre ${format(Math.round(lo))} y ${format(Math.round(hi))} kilocalorías`
          : 'Calorías sin estimar'
      }
      className="gap-1 rounded-2xl bg-forest p-4"
    >
      <T className="font-sans-medium text-[13px] text-lime">Calorías aproximadas</T>
      <T className="font-display text-[34px] leading-10 text-warm">
        {range ? `${range} kcal` : 'Sin dato'}
      </T>
      {kcal == null ? null : (
        <T className="text-sm text-limeSoft">Lo más probable: {format(Math.round(kcal))} kcal</T>
      )}
    </View>
  );
}

function PortionPicker({
  value,
  onChange,
}: Readonly<{value: Portion; onChange: (p: Portion) => void}>) {
  return (
    <>
      <T variant="label">Tamaño de la porción</T>
      <View className="flex-row gap-2">
        {portions.map((p) => (
          <Button
            key={p.id}
            label={p.label}
            compact
            variant={value === p.id ? 'primary' : 'outline'}
            onPress={() => onChange(p.id)}
            className="flex-1"
          />
        ))}
      </View>
    </>
  );
}

/** A plate estimated from a photo, scaled by the portion the user picks. */
export function EstimatePanel({
  estimate,
  saving,
  onSave,
  onAdjust,
}: Readonly<{
  estimate: Food;
  saving: boolean;
  onSave: (meal: NewMeal) => void;
  onAdjust: (food: Food) => void;
}>) {
  const [portion, setPortion] = useState<Portion>('normal');
  const [error, setError] = useState('');
  const factor = portions.find((p) => p.id === portion)!.factor;
  const scaled = {
    calories: scale(estimate.calories, factor),
    protein: scale(estimate.protein, factor),
    carbs: scale(estimate.carbs, factor),
    fat: scale(estimate.fat, factor),
  };

  function save() {
    if (Object.values(scaled).every((v) => v === null)) {
      setError('La foto no dio valores. Cargalos a mano.');
      return;
    }
    const meal: NewMeal = {
      name: estimate.name.trim() || 'Plato',
      amount: factor,
      unit: 'porción',
      source: 'plate',
      ...scaled,
    };
    const problem = mealProblem(meal);
    setError(problem ?? '');
    if (!problem) onSave(meal);
  }

  return (
    <>
      <Row className="justify-between">
        <T variant="title" className="flex-1">
          {estimate.name || 'Plato'}
        </T>
        <Badge label="Estimado" />
      </Row>
      {estimate.description ? <T>{estimate.description}</T> : null}
      <CaloriesRange estimate={estimate} factor={factor} />
      <PortionPicker value={portion} onChange={setPortion} />
      <View className="flex-row gap-2">
        {macroTiles.map(({key, label}) => (
          <View key={key} className="flex-1 gap-0.5 rounded-[12px] bg-limeSoft p-2.5">
            <T variant="small">{label}</T>
            <T variant="label" className="font-sans-bold text-lg">
              {scaled[key] == null ? '—' : format(scaled[key]) + ' g'}
            </T>
          </View>
        ))}
      </View>
      <T variant="small">
        Es una aproximación a partir de la foto. Si sabés las cantidades, ajustalas a mano.
      </T>
      {error ? <T variant="error">{error}</T> : null}
      <Button label="Guardar estimación" loading={saving} onPress={save} />
      <Button
        label="Ajustar a mano"
        variant="outline"
        disabled={saving}
        onPress={() => onAdjust({...estimate, amount: 1, ...scaled})}
      />
    </>
  );
}
