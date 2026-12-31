"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

function useLock(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", k); };
  }, [open, onClose]);
}
function Portal({ children }: { children: React.ReactNode }) {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m ? createPortal(children, document.body) : null;
}

export function Modal({ open, onClose, title, description, children, footer, width = "max-w-lg" }: { open: boolean; onClose: () => void; title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode; width?: string }) {
  useLock(open, onClose);
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[80] grid place-items-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-gs-ink/40 backdrop-blur-[3px]" />
            <motion.div role="dialog" aria-modal="true" aria-label={title} initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }} transition={{ type: "spring", stiffness: 380, damping: 32 }}
              className={cn("relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-3xl bg-white shadow-pop", width)}>
              <div className="flex items-start justify-between gap-4 border-b border-gs-line px-6 py-4">
                <div><h2 className="text-[17px] font-semibold text-gs-ink">{title}</h2>{description && <p className="mt-0.5 text-[13px] text-gs-muted">{description}</p>}</div>
                <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl hover:bg-gs-ivory"><X className="h-5 w-5" /></button>
              </div>
              <div className="overflow-y-auto px-6 py-5">{children}</div>
              {footer && <div className="border-t border-gs-line bg-gs-ivory/60 px-6 py-3.5">{footer}</div>}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

export function Drawer({ open, onClose, title, subtitle, children, footer, width = "max-w-[520px]" }: { open: boolean; onClose: () => void; title: React.ReactNode; subtitle?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; width?: string }) {
  useLock(open, onClose);
  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[80]">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-gs-ink/35 backdrop-blur-[2px]" />
            <motion.aside role="dialog" aria-modal="true" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 340, damping: 38 }}
              className={cn("absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-pop sm:rounded-l-3xl", width)}>
              <div className="flex items-start justify-between gap-4 border-b border-gs-line px-6 py-4">
                <div className="min-w-0"><h2 className="truncate text-[17px] font-semibold text-gs-ink">{title}</h2>{subtitle && <div className="mt-0.5 text-[13px] text-gs-muted">{subtitle}</div>}</div>
                <button onClick={onClose} aria-label="Close panel" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl hover:bg-gs-ivory"><X className="h-5 w-5" /></button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
              {footer && <div className="border-t border-gs-line bg-gs-ivory/60 px-6 py-3.5">{footer}</div>}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, text, confirmLabel = "Confirm", danger }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; text: string; confirmLabel?: string; danger?: boolean }) {
  return (
    <Modal open={open} onClose={onClose} title={title} width="max-w-md"
      footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={danger ? "danger" : "primary"} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button></div>}>
      <p className="text-[14px] leading-relaxed text-gs-muted">{text}</p>
    </Modal>
  );
}

export type MenuItem = { label: string; icon?: React.ReactNode; onClick?: () => void; href?: string; danger?: boolean; divider?: boolean };
export function Menu({ trigger, items, align = "right", label = "Open menu" }: { trigger: React.ReactNode; items: MenuItem[]; align?: "left" | "right"; label?: string }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number }>({ top: 0 });
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => setMounted(true), []);

  // The list is drawn on top of the page (not inside the table), so a table's scroll area can never cut it off.
  // It opens downwards, or upwards when there is not enough room below.
  const place = () => {
    const b = btn.current?.getBoundingClientRect();
    if (!b) return;
    const h = items.length * 38 + items.filter((it) => it.divider).length * 9 + 16;
    const top = window.innerHeight - b.bottom < h + 16 && b.top > h + 16 ? b.top - h - 8 : b.bottom + 8;
    setPos(align === "right" ? { top, right: Math.max(8, window.innerWidth - b.right) } : { top, left: Math.max(8, b.left) });
  };
  useLayoutEffect(() => { if (open) place(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { const t = e.target as Node; if (!btn.current?.contains(t) && !panel.current?.contains(t)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const close = () => setOpen(false);
    document.addEventListener("mousedown", h);
    document.addEventListener("keydown", k);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => { document.removeEventListener("mousedown", h); document.removeEventListener("keydown", k); window.removeEventListener("resize", close); window.removeEventListener("scroll", close, true); };
  }, [open]);

  return (
    <div className="relative inline-block">
      <button ref={btn} type="button" aria-label={label} aria-expanded={open} aria-haspopup="menu" onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }} className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-gs-pink/40">{trigger}</button>
      {mounted && createPortal(
        <AnimatePresence>
          {open && (
            <motion.div ref={panel} role="menu" initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98 }} transition={{ duration: 0.14 }}
              style={{ position: "fixed", top: pos.top, left: pos.left, right: pos.right }}
              className="z-[70] min-w-[200px] origin-top overflow-hidden rounded-2xl border border-gs-line bg-white py-1.5 shadow-pop">
              {items.map((it, i) => {
                const cls = cn("flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-[13.5px] transition hover:bg-gs-blush/60", it.danger ? "text-gs-red" : "text-gs-ink");
                return (
                  <div key={i}>
                    {it.divider && <div className="my-1 h-px bg-gs-line" />}
                    {it.href ? <Link role="menuitem" href={it.href} className={cls} onClick={() => setOpen(false)}>{it.icon}{it.label}</Link>
                      : <button role="menuitem" type="button" className={cls} onClick={(e) => { e.stopPropagation(); setOpen(false); it.onClick?.(); }}>{it.icon}{it.label}</button>}
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>, document.body)}
    </div>
  );
}
