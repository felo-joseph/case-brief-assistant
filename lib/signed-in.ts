import { useSyncExternalStore } from 'react';
import { isAuthCookie } from './auth-config';

// Only decides what to show. The server checks who you are.
export const hasSession = () => document.cookie.split('; ').some((c) => isAuthCookie(c.split('=')[0]));
const never = () => () => {};
export const useSignedIn = () => useSyncExternalStore(never, hasSession, () => false);
