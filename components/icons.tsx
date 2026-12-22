import type { ToolId } from '@/lib/tools';
const PATHS: Record<ToolId | 'arrow' | 'menu' | 'close' | 'flipper', string> = {
  cases: 'M12 6.5C10 5 7 4.5 3.5 4.5v13c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-13C17 4.500 14 5 12 6.500Zm0 0v13',
  check: 'M12 3l7.500 2.800v5.700c0 4.500-3 7.800-7.500 9.500-4.500-1.700-7.500-5-7.500-9.500V5.800L12 3Zm-3.300 8.800 2.400 2.400 4.300-4.600',
  read: 'M6 3h8l4.500 4.500V21H6V3Zm8 0v4.500h4.500M9 12h6.500M9 16h4.500',
  both: 'M12 4v16M8 20h8M5 7h14M5 7l-3 7c1.800 1.500 4.200 1.500 6 0L5 7Zm14 0-3 7c1.800 1.500 4.200 1.500 6 0l-3-7Z',
  ask: 'M4 5h16v11h-8.500L7 20v-4H4V5Zm5.800 3.800a2.300 2.300 0 1 1 3.200 2.100c-.7.300-1 .7-1 1.300M12 14.200v.1',
  flip: 'M4 9.500h14l-4-4M20 14.500H6l4 4',
  flipper: 'M4 9.500h14l-4-4M20 14.500H6l4 4',
  arrow: 'M5 12h14m-5.500-5.500L19 12l-5.500 5.500',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
};
export function Icon({ name, size = 24 }: { name: keyof typeof PATHS; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" className="flex-none"><path d={PATHS[name]} /></svg>;
}
/** A white F with a brass J tucked into it, on navy. Keep app/icon.svg the same. */
export function Logo({ size = 44 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 64 64" className="flex-none"><rect width="64" height="64" rx="13" fill="#12264f" /><path d="M10 11h27v10h-2.300c-.6-3.600-2-4.800-5.200-4.800H23v12h4.200c2.300 0 3.100-.9 3.500-3.400H33v11.600h-2.300c-.4-2.500-1.200-3.400-3.500-3.400H23v8.800c0 2.200.8 2.800 3.800 3V47H10v-2.200c2.800-.2 3.500-.8 3.500-3V16.200c0-2.200-.7-2.800-3.500-3Z" fill="#fff" /><path d="M36.500 24H55v2.200c-2.800.2-3.500.8-3.500 3V43c0 7.500-4.800 11.500-12 11.500-6.500 0-10.500-2.600-10.500-6.500 0-2.600 1.700-4.300 4.200-4.300 2.300 0 4 1.500 4 3.700 0 1.500-.8 2.200-.8 3.100 0 .9.800 1.400 2 1.400 2.600 0 3.600-1.900 3.600-6.500V29.200c0-2.200-1.700-2.800-5.500-3Z" fill="#e9b949" stroke="#12264f" strokeWidth="2.600" paintOrder="stroke" /><rect x="1.200" y="1.200" width="61.600" height="61.600" rx="11.800" fill="none" stroke="#e9b949" strokeOpacity=".55" strokeWidth="1.200" /></svg>;
}
