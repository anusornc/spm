import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { listUsers } from "@/lib/actions/admin-users";
import { UsersTable } from "./users-table";

export const instant = false;

export default async function AdminUsersPage() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/");

  const rows = await listUsers();

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <h1 className="text-2xl font-bold">จัดการผู้ใช้</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        ระงับหรือปลดระงับบัญชีผู้ใช้ — บัญชีที่ถูกระงับจะ login และอัปโหลดไม่ได้ทันที
      </p>
      <UsersTable users={rows} currentUserId={user.id} />
    </main>
  );
}
