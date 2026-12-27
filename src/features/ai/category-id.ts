import type { Category } from "@/lib/categories";
import { defaultCategories } from "@/lib/default-data";

const defaults = Object.values(defaultCategories).flat();

// The id of a category we added says what it is, such as "eating-out". After
// they rename it that's wrong, so the AI gets an id without a meaning.
export function getAiId({ id, name }: Category) {
  const index = defaults.findIndex(([defaultId]) => defaultId === id);
  const isRenamed =
    index !== -1 && defaults[index][1].toLowerCase() !== name.toLowerCase();
  return isRenamed ? `own-${index}` : id;
}
