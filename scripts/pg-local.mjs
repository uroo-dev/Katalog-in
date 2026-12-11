import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";

const root = process.cwd();
const pgData = path.join(root, ".pgdata");
const pgSock = path.join(root, ".pgsock");
const pgLog = path.join(root, "postgres.log");

const action = process.argv[2] || "up";

function isPgReady() {
  try {
    execFileSync("pg_isready", ["-h", pgSock, "-p", "5432"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

if (action === "down") {
  if (isPgReady()) {
    execFileSync("pg_ctl", ["-D", pgData, "stop"], { stdio: "inherit" });
  } else {
    console.log("PostgreSQL lokal tidak sedang berjalan.");
  }
  process.exit(0);
}

if (!fs.existsSync(pgData)) {
  // Skip silently in environments using external/cloud/Docker PostgreSQL
  process.exit(0);
}

fs.mkdirSync(pgSock, { recursive: true });

if (isPgReady()) {
  console.log("PostgreSQL lokal sudah berjalan.");
  process.exit(0);
}

// Clean stale lock/socket files if a previous process exited abruptly
for (const stale of [
  path.join(pgData, "postmaster.pid"),
  path.join(pgSock, ".s.PGSQL.5432"),
  path.join(pgSock, ".s.PGSQL.5432.lock"),
]) {
  if (fs.existsSync(stale)) {
    fs.rmSync(stale, { force: true });
  }
}

execFileSync(
  "pg_ctl",
  [
    "-D",
    pgData,
    "-l",
    pgLog,
    "-o",
    `-k ${pgSock} -h 127.0.0.1 -p 5432`,
    "start",
  ],
  { stdio: "inherit" }
);
