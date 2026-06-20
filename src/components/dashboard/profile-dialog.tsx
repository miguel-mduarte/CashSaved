"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, User as UserIcon } from "lucide-react";
import { updateProfile } from "@/actions/profile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { shortDateFormatter } from "@/lib/formatters";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  createdAt: string | null;
}

function getInitials(value: string) {
  return value
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function ProfileDialog({
  open,
  onOpenChange,
  userId,
  email,
  name,
  avatarUrl,
  createdAt,
}: ProfileDialogProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fullName, setFullName] = useState(name ?? "");
  const [avatar, setAvatar] = useState<string | null>(avatarUrl);
  const [avatarDirty, setAvatarDirty] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  const displayName = fullName.trim() || email;
  const initials = getInitials(displayName);
  const createdLabel = createdAt
    ? shortDateFormatter.format(new Date(createdAt))
    : null;

  async function handleAvatarChange(file: File) {
    setError(null);

    if (!file.type.startsWith("image/")) {
      setError("Selecione um arquivo de imagem.");
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setError("A imagem deve ter no máximo 2 MB.");
      return;
    }

    setIsUploading(true);

    try {
      const supabase = createClient();
      const extension = file.name.split(".").pop()?.toLowerCase() || "png";
      const path = `${userId}/${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true, contentType: file.type });

      if (uploadError) {
        throw uploadError;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(path);

      setAvatar(publicUrl);
      setAvatarDirty(true);
    } catch (cause) {
      console.error("Failed to upload avatar", cause);
      setError("Não foi possível enviar a imagem. Tente novamente.");
    } finally {
      setIsUploading(false);
    }
  }

  function handleSave() {
    setError(null);
    startSaving(async () => {
      const result = await updateProfile({
        fullName,
        avatarUrl: avatarDirty ? avatar : undefined,
      });

      if (!result.ok) {
        setError("Não foi possível salvar o perfil. Tente novamente.");
        return;
      }

      router.refresh();
      onOpenChange(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar perfil</DialogTitle>
          <DialogDescription>
            Atualize seu nome e sua foto.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="group relative rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Avatar size="lg" className="size-20">
                {avatar ? <AvatarImage src={avatar} alt={displayName} /> : null}
                <AvatarFallback className="text-lg">
                  {initials || <UserIcon className="size-6" />}
                </AvatarFallback>
              </Avatar>
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100">
                {isUploading ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <Camera className="size-5" />
                )}
              </span>
            </button>
            <div className="text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Foto de perfil</p>
              <p>JPG ou PNG, até 2 MB.</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  void handleAvatarChange(file);
                }
                event.target.value = "";
              }}
            />
          </div>

          <Field>
            <FieldLabel htmlFor="profile-name">Nome</FieldLabel>
            <Input
              id="profile-name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Seu nome"
              maxLength={120}
            />
          </Field>

          <div className="grid gap-3 rounded-2xl border border-border/60 bg-muted/30 px-4 py-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">E-mail</span>
              <span className="truncate font-medium">{email}</span>
            </div>
            {createdLabel ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Conta criada em</span>
                <span className="font-medium">{createdLabel}</span>
              </div>
            ) : null}
          </div>

          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            Cancelar
          </Button>
          <Button type="button" onClick={handleSave} disabled={isSaving || isUploading}>
            {isSaving ? <Loader2 className="size-4 animate-spin" /> : null}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
