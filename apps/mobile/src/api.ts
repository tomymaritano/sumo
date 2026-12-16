import {trimTrailingSlashes} from '@sumo/shared';
import {accessToken, supabase} from './auth';
export type {
  Macro,
  Macros,
  Source,
  Unit,
  Food,
  Meal,
  Series,
  Exercise,
  Day,
  Knee,
  Checkin,
  State,
  Answer,
  Goal,
  Profile,
  TargetChange,
  Routine,
  Routines,
  CatalogExercise,
  Dish,
  ImportedRoutine,
} from '@sumo/shared';

const base = trimTrailingSlashes(process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8080');
const localToken = process.env.EXPO_PUBLIC_APP_TOKEN;
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 38000);
  try {
    const token = supabase ? await accessToken() : localToken;
    const response = await fetch(base + '/api' + path, {
      method,
      signal: controller.signal,
      headers: {
        ...(body !== undefined ? {'Content-Type': 'application/json'} : {}),
        ...(token ? {Authorization: 'Bearer ' + token} : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 204) return undefined as T;
    if (response.status === 401 && supabase) void supabase.auth.signOut();
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error || 'El servidor no pudo completar la operación.');
    return result as T;
  } finally {
    clearTimeout(timer);
  }
}
export function message(err: unknown) {
  if (err instanceof Error && (err.name === 'AbortError' || err instanceof TypeError))
    return supabase
      ? 'No se pudo conectar al servidor. Revisá tu conexión a internet y probá de nuevo.'
      : 'No se pudo conectar al servidor. Revisá que Go esté corriendo y la URL sea accesible desde este dispositivo.';
  return err instanceof Error ? err.message : 'Ocurrió un error.';
}
export function decimal(value: string) {
  const normalized = value.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : NaN;
}
export function format(value: number) {
  return new Intl.NumberFormat('es-AR', {maximumFractionDigits: 1}).format(value);
}
