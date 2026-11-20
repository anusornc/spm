"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { login } from "@/lib/actions/auth";
import { ShieldIcon } from "@/components/icons";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const result = await login({
      email: String(data.get("email") ?? ""),
      password: String(data.get("password") ?? ""),
    });
    setPending(false);
    if (result.ok) {
      router.push("/dashboard");
      router.refresh();
    } else {
      setError(result.error);
    }
  }

  return (
    <main className="mx-auto w-full max-w-sm flex-1 px-4 py-16">
      <div className="card p-6 sm:p-8">
        <span className="icon-tile size-12 rounded-2xl">
          <ShieldIcon className="size-6" />
        </span>
        <h1 className="mt-4 text-2xl font-bold">เข้าสู่ระบบ</h1>
        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          <label className="field-label">
            อีเมล
            <input name="email" type="email" required autoComplete="email" className="input" />
          </label>
          <label className="field-label">
            รหัสผ่าน
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="input"
            />
          </label>
          {error && (
            <p className="rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
              {error}
            </p>
          )}
          <button type="submit" disabled={pending} className="btn btn-primary">
            {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
          </button>
        </form>
        <p className="mt-4 text-sm text-muted">
          ยังไม่มีบัญชี?{" "}
          <Link href="/register" className="font-medium text-brand hover:underline">
            สมัครสมาชิก
          </Link>
        </p>
      </div>
    </main>
  );
}