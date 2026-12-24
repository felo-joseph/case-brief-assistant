import type { ToolId } from '@/lib/tools';
const PATHS: Record<ToolId | 'arrow' | 'menu' | 'close' | 'flipper', string> = {
  cases: 'M12 6.5C10 5 7 4.5 3.5 4.5v13c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-13C17 4.500 14 5 12 6.500Zm0 0v13',
  check: 'M12 3l7.500 2.800v5.700c0 4.500-3 7.800-7.500 9.500-4.500-1.700-7.500-5-7.500-9.500V5.800L12 3Zm-3.300 8.800 2.400 2.400 4.300-4.600',
  precedent: 'M4 20h9M6 16.500 14.500 8M11 4.500l7 7M9 6.500l7 7M13 10l7.500 7.500',
  ask: 'M4 5h16v11h-8.500L7 20v-4H4V5Zm5.800 3.800a2.300 2.300 0 1 1 3.200 2.100c-.7.300-1 .7-1 1.300M12 14.200v.1',
  guidance: 'M12 4v16M8 20h8M5 7h14M5 7l-2.500 6a2.500 2.500 0 0 0 5 0L5 7Zm14 0-2.500 6a2.500 2.500 0 0 0 5 0L19 7Z',
  flipper: 'M4 9.500h14l-4-4M20 14.500H6l4 4',
  practice: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M8.500 21h7',
  arrow: 'M5 12h14m-5.500-5.500L19 12l-5.500 5.500',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
};
export function Icon({ name, size = 24 }: { name: keyof typeof PATHS; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" className="flex-none"><path d={PATHS[name]} /></svg>;
}
/** A cursive F and J on a navy tile. app/icon.svg is the same mark, so the header and the browser tab match.
    The strokes are thick on purpose: thin script disappears at the size of a tab.
    The letters are drawn from Lobster by Impallari Type (SIL Open Font License). */
/** The mark lives in one file, public/logo.svg. The browser tab uses the same drawing in app/icon.svg. */
export function Logo({ size = 44 }: { size?: number }) {
  return <img src="/logo.svg" alt="" width={size} height={size} className="flex-none" />;
}
