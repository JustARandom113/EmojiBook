import { useEffect, useState } from "react";
import { copyText } from "../lib/clipboard";

interface CopyButtonProps {
  text: string;
  label: string;
}

export function CopyButton({ text, label }: CopyButtonProps) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState("idle"), 1500);
    return () => window.clearTimeout(timer);
  }, [state]);

  async function handleCopy() {
    const copied = await copyText(text);
    setState(copied ? "copied" : "failed");
  }

  return (
    <button className="button button-primary" type="button" onClick={handleCopy} disabled={!text}>
      {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label}
    </button>
  );
}
