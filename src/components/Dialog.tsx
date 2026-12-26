"use client";
import { useWords } from "./Locale";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon } from "./icons";

interface Props {
  title: string;
  onClose: () => void;
  /** While this is on, Escape does nothing, so nobody loses a call by accident. Close still works. */
  careful?: boolean;
  /** Room for two columns, such as a call or a history. */
  wide?: boolean;
  children: ReactNode;
}

export function Dialog({ title, onClose, careful = false, wide = false, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const { msg } = useWords();
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { dialog.current?.scrollTo(0, 0); }, [title]); // a new title means something new to read
  return (
    <dialog ref={dialog} onClose={onClose} onCancel={(e) => { if (careful) e.preventDefault(); }} aria-labelledby={id}
      onPointerDown={(e) => { if (!careful && e.target === e.currentTarget) dialog.current?.close(); }}
      className={`window rounded-sheet bg-background p-0 text-foreground shadow-held sm:m-auto ${wide ? "sm:w-[min(56rem,calc(100vw-3rem))]" : "sm:w-[min(33rem,calc(100vw-3rem))]"}`}>
      <div className="px-5 pt-5 pb-6 sm:px-7 sm:pb-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id={id} dir="auto" className="headline pt-2 text-3xl leading-none">{title}</h2>
          <button type="button" aria-label={msg.close} title={msg.close} className="-me-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-control hover:bg-foreground/8"
            onClick={() => dialog.current?.close()}><Icon name="close" size={24} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
