import type { Opinion } from './db';
export function readCase(book: string, html: string, first: number, last: number): { opinions: Opinion[]; problem?: undefined } | { problem: string; opinions?: undefined };
export function stem(w: string): string;
export function termsOf(text: string): string[];
