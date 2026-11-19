import { ensureAdmin } from "../src/lib/auth/seed";

const email = process.env.SEED_ADMIN_EMAIL ?? process.argv[2];
const password = process.env.SEED_ADMIN_PASSWORD ?? process.argv[3];

if (!email || !password) {
  console.error(
    "วิธีใช้: SEED_ADMIN_EMAIL=<email> SEED_ADMIN_PASSWORD=<password> npm run seed:admin",
  );
  process.exit(1);
}

ensureAdmin(email, password)
  .then((result) => {
    console.log(
      result === "created"
        ? `สร้างบัญชี admin ${email} แล้ว`
        : `มีบัญชี ${email} อยู่แล้ว — ไม่สร้างซ้ำ`,
    );
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });