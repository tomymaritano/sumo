// Shapes of the Sumo Go API, shared by the mobile app and the web site.
export type Macro = 'calories' | 'protein' | 'carbs' | 'fat';
export type Macros = Record<Macro, number | null>;
export type Source = 'manual' | 'barcode' | 'label' | 'plate' | 'dish';
export type Unit = 'g' | 'ml' | 'porción';
export type Food = Macros & {
  name: string;
  amount: number;
  unit: Unit;
  source: Source;
  barcode?: string;
  note?: string;
  caloriesMin?: number;
  caloriesMax?: number;
  description?: string;
};
export type Meal = Omit<Food, 'note' | 'caloriesMin' | 'caloriesMax' | 'description'> & {
  id: string;
  date: string;
};
export type Series = {
  id: string;
  date: string;
  day: number;
  exercise: string;
  load: number;
  quantity: number;
  side?: string;
};
export type Exercise = {
  id: string;
  name: string;
  target: string;
  note: string;
  optional: boolean;
  unit: 'reps' | 'm' | 'min';
  alternative?: Exercise;
};
export type Day = {id: number; name: string; label: string; title: string; exercises: Exercise[]};
export type Knee = 'mejor' | 'igual' | 'peor';
export type Checkin = {
  id: string;
  week: number;
  date: string;
  weight: number | null;
  waist: number | null;
  knee?: Knee;
};
export type Goal = 'bajar-grasa' | 'ganar-musculo' | 'ganar-fuerza' | 'empezar';
export type TargetChange = {date: string; calories: number; reason: string};
export type Profile = {
  goal: Goal;
  sex: 'f' | 'm';
  birthYear: number;
  weightKg: number;
  heightCm: number;
  calories: number;
  protein: number;
  adjusted?: string;
  history?: TargetChange[];
};
export type Routine = {
  id: string;
  name: string;
  goal: Goal;
  source: 'template' | 'custom' | 'import' | 'builtin';
  template?: string;
  level?: string;
  minutes?: number;
  summary?: string;
  created?: string;
  days: Day[];
};
export type Routines = {templates: Routine[]; mine: Routine[]; active: string};
export type CatalogExercise = {id: string; name: string; unit: Exercise['unit']};
export type Dish = {
  id: string;
  name: string;
  aliases: string[];
  portion: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};
export type ImportedRoutine = {
  name: string;
  days: {
    label: string;
    exercises: {
      id?: string;
      name: string;
      target: string;
      unit: Exercise['unit'];
      matched: boolean;
      source: string;
    }[];
  }[];
};
export type State = {
  date: string;
  goal: number;
  calorieGoal: number | null;
  goalNote?: string;
  profile: Profile | null;
  routine: Routine | null;
  planDay: number;
  photoEnabled: boolean;
  aiEnabled: boolean;
  meals: Meal[];
  sets: Series[];
  planStart: string;
  week: number;
  planWeeks: number;
  checkins: Checkin[];
};
export type Answer = {mode: 'local' | 'ai' | 'local-fallback'; answer: string};
