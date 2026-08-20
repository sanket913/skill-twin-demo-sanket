import {
  StateGraph,
  START,
  END,
  Annotation,
} from "@langchain/langgraph";

import {
  analyzeTask,
  retrieveMemory,
  codingTask,
  researchTask,
  documentationTask,
  generalTask,
  saveMemory,
} from "./nodes.js";


// Define Graph State

const GraphState = Annotation.Root({
  userInput: Annotation<string>,
  taskType: Annotation<string>,
  memories: Annotation<string[]>({
    reducer: (_, value) => value,
    default: () => [],
  }),
  response: Annotation<string>,
});


// Routing Function

function routeTask(state: typeof GraphState.State) {

  const taskType = state.taskType.toLowerCase();

  if (taskType.includes("coding")) {
    return "coding";
  }

  if (taskType.includes("research")) {
    return "research";
  }

  if (taskType.includes("documentation")) {
    return "documentation";
  }

  return "general";
}


// Build Graph

const graph = new StateGraph(GraphState)

  // Nodes
  .addNode("analyzeTask", analyzeTask)
  .addNode("retrieveMemory", retrieveMemory)

  .addNode("coding", codingTask)
  .addNode("research", researchTask)
  .addNode("documentation", documentationTask)
  .addNode("general", generalTask)

  .addNode("saveMemory", saveMemory)


  // START → Analyze
  .addEdge(START, "analyzeTask")


  // Analyze → Retrieve Memory
  .addEdge("analyzeTask", "retrieveMemory")


  // Retrieve → Route
  .addConditionalEdges(
    "retrieveMemory",
    routeTask,
    {
      coding: "coding",
      research: "research",
      documentation: "documentation",
      general: "general",
    }
  )


  // Task → Save Memory
  .addEdge("coding", "saveMemory")
  .addEdge("research", "saveMemory")
  .addEdge("documentation", "saveMemory")
  .addEdge("general", "saveMemory")


  // Save → END
  .addEdge("saveMemory", END);


// Compile

export const app = graph.compile();