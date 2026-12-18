"use client";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Put-in-order answer. Drag an item by its handle (mouse, touch, or keyboard: focus the handle, Space to
 * pick up, arrows to move, Space to drop), or use the up/down buttons.
 */
export function OrderingInput({
  order,
  text,
  onChange,
  locked,
  correctOrder,
}: {
  order: string[];
  text: Map<string, string>;
  onChange: (order: string[]) => void;
  locked: boolean;
  correctOrder: string[];
}) {
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const label = (id: string | number) => `"${text.get(String(id)) ?? ""}"`;
  const position = (id: string | number) => order.indexOf(String(id)) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${label(active.id)}, position ${position(active.id)} of ${order.length}.`,
    onDragOver: ({ active, over }) => (over ? `${label(active.id)} is over position ${position(over.id)} of ${order.length}.` : `${label(active.id)} is not over a position.`),
    onDragEnd: ({ active, over }) => (over ? `Dropped ${label(active.id)} at position ${position(over.id)} of ${order.length}.` : `Dropped ${label(active.id)}.`),
    onDragCancel: ({ active }) => `Cancelled. ${label(active.id)} stays at position ${position(active.id)}.`,
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    onChange(arrayMove(order, order.indexOf(String(active.id)), order.indexOf(String(over.id))));
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j >= 0 && j < order.length) onChange(arrayMove(order, i, j));
  };

  return (
    <fieldset disabled={locked}>
      <legend className="mb-2 text-sm text-text-2">Put these in the right order, first at the top. Drag an item by its handle, or use the arrows.</legend>
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
        accessibility={{
          announcements,
          screenReaderInstructions: { draggable: "To pick up an item, press Space or Enter. Use the up and down arrow keys to move it, then press Space or Enter to drop it, or Escape to cancel." },
        }}
      >
        <SortableContext items={order} strategy={verticalListSortingStrategy} disabled={locked}>
          <ol className="flex flex-col gap-2">
            {order.map((id, i) => (
              <SortableItem
                key={id}
                id={id}
                index={i}
                count={order.length}
                text={text.get(id) ?? ""}
                locked={locked}
                correctIndex={locked ? correctOrder.indexOf(id) : -1}
                onMove={(dir) => move(i, dir)}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </fieldset>
  );
}

function SortableItem({
  id,
  index,
  count,
  text,
  locked,
  correctIndex,
  onMove,
}: {
  id: string;
  index: number;
  count: number;
  text: string;
  locked: boolean;
  correctIndex: number;
  onMove: (dir: -1 | 1) => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled: locked });
  const ok = locked && correctIndex === index;
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center gap-2 rounded-lg border bg-surface px-2 py-2 text-sm",
        isDragging && "relative z-10 border-accent bg-highlight shadow-lg",
        locked && (ok ? "border-success bg-success/10" : "border-danger bg-danger/10"),
      )}
    >
      {!locked ? (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Drag "${text}"`}
          className="flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-text-3 hover:bg-surface-2 hover:text-text active:cursor-grabbing"
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
      ) : null}
      <span className="tabular w-5 shrink-0 text-text-3">{index + 1}.</span>
      <span className="flex-1">{text}</span>
      {locked && !ok ? <span className="shrink-0 text-xs text-text-2">Should be {correctIndex + 1}</span> : null}
      {!locked ? (
        <span className="flex shrink-0 gap-1">
          <Button size="icon" variant="ghost" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Move "${text}" up`}>
            <ArrowUp />
          </Button>
          <Button size="icon" variant="ghost" onClick={() => onMove(1)} disabled={index === count - 1} aria-label={`Move "${text}" down`}>
            <ArrowDown />
          </Button>
        </span>
      ) : null}
    </li>
  );
}
