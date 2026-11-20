import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { LogoutButton } from "@/app/dashboard/logout-button";
import { GraduationCapIcon } from "@/components/icons";

async function SessionNav() {
  await connection();
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <Link href="/login" className="btn btn-ghost">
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
      <Link href="/dashboard" className="btn btn-ghost">
        แดชบอร์ด
      </Link>
      {user.role === "admin" && (
        <Link href="/admin" className="btn btn-ghost">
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
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="brand-mark">
            <GraduationCapIcon className="size-5" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-base font-bold tracking-tight">SPM</span>
            <span className="hidden text-[0.7rem] text-muted sm:inline">
              คลังโครงงาน CS/IT
            </span>
          </span>
        </Link>
        <nav aria-label="Primary" className="flex flex-wrap items-center gap-1.5">
          <Suspense
            fallback={
              <Link href="/login" className="btn btn-ghost">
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