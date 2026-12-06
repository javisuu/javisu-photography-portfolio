"use client";

// Spec 026: an internal link that stays in the current language: `href` is
// written without prefix ("/albums") and gets `/es` under Spanish (CA7).
// A client component, so server pages can use it too and it follows a
// change of language without a navigation (T3).

import Link from "next/link";
import type { ComponentProps } from "react";
import { rutaLocal } from "@/i18n";
import { useIdioma } from "./hooks";

type Props = Omit<ComponentProps<typeof Link>, "href"> & { href: string };

export default function EnlaceLocal({ href, ...resto }: Props) {
  return <Link href={rutaLocal(useIdioma(), href)} {...resto} />;
}
