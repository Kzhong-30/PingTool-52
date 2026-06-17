import { PrismaClient } from "../generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
});

let prisma: PrismaClient;

if (process.env.NODE_ENV === "production") {
  prisma = new PrismaClient({
    adapter,
    log: ["error", "warn"],
  });
} else {
  if (!(global as any).prisma) {
    (global as any).prisma = new PrismaClient({
      adapter,
      log: ["error", "warn"],
    });
  }
  prisma = (global as any).prisma;
}

export default prisma;
