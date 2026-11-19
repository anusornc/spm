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

function UserRow({
  user,
  isSelf,
}: {
  user: AdminUser;
  isSelf: boolean;
}) {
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
    <li className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-medium">{user.email}</p>
        <span
          className={`rounded-full px-2 py-0.5 text-xs ${
            user.role === "admin"
              ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200"
              : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
          }`}
        >
          {user.role === "admin" ? "ผู้ดูแลระบบ" : "นักศึกษา"}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-xs ${
            user.status === "active"
              ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200"
              : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200"
          }`}
        >
          {user.status === "active" ? "ใช้งาน" : "ถูกระงับ"}
        </span>
        {isSelf && (
          <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-800 dark:bg-blue-950 dark:text-blue-200">
            บัญชีของคุณ
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        โครงงาน {user.projectCount} ชิ้น · สมัครเมื่อ{" "}
        {dateFormatter.format(new Date(user.createdAt))}
      </p>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {!isSelf && (
        <div className="mt-3">
          {user.status === "active" ? (
            <button
              onClick={onToggle}
              disabled={pending}
              className="rounded-md border border-red-300 px-4 py-1.5 text-sm text-red-600 disabled:opacity-50"
            >
              ระงับบัญชี
            </button>
          ) : (
            <button
              onClick={onToggle}
              disabled={pending}
              className="rounded-md bg-zinc-900 px-4 py-1.5 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
            >
              ปลดระงับ
            </button>
          )}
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
    return (
      <p className="mt-6 rounded-lg border border-dashed border-zinc-300 p-8 text-center text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        ยังไม่มีผู้ใช้
      </p>
    );
  }
  return (
    <ul className="mt-6 flex flex-col gap-4">
      {users.map((user) => (
        <UserRow key={user.id} user={user} isSelf={user.id === currentUserId} />
      ))}
    </ul>
  );
}
