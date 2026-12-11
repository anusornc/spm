"use client";

import { useState, useTransition } from "react";
import { hasStarred, toggleStar } from "@/lib/actions/engagement";
import { StarIcon } from "@/components/icons";

export function StarButton({
  projectId,
  initialStarCount,
  initialHasStarred,
}: {
  projectId: number;
  initialStarCount: number;
  initialHasStarred: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [starCount, setStarCount] = useState(initialStarCount);
  const [hasStarredState, setHasStarredState] = useState(initialHasStarred);

  async function handleToggle() {
    startTransition(async () => {
      const result = await toggleStar(projectId);
      if (result.ok) {
        setStarCount((prev) => (hasStarredState ? prev - 1 : prev + 1));
        setHasStarredState((prev) => !prev);
      }
    });
  }

  return (
    <button
      onClick={handleToggle}
      disabled={isPending}
      className={`btn ${hasStarredState ? "btn-primary" : "btn-secondary"}`}
      aria-label={hasStarredState ? "ยกเลิกดาว" : "ให้ดาว"}
    >
      <StarIcon className={`size-4 ${hasStarredState ? "fill-current" : ""}`} />
      <span>{starCount}</span>
    </button>
  );
}
