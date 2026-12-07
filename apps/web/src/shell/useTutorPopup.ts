import { useCallback, useRef, useState } from "react";
import type { TutorQuestionContext } from "../pages/TutorView";

export function useTutorPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const [prompt, setPrompt] = useState<string | undefined>(undefined);
  const [context, setContext] = useState<TutorQuestionContext | undefined>(
    undefined,
  );
  const fabRef = useRef<HTMLButtonElement | null>(null);

  const open = useCallback((p?: string, c?: TutorQuestionContext) => {
    if (p !== undefined) setPrompt(p);
    if (c !== undefined) setContext(c);
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    fabRef.current?.focus();
  }, []);

  const toggle = useCallback(() => {
    if (isOpen) close();
    else open();
  }, [isOpen, open, close]);

  return { isOpen, prompt, context, fabRef, open, close, toggle };
}
