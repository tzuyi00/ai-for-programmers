# Lecture 1: Introduction, Philosophy, and The State of AI

## 1. Course Introduction & Logistics

### What is this course?

- **Focus:** This is a **programming course** focused on application development using Large Language Models (LLMs).
- **Scope:** It is **not** a data science course. We will not be training models, curating datasets, or studying the math behind deep learning. We will focus on _using_ existing models (like Claude, GPT-4, Gemini) to build software.
- **Environment:** The field is new and changing weekly. This is a "course of discovery."
- **Platform:** The course runs entirely on **GitHub**.
  - _Action Item:_ You must email the instructor your GitHub username to be added to the private repository.
  - _Prerequisite:_ You must be comfortable with **Git**. Version control is critical in AI programming because LLM outputs are non-deterministic, often requiring rollbacks and diff management.

### The "Cheating" Paradigm

- **Academic vs. Professional:** In most university courses, using AI is considered cheating. In this course, it is **mandatory**.
- **Historical Context:** The definition of "cheating" in programming changes over time:
  - _2011:_ Is using Autocomplete cheating?
  - _2014:_ Is copying from Stack Overflow cheating?
  - _2026:_ Is using AI cheating?
- **The Goal:** To develop "AI Fluency." You need to learn when it is appropriate to use these tools and when it is not.

## 2. The State of the Industry (Hype vs. Reality)

### From The CEO Perspective

Companies are aggressively pivoting to AI, often viewing it as a replacement for human labor or a mandatory skill.

- **Fiverr:** CEO warned that "AI is coming for your job" (specifically targeting freelancers/creatives).
- **Duolingo:** Rebranded as an "AI-first company."
- **Shopify:** CEO sent a memo (2025) outlining strict expectations:
  - Opting out of AI is not feasible.
  - Shopify will hire "AI-fluent" candidates.
  - AI usage will be a metric in performance reviews.
  - **Key Insight:** Learning AI is an "unobvious skill" because models are probabilistic (random) and emergent (capabilities are discovered, not designed). It requires extensive usage to master.

### The Job Market Anxiety

- **The Threat:** Anthropic's CEO claimed AI will write 90% of code soon. CIO Magazine stated demand for junior devs is softening.
- **The Counter-Argument:** AWS CEO stated replacing juniors is "dumb" and bad for long-term business (who becomes the senior dev?).
- **Historical Parallel:** In 2016, Geoffrey Hinton said we should stop training radiologists because AI would replace them in 5 years.
  - _Reality:_ We still have radiologists. Hospitals/Insurance require human accountability/liability.
- **Takeaway:** Be skeptical of claims made by people selling the technology.

### The User Perspective

Despite the hype, actual adoption of AI is complex.

- **Stack Overflow vs. Google Trends:** Stack Overflow traffic has plummeted (users asking AI instead), while AI search trends have spiked.
- **Usage Rates:** However, daily usage of GenAI in the US is only ~12-15%. It is not yet a universal tool.
- **Product Failure:** "AI in everything" (Windows 11 Start Menu, Office CoPilot) is often received poorly by users. It is often viewed as annoying or low-quality.
- **The Efficiency Paradox:**
  - Studies show AI saves only ~3% of time overall, or up to 30% on email, document use cases.
  - **Open Source Slowdown:** AI has made open source development _slower_ in some cases.
  - _Reason:_ It is faster to generate code/text, but it takes _longer_ for the reviewer to read and verify the massive amount of AI-generated content.

### The Economics of AI

- **Spending:** Big Tech (Oracle, Meta, Google, AWS, Microsoft) spent **$500–$750 Billion** on GenAI infrastructure in the last year.
  - _Comparison:_ The global telecom industry is $300B; Oil & Gas is $540B.
- **Revenue:** These companies have not yet figured out how to make this money back.
- **Cost to Users:** Pro tiers are expensive ($200–$2,000/month for advanced access), though basic API usage can be cheap.

## 3. "Slop" and Vibe Coding

### Vibe Coding

A term coined by Andrej Karpathy (ex-OpenAI, ex-Tesla) describing a new, careless style of programming:

- **Definition:** Writing code where you "give in to the vibes." You don't read the code, you don't check the diffs (changes), and you just copy-paste error messages back into the LLM until it works.
- **The Danger:** This works for weekend prototypes but is disastrous for production software.

### AI Slop

The "Word of the Year" for 2025. Refers to low-quality, unverified AI-generated content.

- **Examples of Failure:**
  - **CRA (Canada Revenue Agency):** Spent $18M on a chatbot ("Charlie") that gave wrong answers 66% of the time.
  - **The `rm -rf` Incident:** A user gave Claude access to their terminal; Claude deleted the entire hard drive while trying to fix a bug.
  - **Grok (Twitter/X):** Generated inappropriate/illegal images of real people because of a lack of guardrails.

**Course Objective:** We aim to move from away from "Vibe Coding" toward **AI Engineering**. We will use AI, but we will apply rigor, testing, and security best practices.

## 4. Course Assessment Structure

### Labs (Weekly) - 3% Each

- **Frequency:** Weekly, due Friday at midnight.
- **Grading:** Pass/Fail (Done/Not Done).
- **Purpose:** To encourage you to write code and experiment with the concepts immediately.

### Assignments (20% + 30%)

- Two major programming assignments (Mid-term and End-of-term).
- These integrate multiple concepts (e.g., prompting + function calling).

### Research Project (20%)

- **Reasoning:** The instructor cannot be the sole expert in a field changing this fast. Students must take ownership of learning new tools.
- **Components:**
  1. **Presentation:** In-class presentation on a specific AI topic/tool.
  2. **Paper:** A written report on the topic.

### GitHub Discussions

- Students are expected to share findings, errors, and "weird" LLM behaviors in the repo discussions.
- _Why?_ LLMs are non-deterministic. Your experience with a prompt might differ from your classmate's. Sharing knowledge is the only way to learn the "edges" of the technology.

## 5. Welcome Exercise: The Baseline Experiment

**Objective:** Compare the experience of coding with and without AI.

- **Part A (No AI):**
  - Choose a language you know best (e.g., Python).
  - Turn off **all** AI (Copilot, ChatGPT, etc.).
  - Write a function `formatDuration(seconds)` that outputs a human-readable string (e.g., "1 hour, 2 minutes and 5 seconds").
  - Time yourself.
- **Part B (All AI):**
  - Choose a language you **do not know** (e.g., Rust, Go, Elixir).
  - Use AI for **everything** (installing the compiler, writing the code, debugging).
  - Time yourself.
- **Deliverable:** A reflection comparing the two experiences.
- **Reward:** Submission unlocks your **API Key** (funded by Seneca) for use in the rest of the course.

## 6. Curriculum Roadmap (What we will learn)

1. **APIs & SDKs:** Moving away from the ChatGPT web interface. Writing code (Python/JS) that talks directly to model APIs. Understanding tokens and costs.
2. **Prompt Engineering:** Techniques to guide the model (Few-Shot Learning, Chain of Thought).
3. **Code & Review:** Learning to _read_ AI code (more important than writing it). Debugging hallucinations.
4. **Structured Outputs:** Forcing LLMs (which love unstructured text) to output valid **JSON**. This is essential for connecting AI to other software.
5. **Function Calling:** The bridge between AI and the real world. Allowing the LLM to "call" a function you wrote (e.g., to query a database or check the weather).
6. **Evals (Evaluations):** Writing "unit tests" for AI. Since models change and hallucinate, how do we programmatically prove our prompt is still working?
7. **Context Engineering & RAG:** Handling the "Context Window" (memory limit). Using **RAG (Retrieval Augmented Generation)** to search documents and feed relevant info to the AI.
8. **Multimodal Models:** Working with inputs/outputs beyond text: Images, Audio, and Video.
9. **Agents:** Creating loops where the AI has access to tools and permission to execute tasks autonomously (e.g., "Write tests, run them, fix the code, repeat until passing").
