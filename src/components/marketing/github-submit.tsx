"use client";

import { useFormStatus } from "react-dom";
import { Github } from "lucide-react";
import { Button } from "@/components/ui/button";

export function GithubSubmit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" loading={pending} className="w-full">
      {!pending && <Github className="h-5 w-5" />}
      {pending ? "Opening GitHub" : "Continue with GitHub"}
    </Button>
  );
}
