"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "./primitives";
import { useTheme } from "@/lib/providers/ThemeProvider";

export function ThemeToggle({ className }: { readonly className?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const next = resolvedTheme === "dark" ? "light" : "dark";
  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      onClick={toggleTheme}
    >
      {resolvedTheme === "dark" ? <Sun size={17} aria-hidden /> : <Moon size={17} aria-hidden />}
    </Button>
  );
}
