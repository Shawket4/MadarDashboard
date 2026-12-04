import type { ReactNode, Ref } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * An ordered list a person rearranges: by drag (pointer, or the handle with
 * the keyboard: Space to pick up, arrows to move, Space to drop) and by the
 * up/down buttons, the same two ways as the category order
 * (`CategoryReorderList`). It holds no order of its own: `onMove` hears where
 * a row should go.
 */
export function SortableList({
  ids,
  onMove,
  listRef,
  className,
  children,
  ...rest
}: {
  ids: string[];
  /** A drag put the row at `from` where the row at `to` stood. */
  onMove: (from: number, to: number) => void;
  listRef?: Ref<HTMLOListElement>;
  className?: string;
  children: ReactNode;
  "data-testid"?: string;
  "aria-busy"?: boolean;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from === -1 || to === -1) return;
    onMove(from, to);
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ol ref={listRef} className={cn("space-y-2", className)} {...rest}>
          {children}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

/** One row of a `SortableList`: the handle, the row's content, the up/down buttons, then `actions`. */
export function SortableRow({
  id,
  name,
  index,
  count,
  canMove,
  busy = false,
  onMoveUp,
  onMoveDown,
  actions,
  className,
  testId,
  moveTestId,
  children,
}: {
  id: string;
  /** What the handle's label names. */
  name: string;
  index: number;
  count: number;
  /** Without it the row has no handle and no arrows: it is read where it stands. */
  canMove: boolean;
  busy?: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  actions?: ReactNode;
  className?: string;
  testId?: string;
  /** The arrows' test ids are `${moveTestId}-up-${id}` and `-down-`. */
  moveTestId?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled: !canMove });
  return (
    <li
      ref={setNodeRef}
      data-testid={testId}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("flex items-center gap-3 rounded-lg border bg-card p-2.5", isDragging && "z-10 opacity-70 shadow-lg", className)}
    >
      {canMove ? (
        <button
          type="button"
          className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground/60 hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          aria-label={t("menu.combined.dragToReorder", { name, defaultValue: "Drag {{name}} to reorder" })}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
      ) : null}
      {children}
      <div className="flex shrink-0 items-center gap-0.5">
        {canMove ? (
          <>
            <Button
              type="button" variant="ghost" size="icon" className="size-8"
              data-testid={moveTestId ? `${moveTestId}-up-${id}` : undefined}
              disabled={busy || index === 0} onClick={onMoveUp}
              aria-label={t("menu.studio.steps.moveUp", "Move up")}
            >
              <ArrowUp className="size-4" />
            </Button>
            <Button
              type="button" variant="ghost" size="icon" className="size-8"
              data-testid={moveTestId ? `${moveTestId}-down-${id}` : undefined}
              disabled={busy || index === count - 1} onClick={onMoveDown}
              aria-label={t("menu.studio.steps.moveDown", "Move down")}
            >
              <ArrowDown className="size-4" />
            </Button>
          </>
        ) : null}
        {actions}
      </div>
    </li>
  );
}
