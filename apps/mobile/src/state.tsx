import {createContext, ReactNode, useCallback, useContext, useEffect, useState} from 'react';
import {api, Day, message, State} from './api';

const Store = createContext<{
  state?: State;
  plan: Day[];
  problem: string;
  busy: boolean;
  refresh: () => Promise<void>;
}>({plan: [], problem: '', busy: true, refresh: async () => {}});
export function DiaryProvider({children}: {children: ReactNode}) {
  const [state, setState] = useState<State>();
  const [plan, setPlan] = useState<Day[]>([]);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(true);
  const refresh = useCallback(async (showLoading = true) => {
    if (showLoading) setBusy(true);
    try {
      const [next, routine] = await Promise.all([api<State>('/state'), api<Day[]>('/routine')]);
      setState(next);
      setPlan(routine);
      setProblem('');
    } catch (err) {
      setProblem(message(err));
    } finally {
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    const initialLoad = setTimeout(() => void refresh(false), 0);
    return () => clearTimeout(initialLoad);
  }, [refresh]);
  return <Store.Provider value={{state, plan, problem, busy, refresh}}>{children}</Store.Provider>;
}
export const useDiary = () => useContext(Store);
