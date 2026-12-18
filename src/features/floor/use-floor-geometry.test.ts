/**
 * WEB-U16: a drag waits 600 ms for its autosave. Switching branch (or leaving the floor page inside the app,
 * which fires no pagehide) cleared that timer and the next branch's save dropped the drag, since its payload
 * keeps only the new branch's tables: the move was lost with no word.
 */
import { renderHook, act, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const saveLayout = vi.fn(async (_b: { branch_id: string; tables: { id: string }[] }) => [] as { id: string; updated_at: string }[]);
vi.mock("@/data/api/generated/api", () => ({ saveLayout: (b: never) => saveLayout(b) }));
vi.mock("./util", async () => ({ ...(await vi.importActual<typeof import("./util")>("./util")), invalidateFloor: vi.fn() }));

const { useFloorGeometry } = await import("./use-floor-geometry");

const table = (id: string, branch: string) =>
  ({ id, branch_id: branch, section_id: null, pos_x: 0, pos_y: 0, width: 80, height: 80, rotation: 0, updated_at: "2026-12-01T10:00:00Z" }) as never;
const A = [table("t-a1", "A")];
const B = [table("t-b1", "B")];

beforeEach(() => saveLayout.mockClear());

describe("useFloorGeometry: a drag right before switching branch (WEB-U16)", () => {
  it("is saved to its own branch, not dropped", async () => {
    const { result, rerender } = renderHook(({ branch, tables }) => useFloorGeometry(branch, tables), {
      initialProps: { branch: "A", tables: A },
    });
    act(() => {
      result.current.beginGesture();
      result.current.setGeo([{ id: "t-a1", x: 120, y: 40, w: 80, h: 80, rot: 0 }]);
    });
    expect(saveLayout).not.toHaveBeenCalled();
    rerender({ branch: "B", tables: B });
    await waitFor(() => expect(saveLayout).toHaveBeenCalledTimes(1));
    expect(saveLayout.mock.calls[0][0]).toMatchObject({ branch_id: "A", tables: [{ id: "t-a1", pos_x: 120, pos_y: 40 }] });
  });

  it("is saved when the floor page closes inside the app", async () => {
    const { result, unmount } = renderHook(() => useFloorGeometry("A", A));
    act(() => {
      result.current.beginGesture();
      result.current.setGeo([{ id: "t-a1", x: 60, y: 60, w: 80, h: 80, rot: 0 }]);
    });
    unmount();
    await waitFor(() => expect(saveLayout).toHaveBeenCalledTimes(1));
    expect(saveLayout.mock.calls[0][0]).toMatchObject({ branch_id: "A", tables: [{ id: "t-a1", pos_x: 60 }] });
  });
});
