import {useRef, useState} from 'react';
import {Alert, Linking, Platform, Pressable, Text, View} from 'react-native';
import {CameraView, useCameraPermissions} from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import {api, decimal, Food, format, Macro, Meal, message, Unit} from '../../api';
import {useDiary} from '../../state';
import {
  Badge,
  Button,
  colors,
  Field,
  fonts,
  Heading,
  Page,
  ProgressBar,
  Sheet,
  styles,
} from '../../components/ui';
import {ChevronRight, ScannerArt} from '../../components/icons';
import {router} from 'expo-router';

const macroNames: Record<Macro, string> = {
  calories: 'Calorías (kcal)',
  protein: 'Proteína (g)',
  carbs: 'Carbohidratos (g)',
  fat: 'Grasas (g)',
};
const macroKeys: Macro[] = ['calories', 'protein', 'carbs', 'fat'];
const blank: Food = {
  name: '',
  amount: 1,
  unit: 'porción',
  source: 'manual',
  calories: null,
  protein: null,
  carbs: null,
  fat: null,
};
const emptyFields = {calories: '', protein: '', carbs: '', fat: ''};
type Panel = 'barcode' | 'photo' | 'editor' | 'estimate';
const portions = [
  {id: 'chica', label: 'Chica', factor: 0.75},
  {id: 'normal', label: 'Normal', factor: 1},
  {id: 'grande', label: 'Grande', factor: 1.3},
] as const;
type Portion = (typeof portions)[number]['id'];
const scale = (value: number | null | undefined, factor: number) =>
  value == null ? null : Math.round(value * factor * 10) / 10;

export default function Today() {
  const {state, refresh} = useDiary();
  const [panel, setPanel] = useState<Panel>();
  const [permission, requestPermission] = useCameraPermissions();
  const [feed, setFeed] = useState(false);
  const [code, setCode] = useState('');
  const [photoKind, setPhotoKind] = useState<'label' | 'plate'>('label');
  const [draft, setDraft] = useState<Food>(blank);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('1');
  const [unit, setUnit] = useState<Unit>('porción');
  const [fields, setFields] = useState(emptyFields);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [estimate, setEstimate] = useState<Food>();
  const [portion, setPortion] = useState<Portion>('normal');
  const lock = useRef(false);
  const meals = state?.meals.filter((m) => m.date === state.date) ?? [];
  const totals = {calories: 0, protein: 0, carbs: 0, fat: 0};
  for (const m of meals) for (const k of macroKeys) totals[k] += m[k] ?? 0;
  const left = Math.max(0, (state?.goal ?? 160) - totals.protein);
  const unknown = meals.filter((m) => m.protein === null).length;

  function open(next: Panel) {
    setError('');
    setFeed(false);
    setCode('');
    setPanel(next);
    if (next === 'editor') edit(blank);
  }
  function close() {
    if (!lock.current) {
      setFeed(false);
      setPanel(undefined);
      setError('');
    }
  }
  function edit(food: Food) {
    const values = {...emptyFields};
    for (const k of macroKeys) {
      values[k] = food[k] === null ? '' : String(food[k]);
    }
    setDraft(food);
    setName(food.name);
    setAmount(String(food.amount));
    setUnit(food.unit);
    setFields(values);
    setError('');
    setPanel('editor');
  }
  async function task(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(message(err));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function lookup(value: string) {
    const barcode = value.trim();
    if (lock.current) return;
    if (!/^\d{8,14}$/.test(barcode)) {
      setError('Escribí un código de 8 a 14 dígitos.');
      return;
    }
    setFeed(false);
    setCode(barcode);
    await task(async () => edit(await api<Food>('/products/' + barcode)));
  }
  async function photo(useCamera: boolean) {
    await task(async () => {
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
      const food = await api<Food>('/scan', 'POST', {image, kind: photoKind});
      if (food.source === 'plate') {
        setEstimate(food);
        setPortion('normal');
        setPanel('estimate');
      } else edit(food);
    });
  }
  async function save() {
    await task(async () => {
      const quantity = decimal(amount);
      if (!name.trim() || !Number.isFinite(quantity) || quantity <= 0)
        throw new Error('Ingresá el nombre y una cantidad mayor que cero.');
      const values = {calories: null, protein: null, carbs: null, fat: null} as Record<
        Macro,
        number | null
      >;
      for (const k of macroKeys) {
        if (!fields[k].trim()) continue;
        const val = decimal(fields[k]);
        if (!Number.isFinite(val))
          throw new Error('Usá números positivos en la información nutricional.');
        values[k] =
          Math.round(
            ((val * quantity) /
              (draft.source === 'manual' && unit !== 'porción' ? 100 : draft.amount)) *
              10,
          ) / 10;
      }
      if (macroKeys.every((k) => values[k] === null))
        throw new Error('Cargá al menos un valor nutricional.');
      await api<Meal>('/meals', 'POST', {
        name: name.trim(),
        amount: quantity,
        unit,
        source: draft.source,
        barcode: draft.barcode,
        ...values,
      });
      setPanel(undefined);
      await refresh();
    });
  }
  async function saveEstimate() {
    if (!estimate) return;
    const factor = portions.find((p) => p.id === portion)!.factor;
    await task(async () => {
      const values = {} as Record<Macro, number | null>;
      for (const k of macroKeys) values[k] = scale(estimate[k], factor);
      if (macroKeys.every((k) => values[k] === null))
        throw new Error('La foto no dio valores. Cargalos a mano.');
      await api<Meal>('/meals', 'POST', {
        name: estimate.name.trim() || 'Plato',
        amount: factor,
        unit: 'porción',
        source: 'plate',
        ...values,
      });
      setPanel(undefined);
      setEstimate(undefined);
      await refresh();
    });
  }
  function remove(meal: Meal) {
    const doRemove = () =>
      void task(async () => {
        await api('/meals/' + meal.id, 'DELETE');
        await refresh();
      });
    if (Platform.OS === 'web') {
      if (globalThis.confirm('¿Eliminar ' + meal.name + '?')) doRemove();
    } else
      Alert.alert('Eliminar comida', meal.name, [
        {text: 'Cancelar', style: 'cancel'},
        {text: 'Eliminar', style: 'destructive', onPress: doRemove},
      ]);
  }

  const goal = state?.goal ?? 160;
  const dateLabel = state
    ? new Intl.DateTimeFormat('es-AR', {
        day: 'numeric',
        month: 'long',
        weekday: 'long',
        timeZone: 'UTC',
      }).format(new Date(state.date + 'T12:00:00Z'))
    : 'Tu objetivo diario';
  return (
    <Page>
      <Heading title="Hoy" subtitle={dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)} />
      <View style={styles.card}>
        <View style={[styles.row, {justifyContent: 'space-between'}]}>
          <Text style={styles.eyebrow}>Proteína</Text>
          <Pressable
            accessibilityRole="link"
            hitSlop={10}
            onPress={() => router.push('/objetivo')}
            style={[styles.row, {gap: 2, minHeight: 32}]}
          >
            <Text style={[styles.label, {fontFamily: fonts.semibold}]}>Tu objetivo</Text>
            <ChevronRight size={16} />
          </Pressable>
        </View>
        <Text
          style={{fontFamily: fonts.display, fontSize: 32, lineHeight: 38, color: colors.forest}}
        >
          {state ? format(totals.protein) : '—'} de {goal} g
        </Text>
        <ProgressBar
          value={totals.protein / goal}
          label={`Proteína: ${format(totals.protein)} de ${goal} gramos`}
        />
        <Text style={styles.small}>
          {state
            ? left > 0
              ? `Te faltan ${format(left)} g según lo anotado.`
              : 'Llegaste a tu objetivo de hoy.'
            : 'Conectá el diario para ver tu total.'}
          {unknown ? ` ${unknown} sin dato de proteína.` : ''}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Escanear código de barras"
        disabled={!state}
        onPress={() => open('barcode')}
        style={({pressed}) => ({
          height: 200,
          borderRadius: 18,
          backgroundColor: colors.forest,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: !state ? 0.5 : pressed ? 0.85 : 1,
          overflow: 'hidden',
        })}
      >
        <ScannerArt width={350} height={200} />
        <View
          style={{
            position: 'absolute',
            bottom: 14,
            backgroundColor: colors.lime,
            borderRadius: 999,
            paddingHorizontal: 14,
            paddingVertical: 6,
          }}
        >
          <Text style={{fontFamily: fonts.bold, fontSize: 14, color: colors.forest}}>
            Escanear código
          </Text>
        </View>
      </Pressable>
      <View style={{flexDirection: 'row', gap: 10}}>
        <Button
          label="Registrar comida"
          variant="lime"
          onPress={() => open('editor')}
          disabled={!state}
          style={{flex: 1}}
        />
        <Button label="Foto" variant="outline" onPress={() => open('photo')} disabled={!state} />
      </View>
      <View style={{gap: 4}}>
        <Text accessibilityRole="header" style={styles.title}>
          Comidas de hoy
        </Text>
        <Text style={styles.small}>
          {format(totals.calories)} kcal · {format(totals.carbs)} g carbohidratos ·{' '}
          {format(totals.fat)} g grasas
        </Text>
      </View>
      {meals.length === 0 ? <Text style={styles.body}>Todavía no registraste comidas.</Text> : null}
      {[...meals].reverse().map((m) => (
        <View
          key={m.id}
          style={[styles.card, styles.row, {justifyContent: 'space-between', paddingVertical: 12}]}
        >
          <View style={{flex: 1, gap: 3}}>
            <Text style={[styles.label, {fontFamily: fonts.semibold, fontSize: 17}]}>{m.name}</Text>
            <Text style={styles.small}>
              {format(m.amount)} {m.unit === 'porción' && m.amount !== 1 ? 'porciones' : m.unit} ·{' '}
              {m.protein === null ? 'proteína sin dato' : format(m.protein) + ' g de proteína'}
              {m.source === 'plate' ? ' · estimado' : ''}
            </Text>
          </View>
          <Button
            variant="outline"
            compact
            label="Eliminar"
            disabled={busy}
            onPress={() => remove(m)}
          />
        </View>
      ))}
      <Text style={styles.small}>
        Datos de{' '}
        <Text
          accessibilityRole="link"
          onPress={() => void Linking.openURL('https://world.openfoodfacts.org/')}
          style={{color: colors.forest, textDecorationLine: 'underline'}}
        >
          Open Food Facts
        </Text>{' '}
        (ODbL). Revisá la etiqueta antes de guardarlos.
      </Text>
      {error && !panel ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      {panel ? (
        <Sheet
          title={
            panel === 'barcode'
              ? 'Escanear código'
              : panel === 'photo'
                ? 'Analizar comida'
                : panel === 'estimate'
                  ? 'Estimación del plato'
                  : 'Registrar comida'
          }
          onClose={close}
        >
          {panel === 'barcode' ? (
            <>
              {feed && permission?.granted ? (
                <CameraView
                  style={{height: 230, borderRadius: 12, overflow: 'hidden'}}
                  barcodeScannerSettings={{
                    barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'itf14', 'code128'],
                  }}
                  onBarcodeScanned={({data}) => void lookup(data)}
                />
              ) : null}
              {!feed ? (
                <Button
                  label="Abrir cámara"
                  disabled={busy}
                  variant="outline"
                  onPress={() =>
                    void task(async () => {
                      const p = permission?.granted ? permission : await requestPermission();
                      if (p.granted) setFeed(true);
                      else
                        throw new Error('Activá el permiso de cámara o ingresá el código a mano.');
                    })
                  }
                />
              ) : null}
              <Field
                label="Código de barras"
                placeholder="Ej. 3017620422003"
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                maxLength={14}
              />
              <Button
                label={busy ? 'Buscando…' : 'Buscar producto'}
                disabled={busy}
                onPress={() => void lookup(code)}
              />
              <Button
                label="Cargar los datos a mano"
                variant="outline"
                disabled={busy}
                onPress={() =>
                  edit({...blank, barcode: /^\d{8,14}$/.test(code) ? code : undefined})
                }
              />
            </>
          ) : null}
          {panel === 'photo' ? (
            <>
              <Text style={styles.body}>
                La foto se analiza y no se guarda. Revisá los resultados antes de guardar.
              </Text>
              {!state?.photoEnabled ? (
                <Text style={styles.body}>
                  Disponible al configurar la clave de OpenAI en el servidor. Podés usar código de
                  barras o cargar los datos a mano.
                </Text>
              ) : (
                <>
                  <View style={styles.wrap}>
                    <Button
                      label="Etiqueta nutricional"
                      variant={photoKind === 'label' ? 'primary' : 'outline'}
                      disabled={busy}
                      onPress={() => setPhotoKind('label')}
                    />
                    <Button
                      label="Plato preparado"
                      variant={photoKind === 'plate' ? 'primary' : 'outline'}
                      disabled={busy}
                      onPress={() => setPhotoKind('plate')}
                    />
                  </View>
                  {Platform.OS !== 'web' ? (
                    <Button label="Sacar foto" disabled={busy} onPress={() => void photo(true)} />
                  ) : null}
                  <Button
                    label={busy ? 'Analizando…' : 'Elegir foto'}
                    disabled={busy}
                    onPress={() => void photo(false)}
                    variant="outline"
                  />
                </>
              )}
            </>
          ) : null}
          {panel === 'estimate' && estimate
            ? (() => {
                const factor = portions.find((p) => p.id === portion)!.factor;
                const lo = scale(estimate.caloriesMin, factor),
                  hi = scale(estimate.caloriesMax, factor),
                  kcal = scale(estimate.calories, factor);
                return (
                  <>
                    <View style={[styles.row, {justifyContent: 'space-between'}]}>
                      <Text style={[styles.title, {flex: 1}]}>{estimate.name || 'Plato'}</Text>
                      <Badge label="Estimado" />
                    </View>
                    {estimate.description ? (
                      <Text style={styles.body}>{estimate.description}</Text>
                    ) : null}
                    <View
                      accessible
                      accessibilityLabel={
                        lo != null && hi != null
                          ? `Entre ${format(Math.round(lo))} y ${format(Math.round(hi))} kilocalorías`
                          : 'Calorías sin estimar'
                      }
                      style={{
                        backgroundColor: colors.forest,
                        borderRadius: 16,
                        padding: 16,
                        gap: 4,
                      }}
                    >
                      <Text style={{fontFamily: fonts.medium, fontSize: 13, color: colors.lime}}>
                        Calorías aproximadas
                      </Text>
                      <Text
                        style={{
                          fontFamily: fonts.display,
                          fontSize: 34,
                          lineHeight: 40,
                          color: colors.warm,
                        }}
                      >
                        {lo != null && hi != null
                          ? `${format(Math.round(lo))}–${format(Math.round(hi))} kcal`
                          : 'Sin dato'}
                      </Text>
                      {kcal != null ? (
                        <Text
                          style={{fontFamily: fonts.regular, fontSize: 14, color: colors.limeSoft}}
                        >
                          Lo más probable: {format(Math.round(kcal))} kcal
                        </Text>
                      ) : null}
                    </View>
                    <Text style={styles.label}>Tamaño de la porción</Text>
                    <View style={{flexDirection: 'row', gap: 8}}>
                      {portions.map((p) => (
                        <Button
                          key={p.id}
                          label={p.label}
                          compact
                          variant={portion === p.id ? 'primary' : 'outline'}
                          onPress={() => setPortion(p.id)}
                          style={{flex: 1}}
                        />
                      ))}
                    </View>
                    <View style={{flexDirection: 'row', gap: 8}}>
                      {(['protein', 'carbs', 'fat'] as const).map((k) => (
                        <View
                          key={k}
                          style={{
                            flex: 1,
                            backgroundColor: colors.limeSoft,
                            borderRadius: 12,
                            padding: 10,
                            gap: 2,
                          }}
                        >
                          <Text style={styles.small}>
                            {k === 'protein' ? 'Proteína' : k === 'carbs' ? 'Carbos' : 'Grasas'}
                          </Text>
                          <Text style={[styles.label, {fontFamily: fonts.bold, fontSize: 18}]}>
                            {scale(estimate[k], factor) == null
                              ? '—'
                              : format(scale(estimate[k], factor)!) + ' g'}
                          </Text>
                        </View>
                      ))}
                    </View>
                    <Text style={styles.small}>
                      Es una aproximación a partir de la foto. Si sabés las cantidades, ajustalas a
                      mano.
                    </Text>
                    <Button
                      label={busy ? 'Guardando…' : 'Guardar estimación'}
                      disabled={busy}
                      onPress={() => void saveEstimate()}
                    />
                    <Button
                      label="Ajustar a mano"
                      variant="outline"
                      disabled={busy}
                      onPress={() =>
                        edit({
                          ...estimate,
                          amount: 1,
                          calories: scale(estimate.calories, factor),
                          protein: scale(estimate.protein, factor),
                          carbs: scale(estimate.carbs, factor),
                          fat: scale(estimate.fat, factor),
                        })
                      }
                    />
                  </>
                );
              })()
            : null}
          {panel === 'editor' ? (
            <>
              <Field
                label="Nombre de la comida"
                value={name}
                onChangeText={setName}
                maxLength={120}
              />
              <Field
                label="Cuánto comiste"
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
              />
              {draft.source === 'manual' ? (
                <View style={styles.wrap}>
                  {(['porción', 'g', 'ml'] as const).map((u) => (
                    <Button
                      key={u}
                      label={u}
                      variant={unit === u ? 'primary' : 'outline'}
                      compact
                      onPress={() => setUnit(u)}
                    />
                  ))}
                </View>
              ) : (
                <Text style={styles.body}>Unidad: {draft.unit}</Text>
              )}
              <Text style={styles.body}>
                {draft.source === 'manual'
                  ? unit === 'porción'
                    ? 'Ingresá los valores por una porción.'
                    : `Ingresá valores por 100 ${unit}, como en la etiqueta.`
                  : `Valores de referencia por ${draft.amount} ${draft.unit}. ${draft.note ?? ''}`}
              </Text>
              {macroKeys.map((k) => (
                <Field
                  key={k}
                  label={macroNames[k]}
                  keyboardType="decimal-pad"
                  value={fields[k]}
                  onChangeText={(value) => setFields((prev) => ({...prev, [k]: value}))}
                />
              ))}
              <Button
                label={busy ? 'Guardando…' : 'Guardar comida'}
                disabled={busy}
                onPress={() => void save()}
              />
            </>
          ) : null}
          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}
        </Sheet>
      ) : null}
    </Page>
  );
}
