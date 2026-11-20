"use client";

import { useRouter } from "next/navigation";
import { logout } from "@/lib/actions/auth";

export function LogoutButton() {
  const router = useRouter();

  return (
    <button
      className="btn btn-ghost"
      onClick={async () => {
        await logout();
        router.push("/");
        router.refresh();
      }}
    >
      ออกจากระบบ
    </button>
  );
}