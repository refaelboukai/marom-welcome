import { useState } from "react";
import { Download, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { DocumentOutputOptions } from "@/lib/print-document";

interface Props {
  generate: (options: DocumentOutputOptions) => Promise<void>;
  disabled?: boolean;
}

export default function DocumentActions({ generate, disabled }: Props) {
  const [busy, setBusy] = useState<"download" | "print" | null>(null);
  const run = async (action: "download" | "print") => {
    if (busy || disabled) return;
    const needsWindow = action === "print" || /iPad|iPhone|iPod/.test(navigator.userAgent);
    const win = needsWindow ? window.open("", "_blank") : null;
    if (needsWindow && !win) {
      toast.error("יש לאפשר פתיחת חלון חדש לצורך הצגת המסמך");
      return;
    }
    if (win) win.document.body.textContent = "מכין את המסמך…";
    setBusy(action);
    try {
      await generate(action === "print" ? { printWindow: win } : { targetWindow: win, compact: true });
    } catch (error) {
      win?.close();
      console.error("Document generation failed", error);
      toast.error("לא ניתן להפיק את המסמך כרגע. נסו שוב.");
    } finally {
      setBusy(null);
    }
  };
  return <div className="inline-flex flex-wrap gap-1.5">
    <Button size="sm" variant="outline" disabled={disabled || busy !== null} onClick={() => run("download")} title="הורדת PDF">
      {busy === "download" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} הורדת PDF
    </Button>
    <Button size="sm" variant="outline" disabled={disabled || busy !== null} onClick={() => run("print")} title="הדפסה">
      {busy === "print" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />} הדפסה
    </Button>
  </div>;
}