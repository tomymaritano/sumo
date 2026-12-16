import {ReactNode, useState} from 'react';
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {api, Checkin, Day, Meal, message, Series, State} from './api';
import {haptic} from './haptics';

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
    onSuccess: () => haptic.success(),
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
  );
}

export function useAddSet() {
  return useDiaryMutation(
    (set: NewSet) => api<Series>('/sets', 'POST', set),
    (s, set) => ({...s, sets: [...s.sets, {...set, id: tempId(), date: set.date ?? s.date}]}),
  );
}

export type RecordKind = 'meals' | 'sets' | 'checkins';

export function useRemove(kind: RecordKind) {
  return useDiaryMutation(
    (id: string) => api<void>(`/${kind}/${id}`, 'DELETE'),
    (s, id) => ({...s, [kind]: (s[kind] as {id: string}[]).filter((r) => r.id !== id)}),
  );
}

export function useSaveCheckin() {
  return useDiaryMutation((checkin: NewCheckin) => api<Checkin>('/checkins', 'POST', checkin));
}

export function useRestartPlan() {
  return useDiaryMutation(() => api<unknown>('/plan', 'POST', {}));
}
