"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  adminResetPassword,
  suspendUser,
  unsuspendUser,
  type AdminUser,
} from "@/lib/actions/admin-users";

const dateFormatter = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeZone: "Asia/Bangkok",
});

function UserRow({ user, isSelf }: { user: AdminUser; isSelf: boolean }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetPending, setResetPending] = useState(false);

  async function onToggle() {
    setPending(true);
    setError(null);
    const result =
      user.status === "active"
        ? await suspendUser(user.id)
        : await unsuspendUser(user.id);
    setPending(false);
    if (result.ok) router.refresh();
    else setError(result.error);
  }

  async function onResetPassword() {
    if (!newPassword) {
      setResetError("กรุณาระบุรหัสผ่านใหม่");
      return;
    }
    setResetPending(true);
    setResetError(null);
    const result = await adminResetPassword(user.id, newPassword);
    setResetPending(false);
    if (result.ok) {
      dialogRef.current?.close();
      setNewPassword("");
      router.refresh();
    } else {
      setResetError(result.error);
    }
  }

  return (
    <li className="card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-medium">{user.email}</p>
        <span
          className={`badge ${
            user.role === "admin"
              ? "border-brand/30 bg-brand/10 text-brand"
              : "border-line bg-subtle text-muted"
          }`}
        >
          {user.role === "admin" ? "ผู้ดูแลระบบ" : "นักศึกษา"}
        </span>
        <span className={`badge ${user.status === "active" ? "badge-approved" : "badge-rejected"}`}>
          {user.status === "active" ? "ใช้งาน" : "ถูกระงับ"}
        </span>
        {isSelf && (
          <span className="badge border-brand/30 bg-brand/10 text-brand">บัญชีของคุณ</span>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">
        โครงงาน {user.projectCount} ชิ้น · สมัครเมื่อ{" "}
        {dateFormatter.format(new Date(user.createdAt))}
      </p>

      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      {!isSelf && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={onToggle}
            disabled={pending}
            className={`btn ${user.status === "active" ? "btn-danger" : "btn-primary"}`}
          >
            {user.status === "active" ? "ระงับบัญชี" : "ปลดระงับ"}
          </button>
          <button
            onClick={() => dialogRef.current?.showModal()}
            className="btn btn-secondary"
          >
            รีเซ็ตรหัสผ่าน
          </button>
        </div>
      )}

      {!isSelf && (
        <dialog
          ref={dialogRef}
          className="confirm-dialog"
          closedby="any"
          aria-labelledby={`reset-title-${user.id}`}
        >
          <h2 id={`reset-title-${user.id}`} className="text-lg font-semibold">
            รีเซ็ตรหัสผ่าน
          </h2>
          <p className="mt-2 text-sm text-muted">
            ตั้งรหัสผ่านใหม่สำหรับ <span className="font-medium text-ink">{user.email}</span>
          </p>
          <p className="mt-1 text-xs text-muted">
            รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร ผู้ใช้จะต้อง login ด้วยรหัสผ่านใหม่
          </p>

          <div className="mt-4">
            <label className="field-label">
              รหัสผ่านใหม่
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
                autoFocus
                className="input"
                placeholder="อย่างน้อย 8 ตัวอักษร"
              />
            </label>
          </div>

          {resetError && (
            <p className="mt-2 text-sm text-danger">{resetError}</p>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <form method="dialog">
              <button className="btn btn-secondary" onClick={() => setNewPassword("")}>
                ยกเลิก
              </button>
            </form>
            <button
              onClick={onResetPassword}
              disabled={resetPending || !newPassword}
              className="btn btn-primary"
            >
              {resetPending ? "กำลังบันทึก…" : "รีเซ็ตรหัสผ่าน"}
            </button>
          </div>
        </dialog>
      )}
    </li>
  );
}

export function UsersTable({
  users,
  currentUserId,
}: {
  users: AdminUser[];
  currentUserId: number;
}) {
  if (users.length === 0) {
    return <p className="empty-state mt-6">ยังไม่มีผู้ใช้</p>;
  }
  return (
    <ul className="mt-6 flex flex-col gap-4">
      {users.map((user) => (
        <UserRow key={user.id} user={user} isSelf={user.id === currentUserId} />
      ))}
    </ul>
  );
}