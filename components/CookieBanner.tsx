"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useLocale } from "@/lib/locale-context";

export default function CookieBanner() {
  const { t } = useLocale();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!localStorage.getItem("cookie_consent")) {
        setVisible(true);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const accept = () => {
    localStorage.setItem("cookie_consent", "1");
    window.dispatchEvent(new Event("cookie-consent-accepted"));
    setVisible(false);
  };

  const reject = () => {
    localStorage.setItem("cookie_consent", "0");
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          role="region"
          aria-label="Cookie"
          className="fixed inset-x-3 bottom-3 z-50 rounded-2xl border border-border bg-surface p-4 shadow-xl sm:left-5 sm:right-auto sm:bottom-5 sm:max-w-sm"
        >
          <p className="text-sm leading-snug text-foreground">
            {t("cookie.message")}{" "}
            <Link href="/cookie-policy" className="whitespace-nowrap text-accent underline underline-offset-2">
              {t("cookie.more_info")}
            </Link>
          </p>
          {/* Accetta e rifiuta con lo stesso peso visivo */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[
              { label: t("cookie.reject"), onClick: reject },
              { label: t("cookie.accept"), onClick: accept },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={b.onClick}
                className="rounded-full border-2 border-foreground px-4 py-2 text-sm font-bold text-foreground transition-colors hover:bg-surface-hover"
              >
                {b.label}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
