"use client";

import { useSyncExternalStore } from "react";

/**
 * Nome dell'attività scritto nella hero e ripreso nell'anteprima della scheda prodotto.
 * Resta nella scheda del browser: niente URL (finirebbe nelle statistiche) e niente server.
 */
const KEY = "nfc_preview_name";
const EVENT = "nfc-preview-name";
export const PREVIEW_NAME_MAX = 28;

let fallback = "";

function read(): string {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return fallback;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

export function setPreviewName(name: string) {
  const value = name.slice(0, PREVIEW_NAME_MAX);
  fallback = value;
  try {
    sessionStorage.setItem(KEY, value);
  } catch {
    // archiviazione bloccata: vale il valore in memoria
  }
  window.dispatchEvent(new Event(EVENT));
}

export function usePreviewName(): string {
  return useSyncExternalStore(subscribe, read, () => "");
}
