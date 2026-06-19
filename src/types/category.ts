export const categoryColors = [
  { value: "#10b981", label: "Esmeralda" },
  { value: "#14b8a6", label: "Teal" },
  { value: "#06b6d4", label: "Ciano" },
  { value: "#3b82f6", label: "Azul" },
  { value: "#6366f1", label: "Índigo" },
  { value: "#8b5cf6", label: "Violeta" },
  { value: "#d946ef", label: "Magenta" },
  { value: "#f43f5e", label: "Rosa" },
  { value: "#ef4444", label: "Vermelho" },
  { value: "#f97316", label: "Laranja" },
  { value: "#f59e0b", label: "Âmbar" },
  { value: "#64748b", label: "Ardósia" },
] as const;

export type CategoryColor = (typeof categoryColors)[number]["value"];

export const categoryTypes = ["income", "expense"] as const;
export type CategoryType = (typeof categoryTypes)[number];

export const categoryTypeLabels: Record<CategoryType, string> = {
  income: "Entrada",
  expense: "Saída",
};

export type Category = {
  id: string;
  user_id: string;
  name: string;
  color: string | null;
  type: CategoryType;
  created_at: string;
  updated_at: string;
};
