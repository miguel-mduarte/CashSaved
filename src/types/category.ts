export const categoryColors = [
  { value: "#16a34a", label: "Verde esmeralda" },
  { value: "#0ea5e9", label: "Turquesa vivo" },
  { value: "#2563eb", label: "Azul forte" },
  { value: "#4338ca", label: "Índigo" },
  { value: "#7c3aed", label: "Roxo" },
  { value: "#d946ef", label: "Magenta" },
  { value: "#f97316", label: "Laranja" },
  { value: "#eab308", label: "Amarelo" },
  { value: "#ef4444", label: "Vermelho" },
  { value: "#14b8a6", label: "Ciano" },
  { value: "#0f766e", label: "Teal escuro" },
  { value: "#334155", label: "Grafite" },
] as const;

export type CategoryColor = (typeof categoryColors)[number]["value"];

export type Category = {
  id: string;
  user_id: string;
  name: string;
  color: string | null;
  created_at: string;
  updated_at: string;
};
