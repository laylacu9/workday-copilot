import { Loader2, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

export function GenerateButton({
  loading,
  label,
  loadingLabel,
}: {
  loading: boolean;
  label: string;
  loadingLabel: string;
}) {
  return (
    <Button
      type="submit"
      disabled={loading}
      className="h-11 w-full rounded-xl text-base font-semibold shadow-glow transition-transform hover:-translate-y-0.5 sm:w-auto sm:px-6"
    >
      {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
      {loading ? loadingLabel : label}
    </Button>
  );
}
