/** The page for one course. Used on the server and in the browser. */
export const courseHref = (c: string) => `/cases/courses?name=${encodeURIComponent(c)}`;
