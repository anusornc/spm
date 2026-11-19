import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { LogoutButton } from "@/app/dashboard/logout-button";

async function SessionNav() {
  await connection();
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <Link href="/login" className="btn btn-secondary">
          เข้าสู่ระบบ
        </Link>
        <Link href="/register" className="btn btn-primary">
          สมัครสมาชิก
        </Link>
      </>
    );
  }

  return (
    <>
      <Link href="/dashboard" className="btn btn-secondary">
        แดชบอร์ด
      </Link>
      {user.role === "admin" && (
        <Link href="/admin" className="btn btn-secondary">
          คิวอนุมัติ
        </Link>
      )}
      <LogoutButton />
    </>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="text-lg font-bold tracking-tight">SPM</span>
          <span className="hidden text-sm text-muted sm:inline">คลังโครงงาน CS/IT</span>
        </Link>
        <nav aria-label="Primary" className="flex flex-wrap items-center gap-2">
          <Suspense
            fallback={
              <Link href="/login" className="btn btn-secondary">
                เข้าสู่ระบบ
              </Link>
            }
          >
            <SessionNav />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}