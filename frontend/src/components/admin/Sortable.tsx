"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useId, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type SortableListProps = {
  /** 줄을 구분하는 값. 화면에 보이는 순서대로 */
  ids: string[];
  /** grid 는 사진처럼 여러 줄로 놓인 것, list 는 세로 한 줄 */
  layout: "grid" | "list";
  onMove: (from: number, to: number) => void;
  children: ReactNode;
};

/** 끌어서 순서를 바꾸는 목록. 키보드로는 손잡이에서 스페이스 → 화살표 → 스페이스입니다. */
export function SortableList({ ids, layout, onMove, children }: SortableListProps) {
  // 서버에서 그린 것과 브라우저에서 그린 것의 안내 문구 ID가 어긋나지 않게 고정합니다.
  const contextId = useId();
  const sensors = useSensors(
    // 조금 움직인 뒤에야 끌기로 봐서, 그냥 누르는 것과 구분합니다.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from >= 0 && to >= 0) onMove(from, to);
  };

  return (
    <DndContext id={contextId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={ids} strategy={layout === "grid" ? rectSortingStrategy : verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  return arrayMove(items, from, to);
}

export type DragHandleProps = HTMLAttributes<HTMLElement> & { ref: (element: HTMLElement | null) => void };

type SortableItemProps = {
  id: string;
  disabled?: boolean;
  className?: string;
  /** handle 을 붙인 곳을 잡아야 끌립니다. */
  children: (handle: DragHandleProps, dragging: boolean) => ReactNode;
};

export function SortableItem({ id, disabled, className, children }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled,
  });
  const style: CSSProperties = { transform: CSS.Translate.toString(transform), transition };

  return (
    <li ref={setNodeRef} style={style} className={cn(className, isDragging && "relative z-10 opacity-80 shadow-lg")}>
      {children({ ...attributes, ...listeners, ref: setActivatorNodeRef } as DragHandleProps, isDragging)}
    </li>
  );
}

/** 줄 왼쪽의 끌기 손잡이 */
export function DragHandle({ handle, label, disabled }: { handle: DragHandleProps; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      {...handle}
      aria-label={label}
      disabled={disabled}
      className="flex h-11 w-6 shrink-0 cursor-grab touch-none items-center justify-center text-mute hover:text-ink active:cursor-grabbing disabled:cursor-not-allowed"
    >
      <svg aria-hidden viewBox="0 0 16 16" fill="currentColor" className="size-4">
        <circle cx="5.5" cy="3.5" r="1.1" />
        <circle cx="10.5" cy="3.5" r="1.1" />
        <circle cx="5.5" cy="8" r="1.1" />
        <circle cx="10.5" cy="8" r="1.1" />
        <circle cx="5.5" cy="12.5" r="1.1" />
        <circle cx="10.5" cy="12.5" r="1.1" />
      </svg>
    </button>
  );
}
