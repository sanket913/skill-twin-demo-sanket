import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { ChatGoogle } from "@langchain/google";
import { ObjectId } from "mongodb";
import { connectDB, getDB } from "./database.js";
import { app as skillTwin } from "./agent/graph.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

const llm = new ChatGoogle({
  model: "gemini-3.6-flash",
  apiKey: process.env.GOOGLE_API_KEY,
});

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });

  } catch (error) {
    console.error("Failed to start server:", error);
  }
}
app.post("/memory", async (req, res) => {
  try {
    const { userId, task, taskType, response } = req.body;

    const db = getDB();

    const result = await db.collection("memories").insertOne({
      userId,
      task,
      taskType,
      response,
      createdAt: new Date()
    });

    res.json({
      success: true,
      memoryId: result.insertedId
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Failed to save memory"
    });
  }
});

app.post("/api/chat", async (req, res) => {
  try {
    const { userInput } = req.body;

    if (!userInput) {
      return res.status(400).json({
        error: "userInput is required"
      });
    }

    const result = await skillTwin.invoke({
      userInput,
      taskType: "",
      memories: [],
      response: ""
    });

    res.json({
      success: true,
      taskType: result.taskType,
      response: result.response,
      memoriesRetrieved: result.memories.length
    });

  } catch (error) {
    console.error("Skill Twin error:", error);

    res.status(500).json({
      success: false,
      error: "Skill Twin failed"
    });
  }
});

startServer();

app.get("/", (req, res) => {
  res.json({
    message: "Skill Twin Backend is running!"
  });
});
app.get("/memory/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const db = getDB();

    const memories = await db
      .collection("memories")
      .find({ userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .toArray();

    res.json({
      success: true,
      memories
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Failed to retrieve memory"
    });
  }
});

app.delete("/memory/:memoryId", async (req, res) => {
  try {
    const { memoryId } = req.params;

    if (!ObjectId.isValid(memoryId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid memory id"
      });
    }

    const db = getDB();

    const result = await db.collection("memories").deleteOne({
      _id: new ObjectId(memoryId),
      userId: "sanket"
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        error: "Memory not found"
      });
    }

    res.json({
      success: true,
      deletedId: memoryId
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Failed to delete memory"
    });
  }
});
app.get("/test-ai", async (req, res) => {
  try {
    const response = await llm.invoke(
      "Explain what an AI agent is in one simple sentence."
    );

    res.json({
      response: response.content
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Gemini connection failed"
    });
  }
});

