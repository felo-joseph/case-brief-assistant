import type { ToolId } from '@/lib/tools';
const PATHS: Record<ToolId | 'arrow' | 'menu' | 'close' | 'flipper' | 'gavel', string> = {
  cases: 'M12 6.5C10 5 7 4.5 3.5 4.5v13c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-13C17 4.500 14 5 12 6.500Zm0 0v13',
  check: 'M12 3l7.500 2.800v5.700c0 4.500-3 7.800-7.500 9.500-4.500-1.700-7.500-5-7.500-9.500V5.800L12 3Zm-3.300 8.800 2.400 2.400 4.300-4.600',
  precedent: 'M4 20h9M6 16.500 14.500 8M11 4.500l7 7M9 6.500l7 7M13 10l7.500 7.500',
  ask: 'M4 5h16v11h-8.500L7 20v-4H4V5Zm5.800 3.800a2.300 2.300 0 1 1 3.200 2.100c-.7.300-1 .7-1 1.300M12 14.200v.1',
  guidance: 'M12 4v16M8 20h8M5 7h14M5 7l-2.500 6a2.500 2.500 0 0 0 5 0L5 7Zm14 0-2.500 6a2.500 2.500 0 0 0 5 0L19 7Z',
  flipper: 'M4 9.500h14l-4-4M20 14.500H6l4 4',
  gavel: 'M14 4l6 6M9 9l6 6M12.500 5.500 7.500 10.500M18.500 11.500l-5 5M10.500 13.500 4 20M13 21h8',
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
export function Logo({ size = 44 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 64 64" className="flex-none"><rect width="64" height="64" rx="15" fill="#12264f" /><g transform="translate(9.30 44.77) scale(1.176)"><path d="M3.5 0L9.3-26.7Q6.8-26.6 5.4-24.8Q4.1-23 4.1-18.4Q4.1-17 4.4-16.4Q4.6-15.8 4.6-15.7Q2.5-15.7 1.4-16.6Q0.4-17.5 0.4-19.6Q0.4-22.4 1.8-24.8Q3.2-27.1 6.2-28.6Q9.3-30 14-30Q15-30 16.6-29.8Q19.4-29.5 20.6-29.5Q22.8-29.5 24.2-30Q24.1-29.6 23.8-28.4Q23.5-27.2 22.7-26.3Q21.8-25.5 20.4-25.2Q18.1-25.2 14.8-26L13.2-18L19-18L18.4-15L12.5-15L9.3 0" fill="#fff" /><path transform="translate(15.14)" d="M6.6 8.3Q3.8 8.3 2.2 6.7Q0.7 5.2 0.7 2.6Q0.7 0.5 2-1.1Q3.3-2.7 5.6-2.7Q7.3-2.7 8.4-2.2Q9.5-1.7 9.5 0Q9.5 0.7 9.2 1.6Q8.5 1 8 0.7Q7.5 0.5 6.8 0.5Q5.5 0.5 4.8 1.4Q4 2.3 4 3.5Q4 4.9 4.9 5.6Q5.7 6.3 6.8 6.3Q7.7 6.3 8.4 5.9Q9 5.5 9.6 4.5Q10.1 3.4 10.6 1.4L16.8-27.2Q14.2-26.1 12.7-23.9Q11.2-21.6 11.2-18.4Q11.2-17 11.5-16.4Q11.8-15.8 11.8-15.7Q9.6-15.7 8.5-16.6Q7.5-17.5 7.5-19.6Q7.5-22.2 9.6-24.6Q11.7-27 15-28.5Q18.2-30 21.5-30L23.1-30L17.1-1.6Q16.1 3.3 13.7 5.8Q11.3 8.3 6.6 8.3" fill="#e9b949" /></g></svg>;
}
