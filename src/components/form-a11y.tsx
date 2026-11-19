"use client";

import { useEffect } from "react";

/*
  Sync aria-invalid with the CSS :user-invalid state (modern-web-guidance:
  forms/validate-input-after-interaction). Native :user-invalid does not set
  ARIA on its own; screen readers need the attribute to match the visual state.
*/
export function FormA11y() {
  useEffect(() => {
    const sync = (target: EventTarget | null) => {
      if (
        !(target instanceof HTMLInputElement) &&
        !(target instanceof HTMLTextAreaElement) &&
        !(target instanceof HTMLSelectElement)
      ) {
        return;
      }
      if (target.matches(":user-invalid")) {
        target.setAttribute("aria-invalid", "true");
      } else if (target.getAttribute("aria-invalid") === "true") {
        target.setAttribute("aria-invalid", "false");
      }
    };

    const onBlur = (event: FocusEvent) => sync(event.target);
    const onInput = (event: Event) => sync(event.target);
    const onInvalid = (event: Event) => sync(event.target);

    document.addEventListener("blur", onBlur, true);
    document.addEventListener("input", onInput);
    document.addEventListener("change", onInput, true);
    document.addEventListener("invalid", onInvalid, true);
    return () => {
      document.removeEventListener("blur", onBlur, true);
      document.removeEventListener("input", onInput);
      document.removeEventListener("change", onInput, true);
      document.removeEventListener("invalid", onInvalid, true);
    };
  }, []);

  return null;
}