import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Category } from "@/types/category";

type TransactionCategorySelectProps = {
  categories: Category[];
  defaultValue?: string | null;
};

export function TransactionCategorySelect({
  categories,
  defaultValue,
}: TransactionCategorySelectProps) {
  return (
    <Select name="category_id" defaultValue={defaultValue ?? "none"}>
      <SelectTrigger>
        <SelectValue placeholder="Sem categoria" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">Sem categoria</SelectItem>
        {categories.map((category) => (
          <SelectItem key={category.id} value={category.id}>
            <span className="flex items-center gap-2">
              <span
                className="size-2.5 rounded-full"
                style={{
                  backgroundColor:
                    category.color ?? "var(--muted-foreground)",
                }}
              />
              {category.name}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
