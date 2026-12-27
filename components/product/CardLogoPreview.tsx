"use client";

import { useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { useLocale } from "@/lib/locale-context";
import type { Locale } from "@/lib/i18n";
import type { PrintOption } from "@/lib/print-options";
import { PREVIEW_NAME_MAX, setPreviewName, usePreviewName } from "@/lib/preview-name";
import PrintedCard, { cardSurface } from "@/components/product/PrintedCard";

const ACCEPT = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
const MAX_BYTES = 10 * 1024 * 1024;

const TEXT: Record<Locale, Record<"title" | "intro" | "upload" | "replace" | "remove" | "size" | "drag" | "privacy" | "choose" | "badFile" | "logo" | "name" | "sample", string>> = {
  it: {
    title: "Prova il tuo logo sulla tessera",
    intro: "Scrivi il nome o carica il logo e guarda subito l'effetto.",
    upload: "Carica il logo",
    replace: "Cambia",
    remove: "Togli",
    size: "Dimensione",
    drag: "Trascina il logo per spostarlo, o usa le frecce.",
    privacy: "Anteprima indicativa: l'immagine resta sul tuo dispositivo. Il file per la stampa lo carichi al checkout.",
    choose: "Ti piace? Scegli qui sotto come stamparlo.",
    badFile: "Usa un'immagine PNG, JPG, WebP o SVG fino a 10 MB.",
    logo: "Il tuo logo",
    name: "Nome dell'attività",
    sample: "Il tuo nome",
  },
  en: {
    title: "Try your logo on the card",
    intro: "Type your name or upload your logo and see how it looks.",
    upload: "Upload logo",
    replace: "Change",
    remove: "Remove",
    size: "Size",
    drag: "Drag the logo to move it, or use the arrow keys.",
    privacy: "Indicative preview: the image stays on your device. You upload the print file at checkout.",
    choose: "Like it? Choose how to print it below.",
    badFile: "Use a PNG, JPG, WebP or SVG image up to 10 MB.",
    logo: "Your logo",
    name: "Business name",
    sample: "Your name",
  },
  fr: {
    title: "Essayez votre logo sur la carte",
    intro: "Écrivez le nom ou importez le logo et voyez le résultat.",
    upload: "Importer le logo",
    replace: "Changer",
    remove: "Retirer",
    size: "Taille",
    drag: "Faites glisser le logo pour le déplacer, ou utilisez les flèches.",
    privacy: "Aperçu indicatif : l'image reste sur votre appareil. Le fichier d'impression s'envoie au paiement.",
    choose: "Ça vous plaît ? Choisissez l'impression ci-dessous.",
    badFile: "Utilisez une image PNG, JPG, WebP ou SVG de 10 Mo maximum.",
    logo: "Votre logo",
    name: "Nom de l'activité",
    sample: "Votre nom",
  },
  es: {
    title: "Prueba tu logo en la tarjeta",
    intro: "Escribe el nombre o sube el logo y mira cómo queda.",
    upload: "Subir logo",
    replace: "Cambiar",
    remove: "Quitar",
    size: "Tamaño",
    drag: "Arrastra el logo para moverlo o usa las flechas.",
    privacy: "Vista orientativa: la imagen se queda en tu dispositivo. El archivo de impresión se sube al pagar.",
    choose: "¿Te gusta? Elige abajo cómo imprimirlo.",
    badFile: "Usa una imagen PNG, JPG, WebP o SVG de hasta 10 MB.",
    logo: "Tu logo",
    name: "Nombre del negocio",
    sample: "Tu nombre",
  },
};

const clamp = (n: number) => Math.min(92, Math.max(8, n));

/** Anteprima solo locale: l'immagine non viene inviata al server. */
export default function CardLogoPreview({ slug, printOption }: { slug: string; printOption: PrintOption }) {
  const { locale } = useLocale();
  const text = TEXT[locale];
  const inputRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [size, setSize] = useState(45);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [error, setError] = useState(false);
  const typedName = usePreviewName();
  const name = typedName.trim();

  useEffect(() => {
    if (!src) return;
    return () => URL.revokeObjectURL(src);
  }, [src]);

  function pick(file: File | undefined) {
    if (!file) return;
    if (!ACCEPT.includes(file.type) || file.size > MAX_BYTES) {
      setError(true);
      return;
    }
    setError(false);
    setPos({ x: 50, y: 50 });
    setSrc(URL.createObjectURL(file));
  }

  function moveTo(e: React.PointerEvent) {
    const box = cardRef.current?.getBoundingClientRect();
    if (!box || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    setPos({ x: clamp(((e.clientX - box.left) / box.width) * 100), y: clamp(((e.clientY - box.top) / box.height) * 100) });
  }

  function nudge(e: React.KeyboardEvent) {
    const step = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    if (!step) return;
    e.preventDefault();
    setPos((p) => ({ x: clamp(p.x + step[0]), y: clamp(p.y + step[1]) }));
  }

  const uploadButton = (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      data-umami-event="logo_preview_upload"
      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-slate-800"
    >
      <Upload className="h-4 w-4" />
      {text.upload}
    </button>
  );

  return (
    <div
      className="rounded-xl bg-signal p-4 text-ink"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        pick(e.dataTransfer.files?.[0]);
      }}
    >
      <p className="font-display text-lg font-bold leading-tight">{text.title}</p>
      {!src && !name && <p className="mt-0.5 text-sm">{text.intro}</p>}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT.join(",")}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {src ? (
        <div
          ref={cardRef}
          className="relative mt-3 aspect-[85.6/54] w-full overflow-hidden rounded-[4%/6.3%] shadow-[0_6px_16px_rgba(22,32,58,0.25)]"
          style={cardSurface(slug)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={text.logo}
            tabIndex={0}
            draggable={false}
            onError={() => {
              setError(true);
              setSrc(null);
            }}
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={moveTo}
            onKeyDown={nudge}
            className="absolute max-h-[96%] -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none select-none object-contain mix-blend-multiply active:cursor-grabbing"
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              width: `${size}%`,
              filter: printOption === "black" ? "grayscale(1) contrast(1.6)" : undefined,
            }}
          />
        </div>
      ) : (
        <>
          {name && (
            <div aria-hidden className={`mt-3 ${printOption === "black" ? "contrast-[1.6] grayscale" : ""}`}>
              <PrintedCard name={name} slug={slug} />
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-end gap-2.5">
            <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">
              {text.name}
              <input
                type="text"
                value={typedName}
                maxLength={PREVIEW_NAME_MAX}
                placeholder={text.sample}
                autoComplete="organization"
                onChange={(e) => setPreviewName(e.target.value)}
                className="mt-1 w-full rounded-xl border-2 border-ink bg-white px-3 py-2 text-base font-semibold placeholder:font-normal placeholder:text-slate-500"
              />
            </label>
            {uploadButton}
          </div>
          {name && printOption === "none" && <p className="mt-3 text-sm font-bold">{text.choose}</p>}
        </>
      )}

      {src && (
        <>
          <div className="mt-3 flex items-center gap-3 text-sm">
            <label className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0 font-semibold">{text.size}</span>
              <input type="range" min={15} max={95} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full accent-ink" />
            </label>
            <button type="button" onClick={() => inputRef.current?.click()} className="font-semibold underline underline-offset-2">
              {text.replace}
            </button>
            <button type="button" onClick={() => setSrc(null)} className="font-semibold underline underline-offset-2">
              {text.remove}
            </button>
          </div>
          <p className="mt-2 text-xs">{text.drag}</p>
          {printOption === "none" && <p className="mt-2 text-sm font-bold">{text.choose}</p>}
        </>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-red-800">
          {text.badFile}
        </p>
      )}
      <p className="mt-2 text-xs">{text.privacy}</p>
    </div>
  );
}
