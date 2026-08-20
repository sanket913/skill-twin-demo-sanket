# Skill Twin

An AI assistant that learns from previous interactions and uses those memories to make future answers more relevant. Skill Twin classifies each request, routes it to a focused LangGraph workflow, generates a response with Google Gemini, and stores the interaction in MongoDB.

![Skill Twin dashboard](frontend/src/assets/hero.png)

## Highlights

- Conversational AI workspace for coding, research, documentation, and general questions
- Task classification and specialist routing through LangGraph
- Persistent interaction memory backed by MongoDB
- Searchable memory library with category filters
- Memory detail view and delete support
- Markdown-style response rendering for lists and code blocks
- React and Vite frontend with an Express and TypeScript backend

## How It Works

```mermaid
flowchart LR
    A[User request] --> B[React frontend]
    B --> C[Express API]
    C --> D[Analyze task]
    D --> E[Retrieve memories]
    E --> F{Task category}
    F -->|Coding| G[Coding assistant]
    F -->|Research| H[Research assistant]
    F -->|Documentation| I[Documentation assistant]
    F -->|General| J[General assistant]
    G --> K[Save memory]
    H --> K
    I --> K
    J --> K
    K --> L[(MongoDB)]
```

## Tech Stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite |
| Backend | Node.js, Express 5, TypeScript |
| AI orchestration | LangChain, LangGraph, Google Gemini |
| Persistence | MongoDB |

## Prerequisites

- Node.js 20 or newer
- npm
- A MongoDB deployment or local MongoDB instance
- A Google Gemini API key

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/sanket913/skill-twin-demo-sanket.git
cd skill-twin-demo-sanket
```

### 2. Configure the backend

Create `backend/.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017
GOOGLE_API_KEY=your_google_gemini_api_key
PORT=5000
```

The application uses the `skill_twin` database and creates a `memories` collection when the first interaction is saved. Keep `.env` local; it is excluded from version control.

### 3. Install dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 4. Start the application

Run the backend in one terminal:

```bash
cd backend
npm run dev
```

Run the frontend in a second terminal:

```bash
cd frontend
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## API Reference

The backend runs on `http://localhost:5000` by default.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/` | Check backend availability |
| `POST` | `/api/chat` | Classify a request, generate an answer, and save the interaction |
| `POST` | `/memory` | Save a memory directly |
| `GET` | `/memory/:userId` | Retrieve the latest 10 memories for a user |
| `DELETE` | `/memory/:memoryId` | Delete a memory for the demo user |
| `GET` | `/test-ai` | Verify the Gemini connection |

Example chat request:

```bash
curl -X POST http://localhost:5000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"userInput":"Explain how async functions work in TypeScript"}'
```

## Scripts

### Backend

```bash
npm run dev     # Start the API with tsx
npm test        # Placeholder test script
```

### Frontend

```bash
npm run dev     # Start the Vite development server
npm run build   # Type-check and create a production build
npm run lint    # Run ESLint
npm run preview # Preview the production build
```

## Project Structure

```text
skill-twin/
├── backend/
│   └── src/
│       ├── agent/          # LangGraph state, nodes, and routing
│       ├── database.ts     # MongoDB connection
│       └── server.ts       # Express routes and server startup
├── frontend/
│   └── src/
│       ├── App.tsx         # Dashboard and interaction logic
│       ├── App.css         # Dashboard styles
│       └── index.css       # Global styles
└── README.md
```

## Notes

- The frontend uses the demo user id `sanket` for memory operations.
- The frontend API URL is currently defined in `frontend/src/App.tsx` as `http://localhost:5000`.
- CORS is enabled by the backend for local development.

## License

This project does not currently specify a license.