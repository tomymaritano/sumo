export type Macro = 'calories' | 'protein' | 'carbs' | 'fat';
export type Macros = Record<Macro, number | null>;
export type Source = 'manual' | 'barcode' | 'label' | 'plate';
export type Unit = 'g' | 'ml' | 'porción';
export type Food = Macros & { name: string; amount: number; unit: Unit; source: Source; barcode?: string; note?: string; caloriesMin?: number; caloriesMax?: number; description?: string };
export type Meal = Omit<Food, 'note' | 'caloriesMin' | 'caloriesMax' | 'description'> & { id: string; date: string };
export type Series = {id: string; date: string; day: number; exercise: string; load: number; quantity: number; side?: string};
export type Exercise = {id: string; name: string; target: string; note: string; optional: boolean; unit: 'reps' | 'm' | 'min'; alternative?: Exercise};
export type Day = {id: number; name: string; label: string; title: string; exercises: Exercise[]};
export type Knee = 'mejor' | 'igual' | 'peor';
export type Checkin = {id: string; week: number; date: string; weight: number | null; waist: number | null; knee?: Knee};
export type State = {date: string; goal: number; planDay: number; photoEnabled: boolean; aiEnabled: boolean; meals: Meal[]; sets: Series[]; planStart: string; week: number; planWeeks: number; checkins: Checkin[]};
export type Answer = {mode: 'local' | 'ai' | 'local-fallback'; answer: string};

const base = (process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8080').replace(/\/+$/, '');
const token = process.env.EXPO_PUBLIC_APP_TOKEN;
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 38000);
  try {
    const response = await fetch(base + '/api' + path, {
      method, signal: controller.signal,
      headers: {...(body !== undefined ? {'Content-Type':'application/json'} : {}), ...(token ? {Authorization: 'Bearer ' + token} : {})},
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 204) return undefined as T;
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'El servidor no pudo completar la operación.');
    return result as T;
  } finally { clearTimeout(timer); }
}
export function message(err: unknown) {
  if (err instanceof Error && (err.name === 'AbortError' || err instanceof TypeError)) return 'No se pudo conectar al servidor. Revisá que Go esté corriendo y la URL sea accesible desde este dispositivo.';
  return err instanceof Error ? err.message : 'Ocurrió un error.';
}
export function decimal(value: string) {
  const normalized = value.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : NaN;
}
export function format(value: number) { return new Intl.NumberFormat('es-AR',{maximumFractionDigits:1}).format(value); }
