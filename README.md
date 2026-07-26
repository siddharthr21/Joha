# 🌌 PrepAI — The Ultimate AI Interview Preparation Assistant

> Land your dream role with the power of Google Gemini, native browser speech synthesis, interactive Monaco coding panels, and local Vector Space NLP models.

PrepAI is a production-ready, cosmic dark glassmorphic AI interview simulation platform. Built with a robust FastAPI backend and a high-performance React + TypeScript frontend, it delivers a realistic, game-like prep sandbox tailored to help developers, designers, and managers ace technical, behavioral, and coding interviews.

---

## 🚀 Core Features

### 1. 🎭 Dynamic AI Interview Simulator
* **Interactive Mocking**: Customize target company, difficulty levels (Entry, Mid, Senior), and focus types (Technical, Behavioral, HR, Coding, Managerial).
* **Dynamic Sizes**: Select between **5 to 10 questions** per session.
* **Custom Skills**: Inject custom topics (e.g. *Docker, AWS S3, SQL Joins*) to guide AI question generation.

### 2. 🎤 Real-Time Voice Simulation (WebSpeech Core)
* **Text-to-Speech (TTS)**: Dynamic vocalization of mock questions using browser-native speech synthesis.
* **Speech-to-Text (STT)**: Low-latency transcriptions of microphone answers in real-time.
* **Zero Overhead**: Processes audio client-side, eliminating cloud upload latency.

### 3. 💻 Integrated Monaco coding Workspace
* **Inline Coding challenges**: Standard technical interviews seamlessly swap text areas for a full-scale **Monaco Editor** (the engine powering VS Code) when coding tasks are encountered.
* **Execution Sandbox**: Write, compile, and run Python or JavaScript code with a 2.0-second timeout gate.

### 4. 📄 ATS Optimizer & Letter Customizer
* **Resume Parsing**: Automatically parses uploaded PDF/DOCX resumes into clean structured formats.
* **ATS Gap Analysis**: Audits resumes against job descriptions, outputting Match Scores, keyword checklists, and bullet optimizations.
* **Cover Letter Writer**: Auto-writes customized, professional cover letters.

### 5. 📄 Click-to-Download PDF Reports
* Generates professional candidate performance reports (Session ID, job description metadata, transcript logs, scoring charts, and specific HR recommendations) in single-page PDF structures.

---

## 🛠️ The Tech Stack

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | React, TypeScript, Vite | Ultra-fast SPA scaffolding with Hot Module Replacement (HMR) |
| **Styling** | Tailwind CSS | Sleek tailwind styling parameters, layout grids, and animations |
| **Animations** | Framer Motion | Glassmorphism card translations and status transitions |
| **Icons** | Lucide React | High-resolution modern system iconography |
| **Backend** | FastAPI (Python) | High-performance asynchronous REST API backend |
| **Database** | SQLAlchemy + SQLite | Lightweight, relational metadata storage |
| **PDF Compiler**| jsPDF | Dynamic PDF compile engine running client-side |

---

## 🧠 Under the Hood: NLP & AI Models

PrepAI utilizes a hybrid AI/NLP architecture to generate questions and grade answers under all conditions:

### 1. Dynamic Gemini API Selector
When an API key is provided, the backend negotiates model support on startup:
* Automatically lists permissions for your key (e.g., bypassing legacy limits).
* Auto-selects the highest performance model available (e.g. `gemini-2.0-flash` or `gemini-pro-latest`) rather than throwing 404 namespace errors.

### 2. The Local BoW-VSM Grading Model
If your key hits a **429 rate limit (free tier quota exhaustion)** or goes offline, PrepAI activates a local **Bag-of-Words Vector Space Model (BoW-VSM)** to grade technical answers dynamically:
* **Tokenizing Parser**: Strips punctuation and normalizes string casing to standard lexical tokens.
* **Cosine Similarity Match**: Maps candidate answers ($\mathbf{A}$) and reference solutions ($\mathbf{B}$) into vector spaces, calculating overlap using cosine similarity:
  $$\text{Cosine Similarity} = \frac{\mathbf{A} \cdot \mathbf{B}}{\|\mathbf{A}\| \|\mathbf{B}\|}$$
* **Conversational Filler-Word Density**: Scans answer texts for verbal fillers (*"like", "basically", "actually", "umm"*) to calculate **Confidence Ratings** and compile grammar recommendations.

---

## 📂 Folder Structure

```tree
PrepAI/
├── backend/                  # FastAPI Application
│   ├── app/
│   │   ├── models/           # SQLAlchemy DB Schemas
│   │   ├── routers/          # FastAPI Route Controllers (Auth, Resume, Interview)
│   │   ├── schemas/          # Pydantic Request Validation Models
│   │   ├── services/         # Core AI Services & Local NLP BoW-VSM Engine
│   │   └── main.py           # Application Entry Point
│   ├── requirements.txt      # Python Dependencies
│   └── .env                  # Backend Configuration & API Keys
└── frontend/                 # React Dashboard
    ├── src/
    │   ├── components/       # Layout Frames, Navigation Bar, Visualizers
    │   ├── pages/            # Viewports (Dashboard, Resume, MockInterview, Coding)
    │   ├── services/         # API HTTP Configurations
    │   └── App.tsx           # Router Mappings
    ├── package.json          # Node Modules Config
    └── tailwind.config.js    # Styling Configs
```

---

## ⚡ Getting Started

### 1. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   .\venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Set up your `.env` configuration file:
   ```env
   DATABASE_URL="sqlite:///./local_db.db"
   JWT_SECRET="your_secret_jwt_key_here"
   GEMINI_API_KEY="your_google_gemini_api_key"
   ```
5. Launch the FastAPI server:
   ```bash
   uvicorn app.main:app --port 8000
   ```

### 2. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Launch the development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to **`http://localhost:5173/`** to start prepping!

---

🌌 **Created with Passion to Help Candidates Master Tech Interviews.**
