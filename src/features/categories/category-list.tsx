import { Ellipsis, EyeOff, GripVertical, Pencil, Trash2 } from "lucide-react";
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { CategoryBadge } from "@/components/category-icon";
import { Menu } from "@/components/ui/menu";
import { cn } from "@/lib/cn";
import { fixedCategoryIds, type Category } from "@/lib/categories";

type Drag = {
  from: number;
  startY: number;
  rowHeight: number;
  distance: number;
};

type CategoryListProps = {
  categories: Category[];
  onMove: (from: number, to: number) => void;
  onEdit: (category: Category) => void;
  onArchive: (category: Category) => void;
  onDelete: (category: Category) => void;
};

export function CategoryList({
  categories,
  onMove,
  onEdit,
  onArchive,
  onDelete,
}: CategoryListProps) {
  const [drag, setDrag] = useState<Drag>();

  function getDropIndex({ from, distance, rowHeight }: Drag) {
    const index = from + Math.round(distance / rowHeight);
    return Math.min(Math.max(index, 0), categories.length - 1);
  }

  // The other rows make room for the one being dragged.
  function getOffset(index: number) {
    if (!drag) return 0;
    const to = getDropIndex(drag);
    if (index === drag.from) return drag.distance;
    if (index > drag.from && index <= to) return -drag.rowHeight;
    if (index < drag.from && index >= to) return drag.rowHeight;
    return 0;
  }

  function startDrag(event: PointerEvent<HTMLElement>, from: number) {
    const row = event.currentTarget.closest("li");
    if (event.button !== 0 || !row) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({
      from,
      startY: event.clientY,
      rowHeight: row.offsetHeight,
      distance: 0,
    });
  }

  function endDrag() {
    if (!drag) return;
    const to = getDropIndex(drag);
    if (to !== drag.from) onMove(drag.from, to);
    setDrag(undefined);
  }

  function moveWithKeys(event: KeyboardEvent, from: number) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const to = event.key === "ArrowUp" ? from - 1 : from + 1;
    if (categories[to]) onMove(from, to);
  }

  return (
    <ul>
      {categories.map((category, index) => (
        <li
          key={category.id}
          style={drag && { transform: `translateY(${getOffset(index)}px)` }}
          className={cn(
            "relative flex min-h-14 items-center",
            drag?.from === index && "z-10 rounded-lg bg-card shadow-lg",
          )}
        >
          <button
            type="button"
            aria-label={`Move ${category.name}`}
            title="Drag it, or use the up and down arrow keys"
            onKeyDown={(event) => moveWithKeys(event, index)}
            onPointerDown={(event) => startDrag(event, index)}
            onPointerMove={(event) =>
              drag &&
              setDrag({ ...drag, distance: event.clientY - drag.startY })
            }
            onPointerUp={endDrag}
            onPointerCancel={() => setDrag(undefined)}
            className="flex h-11 w-8 cursor-grab touch-none items-center rounded-lg text-muted active:cursor-grabbing"
          >
            <GripVertical className="size-5" aria-hidden />
          </button>
          <CategoryBadge name={category.icon} type={category.type} />
          <span className="min-w-0 flex-1 wrap-anywhere px-3 font-medium">
            {category.name}
          </span>
          <Menu
            label={`More for ${category.name}`}
            trigger={<Ellipsis className="size-5 text-muted" aria-hidden />}
            items={[
              {
                label: "Edit",
                icon: Pencil,
                onSelect: () => onEdit(category),
              },
              {
                label: "Hide",
                icon: EyeOff,
                onSelect: () => onArchive(category),
              },
              {
                label: "Delete",
                icon: Trash2,
                disabled: fixedCategoryIds.includes(category.id),
                onSelect: () => onDelete(category),
              },
            ]}
          />
        </li>
      ))}
    </ul>
  );
}
