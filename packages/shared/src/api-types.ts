// Shapes of the Sumo Go API, shared by the mobile app and the web site.
export type Macro = 'calories' | 'protein' | 'carbs' | 'fat';
export type Macros = Record<Macro, number | null>;
export type Source = 'manual' | 'barcode' | 'label' | 'plate';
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
export type State = {
  date: string;
  goal: number;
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
