import { useSyncExternalStore } from 'react';
import { MARK } from './auth-config';

// Only decides what to show. The server checks who you are.
export const hasSession = () => document.cookie.split('; ').includes(`${MARK}=1`);
const never = () => () => {};
export const useSignedIn = () => useSyncExternalStore(never, hasSession, () => false);
