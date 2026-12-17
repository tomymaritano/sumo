import {useRef, useState} from 'react';
import {Food, message} from '../api';

export const blankFood: Food = {
  name: '',
  amount: 1,
  unit: 'porción',
  source: 'manual',
  calories: null,
  protein: null,
  carbs: null,
  fat: null,
};

export type Task = {
  /** True while a task runs; drives spinners and disabled buttons. */
  busy: boolean;
  /** Synchronous check, safe to call from rapid-fire callbacks like the barcode scanner. */
  locked: () => boolean;
  /** Runs one task at a time; its error becomes `error`. */
  run: (fn: () => Promise<void>) => Promise<void>;
  error: string;
  fail: (message: string) => void;
};

/** Serialises the Hoy sheet's lookups and scans and keeps their last error. */
export function useTask(): Task {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return {
    busy,
    error,
    fail: setError,
    locked: () => lock.current,
    run: async (fn) => {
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
    },
  };
}
