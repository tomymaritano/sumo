import {ReactNode, useState} from 'react';
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  api,
  CatalogExercise,
  Checkin,
  Day,
  Dish,
  Meal,
  message,
  Profile,
  Routine,
  Routines,
  Series,
  State,
} from './api';
import {haptic} from './haptics';
import {notify} from './components/feedback';

const stateKey = ['state'] as const;
const routineKey = ['routine'] as const;

/**
 * One query cache per signed-in user. The provider is keyed by user ID in
 * the root layout, so switching accounts starts from an empty cache.
 */
export function DiaryProvider({children}: Readonly<{children: ReactNode}>) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {retry: 2, staleTime: 30_000, refetchOnWindowFocus: true},
          mutations: {retry: 0},
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

/** Today's diary and the routine, with the loading and error state screens show. */
export function useDiary() {
  const state = useQuery({queryKey: stateKey, queryFn: () => api<State>('/state')});
  const routine = useQuery({
    queryKey: routineKey,
    queryFn: () => api<Day[]>('/routine'),
    staleTime: Infinity,
  });
  const error = state.error ?? routine.error;
  return {
    state: state.data,
    plan: routine.data ?? [],
    problem: error ? message(error) : '',
    busy: state.isFetching || routine.isFetching,
    refresh: async () => {
      await Promise.all([state.refetch(), routine.refetch()]);
    },
  };
}

type Optimistic = {previous?: State};

/**
 * A diary mutation that updates the cached state right away, rolls back on
 * error and refetches when it settles. `apply` must be a pure update.
 */
function useDiaryMutation<Input, Output>(
  run: (input: Input) => Promise<Output>,
  apply?: (state: State, input: Input) => State,
  done?: string,
) {
  const client = useQueryClient();
  return useMutation<Output, Error, Input, Optimistic>({
    mutationFn: run,
    onMutate: async (input) => {
      if (!apply) return {};
      await client.cancelQueries({queryKey: stateKey});
      const previous = client.getQueryData<State>(stateKey);
      if (previous) client.setQueryData<State>(stateKey, apply(previous, input));
      return {previous};
    },
    onError: (_err, _input, context) => {
      if (context?.previous) client.setQueryData(stateKey, context.previous);
      haptic.error();
    },
    onSuccess: () => {
      haptic.success();
      if (done) notify(done);
    },
    onSettled: () => client.invalidateQueries({queryKey: stateKey}),
  });
}

const tempId = () => `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export type NewMeal = Omit<Meal, 'id' | 'date'> & {date?: string};
export type NewSet = Omit<Series, 'id' | 'date'> & {date?: string};
export type NewCheckin = Pick<Checkin, 'weight' | 'waist'> & {knee?: Checkin['knee']};

export function useAddMeal() {
  return useDiaryMutation(
    (meal: NewMeal) => api<Meal>('/meals', 'POST', meal),
    (s, meal) => ({...s, meals: [...s.meals, {...meal, id: tempId(), date: meal.date ?? s.date}]}),
    'Comida guardada',
  );
}

export function useAddSet() {
  return useDiaryMutation(
    (set: NewSet) => api<Series>('/sets', 'POST', set),
    (s, set) => ({...s, sets: [...s.sets, {...set, id: tempId(), date: set.date ?? s.date}]}),
    'Serie anotada',
  );
}

export type RecordKind = 'meals' | 'sets' | 'checkins';

export function useRemove(kind: RecordKind) {
  return useDiaryMutation(
    (id: string) => api<void>(`/${kind}/${id}`, 'DELETE'),
    (s, id) => ({...s, [kind]: (s[kind] as {id: string}[]).filter((r) => r.id !== id)}),
    'Listo, lo borramos',
  );
}

export function useSaveCheckin() {
  return useDiaryMutation(
    (checkin: NewCheckin) => api<Checkin>('/checkins', 'POST', checkin),
    undefined,
    'Semana guardada',
  );
}

export function useRestartPlan() {
  return useDiaryMutation(
    () => api<unknown>('/plan', 'POST', {}),
    undefined,
    'El plan empieza hoy',
  );
}

// ---------------------------------------------------------------- Metas y rutinas

const routinesKey = ['routines'] as const;

/** After changing the active routine, the state and its days change too. */
function useInvalidateTraining() {
  const client = useQueryClient();
  return () =>
    Promise.all([
      client.invalidateQueries({queryKey: stateKey}),
      client.invalidateQueries({queryKey: routineKey}),
      client.invalidateQueries({queryKey: routinesKey}),
    ]);
}

export type NewProfile = Pick<Profile, 'goal' | 'sex' | 'birthYear' | 'weightKg' | 'heightCm'>;

export function useSaveProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (p: NewProfile) => api<Profile>('/profile', 'POST', p),
    onSuccess: () => {
      haptic.success();
      notify('Meta actualizada');
      return client.invalidateQueries({queryKey: stateKey});
    },
    onError: () => haptic.error(),
  });
}

export function useRoutines() {
  return useQuery({queryKey: routinesKey, queryFn: () => api<Routines>('/routines')});
}

export function useExercises() {
  return useQuery({
    queryKey: ['exercises'],
    queryFn: () => api<{catalog: CatalogExercise[]; custom: CatalogExercise[]}>('/exercises'),
  });
}

export function useFoods(q: string) {
  return useQuery({
    queryKey: ['foods', q],
    queryFn: () => api<{foods: Dish[]}>('/foods?q=' + encodeURIComponent(q)),
    staleTime: Infinity,
    placeholderData: (prev) => prev,
  });
}

export function useActivateRoutine() {
  const invalidate = useInvalidateTraining();
  return useMutation({
    mutationFn: (id: string) => api<Routine>(`/routines/${id}/activate`, 'POST'),
    onSuccess: () => {
      haptic.success();
      notify('Rutina activada');
      return invalidate();
    },
    onError: () => haptic.error(),
  });
}

export type RoutineInput = {
  name: string;
  goal: Routine['goal'];
  activate: boolean;
  source: 'custom' | 'import';
  days: {label: string; exercises: {id?: string; name: string; target: string; unit: string}[]}[];
};

export function useSaveRoutine() {
  const invalidate = useInvalidateTraining();
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({id, input}: {id?: string; input: RoutineInput}) =>
      id ? api<Routine>(`/routines/${id}`, 'PUT', input) : api<Routine>('/routines', 'POST', input),
    onSuccess: async () => {
      haptic.success();
      notify('Rutina guardada');
      await client.invalidateQueries({queryKey: ['exercises']});
      return invalidate();
    },
    onError: () => haptic.error(),
  });
}

export function useDeleteRoutine() {
  const invalidate = useInvalidateTraining();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/routines/${id}`, 'DELETE'),
    onSuccess: () => {
      notify('Rutina borrada');
      return invalidate();
    },
    onError: () => haptic.error(),
  });
}
