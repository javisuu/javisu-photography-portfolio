"use client";

// Spec 026, amendment 1 (structure B): the root layout doesn't know the
// language, so the server always sends <html lang="en">. The inline script
// (SCRIPT_LANG, in the layout's <head>) fixes it before first paint on a
// load; this keeps it right across client navigations.

import { useEffect } from "react";
import { useIdioma } from "@/i18n/hooks";

// No regex literal: its escaped slashes didn't survive into the inline
// script ("Invalid regular expression flags" on every route).
export const SCRIPT_LANG =
  'var p=location.pathname;if(p==="/es"||p.indexOf("/es/")===0)document.documentElement.lang="es"';

export default function LangHtml() {
  const idioma = useIdioma();
  useEffect(() => {
    document.documentElement.lang = idioma;
  }, [idioma]);
  return null;
}
