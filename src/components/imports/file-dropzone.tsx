"use client";

import { useRef, useState } from "react";
import { FileUp } from "lucide-react";
import { cn } from "@/lib/utils";

type FileDropzoneProps = {
  onFile: (file: File) => void;
};

export function FileDropzone({ onFile }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFiles(files: FileList | null) {
    const file = files?.[0];

    if (file) {
      onFile(file);
    }
  }

  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        handleFiles(event.dataTransfer.files);
      }}
      className={cn(
        "flex min-h-56 w-full flex-col items-center justify-center gap-3 rounded-3xl border border-dashed px-6 py-10 text-center transition-colors",
        isDragging
          ? "border-primary bg-primary/5"
          : "border-border bg-muted/30 hover:bg-muted/50"
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <FileUp className="size-5" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">
          Arraste o extrato aqui ou clique para selecionar
        </p>
        <p className="text-xs text-muted-foreground">
          Formatos suportados: OFX, CSV (Nubank, Inter, PicPay) e PDF (Mercado
          Pago)
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".ofx,.csv,.pdf,text/csv,application/x-ofx,application/pdf"
        className="hidden"
        onChange={(event) => {
          handleFiles(event.target.files);
          event.target.value = "";
        }}
      />
    </button>
  );
}
