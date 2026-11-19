import { afterEach, beforeEach } from "vitest";
import { closeAllDbs } from "@/lib/db";
import { createTempEnv, type TempEnv } from "./harness";

let env: TempEnv;

beforeEach(() => {
  env = createTempEnv();
});

afterEach(() => {
  closeAllDbs();
  env.cleanup();
});