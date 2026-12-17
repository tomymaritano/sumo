import {Platform} from 'react-native';
import {Directory, File, Paths} from 'expo-file-system';

/**
 * Fotos de progreso frente al espejo.
 * Se guardan solo en este dispositivo (carpeta de documentos de la app) y nunca se suben al servidor.
 * En la web quedan en memoria mientras la pestaña está abierta.
 */
export type Pose = 'frente' | 'perfil' | 'espalda';
export const poses: {id: Pose; label: string; hint: string}[] = [
  {id: 'frente', label: 'Frente', hint: 'Mirá al espejo, brazos relajados al costado.'},
  {id: 'perfil', label: 'Perfil', hint: 'Girá 90° a tu derecha. Misma postura que siempre.'},
  {id: 'espalda', label: 'Espalda', hint: 'De espaldas al espejo, mirando por encima del hombro.'},
];
export type Photo = {week: number; pose: Pose; uri: string; takenAt: number};

const pattern = /^sem(\d+)-(frente|perfil|espalda)-(\d+)\.jpg$/;
const memory = new Map<string, Photo>();
const web = Platform.OS === 'web';

function folder() {
  const dir = new Directory(Paths.document, 'progreso');
  if (!dir.exists) dir.create({intermediates: true, idempotent: true});
  return dir;
}

export function listPhotos(): Photo[] {
  if (web) return [...memory.values()];
  const out: Photo[] = [];
  for (const item of folder().list()) {
    if (!(item instanceof File)) continue;
    const m = pattern.exec(item.name);
    if (m) out.push({week: Number(m[1]), pose: m[2] as Pose, uri: item.uri, takenAt: Number(m[3])});
  }
  return out.sort((a, b) => a.week - b.week || a.takenAt - b.takenAt);
}

/** Guarda una foto por pose y semana; reemplaza la anterior de esa misma semana. */
export async function savePhoto(sourceUri: string, week: number, pose: Pose): Promise<Photo> {
  const takenAt = Date.now();
  if (web) {
    const photo = {week, pose, uri: sourceUri, takenAt};
    memory.set(`${week}-${pose}`, photo);
    return photo;
  }
  const dir = folder();
  for (const old of listPhotos())
    if (old.week === week && old.pose === pose) new File(old.uri).delete();
  const target = new File(dir, `sem${week}-${pose}-${takenAt}.jpg`);
  await new File(sourceUri).copy(target);
  return {week, pose, uri: target.uri, takenAt};
}

export function deletePhoto(photo: Photo) {
  if (web) {
    memory.delete(`${photo.week}-${photo.pose}`);
    return;
  }
  const file = new File(photo.uri);
  if (file.exists) file.delete();
}

export const storedOnDevice = !web;
