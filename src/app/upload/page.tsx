import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { UploadForm } from "./upload-form";

export const instant = false;

export default async function UploadPage() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
      <h1 className="text-2xl font-bold">อัปโหลดโครงงาน</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        กรอกข้อมูลและแนบไฟล์ให้ครบ — โครงงานจะอยู่สถานะ &quot;รออนุมัติ&quot;
        จนกว่าผู้ดูแลระบบจะตรวจสอบ
      </p>
      <UploadForm />
    </main>
  );
}