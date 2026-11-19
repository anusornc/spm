"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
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
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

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
        <div className="mt-3">
          <button
            onClick={onToggle}
            disabled={pending}
            className={`btn ${user.status === "active" ? "btn-danger" : "btn-primary"}`}
          >
            {user.status === "active" ? "ระงับบัญชี" : "ปลดระงับ"}
          </button>
        </div>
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