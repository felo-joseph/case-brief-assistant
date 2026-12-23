// Shared by the page and the server.
export const MIN_STORY = 40, MAX_STORY = 60_000, MAX_FILES = 3;
export const STATES = ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming'] as const;
/** For a federal matter, or when someone does not know. */
export const ANYWHERE = 'Federal or not sure';
export const isPlace = (v: unknown): v is string => typeof v === 'string' && (v === ANYWHERE || (STATES as readonly string[]).includes(v));

/** The year of an older yearly copy of a law, or null. Justia puts that year in the address, and leaves it out for the current copy. */
export const oldEdition = (url: string, now = new Date().getFullYear()): number | null => {
  const y = Number(/^https:\/\/law\.justia\.com\/codes\/[a-z-]+\/(\d{4})(?:\/|$)/.exec(url)?.[1]);
  return y && y < now ? y : null;
};
