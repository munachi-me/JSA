"use client";

import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type Tone = "info" | "warning" | "success" | "error";

interface DialogConfig {
  readonly kind: "alert" | "confirm" | "prompt";
  readonly title: string;
  readonly message: string;
  readonly tone: Tone;
  readonly confirmText?: string;
  readonly cancelText?: string;
  readonly value?: string;
  readonly placeholder?: string;
}

export interface DialogApi {
  alert(message: string, options?: { title?: string; tone?: Tone }): Promise<boolean | null>;
  confirm(message: string, options?: { title?: string; tone?: Tone; confirmText?: string; cancelText?: string }): Promise<boolean | null>;
  prompt(message: string, defaultValue?: string, options?: { title?: string; placeholder?: string; confirmText?: string; cancelText?: string }): Promise<string | null>;
}

const DialogContext = createContext<DialogApi | null>(null);

const toneIconElement = (tone: Tone): ReactNode => {
  if (tone === "warning") return <AlertTriangle size={20} aria-hidden />;
  if (tone === "success") return <CheckCircle2 size={20} aria-hidden />;
  if (tone === "error") return <AlertCircle size={20} aria-hidden />;
  return <Info size={20} aria-hidden />;
};

export function DialogProvider({ children }: { readonly children: ReactNode }) {
  const [dialog, setDialog] = useState<DialogConfig | null>(null);
  const resolver = useRef<((value: boolean | string | null) => void) | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  const close = useCallback((value: boolean | string | null) => {
    const resolve = resolver.current;
    resolver.current = null;
    setDialog(null);
    resolve?.(value);
  }, []);

  const open = useCallback((config: DialogConfig) => new Promise<boolean | string | null>((resolve) => {
    resolver.current?.(null);
    resolver.current = resolve;
    setDialog(config);
  }), []);

  const api: DialogApi = {
    alert: (message, options = {}) => open({
      kind: "alert",
      title: options.title ?? "Notice",
      message: String(message),
      tone: options.tone ?? "info",
    }) as Promise<boolean | null>,
    confirm: (message, options = {}) => open({
      kind: "confirm",
      title: options.title ?? "Please confirm",
      message: String(message),
      tone: options.tone ?? "warning",
      confirmText: options.confirmText ?? "Confirm",
      cancelText: options.cancelText ?? "Cancel",
    }) as Promise<boolean | null>,
    prompt: (message, defaultValue = "", options = {}) => open({
      kind: "prompt",
      title: options.title ?? "Enter a value",
      message: String(message),
      tone: "info",
      value: String(defaultValue ?? ""),
      placeholder: options.placeholder ?? "",
      confirmText: options.confirmText ?? "Save",
      cancelText: options.cancelText ?? "Cancel",
    }) as Promise<string | null>,
  };

  useEffect(() => {
    if (!dialog) return undefined;
    if (dialog.kind === "prompt") inputRef.current?.focus();
    else panelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        close(null);
      }
      if (event.key === "Tab" && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'button, input, textarea, select, a[href], [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialog, close]);

  return (
    <DialogContext.Provider value={api}>
      {children}
      {dialog ? (
        <div
          className="dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close(null);
          }}
        >
          <section
            ref={panelRef}
            className="dialog-panel"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="jsa-dialog-title"
            aria-describedby="jsa-dialog-message"
            tabIndex={-1}
          >
            <div className={`dialog-icon ${dialog.tone}`}>
              {toneIconElement(dialog.tone)}
            </div>
            <button type="button" className="dialog-close" aria-label="Close dialog" onClick={() => close(null)}>
              <X size={18} aria-hidden />
            </button>
            <h2 id="jsa-dialog-title">{dialog.title}</h2>
            <p id="jsa-dialog-message">{dialog.message}</p>
            {dialog.kind === "prompt" ? (
              <input
                ref={inputRef}
                className="dialog-input"
                aria-label="Value"
                value={dialog.value ?? ""}
                placeholder={dialog.placeholder}
                onChange={(event) => setDialog((current) => (current ? { ...current, value: event.target.value } : current))}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    close(dialog.value ?? "");
                  }
                }}
              />
            ) : null}
            <div className="dialog-actions">
              {dialog.kind !== "alert" ? (
                <button type="button" className="btn" onClick={() => close(null)}>
                  {dialog.cancelText ?? "Cancel"}
                </button>
              ) : null}
              <button
                type="button"
                className="btn primary"
                onClick={() => close(dialog.kind === "prompt" ? dialog.value ?? "" : true)}
              >
                {dialog.kind === "alert" ? "Got it" : dialog.confirmText ?? "Confirm"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </DialogContext.Provider>
  );
}

export function useDialogs(): DialogApi {
  const context = useContext(DialogContext);
  if (!context) throw new Error("useDialogs must be used inside DialogProvider.");
  return context;
}
