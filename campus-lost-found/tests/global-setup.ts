import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// 每次測試前建立全新的測試資料庫（prisma/test.db），不碰開發用的 dev.db
export default function setup() {
  const root = path.resolve(__dirname, "..");
  const prismaCli = path.join(root, "node_modules", "prisma", "build", "index.js");
  for (const f of ["test.db", "test.db-journal"]) {
    fs.rmSync(path.join(root, "prisma", f), { force: true });
  }
  execFileSync(process.execPath, [prismaCli, "db", "push", "--skip-generate", "--force-reset"], {
    cwd: root,
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "pipe",
  });
}
