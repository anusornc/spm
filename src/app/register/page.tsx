"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { register } from "@/lib/actions/auth";
import { GraduationCapIcon } from "@/components/icons";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const result = await register({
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
          <GraduationCapIcon className="size-6" />
        </span>
        <h1 className="mt-4 text-2xl font-bold">สมัครสมาชิก</h1>
        <p className="mt-2 text-sm text-muted">
          สำหรับนักศึกษาที่จะอัปโหลดโครงงานที่เสร็จแล้วเข้าคลัง
        </p>
        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          <label className="field-label">
            อีเมล
            <input name="email" type="email" required autoComplete="email" className="input" />
          </label>
          <label className="field-label">
            รหัสผ่าน
            <span className="hint">อย่างน้อย 8 ตัวอักษร</span>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="input"
            />
          </label>
          {error && (
            <p className="rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
              {error}
            </p>
          )}
          <button type="submit" disabled={pending} className="btn btn-primary">
            {pending ? "กำลังสมัคร…" : "สมัครสมาชิก"}
          </button>
        </form>
        <p className="mt-4 text-sm text-muted">
          มีบัญชีอยู่แล้ว?{" "}
          <Link href="/login" className="font-medium text-brand hover:underline">
            เข้าสู่ระบบ
          </Link>
        </p>
      </div>
    </main>
  );
}