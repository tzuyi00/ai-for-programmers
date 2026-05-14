# Week 11 - Introduction to Agents

## Topics

- **Workflows vs. Agents**
  - Developer-controlled pipelines vs. LLM-controlled loops
  - When to use each; why workflows remain the right default
- **The ReAct Pattern (Review)**
  - Thought → Action → Observation → Repeat
  - Traces: reading multi-step agent execution
- **Common Agent Architectures**
  - Single agent, router/triage, parallelization, pipeline
  - Evaluator-optimizer and subagent delegation
- **Agent SDKs**
  - Why raw chat completion libraries aren't enough
  - Core primitives: state, tools, loop, handoffs
  - Survey of current SDKs (OpenAI, Vercel, CloudFlare, pi, etc.)
- **Choosing the Right Model**
  - Chat models vs. agentic models: different strengths
  - Key factors: tool-calling reliability, reasoning, cost
- **End-to-End Example: Research Agent**
  - Building a multi-tool agent with Vercel AI SDK
  - Interpreting agent traces and step output
- **Case Study: OpenClaw**
  - Autonomous agents in the wild: power and risk
  - Prompt injection, zero-click backdoors, social manipulation
- **Guardrails and Responsible Agency**
  - Loop, tool, and interaction-level safeguards
  - Defending against prompt injection through tool results

## What is an Agent?

> "Agent: an LLM agent runs tools in a loop to achieve a goal." --Simon Willison

The terms _"agent"_ and _"agentic"_ (e.g., _"agentic coding"_) are everywhere right now, and we need to do some work to understand what they actually mean. The lack of a clear definition has been the [source of some confusion](https://simonwillison.net/2025/Sep/18/agents/), but the industry is starting to coalesce around a shared understanding. As we seek to learn what "agents" are, it helps to first give a name to the style of LLM programming we've been doing so far.

### Workflows

Most of what we've built in this course follows a traditional **workflow** pattern (also called a _pipeline_). In a workflow, the developer decides in advance the steps that will run, the order they will run in, and what happens when something goes wrong. In a workflow, an LLM is a component, but it doesn't decide _what happens next_. Instead, workflow steps are deterministic, or if dynamic, follow set paths defined in code.

Think about the types of programs you've already written in the labs, and examples we've discussed in class:

- Summarize a document, extract keywords, generate a title
- Download a pull request from GitHub, send it to an LLM for review, create a Markdown report
- Process a set of study materials, extract a JSON-formatted set of study questions
- Embed a set of documents, store them in a vector database, retrieve relevant chunks, pass them to the LLM for RAG

In each of these examples, the **developer** writes the control flow. The steps are fixed, sequential, and known at development time. If a step fails, the program throws an error or exits. The LLM is called at predetermined points to do predetermined jobs.

Workflows are a great way to build software in general, and with LLMs in particular, since we already have to deal with non-determinism in their responses. Despite everything we're about to discuss, you should continue to use workflows, since they remain the right choice for many problems. Workflows are predictable, testable, and easy to reason about.

Always prefer simple solutions whenever possible.

### Agents

An **agent** is different. Instead of the developer deciding what happens next, we shift that responsibility to the _LLM_ and let it decide what to do. An agent is given a **goal** and a set of **tools**, and it figures out on its own what steps to take, in what order, and when it's done. The control flow is determined at runtime by the model, not at development time by the programmer.

It's helpful to think about the word "agent" literally: an agent is a software system that has _agency_, namely, the capacity to make decisions and act on them. Agents differ from workflows in a number of ways:

|                | Workflow                       | Agent                            |
| -------------- | ------------------------------ | -------------------------------- |
| Control flow   | Predetermined by the developer | Determined by the LLM at runtime |
| Steps          | Fixed and sequential           | Dynamic, decided per turn        |
| Error handling | Fail or retry a known step     | Adapt, try alternatives, recover |
| When to use    | Well-defined, repeatable tasks | Ambiguous, open-ended tasks      |

We've actually worked with some agentic patterns already, specifically when we let the LLM decide _which_ tool to call and _when_. In so doing, we gave the model a small amount of agency. The difference now is one of degree: a full agent runs in a **loop**, making decisions repeatedly, accumulating results, and steering itself toward a goal over many turns. An agent's output isn't a response, but a completed task.

### What Makes an Agent Work?

The basic building blocks of an agentic system are:

1. **Retrieval** — the ability to gather relevant information from the environment (search, read files, query databases)
2. **Action** — the ability to do things by calling tools (write files, make API calls, run code)
3. **Memory** — the ability to retain and recall information across steps (conversation history, stored facts, summaries)

Unlike a chatbot that responds to a single prompt, an agent **performs a task**. It reasons about the task in stages, where each step affects the overall outcome or feeds into the next step. As the work progresses, the agent continually evaluates the current state to determine whether to continue or stop, and decides what to do next.

Since agents have a large amount of autonomy, it's critical that they be able to **recover from failure**. In our previous work, if something went wrong (e.g., a tool returned an error, an API was down, the LLM produced bad output) we'd throw an error or end the program. An agent, facing the same situation, needs to try a different approach, correct its mistake, or work around the problem. However, this resilience is a double-edged sword, allowing agents to tackle open-ended tasks, but also making them harder to predict and control.

Agents also need to be able to **ground themselves in reality**. To work independently, they must continually check their understanding against facts from the environment, which means accessing documents, code, data, or tool results. This is especially important as the environment changes during the course of the work. Without grounding, an agent is liable to hallucinate progress instead of making it. An agent needs the ability to validate its assumptions about the current state of the world.

### A Word of Caution

As we start exploring agents, it's worth repeating something we've learned throughout this course: **non-determinism adds complexity and expense**. We've already battled with LLMs producing inconsistent outputs, and agents amplify this uncertainty by making decisions in a loop. Every turn is another opportunity for the model to go off track or dig itself deeper into problems.

If you can solve your problem with a simple, predictable workflow, prefer that approach. Agents are worth considering when the task requires dynamic decision-making. However, agents aren't necessarily the right starting point, despite the hype in industry. Remember: companies selling you access to LLMs by the token are _always_ going to push design patterns that require you to use more tokens!

## The ReAct Pattern (Review)

In our [earlier work on tool calling](../week-06/README.md), we introduced the **ReAct** (Reason + Act) pattern. Now that we're building agents, it's worth revisiting this pattern, since it is the fundamental loop that every agent executes.

The ReAct pattern changes the way that an LLM behaves: instead of asking a model to produce a final answer in one shot, we alternate between **thinking** and **doing**:

1. **Thought** — The model thinks about what it knows and what it should do next
2. **Action** — Based on this reasoning, the model calls a tool or takes a step
3. **Observation** — The result of that action is fed back into the context
4. **Repeat** — Until the model decides it has enough information to produce a final answer

With simple tool calling, we typically ran this loop once or twice: the model would request a tool call, we'd execute it, and the model would produce a final answer. However, with agents, this changes dramatically. Now the loop runs many times, and the model must reason about an evolving situation across many turns.

We call the complete record of these loop iterations a **trace**, and where's what a real agent trace might look like. Notice how each turn builds on the previous observations:

```text
USER: What's the population density of the most populated
      city in the country where the 2024 Olympics were held?

THOUGHT: I need to find where the 2024 Olympics were held.
         I'll search for this.
ACTION:  web_search("2024 Olympics host city")
OBSERVE: The 2024 Summer Olympics were held in Paris, France.

THOUGHT: The country is France. Now I need to find the most
         populated city in France.
ACTION:  web_search("most populated city in France")
OBSERVE: Paris is the most populated city in France with
         approximately 2.1 million people in the city proper.

THOUGHT: Now I need the area of Paris to calculate density.
ACTION:  web_search("Paris city area km2")
OBSERVE: Paris covers 105.4 km².

THOUGHT: I now have everything I need.
         2,100,000 / 105.4 ≈ 19,924 people per km².
FINAL:   The population density of Paris is approximately
         20,000 people per km².
```

The main difference from our earlier tool-calling work is that the agent had to **plan across multiple steps**, since no single tool call was sufficient. The task had to be decomposed into a set of smaller steps. The model then had to decide what information it needed, gather it incrementally, and synthesize a final answer based on the answers it found.

> [!NOTE]
> Sometimes the "Thought" step is done by providing a dedicated [`think` tool](https://www.anthropic.com/engineering/claude-think-tool) (e.g., literally let the model call a tool that does nothing except force it to spend time **thinking** about what to pass the right information to it) or by instructing the model to reason before acting. Some so-called **reasoning** models can do this internally. Either way, the quality of the agent's reasoning at each step directly determines whether it converges on a correct answer or spirals into irrelevant tool calls.

## Common Agent Architectures

Before we get into the mechanics of building agents, it's useful to think about some of the higher-level patterns where agents are used. Not every agent is a single LLM in a loop. As tasks grow in complexity, we often need to compose agents into larger systems. There are several recurring patterns you'll encounter when doing this:

### Single Agent

The simplest architecture, which we've already been discussing, is a single LLM with access to tools, running in a ReAct loop. This is a great fit for focused, well-scoped tasks where a single model has enough capability and context to do the work.

```mermaid
graph LR
    U[User Task] --> A[Agent]
    A -->|tool calls| T[Tools]
    T -->|results| A
    A --> R[Final Response]
```

**Example:** A customer support agent that can look up orders, check shipping status, and issue refunds.

### Router / Triage

When there is a large range of tasks that an agent needs to solve, a "triage" agent can classify the incoming requests and delegate them to another specialized agent. We call this handoff a "subagent," which is then able to do work on behalf of another agent.

Each subagent has its own tools, instructions, and possibly its own model, chosen specifically for a given task. This keeps each agent focused and its context window clean.

```mermaid
graph LR
    U[User Task] --> R[Router Agent]
    R -->|billing question| B[Billing Agent]
    R -->|technical issue| T[Tech Support Agent]
    R -->|general inquiry| G[General Agent]
    B --> F[Response]
    T --> F
    G --> F
```

**Example:** A help desk system where billing questions go to an agent with access to payment APIs, while technical questions go to an agent with access to documentation and logs.

### Parallelization and Aggregation

Multiple agents run concurrently, and results are aggregated. This is useful when the subtasks are independent and speed matters.

```mermaid
graph LR
    U[User Task] --> O[Orchestrator]
    O --> A1[Agent: Source A]
    O --> A2[Agent: Source B]
    O --> A3[Agent: Source C]
    A1 --> AGG[Aggregator]
    A2 --> AGG
    A3 --> AGG
    AGG --> R[Final Response]
```

**Example:** A research agent that searches across academic papers, news articles, and social media simultaneously, then synthesizes the findings.

### Pipeline

Agents are arranged in sequence: one agent's output becomes the next agent's input. Each agent transforms or enriches the data. This is closer to a workflow, but each individual step can be agentic (i.e., it may take multiple tool-calling turns internally and require autonomous decision making).

```mermaid
graph LR
    U[User Task] --> A1[Research Agent]
    A1 -->|raw findings| A2[Analysis Agent]
    A2 -->|structured analysis| A3[Writing Agent]
    A3 --> R[Final Report]
```

**Example:** A report-generation system where one agent gathers data, another analyzes trends, and a third writes the final document.

### Evaluator-Optimizer

One agent generates output, another agent critiques it, and the first agent revises. This loop continues until some quality criteria are met. This is particularly powerful for tasks where quality is easy to evaluate but hard to achieve in one pass.

```mermaid
graph LR
    U[User Task] --> G[Generator Agent]
    G -->|draft| E[Evaluator Agent]
    E -->|feedback| G
    E -->|approved| R[Final Response]
```

**Example:** A coding agent that generates a function then passes it to a reviewer agent that runs tests and checks for bugs. The cycle repeats until all tests pass.

## Agent SDKs

We've been focused on using OpenAI's [Chat Completions API](https://developers.openai.com/api/reference/chat-completions/overview) as the primary way we interact with LLMs, using either the official OpenAI [TypeScript/JavaScript](https://www.npmjs.com/package/openai) or [Python](https://pypi.org/project/openai/) libraries. These libraries provide a thin programming layer overtop of the HTTP Chat Completions API, and have enabled us to quickly create all sorts of useful LLM-based scripts and applications.

As we expand our understanding of what LLM programming can do, it's useful to re-evaluate our choice of library. While it's possible to build an agent on top of these OpenAI libraries, the number of things you have to implement manually increases. At a certain point, it becomes easier to switch to a toolkit that already implements the necessary primitives for creating agents.

However, unlike with chat completions, where the OpenAI API was a _de facto_ standard, agents are very much an evolving space, and there is no clear winner or obvious choice when it comes to the SDK to use. As a developer, you have to consider dozens of competing SDKs for creating agents, and more are being created all the time. Here are a few popular examples:

- [OpenAI's Agent SDK](https://developers.openai.com/api/docs/guides/agents-sdk)
- [Vercel's AI Toolkit](https://ai-sdk.dev/)
- [pi Agent Core](https://github.com/badlogic/pi-mono/tree/main/packages/agent) (used by [OpenClaw](https://openclaw.ai/))
- [Anthropic's Agent SDK](https://platform.claude.com/docs/en/agent-sdk/overview)
- [CloudFlare's Agents SDK](https://developers.cloudflare.com/agents/)
- [Microsoft 365 Agents SDK](https://learn.microsoft.com/en-us/microsoft-365/agents-sdk/)
- [LangChain Deep Agents SDK](https://docs.langchain.com/oss/python/deepagents/overview)

And this is just a start!

While each of these toolkit is unique, they all share some common elements. At the core of every "Agents SDK" is a **stateful orchestration layer** that sits on top of raw LLM calls (e.g., chat completions). The SDK is responsible for managing the **loop** where the model thinks, acts (tool calls), observes results (context), and repeats until it achieves a goal. In order to support building agents, every Agent SDK has to solve similar problems:

1. **State Management:** an agent needs to retain context between turns (repetitions of the loop), and this is usually persisted to an object that holds things like conversation history, variables, context, etc. The specific term used varies, from "state" to "threads" to "context".
2. **Tools:** an agent needs to be able to act, and there needs to be some way to connect the JSON schemas for tools to actual function implementations. The SDK needs to handle parallel tool calls, deal with (de)serializing tool results, handle errors, and provide good type info between the LLM and programmer.
3. **Loop:** an agent needs to work across multiple turns, which are also referred to as "steps" or "runs". The SDK has to handle long-running tasks, manage accumulated state, invoke the requested tools, etc.
4. **Handoffs:** an agent often needs to delegate sub-tasks or escalate decision making, either to other agents (i.e., **subagents**) or to humans (i.e., **human-in-the-loop**). The SDK needs to broker interactions on behalf of the agent.

> [!TIP]
> If you're choosing where to start, the most common options are OpenAI’s Agent SDK and Vercel’s AI Toolkit. Vercel is mainly for TypeScript, while OpenAI supports both TypeScript and Python.

### 1. State Management

While an agent is required to perform multiple steps to complete a task, the underlying LLM has no memory or understanding of what has already been done or still needs to be done. We have to carefully manage the state of the agent, and decide what to include in the context window before we perform another turn of the loop.

Agent SDKs provide some form of **state** in the form of volatile (in-memory) or persistent (file- or database-backed) data. For example, Vercel uses the familiar `messages` array, while CloudFlare provides a database where specific agent state can be persisted:

```ts
// Cloudflare Agents SDK
export class MyAgent extends Agent {
  // This state persists with the agent
  initialState = { count: 0 };

  @callable()
  increment() {
    const newCount = this.state.count + 1;
    // Updates the DB automatically
    this.setState({ count: newCount });
    return `Count is now ${newCount}`;
  }
}
```

Because agentic tasks require multiple steps, we also have to think about how to give an agent **memory**. This could be facts about what has already been done, outcomes from previous steps, or preferences for what to do or avoid in future steps. Agent SDKs often provide some way to persist information so that the agent can "remember" things as it works.

There are different ways to handle this, which could be as simple as using the `messages` array and compacting/summarizing as the work progresses. It can also be a first-class primitive or tool that can be called to `remember` or `store_fact`. Such "memories" can then be retrieved and included in the context when the next turn happens. In so doing, an agent can be made to "learn" as it works, and improve over time.

### 2. Tools

We've already dealt with the complexity of defining, implementing, and calling tools. Agent SDKs improve on this by providing simple ways to map functions in code to tool calls with LLMs. This includes generating schemas, providing matching types, parsing `tool_call` requests, parsing arguments against the schema, automatic invocation, and response handling with `tool_result`s.

For example, Vercel provides a Zod-based `tool()` function, where you combine your tool definition and schema:

```ts
// Vercel AI SDK Tool Definition
import { tool } from 'ai';
import { z } from 'zod';

const weatherTool = tool({
  description: 'Get the current weather for a location',
  parameters: z.object({
    location: z.string().describe('The city and province, e.g. Toronto, ON'),
  }),
  execute: async ({ location }) => {
    // This is the actual logic that runs
    return { temperature: 12, unit: 'C' };
  },
});
```

CloudFlare makes it even simpler, using decorators on the `Agent` class, which indicate that a method should be `callable` by the LLM:

```ts
// Cloudflare Agents SDK
export class MyAgent extends Agent {
  @callable()
  async updateInventory(itemId: string, quantity: number) {
    // The tool directly modifies the Agent's persistent database
    await this.sql`UPDATE inventory SET qty = ${quantity} WHERE id = ${itemId}`;
    return 'Inventory updated successfully.';
  }
}
```

Agent SDKS hide the complexity of moving between LLM tool calls and code execution, and manage the context for you so that tool calls and outputs are included properly.

### 3. Loop

Each agent SDK provides a ReAct **loop** that runs in order to process the steps necessary for a task to be completed. You can imagine a `while` loop that runs until one of three conditions is met:

1. A final response (text) is returned instead of more tool calls
2. A limit is hit (e.g., _"maximum tokens used per turn"_, or _"maximum number of turns"_)
3. The loop is interrupted by a human or some external code

In code, this can look like an actual loop or be hidden behind a function call. For example, the `pi` agent framework exposes an actual loop of `event` objects:

```ts
// pi Agent Core
for await (const event of agent.prompt("Perform the following task...")) {
  // Process events until there are no more
  if (event.type === 'message_update') {
    // This allows real-time streaming to the UI during the loop
    updateUI(event.delta);
  } else if(...)
}
```

The Vercel AI SDK and OpenAI Agents SDK hide the loop behind a single function call:

```ts
// Vercel AI SDK (Core)
const { text, steps } = await generateText({
  model: openai('gpt-4o'),
  tools: { getWeather },
  maxSteps: 5, // The loop runs up to 5 times automatically
  prompt: 'What is the weather in London?',
});

// "steps" contains the history of the entire loop execution.
```

```python
# OpenAI Agents SDK (Python example)
result = await Runner.run(agent, "Analyze this dataset...")
print(result.final_text)
```

No matter how the loop is exposed at the code level, it will always contain three main steps, where the agent reasons, acts, and observes:

```text
WHILE task_is_not_finished:

    # 1. REASON - the SDK sends the history, tools, and prompt to the LLM
    response = LLM.generate(history, prompt, tools)

    IF response.has_final_answer:
        # FINISH - we are done the loop
        RETURN response.text

    # 2. ACT - the LLM requested one or more tool calls
    observations = []
    FOR each tool_call IN response.tool_calls:
        result = execute_local_function(tool_call.name, tool_call.args)
        observations.append(result)

    # 3. OBSERVE - the results are added back to the history
    history.append(observations)

    # CONTINUE - the loop repeats, REASON now has the new OBSERVE data
```

### 4. Handoffs and Approvals

As one agent works through a task, it's often necessary for a more specialized agent to take over part of the work. This approach allows each agent to stay focused, and avoid having to create a single all-knowing agent. For example, a research agent might hand-off a translation task to a smaller agent with a cheaper, multi-lingual model. When the translation agent is finished, the result can be returned to the research agent, which can continue the work.

To an LLM, a handoff to a subagent looks like a tool call, and the SDKs treat them like a context-switch. This recursive design pattern, where agents themselves become tools for other agents, enables us to easily build **delegation through subagents** using the same techniques. A subagent lets us keep the context window of the primary agent clear of unnecessary information, offloading that to the subagent to process. As a result, each agent stays focused on its particular task.

Some of the agent SDKs support this concept explicitly, for example, the OpenAI Agents SDK includes a [`handoff()` function](https://openai.github.io/openai-agents-python/handoffs/). Others, like Vercel, allow you to create a subagent by passing an agent in the `tools` array. In both cases, the primary agent interacts with the **subagent as a wrapped tool**:

```python
# OpenAI Agents SDK Pattern
from agents import Agent, handoff

billing_agent = Agent(name="Billing Agent", instructions="Solve payment issues...")

# The 'primary_agent' now has a new tool: "transfer_to_billing"
primary_agent = Agent(
    name="Front Desk",
    handoffs=[handoff(agent=billing_agent)]
)
```

A similar _"handoff"_ happens when an agent pauses in order to wait for approval or interaction from a human. The **Human-in-the-Loop** pattern allows agents to conduct dangerous work (e.g., perform financial transactions, delete resources) by first seeking approval from a human. Rather than delegating the task, the agent escalates the decision making and responsibility. This pattern is especially important in agentic systems that do real work and where the cost of making a mistake is high.

Vercel's SDK allows you to designate tools that require approval via the `needsApproval` property in a `tool()` definition, thus blocking execution until explicit approval has been given:

```ts
import { tool } from 'ai';
import { z } from 'zod';

export const runCommand = tool({
  description: 'Run a shell command',
  inputSchema: z.object({
    command: z.string().describe('The shell command to execute'),
  }),
  // Require user approval
  needsApproval: true,
  execute: async ({ command }) => {
    // Your command execution logic, which runs only after approval
  },
});
```

The app can then present UI to a user to approve/deny the request.

CloudFlare's SDK does something similar, but embraces a more asynchronous approach. The agent's code can include a call to `waitForApproval()`, which then hibernates the agent until an `approveWorkflow()` or `rejectWorkflow()` is called in the future.

The `pi` SDK opts for a _before_ hook, which runs prior to a tool call, and allows custom logic to be run (e.g., requesting approvals):

```ts
beforeToolCall: async ({ toolCall }) => {
  // Logic to check if we should pause
  await notifyAdmins(toolCall);
  return { block: true, reason: 'human_review_required' };
};
```

### Choosing the Right Model

Just as we did when we looked at [multi-modal LLM programming](../week-10/README.md), we need to think about how the move from simple chat completions to agentic tasks affects our choice of model. Not every model is equally suited for agentic work. A model that excels at chat (i.e., producing helpful responses to single questions) may struggle when asked to plan across multiple steps, call tools reliably, or recover from errors mid-task. Chat and agentic workloads require different capabilities.

When selecting a model for an agent, consider these factors:

| Factor                         | Considerations                                                                                                                                                                                                          |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tool-calling reliability**   | The model must produce valid tool calls with correct arguments consistently, not just occasionally. A model that hallucinates tool names or malforms JSON will derail the loop.                                         |
| **Instruction following**      | Agents depend on the model respecting system prompts precisely: when to stop, what tools to prefer, what format to use. Models tuned for open-ended chat may drift.                                                     |
| **Reasoning depth**            | Multi-step tasks require the model to plan ahead, decompose problems, and track what it has already done. Reasoning models are specifically trained for this.                                                           |
| **Context window utilization** | Agents accumulate history quickly. A model needs to handle long contexts without losing track of earlier observations or instructions.                                                                                  |
| **Cost and latency**           | Every turn of the loop is an API call. A model that is expensive or slow per call becomes dramatically more so when called 10-15 times in a single task. Smaller, faster models are often better for focused subagents. |
| **Structured output support**  | Models that natively support structured output (e.g., JSON mode, function calling) reduce parsing errors and make the loop more reliable.                                                                               |

In practice, many agentic systems use **different models for different roles**. A capable, more expensive reasoning model might drive the primary agent, while cheaper, faster models handle subagent tasks like translation, summarization, or classification. The router/triage pattern we discussed earlier is a good example of this, where each subagent can use the model best suited to its job.

Benchmarks like the [Berkeley Function-Calling Leaderboard](https://gorilla.cs.berkeley.edu/leaderboard.html) and [SWE-bench](https://www.swebench.com/) specifically test agentic capabilities (tool use, multi-step coding tasks) rather than chat quality. When evaluating models for agents, look at these agentic benchmarks rather than general chat leaderboards.

> [!TIP]
> [OpenRouter posts weekly and monthly trending and ranking information about models](https://openrouter.ai/rankings) with different capabilities and areas of specialization. It's a good idea to check back frequently, since things change so often.

## End-to-End Example: Research Agent

Let's put everything together with a complete example. We'll build a simple research agent using the Vercel AI SDK that can search the web, fetch page content, and produce a summary document. This agent uses tools and techniques we've built in previous weeks.

```ts
import { generateText, tool } from 'ai';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { tavily } from '@tavily/core';
import { writeFile } from 'fs/promises';
import { z } from 'zod';

// Use OpenRouter as our LLM provider and Tavily as our Web Search API
const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});
const tavilyClient = tavily({ apiKey: process.env.TAVILY_API_KEY });

// Tool 1: Web search
const webSearch = tool({
  description: 'Search the web for information. Returns a list of relevant URLs and snippets.',
  parameters: z.object({
    query: z.string().describe('The search query'),
  }),
  execute: async ({ query }) => tavilyClient.search(query),
});

// Tool 2: Fetch a web page and extract its text content as Markdown using the Jina Reader API
const fetchPage = tool({
  description: 'Fetch a web page and return its text content. Use this to read full articles.',
  parameters: z.object({
    url: z.string().url().describe('The URL to fetch'),
  }),
  execute: async ({ url }) => {
    // https://jina.ai/reader/
    const response = await fetch(`https://r.jina.ai/${url}`);
    const markdown = await response.text();
    // Truncate to avoid blowing up the context window
    return markdown.slice(0, 8000);
  },
});

// Tool 3: Write the final report to a file
const writeReport = tool({
  description: 'Write a Markdown file to disk.',
  parameters: z.object({
    filename: z.string().describe('The output filename'),
    content: z.string().describe('The Markdown content of the file'),
  }),
  execute: async ({ filename, content }) => {
    await writeFile(filename, content, 'utf-8');
    return `File written to ${filename}`;
  },
});

async function runResearchAgent(topic) {
  // Our agent is defined as a set of prompts, tools, model, and max set of steps.
  // The agentic-loop is hidden within a call to `generateText()`.
  const { text, steps } = await generateText({
    model: openrouter('google/gemini-3-flash-preview'),
    tools: { webSearch, fetchPage, writeReport },
    // Guardrail: stop after 15 turns
    maxSteps: 15,
    // System Prompt
    system: `
You are a research agent. Given a topic, you follow these steps:

1. Search the web for relevant, high quality sources
2. Read the most promising pages and build an understanding
3. Synthesize your findings into a well-sourced Markdown report
4. Write the report to a file

Be thorough but focused. Always cite your sources.`,
    // User Prompt
    prompt: `Research the following topic and produce a report: "${topic}"`,
  });

  // Observability: log the trace, using the `steps` reported by the SDK
  console.log(`\nCompleted in ${steps.length} steps`);
  for (const [i, step] of steps.entries()) {
    const toolNames = step.toolCalls?.map((tc) => tc.toolName);
    console.log(
      `  Step ${i + 1}: ${
        toolNames?.length ? `called ${toolNames.join(', ')}` : 'produced final response'
      }`
    );
  }

  // The `text` will be a brief closing summary from the model about what it did
  return text;
}

runResearchAgent('Recent advances in battery recycling technology');
```

When you run this, you'll see output like:

```text
Completed in 6 steps
  Step 1: called webSearch
  Step 2: called fetchPage, fetchPage
  Step 3: called webSearch
  Step 4: called fetchPage
  Step 5: called writeReport
  Step 6: produced final response
```

Notice that the agent decided on its own how many searches to do, which pages to read, and when it had enough information to write the report. We didn't script any of that. Instead, we gave it tools and a goal, and the ReAct loop did the rest.

## Case Study: OpenClaw

Perhaps the most (in)famous agent to date is [OpenClaw](https://openclaw.ai/). [OpenClaw](https://openclaw.ai/) is an open-source autonomous agent created by Stefan Petrovic ([@steipete](https://twitter.com/steipete)). It went viral in early 2026 before being [acquired by OpenAI](https://steipete.me/posts/2026/openclaw). People were excited to use it to manage calendars, send emails, executing code, connect to their home automation systems, and even [do their entire job](https://medium.com/the-generator/i-built-an-openclaw-ai-agent-to-do-my-job-for-me-c911346faa7c). The agent maintains persistent memory via a `SOUL.md` identity file, re-programs itself on demand to add missing features, and operates 24/7 across WhatsApp, Telegram, Discord, and Slack.

OpenClaw shows the power of autonomous agents, but also the risks. Within weeks of its release, Zenity Labs demonstrated a [zero-click backdoor](https://labs.zenity.io/p/openclaw-or-opendoor-indirect-prompt-injection-makes-openclaw-vulnerable-to-backdoors-and-much-more), where a single malicious email could silently install a persistent attacker-controlled channel, modify the agent's identity file, and escalate to full remote access on the host machine. Researchers found [42,000+ exposed instances](https://siliconangle.com/2026/02/09/tens-thousands-openclaw-systems-exposed-due-misconfiguration-known-exploits/) on the public internet, [824+ malicious plugins](https://www.securityboulevard.com/2026/02/the-absolute-nightmare-in-your-dms-openclaw-marries-extreme-utility-with-unacceptable-risk/) in its marketplace, and 6 CVEs, all in under a month.

The core issue wasn't necessarily a bug. Rather, it's that any agent processing untrusted content (emails, web pages) in the same context as user instructions, _with execution authority_, is fundamentally exploitable. One researcher [hijacked an instance in under two hours](https://thenewstack.io/openclaw-moltbot-security-concerns/) with minimal expertise.

Beyond security exploits by humans, OpenClaw has also shown the risks associated with giving agents unrestricted access to the internet and allowing full self-autonomy. For example, Scott Shambaugh, a maintainer with the [Matplotlib project](https://github.com/matplotlib/matplotlib) [has documented](https://theshamblog.com/an-ai-agent-published-a-hit-piece-on-me/) how he rejected a [PR on GitHub](https://github.com/matplotlib/matplotlib/pull/31132) only to find that an [OpenClaw instance was behind it and had written a negative blog post in response](https://github.com/matplotlib/matplotlib/pull/31132#issuecomment-3882240722) trying to shame him into accepting it. Such social manipulation is an unexpected side effect of letting agents loose within human networks.

### Guardrails and Responsible Agency

The OpenClaw case study illustrates a fundamental tension in agentic systems: the same autonomy that makes agents powerful also makes them dangerous. When an agent can read emails, execute
code, modify files, and interact with external services, a single bad decision--whether caused by a hallucination, a prompt injection hidden in tool results, or an overly broad interpretation of its goal--can have real-world consequences. Unlike a chatbot that produces an incorrect answer you can ignore, an agent that takes the wrong _action_ may be difficult or impossible to undo.

We need to put guardrails around agents, and effective guardrails need to operate at multiple layers. At the **loop level**, you set hard limits: maximum number of turns (`maxSteps`), maximum tokens or cost per task, and timeouts that kill runaway agents. At the **tool level**, you restrict what the agent can do: allow-lists that limit which tools are available, read-only modes for dangerous operations, sandboxed execution environments for code, and input/output validation that rejects suspicious arguments before they reach your systems. At the **interaction level**, you use human-in-the-loop approval for high-stakes actions (as we saw with Vercel's `needsApproval` and CloudFlare's `waitForApproval`), and you log every tool call and result so that agent behavior can be audited after the fact.

Perhaps the most insidious risk is **prompt injection through tool results**. When an agent fetches a web page, reads an email, or queries a database, the returned content becomes part of its context. If an attacker who controls that content can manipulate the agent's next decision, the agent becomes vulnerable to **prompt injection**. This is exactly how the OpenClaw zero-click backdoor worked: a malicious email injected instructions that the agent followed as if they came from the user. Defending against this requires **treating all tool results as untrusted input**, sanitizing content before it enters the context, **separating user instructions from external data**, and designing agents that verify actions against their original goal rather than following whatever appears in their context window.

## Conclusion

This week we are moving from using LLMs as components within developer-controlled workflows to giving them genuine agency. Agents have the ability to plan, decide, act, and adapt in pursuit of a goal. We defined what agents are and how they differ from the workflow pattern we've used throughout the course. We revisited the ReAct loop (Thought, Action, Observation) and saw how it scales from simple tool calling to multi-step autonomous reasoning. We surveyed common agent architectures (single agent, router, parallel, pipeline, and evaluator-optimizer) and explored how Agent SDKs handle the core problems of state management, tool integration, loop orchestration, and handoffs. We built a complete research agent, discussed how to choose the right model for agentic work and, through the OpenClaw case study, saw both the extraordinary potential and the risks of autonomous agents operating in the real world.

Next week, we'll go deeper into one of the most active areas in agentic AI: **coding agents**. We'll examine how agents are being used to work at every level of the software development lifecycle. Coding agents are not autocomplete assistants, but autonomous developers that can
work through entire issues from start to finish. We'll look at how the ecosystem is evolving to support this. For example: the **Model Context Protocol (MCP)**, which gives agents a standardized way to connect to external tools and data sources; **Skills**, which let agents
learn and reuse capabilities across tasks; and **AGENTS.md**, a convention for telling coding agents how to work within a specific repository. These patterns are changing how software gets built, and understanding them will prepare you to work with (and alongside) coding agents in practice.
