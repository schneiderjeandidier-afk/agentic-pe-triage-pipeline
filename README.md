# 🤖 Agentic Private Equity Deal-Flow Triage & Ranking Pipeline

An open-source, production-ready, multi-stage **Agentic PE/VC Deal-Flow Triage & Scoring Pipeline**. This repository demonstrates how investment teams can combine automated programmatic filters with advanced AI agent reasoning (powered by Google Gemini 2.5) to filter high-volume startup pipelines into clean, thesis-aligned investment leads.

---

## 🏗️ Pipeline Architecture

The pipeline processes raw, unstructured startup records through four distinct phases, escalating qualified leads while filtering out misaligned companies early to save API costs and analyst overhead.

```mermaid
graph TD
    A[Raw Inbound Startups CSV] --> B[Stage 1: Thesis Strategy Definition]
    B --> C[Stage 2: Rapid Triage Filter]
    C -->|Exclusion Keywords Excluded| D[Archived Leads]
    C -->|Surviving Leads| E[Stage 3: Intelligent Ranking Agent]
    E -->|Gemini 2.5 Structured JSON / Simulator| F[Vetted and Voted Targets]
    F --> G[Stage 4: Deep Research & Report Compilation]
    G --> H[🏆 qualified_investment_ready.md]
```

---

## ⚡ Multi-Stage Workflow & Agents

### 🎯 Stage 1: Strategic Thesis Configuration
The pipeline is initialized with `thesis_config.json` containing the fund's specific sectors, target stages (e.g. Seed/Series A), business model parameters, and exclusion keywords.
* **Agent System Blueprint**: `agents/ThesisBuilderAgent.md`

### 🚀 Stage 2: Rapid Triage Filter
A deterministic programmatic filter that scans inbound pipeline entries against hard exclusion rules (e.g. consumer products, physical services, heavy manufacturing CapEx) defined in the thesis strategy.
* **Script**: `src/run_triage.js`

### 🤖 Stage 3: Intelligent Ranking Agent
Surviving startups are evaluated against the qualitative parameters of the active investment thesis.
* **Script**: `src/run_ranking.js`
* **Agent Prompt Blueprint**: `agents/EvaluationAgent.md`
* **Dual-Mode Execution**:
  * **🟢 Live Agent Mode**: If `GEMINI_API_KEY` is present, it uses Gemini's **Structured Outputs schema** (`responseSchema`) to enforce strict JSON responses containing scores, thesis fit explanations, and tailored investigative queries.
  * **🟡 Simulator Fallback**: Runs a local, rule-based scoring engine for offline development and zero-install testing.

### 📊 Stage 4: Deep Research & Verified Reports
The research module cross-references vetted targets, simulates automated browser queries (gathering product details, pricing, and client logos), and compiles an objective, clinical-grade investment summary.
* **Script**: `src/run_deep_research.js`
* **Agent Prompt Blueprint**: `agents/BrowserResearchAgent.md`

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)

### Installation
Clone this repository and install dependencies (only needed if using the live Gemini AI agent):
```bash
npm install
```

### Running the Pipeline (Step-by-Step)

#### 1. Rapid Triage Filter (Stage 2)
Parse raw inbound CSV data and remove hard exclusions:
```bash
npm run triage
```
* **Input**: `steps-execution/step2-triage/Combined_Startup_Master_Data.csv`
* **Output**: `steps-execution/step2-triage/surviving_startups.json`

#### 2. Intelligent Ranking (Stage 3)
Evaluate and score surviving leads:
```bash
# Run in local simulator mode (default, no API key needed)
npm run rank

# Or run with the active live Gemini agent
export GEMINI_API_KEY="your-gemini-api-key"
npm run rank
```
* **Input**: `steps-execution/step2-triage/surviving_startups.json`
* **Output**: `steps-execution/step3-ranking/ranked_startups.json`

#### 3. Deep Research & Report Compilation (Stage 4)
Synthesize the research and generate the final partner-ready investment report:
```bash
npm run research
```
* **Input**: `steps-execution/step3-ranking/ranked_startups.json`
* **Output**: `steps-execution/step4-deep-research/qualified_investment_ready.md`

---

## 📂 Project Structure

```text
├── agents/
│   ├── ThesisBuilderAgent.md       # Strategic thesis generator prompt blueprint
│   ├── EvaluationAgent.md          # Stage 3 Structured Output scoring prompt
│   ├── BrowserResearchAgent.md     # Stage 4 Headless Web Research prompt
│   └── FinancialScraperAgent.md    # Stage 5 Cap Table & Metrics scraper prompt
├── src/
│   ├── run_triage.js               # Programmatic high-volume CSV triager
│   ├── run_ranking.js              # Intelligent rating engine (Dual-Mode)
│   └── run_deep_research.js        # Objective reporting compiler
├── steps-execution/
│   ├── step1-strategy/
│   │   └── thesis_config.json      # Dynamic thesis and exclusion strategy
│   └── step2-triage/
│       └── Combined_Startup_Master_Data.csv # Generic mock input dataset
├── package.json
└── README.md
```

---

## 📄 License
This project is open-source and available under the MIT License.
