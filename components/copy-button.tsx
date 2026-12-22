'use client';
import { useState } from 'react';
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, set] = useState('');
  return <button type="button" className="btn-quiet text-[15px]" onClick={async () => { try { await navigator.clipboard.writeText(text); set('Copied'); } catch { set('Could not copy'); } setTimeout(() => set(''), 1800); }}><span aria-live="polite">{state || label}</span></button>;
}
