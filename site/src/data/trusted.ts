/**
 * The shops in the home page's "Trusted by", for pages: the facts scripts/fetch-trusted.mjs
 * wrote (trusted.json) joined to the vendored files (src/assets/trusted/). A file the data
 * names that is not there stops the build, saying how to fetch it again. Order: the data's.
 */
import type { ImageMetadata } from "astro";
import { opticalFit, type InkBox, type OpticalFit } from "@/lib/trusted";
import data from "./trusted.json";

const files = import.meta.glob<{ default: ImageMetadata }>("/src/assets/trusted/*.webp", { eager: true });
function image(file: string | undefined): ImageMetadata | null {
  if (!file) return null;
  const found = files[`/src/assets/trusted/${file}`]?.default;
  if (!found) throw new Error(`Trusted by: src/assets/trusted/${file} is missing. Fetch it again: npm run trusted`);
  return found;
}

export interface TrustedShop {
  slug: string;
  name: string;
  /** The shop's own public page. */
  href: string;
  /** Its logo on its own ground, as the shop shows it (null: it has no logo; its name is set in type). */
  tile: ImageMetadata | null;
  /** Its logo as uploaded, untouched, and the neutral plate it reads against. */
  logo: ImageMetadata | null;
  plate: "paper" | "ink";
  /** How the logo is set in the band so every shop looks one size (lib/trusted.ts, opticalFit). */
  fit: OpticalFit | null;
}

export const TRUSTED: TrustedShop[] = data.shops.map((s) => ({
  slug: s.slug,
  name: s.name,
  href: s.href,
  tile: image(s.tile?.file),
  logo: image(s.logo?.file),
  plate: s.plate === "ink" ? "ink" : "paper",
  fit: s.logo ? opticalFit(s.logo, (s.logo as { ink?: InkBox | null }).ink ?? null) : null,
}));
