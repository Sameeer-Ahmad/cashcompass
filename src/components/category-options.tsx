import {
  categoryTypeNames,
  categoryTypes,
  type Category,
} from "@/lib/categories";

export function CategoryOptions({ categories }: { categories: Category[] }) {
  return categoryTypeNames.map((type) => (
    <optgroup key={type} label={categoryTypes[type].label}>
      {categories
        .filter((category) => category.type === type)
        .map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
    </optgroup>
  ));
}
