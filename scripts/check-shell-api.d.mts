/** Types for check-shell-api.mjs (the release's smoke check), for its test. */
export function bakedApiBases(js: string): string[];
export function checkShellDist(dist: string, origin: string | undefined): { ok: boolean; why: string };
