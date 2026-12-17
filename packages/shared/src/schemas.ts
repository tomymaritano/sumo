// Form schemas mirroring the Go API's validation (server/main.go, plan.go).
// Keep the limits in sync: the server stays the source of truth.
import {z} from 'zod';

/** Reads "12,5" or "12.5" as a number; blank input becomes undefined. */
const toNumber = (v: unknown) => {
  if (typeof v !== 'string') return v;
  const t = v.trim().replace(',', '.');
  return t === '' ? undefined : Number(t);
};

const num = () => z.number({error: 'Ingresá un número.'});

/** A required decimal field, refined by `rules`. */
const decimal = (rules: (n: z.ZodNumber) => z.ZodNumber) => z.preprocess(toNumber, rules(num()));

/** An optional decimal field: blank is fine, anything else must be in range. */
const optionalRange = (min: number, max: number, msg: string) =>
  z.preprocess(toNumber, num().min(min, msg).max(max, msg).optional());

export const units = ['g', 'ml', 'porción'] as const;

export const mealSchema = z
  .object({
    name: z.string().trim().min(1, 'Escribí qué comiste.').max(240, 'Usá un nombre más corto.'),
    amount: decimal((n) =>
      n
        .gt(0, 'La cantidad tiene que ser mayor a 0.')
        .max(10000, 'La cantidad es demasiado grande.'),
    ),
    unit: z.enum(units),
    calories: optionalRange(0, 20000, 'Entre 0 y 20000 kcal.'),
    protein: optionalRange(0, 2000, 'Entre 0 y 2000 g.'),
    carbs: optionalRange(0, 2000, 'Entre 0 y 2000 g.'),
    fat: optionalRange(0, 2000, 'Entre 0 y 2000 g.'),
  })
  .refine((m) => [m.calories, m.protein, m.carbs, m.fat].some((v) => v !== undefined), {
    message: 'Completá al menos un valor nutricional.',
    path: ['protein'],
  });
export type MealForm = z.input<typeof mealSchema>;
export type MealValues = z.output<typeof mealSchema>;

export const sides = ['izquierda', 'derecha', 'ambos'] as const;

/** A set; `unit` comes from the exercise and decides the quantity rules. */
export const setSchema = (unit: 'reps' | 'm' | 'min') =>
  z.object({
    load: decimal((n) => n.min(0, 'La carga no puede ser negativa.').max(1500, 'Revisá la carga.')),
    quantity: decimal((n) =>
      unit === 'reps'
        ? n
            .int('Las repeticiones van sin decimales.')
            .gt(0, 'Anotá al menos 1.')
            .max(1000, 'Revisá las repeticiones.')
        : n.gt(0, 'Anotá un valor mayor a 0.').max(10000, 'Revisá el valor.'),
    ),
    side: z.enum(sides).optional(),
  });
export type SetForm = z.input<ReturnType<typeof setSchema>>;
export type SetValues = z.output<ReturnType<typeof setSchema>>;

export const knees = ['mejor', 'igual', 'peor'] as const;

export const checkinSchema = z
  .object({
    weight: optionalRange(30, 300, 'El peso va entre 30 y 300 kg.'),
    waist: optionalRange(40, 200, 'La cintura va entre 40 y 200 cm.'),
    knee: z.enum(knees).optional(),
  })
  .refine((c) => c.weight !== undefined || c.waist !== undefined || c.knee !== undefined, {
    message: 'Anotá peso, cintura o cómo sigue la rodilla.',
    path: ['weight'],
  });
export type CheckinForm = z.input<typeof checkinSchema>;
export type CheckinValues = z.output<typeof checkinSchema>;

export const goals = ['bajar-grasa', 'ganar-musculo', 'ganar-fuerza', 'empezar'] as const;
export const goalNames: Record<(typeof goals)[number], string> = {
  'bajar-grasa': 'Bajar grasa',
  'ganar-musculo': 'Ganar músculo',
  'ganar-fuerza': 'Ganar fuerza',
  empezar: 'Empezar de cero',
};

/** Objetivo y datos para calcular las metas (server/profile.go). */
export const profileSchema = (year = new Date().getFullYear()) =>
  z.object({
    goal: z.enum(goals),
    sex: z.enum(['f', 'm'], {error: 'Elegí una opción.'}),
    birthYear: z.preprocess(
      toNumber,
      num()
        .int('Escribí el año con 4 números.')
        .min(year - 100, 'Revisá el año.')
        .max(year - 14, 'Sumo es para mayores de 14 años.'),
    ),
    weightKg: decimal((n) => n.min(30, 'Entre 30 y 300 kg.').max(300, 'Entre 30 y 300 kg.')),
    heightCm: decimal((n) => n.min(120, 'Entre 120 y 230 cm.').max(230, 'Entre 120 y 230 cm.')),
  });
export type ProfileForm = z.input<ReturnType<typeof profileSchema>>;
export type ProfileValues = z.output<ReturnType<typeof profileSchema>>;
