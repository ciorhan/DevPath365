import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import pg from "pg";
import { PrismaClient } from "../generated/prisma/client.ts";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

attachDatabasePool(pool);

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

export default prisma;
