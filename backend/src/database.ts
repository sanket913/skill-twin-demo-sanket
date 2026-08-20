import dotenv from "dotenv";
import { MongoClient, Db } from "mongodb";

dotenv.config();

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("MONGODB_URI is missing in .env");
}

const client = new MongoClient(uri);

let db: Db;

export async function connectDB() {
  await client.connect();

  db = client.db("skill_twin");

  console.log("MongoDB connected successfully");

  return db;
}

export function getDB() {
  if (!db) {
    throw new Error("Database is not connected");
  }

  return db;
}