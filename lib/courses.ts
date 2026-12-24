/** The page for one course. Used on the server and in the browser. */
export const courseHref = (c: string) => `/courses?name=${encodeURIComponent(c)}`;
