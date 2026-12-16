import {createContext, ReactNode, useContext, useEffect, useState} from 'react';
import {AppState, Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {createClient, Session} from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Supabase client, or null in local mode (no login, optional APP_TOKEN). */
export const supabase =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      })
    : null;

// Refresh tokens only while the app is in the foreground (Supabase guidance for RN).
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
}

export async function accessToken(): Promise<string | undefined> {
  if (!supabase) return undefined;
  const {data} = await supabase.auth.getSession();
  return data.session?.access_token;
}

type Auth = {enabled: boolean; ready: boolean; session: Session | null};
const AuthContext = createContext<Auth>({enabled: false, ready: true, session: null});

export function AuthProvider({children}: Readonly<{children: ReactNode}>) {
  const [auth, setAuth] = useState<Auth>({enabled: !!supabase, ready: !supabase, session: null});
  useEffect(() => {
    if (!supabase) return;
    void supabase.auth
      .getSession()
      .then(({data}) => setAuth({enabled: true, ready: true, session: data.session}));
    const {data} = supabase.auth.onAuthStateChange((_event, session) =>
      setAuth({enabled: true, ready: true, session}),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/** Spanish message for Supabase auth errors shown on the sign-in screen. */
export function authMessage(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err);
  if (/rate limit|security purposes/i.test(text))
    return 'Pediste muchos códigos seguidos. Esperá un minuto y probá de nuevo.';
  if (/expired|invalid/i.test(text)) return 'El código no es válido o venció. Pedí uno nuevo.';
  if (/network|fetch/i.test(text)) return 'No hay conexión. Revisá internet y probá de nuevo.';
  return 'No se pudo iniciar sesión. Probá de nuevo.';
}
