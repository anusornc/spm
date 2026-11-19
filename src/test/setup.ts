import { afterEach, beforeEach } from "vitest";
import { closeAllDbs } from "@/lib/db";
import { clearTestJar } from "@/lib/session";
import { createTempEnv, type TempEnv } from "./harness";

let env: TempEnv;

beforeEach(() => {
  env = createTempEnv();
  process.env.SESSION_ADAPTER = "test";
  process.env.SESSION_SECRET = "test-secret";
  clearTestJar();
});

afterEach(() => {
  closeAllDbs();
  clearTestJar();
  delete process.env.SESSION_ADAPTER;
  delete process.env.SESSION_SECRET;
  env.cleanup();
});