"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminDeleteProject } from "@/lib/actions/admin-projects";

export function DeleteProjectButton({ projectId }: { projectId: number }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    setPending(true);
    setError(null);
    const result = await adminDeleteProject(projectId);
    setPending(false);
    if (result.ok) router.refresh();
    else setError(result.error);
  }

  if (confirming) {
    return (
      <span className="flex items-center gap-2">
        <button
          onClick={onDelete}
          disabled={pending}
          className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-600 disabled:opacity-50"
        >
          {pending ? "กำลังลบ…" : "ยืนยันลบ (รวมไฟล์)"}
        </button>
        <button
          onClick={() => setConfirming(false)}
          disabled={pending}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
        >
          ยกเลิก
        </button>
        {error && <span className="text-sm text-red-600">{error}</span>}
      </span>
    );
  }

  return (
    <button
      onClick={() => setConfirming(true)}
      className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-600"
    >
      ลบ
    </button>
  );
}