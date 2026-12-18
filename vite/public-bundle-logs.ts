import type { BuildEnvironmentOptions } from "vite";

type OnLog = NonNullable<NonNullable<BuildEnvironmentOptions["rolldownOptions"]>["onLog"]>;

// The toast code and the API error mapper are loaded with `import()` in
// src/data/api/query.ts and src/components/ui/toast/index.tsx so the MAIN
// dashboard keeps them out of its entry chunk. The single-entry public bundles
// (order, reservations, loyalty, rewards) need both on first paint and import
// them statically too, so Rolldown reports the dynamic import as ineffective.
// That is expected there. Only that code, naming only these two modules, is
// dropped; every other log still prints.
const EXPECTED_STATIC_MODULES = ["src/components/ui/toast/index.tsx", "src/data/api/errors.ts"];

export const dropExpectedToastSplitLog: OnLog = (level, log, defaultHandler) => {
  if (
    log.code === "INEFFECTIVE_DYNAMIC_IMPORT" &&
    EXPECTED_STATIC_MODULES.some((mod) => log.message.includes(`${mod} is dynamically imported by`))
  ) {
    return;
  }
  defaultHandler(level, log);
};
