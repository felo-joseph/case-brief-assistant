import type { ToolId } from '@/lib/tools';
const PATHS: Record<ToolId | 'arrow' | 'menu' | 'close' | 'flipper', string> = {
  cases: 'M12 6.5C10 5 7 4.5 3.5 4.5v13c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-13C17 4.500 14 5 12 6.500Zm0 0v13',
  check: 'M12 3l7.500 2.800v5.700c0 4.500-3 7.800-7.500 9.500-4.500-1.700-7.500-5-7.500-9.500V5.800L12 3Zm-3.300 8.800 2.400 2.400 4.300-4.600',
  read: 'M6 3h8l4.500 4.500V21H6V3Zm8 0v4.500h4.500M9 12h6.500M9 16h4.500',
  both: 'M12 4v16M8 20h8M5 7h14M5 7l-3 7c1.800 1.500 4.200 1.500 6 0L5 7Zm14 0-3 7c1.800 1.500 4.200 1.500 6 0l-3-7Z',
  flip: 'M4 9.500h14l-4-4M20 14.500H6l4 4',
  flipper: 'M4 9.500h14l-4-4M20 14.500H6l4 4',
  arrow: 'M5 12h14m-5.500-5.500L19 12l-5.500 5.500',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
};
export function Icon({ name, size = 24 }: { name: keyof typeof PATHS; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" className="flex-none"><path d={PATHS[name]} /></svg>;
}
/** A page turned over at the corner: the two sides of a case. */
export function Logo() {
  return <svg aria-hidden="true" width="34" height="34" viewBox="0 0 34 34" className="flex-none"><rect width="34" height="34" rx="9" fill="#00796b" /><path d="M34 9v16a9 9 0 0 1-9 9H9L34 9Z" fill="#ff6a50" /><path d="M11 25V9h12M11 16.500h8.500" fill="none" stroke="#fff" strokeWidth="3.600" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
