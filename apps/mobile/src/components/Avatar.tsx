import {View} from 'react-native';
import type {Session} from '@supabase/supabase-js';
import {cx, T} from './ui';

/** Name to show: the one saved in the account, or the start of the email. */
export function displayName(session: Session | null | undefined) {
  const meta = session?.user.user_metadata as {full_name?: string; name?: string} | undefined;
  const name = meta?.full_name?.trim() || meta?.name?.trim();
  if (name) return name;
  const email = session?.user.email;
  return email ? email.split('@')[0] : '';
}

export function initials(name: string) {
  const parts = name
    .replace(/[._-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'S';
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
}

/** Round avatar with the person's initials on lime. */
export function Avatar({name, size = 44}: Readonly<{name: string; size?: number}>) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cx('items-center justify-center rounded-full bg-lime')}
      style={{width: size, height: size}}
    >
      <T
        className="font-display text-forestDeep"
        style={{fontSize: size * 0.4, lineHeight: size * 0.48}}
      >
        {initials(name)}
      </T>
    </View>
  );
}
