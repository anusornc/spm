"use client";

import { useRouter } from "next/navigation";
import { logout } from "@/lib/actions/auth";

export function LogoutButton() {
  const router = useRouter();

  return (
    <button
      onClick={async () => {
        await logout();
        router.push("/");
        router.refresh();
      }}
      className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
    >
      ออกจากระบบ
    </button>
  );
}