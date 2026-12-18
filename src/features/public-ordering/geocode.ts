/**
 * Address search for the delivery map, through the server (sweep WEB-F2).
 *
 * `GET /public/geocode?q=&lang=` answers `[{label, lat, lng}]` (up to six places in Egypt) or a 503
 * `GEOCODE_UNAVAILABLE`. The browser no longer asks nominatim.openstreetmap.org itself.
 *
 * The ONE place that names the generated client: orval derives `publicGeocode` from the Rust handler
 * `public_geocode` (no explicit operationId), with `(params: { q: string; lang?: string }, options?, signal?)`.
 * If a regeneration spells it otherwise, this file is the only fix.
 */
import { publicGeocode } from "@/data/api/generated/api";

export interface GeocodePlace {
  label: string;
  lat: number;
  lng: number;
}

/** Places matching `q` named in `lang` ("ar" or anything else = "en"). Throws when the server cannot answer. */
export async function searchPlaces(q: string, lang: string, signal?: AbortSignal): Promise<GeocodePlace[]> {
  const data: unknown = await publicGeocode({ q, lang: lang.startsWith("ar") ? "ar" : "en" }, undefined, signal);
  return (Array.isArray(data) ? data : [])
    .map((d: { label?: unknown; lat?: unknown; lng?: unknown }) => ({
      label: typeof d.label === "string" ? d.label : "",
      lat: Number(d.lat),
      lng: Number(d.lng),
    }))
    .filter((d) => d.label !== "" && Number.isFinite(d.lat) && Number.isFinite(d.lng));
}
