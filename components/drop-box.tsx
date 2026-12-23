'use client';
import { useEffect, useRef, useState } from 'react';

/** A place to drop PDFs. While it is on the page, a file that misses the box does not make the browser leave the page. */
export function DropBox({ onFiles, className = '', children }: { onFiles: (f: File[]) => void; className?: string; children: React.ReactNode }) {
  const [over, setOver] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const files = (e: DragEvent) => e.dataTransfer?.types.includes('Files');
    const hold = (e: DragEvent) => { if (!files(e)) return; e.preventDefault(); if (e.type === 'drop') setOver(false); };
    addEventListener('dragover', hold); addEventListener('drop', hold);
    return () => { removeEventListener('dragover', hold); removeEventListener('drop', hold); };
  }, []);
  return <div ref={box} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!box.current?.contains(e.relatedTarget as Node | null)) setOver(false); }} onDrop={(e) => { e.preventDefault(); setOver(false); onFiles([...e.dataTransfer.files]); }} className={`border-3 border-dashed border-(--c) ${over ? 'bg-sun' : 'bg-(--t)'} ${className}`}>{children}</div>;
}
export function PickPdf({ id, onFiles, multiple = false, disabled = false, children }: { id: string; onFiles: (f: File[]) => void; multiple?: boolean; disabled?: boolean; children: React.ReactNode }) {
  return <><input id={id} type="file" multiple={multiple} disabled={disabled} accept="application/pdf,.pdf" className="peer sr-only" onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; onFiles(f); }} /><label htmlFor={id} className="btn cursor-pointer peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#d99a1c] peer-disabled:opacity-50">{children}</label></>;
}
