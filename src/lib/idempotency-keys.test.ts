// @vitest-environment node
/**
 * Every request that moves money and carries an idempotency key keeps ONE key
 * per act across its retries (`@/lib/attempt-key`).
 *
 * The storefront once minted a new Idempotency-Key on every "Place order" tap
 * and after every failure, so a retry after a lost response (the order went
 * through, the phone never heard) booked a second order: the server could never
 * recognise it (sweep WEB-1 / CUST-D3). The table page had the opposite slip:
 * one key per page, so a basket changed after a failed send was answered with
 * the old round and the new items never reached the kitchen (WEB-8).
 *
 * This walks the code (src/; not generated code, mocks or tests) by syntax:
 * - every `idempotency_key: …`, `client_ref: …` and `"Idempotency-Key": …` takes
 *   its value from `….keyFor(act)`, never from a uuid minted in place or kept by
 *   hand;
 * - every file that imports an endpoint whose request carries a key (read from
 *   the generated models: a `client_ref` / `idempotency_key`, or a field the spec
 *   calls the idempotency key such as a new customer's `id`; plus the delivery
 *   order's header) sends one, so a new page that calls such an endpoint without
 *   a key fails here. Server keys on every create and money move: sweep T4.
 * Each page has its own behavioural test of a retry (checkout-retry.test.tsx,
 * table-ordering-page.test.tsx, counter-screen.test.tsx, reserve-page.test.tsx,
 * notifications-page.test.tsx).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import ts from "typescript";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../..");
const SRC = join(ROOT, "src");
const GENERATED = join(SRC, "data/api/generated");
const SKIP = /(^|\/)(node_modules|generated|wasm|mock)(\/|$)|\.test\.tsx?$|^src\/test\//;
const KEY_PROPS = new Set(["idempotency_key", "Idempotency-Key", "client_ref"]);

/**
 * Files that import a keyed endpoint only to wrap it (cache invalidation), and
 * the file that sends its key: the till's cash movement (`client_ref`, sweep
 * FDASH-W2-11) goes through `tills/api.ts`.
 */
const WRAPS: Record<string, string> = {
  "src/features/tills/api.ts": "src/features/tills/cash-movement-dialog.tsx",
  "src/features/combos/api.ts": "src/features/deals/deal-dialog.tsx",
};

/**
 * Keyed by a header the spec does not describe, so the models cannot say so:
 * `POST /public/delivery-orders` (MadarRust src/delivery/public.rs replays by
 * the `Idempotency-Key` header) and `POST /public/bookings` (src/bookings/public.rs,
 * sweep WEB-U1).
 */
const HEADER_KEYED = ["createDeliveryOrder", "createPublicBooking"];

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const rel = relative(ROOT, p);
    if (SKIP.test(rel)) continue;
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}

/** The generated endpoints whose request body carries a client key, and their hooks. */
function keyedEndpoints(): Set<string> {
  const models = readdirSync(join(GENERATED, "models"))
    .filter((f) => {
      const src = readFileSync(join(GENERATED, "models", f), "utf8");
      return /^\s*(idempotency_key|client_ref)\??:/m.test(src) || /idempotency key/i.test(src);
    })
    .map((f) => f.replace(/\.ts$/, ""))
    .map((m) => m[0].toUpperCase() + m.slice(1));
  const api = readFileSync(join(GENERATED, "api.ts"), "utf8");
  const names = new Set<string>();
  for (const [, fn, params] of api.matchAll(/export const (\w+) = \(([^)]*)\)\s*=>/g)) {
    if (models.some((m) => new RegExp(`:\\s*${m}\\s*,`).test(params))) names.add(fn);
  }
  for (const fn of HEADER_KEYED) names.add(fn);
  for (const fn of [...names]) names.add(`use${fn[0].toUpperCase()}${fn.slice(1)}`);
  return names;
}

interface KeyUse {
  line: number;
  ok: boolean;
  text: string;
}

const propName = (n: ts.PropertyName): string | undefined =>
  ts.isIdentifier(n) || ts.isStringLiteral(n) ? n.text : undefined;

const isKeyForCall = (e: ts.Expression): boolean =>
  ts.isCallExpression(e) && ts.isPropertyAccessExpression(e.expression) && e.expression.name.text === "keyFor";

function scan(file: string, src: string): { keys: KeyUse[]; imports: string[] } {
  const kind = file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, kind);
  const keys: KeyUse[] = [];
  const imports: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      if (node.moduleSpecifier.text === "@/data/api/generated/api") {
        const b = node.importClause?.namedBindings;
        if (b && ts.isNamedImports(b)) for (const el of b.elements) imports.push((el.propertyName ?? el.name).text);
      }
    }
    if (ts.isPropertyAssignment(node) && (KEY_PROPS.has(propName(node.name) ?? "") || isKeyForCall(node.initializer))) {
      keys.push({
        line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1,
        ok: isKeyForCall(node.initializer),
        text: node.getText(sf),
      });
    }
    if (ts.isShorthandPropertyAssignment(node) && KEY_PROPS.has(node.name.text)) {
      keys.push({ line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1, ok: false, text: node.getText(sf) });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return { keys, imports };
}

describe("idempotency keys: one per act, kept across retries", () => {
  const keyed = keyedEndpoints();
  const files = walk(SRC).map((f) => ({ file: relative(ROOT, f), ...scan(f, readFileSync(f, "utf8")) }));

  it("knows the keyed endpoints (the models still carry the field)", () => {
    for (const fn of [
      "usePublicTableOrder", "useLoyaltyCounterStamp", "useLoyaltyCounterRedeem", "useLoyaltyCounterBirthdayGift", "useCreateDeliveryOrder", "useAddCashMovement",
      // Sweep T4: every create and money move takes a client_ref (a customer, its id).
      "recordAdvance", "createAdjustment", "logExpenseAdvance", "useLoyaltyAdjust", "createPurchaseOrder", "receivePurchaseOrder",
      "createWaste", "createTransfer", "createMenuItem", "createGroup", "createOption", "createCatalogItem", "createSupplier",
      "createDeal", "createDiscount", "useCreateCustomer", "createEmployee", "createUser", "createBooking", "createManualRecord",
      "useCreatePublicBooking", "useCreateLoyaltyBroadcast",
    ]) {
      expect(keyed).toContain(fn);
    }
  });

  it("every key sent is `keyFor(act)`: never minted per tap or per failure", () => {
    const bad = files.flatMap((f) => f.keys.filter((k) => !k.ok).map((k) => `${f.file}:${k.line}  ${k.text}`));
    expect(bad).toEqual([]);
  });

  it("every file that calls a keyed endpoint sends a key", () => {
    const sends = new Set(files.filter((f) => f.keys.length > 0).map((f) => f.file));
    const missing = files
      .filter((f) => f.imports.some((name) => keyed.has(name)) && f.keys.length === 0)
      .filter((f) => !(WRAPS[f.file] && sends.has(WRAPS[f.file])))
      .map((f) => `${f.file}  imports ${f.imports.filter((n) => keyed.has(n)).join(", ")}`);
    expect(missing).toEqual([]);
  });

  it("the walk finds the pages it guards (so a moved page cannot slip out of it)", () => {
    const sending = files.filter((f) => f.keys.length > 0).map((f) => f.file);
    expect(sending).toEqual(
      expect.arrayContaining([
        "src/features/public-ordering/public-ordering-page.tsx",
        "src/features/public-ordering/table-ordering-page.tsx",
        "src/features/reservations/reserve-page.tsx",
        "src/features/rewards-teller/counter-screen.tsx",
        "src/features/rewards/notifications/composer.tsx",
        "src/features/tills/cash-movement-dialog.tsx",
        // Sweep T4.
        "src/features/dawam/money-dialogs.tsx",
        "src/features/inventory/receive-dialog.tsx",
        "src/features/inventory/waste-dialog.tsx",
        "src/features/reservations/reserve-page.tsx",
        "src/features/rewards/notifications/composer.tsx",
        "src/features/customers/customer-dialog.tsx",
      ]),
    );
  });
});
