import { ChatGoogle } from "@langchain/google";
import { AgentState } from "./state.js";
import { getDB } from "../database.js";

const llm = new ChatGoogle({
  model: "gemini-3.6-flash",
  apiKey: process.env.GOOGLE_API_KEY,
});

//Analyze the task type based on user input

export async function analyzeTask(
  state: AgentState
): Promise<Partial<AgentState>> {

  const prompt = `
You are a task classifier for a Skill Twin AI agent.

Classify the user's task into exactly ONE category:

Coding:
Programming, writing code, debugging, algorithms, software development.

Research:
Asking for information, explanation, comparison, concepts,
learning, technical knowledge, or research.

Documentation:
Creating README files, API documentation, technical documents,
reports, or structured documentation.

General:
Casual conversation or tasks that don't fit the above categories.

User task:
${state.userInput}

Return ONLY one category:
Coding
Research
Documentation
General
`;

  const response = await llm.invoke(prompt);

  return {
    taskType: response.content.toString().trim(),
  };
}

// Retrieve Memeory
export async function retrieveMemory(
  state: AgentState
): Promise<Partial<AgentState>> {

  const db = getDB();

  const memories = await db
    .collection("memories")
    .find({
      userId: "sanket"
    })
    .sort({ createdAt: -1 })
    .limit(10)
    .toArray();

  const memoryTexts = memories.map((memory) => {
    return `Task: ${memory.task}
Type: ${memory.taskType}
Response: ${memory.response}`;
  });

  console.log("Memory retrieved:", memoryTexts);

  return {
    memories: memoryTexts
  };
}

export async function codingTask(
  state: AgentState
): Promise<Partial<AgentState>> {

  const memories = state.memories.join("\n");

  const prompt = `
You are a Skill Twin coding assistant.

Previous user memories:
${memories}

Current task:
${state.userInput}

Use relevant memories if helpful.
Give a simple, beginner-friendly answer.
`;

  const response = await llm.invoke(prompt);

  return {
    response: response.content.toString()
  };
}


export async function researchTask(
  state: AgentState
): Promise<Partial<AgentState>> {

  const memories = state.memories.join("\n");

  const prompt = `
You are a Skill Twin research assistant.

Previous user memories:
${memories}

Current task:
${state.userInput}

Use relevant memories if helpful.
Give a simple, beginner-friendly explanation.
`;

  const response = await llm.invoke(prompt);

  return {
    response: response.content.toString()
  };
}


export async function documentationTask(
  state: AgentState
): Promise<Partial<AgentState>> {

  const memories = state.memories.join("\n");

  const prompt = `
You are a Skill Twin documentation assistant.

Previous user memories:
${memories}

Current task:
${state.userInput}

Use relevant memories if helpful.
Create clear and professional documentation.
`;

  const response = await llm.invoke(prompt);

  return {
    response: response.content.toString()
  };
}


export async function generalTask(
  state: AgentState
): Promise<Partial<AgentState>> {

  const memories = state.memories.join("\n");

  const prompt = `
You are a Skill Twin assistant.

Previous user memories:
${memories}

Current task:
${state.userInput}

Use relevant memories if helpful.
Give a clear and simple answer.
`;

  const response = await llm.invoke(prompt);

  return {
    response: response.content.toString()
  };
}

export async function saveMemory(
  state: AgentState
): Promise<Partial<AgentState>> {

  const db = getDB();

  await db.collection("memories").insertOne({
    userId: "sanket",
    task: state.userInput,
    taskType: state.taskType,
    response: state.response,
    createdAt: new Date()
  });

  console.log("Memory saved.");

  return {};
}