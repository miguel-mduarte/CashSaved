import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { categoryColors } from "@/types/category";

type CategoryColorSelectProps = {
  defaultValue?: string | null;
};

export function CategoryColorSelect({
  defaultValue,
}: CategoryColorSelectProps) {
  const selectedValue =
    categoryColors.find((color) => color.value === defaultValue)?.value ??
    categoryColors[0].value;

  return (
    <Select name="color" defaultValue={selectedValue}>
      <SelectTrigger>
        <SelectValue placeholder="Escolha uma cor" />
      </SelectTrigger>
      <SelectContent>
        {categoryColors.map((color) => (
          <SelectItem key={color.value} value={color.value}>
            <span className="flex items-center gap-2">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: color.value }}
              />
              {color.label}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
