import { Eye, Plus } from "lucide-react";
import { useState } from "react";
import { CategoryBadge } from "@/components/category-icon";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import {
  deleteUnusedCategory,
  saveCategoryOrder,
} from "@/features/categories/category-data";
import {
  CategoryForm,
  type CategoryDetails,
} from "@/features/categories/category-form";
import { CategoryList } from "@/features/categories/category-list";
import { useUser } from "@/hooks/use-auth";
import { useSave } from "@/hooks/use-save";
import { useToast } from "@/hooks/use-toast";
import { useUserData } from "@/hooks/use-user-data";
import {
  categoryTypes,
  type Category,
  type CategoryType,
} from "@/lib/categories";
import { cn } from "@/lib/cn";
import { createItem, getNewId, updateItem } from "@/lib/firestore";
import { getTryAgainText } from "@/lib/text";

// Paired so that both columns end up about as long.
const columns: CategoryType[][] = [
  ["bills", "savings"],
  ["needs", "wants"],
];

function CategoriesPage() {
  const { uid } = useUser();
  const { categories } = useUserData();
  const showToast = useToast();
  const save = useSave();
  const [form, setForm] = useState<{ category?: Category }>();
  const [deleting, setDeleting] = useState<Category>();
  const [moveMessage, setMoveMessage] = useState("");
  const archived = categories.filter(({ isArchived }) => isArchived);

  function change(id: string, changes: Partial<Category>) {
    save(
      updateItem(uid, "categories", id, changes),
      "We couldn't save that change",
    );
  }

  function saveForm(details: CategoryDetails) {
    if (form?.category) {
      change(form.category.id, details);
      showToast({ message: "Category saved" });
    } else {
      const order = Math.max(...categories.map(({ order }) => order)) + 1;
      save(
        createItem(uid, "categories", getNewId(uid, "categories"), {
          ...details,
          order,
          isArchived: false,
        }),
        "We couldn't add that category",
      );
      showToast({ message: `${details.name} added` });
    }
  }

  function setArchived({ id, name }: Category, isArchived: boolean) {
    change(id, { isArchived });
    showToast({
      message: isArchived ? `${name} hidden` : `${name} is back`,
      description: isArchived
        ? "What you already added with it still counts."
        : undefined,
      action: {
        label: "Undo",
        onSelect: () => change(id, { isArchived: !isArchived }),
      },
    });
  }

  function move(group: Category[], from: number, to: number) {
    const orders = group.map(({ order }) => order);
    const moved = group.toSpliced(from, 1).toSpliced(to, 0, group[from]);
    save(
      saveCategoryOrder(
        uid,
        moved
          .map((category, index) => ({ ...category, order: orders[index] }))
          .filter((category, index) => category.id !== group[index].id),
      ),
      "We couldn't save the new order",
    );
    setMoveMessage(`${group[from].name} is now ${to + 1} of ${group.length}`);
  }

  async function deleteCategory(category: Category) {
    try {
      const isDeleted = await deleteUnusedCategory(uid, category.id);
      showToast(
        isDeleted
          ? { message: `${category.name} deleted` }
          : {
              tone: "error",
              message: `${category.name} can't be deleted`,
              description: "Some transactions use it. You can hide it instead.",
              action: {
                label: "Hide",
                onSelect: () => setArchived(category, true),
              },
            },
      );
    } catch {
      showToast({
        tone: "error",
        message: `We couldn't delete ${category.name}`,
        description: getTryAgainText(),
      });
    }
  }

  function renderGroup(type: CategoryType) {
    const group = categories.filter(
      (category) => category.type === type && !category.isArchived,
    );
    if (group.length === 0) return null;
    return (
      <Card
        key={type}
        className={cn(type === "savings" && "max-lg:order-last")}
      >
        <h2 className="mb-2 text-lg font-semibold">
          {categoryTypes[type].label}
        </h2>
        <CategoryList
          categories={group}
          onMove={(from, to) => move(group, from, to)}
          onEdit={(category) => setForm({ category })}
          onArchive={(category) => setArchived(category, true)}
          onDelete={setDeleting}
        />
      </Card>
    );
  }

  return (
    <>
      <PageHeader
        title="Categories"
        description="Change what you track, and the order you see it in."
        action={
          <Button variant="secondary" onClick={() => setForm({})}>
            <Plus className="size-4" aria-hidden />
            Add category
          </Button>
        }
      />
      <output className="sr-only">{moveMessage}</output>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {columns.map((types) => (
          <div
            key={types[0]}
            className="contents min-w-0 flex-col gap-6 lg:flex lg:*:last:grow"
          >
            {types.map(renderGroup)}
          </div>
        ))}
      </div>
      {archived.length > 0 && (
        <Card>
          <h2 className="text-lg font-semibold">Hidden</h2>
          <p className="mb-2 text-sm text-muted">
            You can't pick these, but what you already added with them still
            counts.
          </p>
          <ul>
            {archived.map((category) => (
              <li
                key={category.id}
                className="flex min-h-14 flex-wrap items-center gap-x-3"
              >
                <CategoryBadge name={category.icon} type={category.type} />
                <span className="min-w-0 flex-1 basis-20 wrap-anywhere font-medium">
                  {category.name}
                </span>
                <Button
                  variant="secondary"
                  className="ml-auto"
                  aria-label={`Bring back ${category.name}`}
                  onClick={() => setArchived(category, false)}
                >
                  <Eye className="size-4" aria-hidden />
                  Bring back
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {form && (
        <Dialog
          title={form.category ? "Edit category" : "Add category"}
          onClose={() => setForm(undefined)}
        >
          <CategoryForm category={form.category} onSave={saveForm} />
        </Dialog>
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          confirmLabel="Delete"
          isDestructive
          onClose={() => setDeleting(undefined)}
          onConfirm={() => {
            void deleteCategory(deleting);
          }}
        >
          You can only delete a category that no transaction uses. You can hide
          the others.
        </ConfirmDialog>
      )}
    </>
  );
}

export { CategoriesPage as Component };
