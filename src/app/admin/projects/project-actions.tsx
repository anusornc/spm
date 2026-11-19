"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { adminDeleteProject } from "@/lib/actions/admin-projects";

/*
  Native <dialog> confirmation (modern-web-guidance: ui-components/dialog):
  showModal() gives focus containment, inert page, Esc dismissal and focus
  return for free; closedby="any" adds light dismiss where supported.
*/
export function DeleteProjectButton({ projectId }: { projectId: number }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    setPending(true);
    setError(null);
    const result = await adminDeleteProject(projectId);
    setPending(false);
    if (result.ok) {
      dialogRef.current?.close();
      router.refresh();
    } else {
      setError(result.error);
    }
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-danger"
        onClick={() => dialogRef.current?.showModal()}
      >
        ลบ
      </button>
      <dialog
        ref={dialogRef}
        className="confirm-dialog"
        closedby="any"
        aria-labelledby={`delete-title-${projectId}`}
      >
        <h2 id={`delete-title-${projectId}`} className="text-lg font-semibold">
          ลบโครงงานนี้?
        </h2>
        <p className="mt-2 text-sm text-muted">
          การลบจะนำโครงงานและไฟล์ทั้งหมดออกจากระบบถาวร ไม่สามารถกู้คืนได้
        </p>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <form method="dialog">
            <button className="btn btn-secondary" autoFocus>
              ยกเลิก
            </button>
          </form>
          <button type="button" className="btn btn-danger" onClick={onDelete} disabled={pending}>
            {pending ? "กำลังลบ…" : "ยืนยันลบ"}
          </button>
        </div>
      </dialog>
    </>
  );
}