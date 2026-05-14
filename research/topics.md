# Research Topics

## Overview

The following topics and presentation slots are available this term. If you have a different topic you wish to research and present, please speak with your professor for consideration.

Please see topic and date assignments for your section: [AIP444 NSA](./section-nsa.md), [AIP444 NSB](./sections-nsb.md)

### Week 4 Presentations (Reflecting Weeks 1 & 2: Architecture & APIs)

**Topic A: The "Attention" Mechanism Visualized**

- **Category:** Deep Dive / Research
- **Description:** A technical explanation of the "Self-Attention" mechanism in Transformers. Move beyond the high-level "it predicts the next word" to explain how the model assigns weights to relationships between tokens (e.g., how "bank" attends to "river" vs. "money").
- **Key Angle:** Why does the "Context Window" exist? (The quadratic cost of attention).

**Topic B: The Context Window Dilemma: Sliding Windows vs. Long Context**

- **Category:** Comparative Analysis
- **Description:** Compare strategies for handling conversations that exceed the model's context limit. Analyze the "Sliding Window" approach (dropping old messages) vs. "Summarization" (compressing history) vs. paying for massive context windows (1M+ tokens).
- **Key Angle:** The "Lost in the Middle" phenomenon—why massive context windows aren't a magic bullet for recall.

---

### Week 5 Presentations (Reflecting Prompt Engineering)

**Topic A: Inside "Reasoning" Models: How models like o1 and R1 Work**

- **Category:** Emerging Research
- **Description:** Analyze the shift from "Training-Time Compute" to "Test-Time Compute." Explain how models like OpenAI o1 and DeepSeek R1 use hidden chains of thought and reinforcement learning to "think" before they speak.
- **Key Angle:** How does programming for a reasoning model differ from a standard model? (e.g., why system prompts matter less, why "don't think" instructions fail).

**Topic B: Advanced Prompt Engineering: Proven Methodologies**

- **Category:** Applied Prompt Strategies
- **Description:** Investigate and demonstrate foundational prompt engineering techniques that have been empirically proven to improve model performance. Specifically research and explain the mechanics of techniques like **Few-Shot Prompting** **Chain-of-Thought (CoT)**, **Self-Consistency**, **Tree of Thoughts (ToT)**, etc (you are not limited to this list).
- **Key Angle:** Comparative Efficacy: How do these techniques differ in their approach to breaking down logic? Analyze the trade-offs between accuracy and token usage/latency (e.g., when is the complexity of Tree of Thoughts actually necessary vs. simple Few-Shot?).

---

### Week 6 Presentations (Reflecting Code-as-Text)

**Topic A: The Rise of CLI Agents like Claude Code**

- **Category:** Tool Spotlight
- **Description:** A look at the newest wave of "Headless" developer tools that live in the terminal (e.g., Anthropic's `claude-code`). Contrast this workflow with the IDE-based workflow (Copilot).
- **Key Angle:** The security and permission implications of giving an AI agent direct access to your terminal and shell commands.

**Topic B: Repo-Level Context: How AI "Sees" Your Project**

- **Category:** Deep Dive
- **Description:** How do tools like Cursor or Copilot know about a function in a file you haven't opened? Explore the architecture of repo map generation, AST (Abstract Syntax Tree) parsing, and local indexing strategies used to feed relevant code context to the LLM.
- **Key Angle:** Why "RAG for Code" is harder than "RAG for Text" (dependency graphs vs. semantic similarity).

---

### Week 7 Presentations (Reflecting Structured Output)

**Topic A: Resilient Parsing: Building Self-Correcting Validation Loops**

- **Category:** Advanced Engineering Patterns
- **Description:** Move beyond simple "pass/fail" validation. Research the architectural pattern of catching Zod/Pydantic validation errors (e.g., "Field 'price' must be a number, received string") and programmatically feeding those specific error messages back to the LLM in a retry loop. Explore how to implement automatic "re-prompting" to fix malformed data.
- **Key Angle:** Automating the "Human in the Loop." How can we turn a programmatic exception (a stack trace or validation error) into a constructive prompt that guides the model to fix its own mistakes without user intervention?

**Topic B: Constrained Decoding: How LLMs are Forced to Speak JSON**

- **Category:** Technical Deep Dive
- **Description:** Explore the underlying technology that allows probabilistic models to output deterministic formats. Research concepts like **Context-Free Grammars (CFGs)**, **Finite State Machines (FSMs)** in token generation, and **logit masking**. Explain how engines (like OpenAI's Structured Outputs) prevent the model from selecting a token that would break the JSON syntax.
- **Key Angle:** The trade-off between Structure and Reasoning. Does forcing a model into a strict grammatical path reduce its ability to "think" creatively, or does it focus the model?
- ***

### Week 8 Presentations (Reflecting Tool Calling)

**Topic A: The Berkeley Function Calling Leaderboard**

- **Category:** Comparative Analysis / Research
- **Description:** Not all models are good at using tools. Present the findings from the Berkeley Function Calling Leaderboard. Which models hallucinate parameters? Which ones fail to detect when _not_ to call a tool?
- **Key Angle:** How to choose the right model specifically for agentic tasks (it might not be the smartest chat model).

**Topic B: Human-in-the-Loop Patterns**

- **Category:** Real-World Application
- **Description:** Designing the UX/UI for tool calling. When an LLM wants to execute a "dangerous" tool (like `refund_user` or `delete_file`), how do we interrupt the flow to get user confirmation?
- **Key Angle:** The state machine of an interrupted tool call: Request, Pause, Approve, Execute, Resume.

---

### Week 9 Presentations (Reflecting Evals)

**Topic A: Synthetic Data Generation for Evals**

- **Category:** Practical Application
- **Description:** The hardest part of testing is getting the test data. Demonstrate the technique of using a "Teacher" model to generate complex test cases and edge cases to evaluate a "Student" model (e.g., a smaller local model).
- **Key Angle:** Using AI to write the unit tests for your AI.

**Topic B: Reference-Free Evaluation (Hallucination Detection)**

- **Category:** Research / Deep Dive
- **Description:** How do we grade an answer when we don't have a "Golden Answer" key? Explore techniques like "Self-Consistency" (asking 5 times and checking agreement) or checking against a knowledge base to detect hallucinations without a reference text.
- **Key Angle:** Measuring "faithfulness" vs. "correctness."

---

### Week 10 Presentations (Reflecting Context & Embeddings)

**Topic A: Late Interaction Models (ColBERT)**

- **Category:** Deep Dive / Research
- **Description:** Standard embeddings compress a whole document into one vector (losing nuance). Explain **ColBERT** and "Late Interaction" models, which keep vectors for _every token_ and match them at query time.
- **Key Angle:** Why Late Interaction offers better retrieval accuracy than standard embeddings, but at a higher storage cost.

**Topic B: Context Compression Techniques**

- **Category:** Emerging Research
- **Description:** When the prompt is too big, how do we shrink it? Compare techniques like removing non-essential tokens from the prompt before sending it to standard summarization, etc. What are some of the most effective ways to reduce token counts while maintaining information density?
- **Key Angle:** Optimizing the "Signal-to-Noise" ratio in your prompt to save money and improve attention.

---

### Week 11 Presentations (Reflecting RAG)

**Topic A: Reranking: The Secret Sauce of RAG**

- **Category:** Tool Spotlight / Architecture
- **Description:** Explain the "Two-Stage Retrieval" architecture. Why vector search (Stage 1) is good for speed but bad for precision, and how adding a "Cross-Encoder Reranker" (Stage 2, e.g., Cohere Rerank) dramatically improves results.
- **Key Angle:** Why you probably need a Reranker in production.

**Topic B: Agentic RAG (Self-RAG)**

- **Category:** Emerging Research
- **Description:** Moving beyond "Retrieve-then-Generate." Explore "Agentic RAG" where the model can decide _if_ it needs to search, _what_ to search for, and critique its own retrieved results (e.g., "This document didn't help, let me search again").
- **Key Angle:** Turning RAG into a loop rather than a straight line workflow.

---

### Week 12 Presentations (Reflecting Multi-Modal)

**Topic A: The PDF Dilemma: OCR vs. Vision**

- **Category:** Comparative Analysis / Practical
- **Description:** The most common RAG problem: parsing PDFs. Compare the "Text Extraction" approach (using OCR/PyPDF) vs. the "Vision" approach (converting PDF pages to images and feeding them to a Vision Model).
- **Key Angle:** The trade-off between token cost (high for images) and data loss (high for text extraction, especially with tables/charts).

**Topic B: Multimodal RAG (Indexing Images)**

- **Category:** Emerging Research
- **Description:** How do we search for images using text? Explain **CLIP** embeddings (Contrastive Language-Image Pre-Training) and how to build a RAG system that can retrieve charts, diagrams, or photos based on a user's question.
- **Key Angle:** Bridging the gap between pixel data and semantic meaning.

---

### Week 13 Presentations (Reflecting Agents)

**Topic A: Agent Memory Architectures**

- **Category:** Deep Dive
- **Description:** Standard context windows are "short-term memory." Explore agent memory architectures that give agents "long-term memory" by managing a database of facts that they can read/write to over weeks or months.
- **Key Angle:** How to make an agent "remember" you across different sessions.

**Topic B: Self-Correction and Reflection Loops**

- **Category:** Design Patterns
- **Description:** Why do coding agents work? They don't just write code; they run it, read the error message, and fix it. Analyze the "Reflection" pattern where an agent critiques its own output before showing it to the user.
- **Key Angle:** Error messages are not failures; they are prompts for the next step.

---

### Week 14 Presentations (Reflecting Advanced Agents)

**Topic A: Building Claude Skills**

- **Category:** Tool Spotlight / Practical
- **Description:** A practical look at extending Claude and other agents with Skills. How to write a Skill that allows the local Claude app to read your local log files or query your local SQLite database.
- **Key Angle:** The shift from "Chatting with the Cloud" to "AI interacting with my Local OS."

**Topic B: Swarm Intelligence & Multi-Agent Orchestration**

- **Category:** Emerging Research
- **Description:** Explore the concept of "Hand-offs" and "Sub-agents" in multi-agent systems. How does a "Triage Agent" hand off a task to a "Coding Agent" or a "Research Agent"?
- **Key Angle:** Designing the "Org Chart" for your AI agents.
