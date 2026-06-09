"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { CashSavedIcon } from "@/components/brand/cashsaved-icon";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [loading, setLoading] = useState(false);
  const handleLogin = async () => {
  setLoading(true);

  const supabase = createClient();

    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${location.origin}/auth/callback`,
      },
    });
  };

  return (
    <div
      className={cn("flex flex-col gap-6", className)}
      {...props}
    >
      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CashSavedIcon className="size-7" />
          </div>
          <CardTitle className="text-2xl">
            Welcome to CashSaved
          </CardTitle>

          <CardDescription>
            Smart financial management in one place.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Button
            onClick={handleLogin}
            className="w-full"
            disabled={loading}
          >
            {loading ? "Connecting..." : "Continue with Google"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
