"use client";
import { Label } from "./Locale";
import { useEffect, useId, useRef, type ReactNode } from "react";

interface Props {
  title: string;
  onClose: () => void;
  /** While this is on, Escape does nothing, so nobody loses a call by accident. Close still works. */
  careful?: boolean;
  children: ReactNode;
}

export function Dialog({ title, onClose, careful = false, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { dialog.current?.scrollTo(0, 0); }, [title]); // a new title means something new to read
  return (
    <dialog ref={dialog} onClose={onClose} onCancel={(e) => { if (careful) e.preventDefault(); }} aria-labelledby={id}
      className="m-auto w-[min(30rem,calc(100vw-1.5rem))] rounded-2xl bg-background p-5 text-foreground backdrop:bg-[rgb(8_18_24/0.6)]">
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 id={id} className="headline text-3xl leading-none">{title}</h2>
        <button type="button" className="cursor-pointer text-soft underline underline-offset-4" onClick={() => dialog.current?.close()}><Label name="close" /></button>
      </div>
      {children}
    </dialog>
  );
}
