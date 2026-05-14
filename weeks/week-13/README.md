# Week 13 - Extending Coding Agents with MCP and SKILLs

## Topics

- **Model Context Protocol (MCP)**
  - Why MCP exists: standardizing how agents connect to external systems
  - Client-server architecture: hosts, clients, and servers
  - Transport: stdio vs. Streamable HTTP
  - Initialization handshake and capability negotiation
- **Server Primitives**
  - Tools: standardized tool calling with discovery and execution
  - Resources: read-only context with URIs, MIME types, and subscriptions
  - Prompts: reusable parameterized templates for user-driven workflows
  - Control model: who controls what (model, application, user)
- **Client Primitives**
  - Sampling: servers requesting LLM completions through the client
  - Elicitation: servers requesting user input mid-operation
  - Roots: scoping server access to relevant directories
- **Using MCP with Codex**
  - Installing and configuring MCP servers
  - Example: Chrome DevTools MCP for browser automation
- **Agent Skills**
  - What skills are and how they differ from MCP
  - Progressive disclosure: discovery, activation, execution
  - The SKILL.md format: metadata, instructions, and bundled resources
  - Writing effective descriptions and instructions
  - Creating skills from real expertise
  - The cross-tool skills ecosystem

## Using MCP and Skills to Extend Coding Agents

[Last week](../week-12/README.md) we explored coding agents and how they use four core tools (i.e., file read, file write, file edit, and bash) to complete software development tasks autonomously. We saw how the combination of filesystem access and a terminal is remarkably powerful, and how test-driven development gives agents the feedback loop they need to verify their own work.

But in practice, developers quickly run into the limits of those four tools. A coding agent that can only read local files and run bash commands is isolated from the rest of the systems you work with every day: issue trackers, cloud services, databases, design tools, documentation platforms, browsers, and dozens of other things that are part of real software development. Eventually, you find yourself copying and pasting context into the agent's session, manually running commands on its behalf, or describing the output of tools it can't see. The agent is powerful within its sandbox, but the sandbox is limiting.

This week we look at two solutions the ecosystem has developed to address this problem, each approaching it from a different angle:

The **Model Context Protocol (MCP)** solves the _connectivity_ problem. It provides a standardized way for agents to connect to external tools and data sources through a universal client-server protocol. Instead of building custom integrations for every external system, developers and tool authors target MCP, and any compatible agent can use the result.

**Agent Skills** solve the _knowledge_ problem. Even when an agent has access to the right tools, it often doesn't know _how_ or _when_ to use them effectively for a specific context. Skills are portable packages of procedural knowledge that teach an agent how to handle specific tasks and workflows. They capture the expertise that would otherwise live only in a developer's head or scattered across internal documentation.

Together, MCP and Skills represent the current approach to making coding agents genuinely useful in professional environments. MCP gives agents the ability to reach into external systems; Skills give them the experience to know what to do with these new powers.

## Model Context Protocol

The [Model Context Protocol (MCP)](https://modelcontextprotocol.io/docs/getting-started/intro) was [originally created by Anthropic in 2024](https://www.anthropic.com/news/model-context-protocol). They released it in an attempt to standardize how agents connect to other systems, allowing models to overcome their isolation from real-world data. The specific problem Anthropic wanted to solve was how to enable an ecosystem of AI connectors without requiring each one to have its own custom implementation. MCP provides a universal interface and protocol for agents to connect to and use data sources and tools in existing systems.

The fact that Anthropic open-sourced the work and provided reference implementations led many other companies and developers to quickly adopt it. The initial excitement for MCP is hard to overstate, with many companies (and CEOs) announcing MCP implementations for their APIs and services. Suddenly, everyone had added support for MCP, including Fortune 500 companies like Google, CloudFlare, Microsoft, GE, NBC Universal, and many more.

## MCP Overview

MCP defines a way for AI applications to connect to external systems. It was originally meant to be used in application contexts like Claude Desktop or ChatGPT (e.g., user apps with LLM integration), but has since been used in much broader ways. Any AI application can use MCP to accomplish three main things:

1. Connect to data sources in order to provide more context
2. Discover and use new tools
3. Use pre-defined prompts (though this primitive has seen limited adoption in practice)

MCP hides the differences between external systems by providing a simple set of interfaces that work for any kind of data or tool. Developers target MCP instead of worrying about the details of connecting to backend services.

Imagine you are building an AI application that needs to retrieve data from files in cloud storage. Now imagine that you have to support Dropbox, Microsoft OneDrive, Google Drive, and a dozen other storage providers. Think of the code you have to write to make this work, all of it similar (e.g., read, write files) but also completely different and vendor-specific. Now imagine that there was a single API you could use instead, which could talk to each of these different vendors and harmonize their APIs into something generic. That simplification is the goal of MCP.

However, MCP does more than just paper-over similar services. It also provides AI with simplified ways to drive complex and diverse systems. By adding MCP to an application, you can quickly empower an AI model to work seamlessly between Google Calendar, GitHub Issues, and Figma design files. The surface area and differences between various data sources, tools, and APIs is reduced. The model's innate ability to understand things (e.g., calendar events, a GitHub Issue, a UI wireframe) is extended with the ability to make things happen.

Reading the list of things MCP provides, you might be thinking that tool calling, RAG, and other techniques we've used already support these same things. To understand the difference, we need to look at how MCP actually works on a technical level.

## MCP Design and Terminology

MCP is designed in a familiar client-server architecture. A **host** application (e.g., Claude Code, VSCode, OpenAI Codex, or something you build) creates **clients** in order to talk to remote **servers**. An [MCP Server](https://modelcontextprotocol.io/docs/learn/server-concepts) serves context data, exposes tools, and provides prompts through a standard API that [MCP Clients](https://modelcontextprotocol.io/docs/learn/client-concepts) know how to speak.

Host applications have tasks they need to achieve on behalf of a user or LLM, for example: retrieving documentation from a remote system or creating an item in a database. The MCP Servers handle the details of how the documents are actually queried or how to connect to the database and add new rows. Instead of including that logic into the application, we externalize it to an MCP Server.

> [!NOTE]
> MCP doesn't remove the complexity of connecting to third-party systems, it hides it. For example, a [company like Google can handle the details of working with its own APIs and services, then package it all in a standard interface with MCP](https://github.com/google/mcp).

The MCP Servers themselves are either run locally over `stdio` (i.e., piping between processes) or remotely over HTTP:

- **Stdio**: Standard I/O streams for direct process communication between local processes on the same machine. This means no network overhead, increasing performance.
- **Streamable HTTP**: Uses HTTP POST for client-to-server messages with optional streaming. This enables remote server communication, which scales better for multiple clients and supports standard HTTP authentication methods (e.g., bearer tokens, API keys, custom headers).

A host application creates an MCP client to connect to an MCP server (one-to-one) and make calls on its behalf. The host application might use half-a-dozen different MCP servers, and create an MCP client for each.

The communication protocol between the client and server is stateful and done using a form of [JSON-RPC](https://en.wikipedia.org/wiki/JSON-RPC). Before a client and server can do anything useful, they go through a capability negotiation handshake to discover which capabilities each supports.

## Server Primitives

Servers expose three core primitives. Each has methods for discovery (e.g., `tools/list`, `resources/list`) and retrieval or execution (`resources/read`, `tools/call`). A client lists what's available then acts on it. This dynamic discovery means that the set of available tools, resources, or prompts can change over time.

### Tools

MCP tools are a standardized form of the same tool calling concept we've been doing for many weeks. Each tool has a `name`, a human-readable `title`, a `description`, and an `inputSchema` defined using JSON Schema for validation.

MCP provides both a way to execute (`tools/call`) and discover (`tools/list`) available tools. The format of tool responses is also standardized. Each tool must return a `content` array of content objects, which could be text, images, resources, etc. This is similar to what we discussed with multimodal message content in previous weeks.

Tools may also require user consent before execution. Applications can implement approval dialogs, permission settings for pre-approving safe operations, or activity logs showing all tool executions.

### Resources

Resources are read-only data sources that provide extra contextual information (e.g., file contents, database schemas, API documentation, calendar data, etc.) The host application decides which resources to retrieve and how to use them.

MCP defines that each resource has a unique URI (e.g., `file:///path/to/document.md`, `calendar://events/2024`) and declares its MIME type. Resources support two discovery patterns:

- **Direct resources**: Fixed URIs pointing to specific data (e.g., `file:///path/to/document.md`). Discovered via `resources/list`.
- **Resource templates**: Dynamic URIs with inline parameters (e.g., `weather://forecast/{city}/{date}`). Discovered via `resources/templates/list`. Templates include metadata like title, description, and expected MIME type, making them self-documenting.

Host applications can also subscribe to resources via `resources/subscribe`, allowing clients to monitor changes to specific resources over time.

### Prompts

The third MCP primitive is probably the least well known. Prompts are reusable, parameterized templates that define interactions with the model. Prompts define expected arguments with types and descriptions, and can reference available resources and tools to create comprehensive workflows. Like resource templates, prompts support parameter completion for their arguments.

The protocol operations are `prompts/list` to discover available prompts and `prompts/get` to retrieve the full definition. Applications typically expose prompts through slash commands or other user-oriented UI.

There are good ideas in MCP Prompts, but because they were designed to be used only by humans, their utility has been limited. Much of what MCP was trying to do with prompts has now been achieved through Skills, which we will explore below.

### Who Controls What

The control model across the three primitives is worth emphasizing:

| Primitive | Controlled by | Meaning                                       |
| --------- | ------------- | --------------------------------------------- |
| Tools     | Model         | The LLM decides when to invoke them           |
| Resources | Application   | The host app decides what context to retrieve |
| Prompts   | User          | The user explicitly selects and invokes them  |

This separation is a deliberate design choice. It distributes agency across the system: the model acts, the application curates context, and the user directs workflows.

> [!NOTE]
> Skills, which we'll discuss below, add a fourth dimension to this model: procedural knowledge that the agent discovers automatically and activates based on its own judgment about the task at hand.

### Develop and Use MCP Servers

MCP servers can be written in any language, though Node.js, Python, and Go are among the more popular choices.

- [Official Reference and Community-Built Servers](https://github.com/modelcontextprotocol/servers)
- [Sample Python Server](https://github.com/modelcontextprotocol/quickstart-resources/tree/main/weather-server-python)
- [Sample Node.js Server](https://github.com/modelcontextprotocol/quickstart-resources/tree/main/weather-server-typescript)

## Client Primitives

Much like MCP servers, clients can also declare primitives that servers use during interactions.

### Sampling

Sampling allows servers to request LLM completions through the client. This is useful when a server author wants AI capabilities without bundling an LLM SDK or paying for model access directly. The server sends a `sampling/createMessage` request, and the client uses its model access to handle it.

This enables agentic workflows where a tool can ask the model to analyze data mid-operation. For example, a flight search tool might retrieve 47 flight options from airline APIs, then use sampling to ask the model to evaluate trade-offs and recommend the best choices based on user preferences.

Sampling requests include messages, an optional system prompt, token limits, and model preferences. The client is in control and can require user approval before forwarding the request to the model, let the user modify the prompt, and review the response before returning it to the server. This human-in-the-loop design ensures server-initiated AI interactions can't compromise security or balloon costs.

### Elicitation

Elicitation allows servers to request information from the user during an operation. Instead of requiring all inputs upfront or failing when data is missing, a server can pause and ask for what it needs (e.g., booking confirmation, seat preferences, contact details).

The server sends an `elicitation/create` request with a message and a JSON Schema describing the expected input. The client presents appropriate UI (text fields, dropdowns, checkboxes), and the user can provide the information, decline, or cancel the operation entirely. Clients validate responses against the schema before returning them.

### Roots

Roots allow clients to tell servers which portion of a URI hierarchy (e.g., filesystem directories) they should focus on. A root is a `file://` URI with an optional name (e.g., `file:///Users/agent/travel-planning` named "Travel Planning Workspace"). When a user opens a folder in their IDE, the client can expose it as a root so servers know the scope of the current project. Roots are designed for context scoping, accident prevention, and workflow organization.

## Multi-Server Composition

The real power of MCP emerges when multiple servers work together. A host application connects to several specialized servers (e.g., a travel server for flights and hotels, a weather server for forecasts, a calendar server for scheduling) and the model orchestrates across all of them in a single workflow.

The user might invoke a "plan vacation" prompt, select calendar and travel preference resources from different servers, and the model then calls tools across all three servers: searching flights, checking weather, booking hotels, creating calendar events, and sending confirmation emails. Each server handles its own domain, with MCP providing the unified interface that lets them be composed together.

### Develop and Use MCP Clients

- [Sample Python Client](https://github.com/modelcontextprotocol/quickstart-resources/tree/main/mcp-client-python)
- [Sample Node.js Client](https://github.com/modelcontextprotocol/quickstart-resources/tree/main/mcp-client-typescript)

## Using MCP Servers with Codex

An excellent way to experiment with MCP is to use it with a coding agent like Codex. By connecting various MCP Servers and Clients to Codex, we can extend its ability to access more context and use complex tools defined in existing servers.

### Using MCP in Codex

MCPs will feel similar if you imagine them like plugin or extension systems for applications. The difference is that they are designed to work with any application instead of being specific to a browser or editor.

Using an MCP server with a host application like Codex requires a few steps:

1. Install the MCP Server locally or find a remote host that will run it for you
2. Configure your host to use and connect to the server
3. Access the server's primitives through the host

We'll demonstrate these steps using the [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp/) with Codex. With the Chrome DevTools MCP added to Codex, it becomes possible for the agent to control a Chrome browser, debugging issues, measuring performance, and inspecting the DOM. The inclusion of a single MCP extends Codex from a coding agent to a web browser developer agent, capable of developing _and_ testing its work on the web.

#### Example: chrome-devtools-mcp

The Chrome DevTools MCP [package is available on NPM](https://www.npmjs.com/package/chrome-devtools-mcp) and is written in TypeScript. Internally, it uses the [Chrome DevTools Protocol](https://chromedevtools.github.io/devtools-protocol/) to remotely communicate with a running Chrome instance and exposes this as a [set of tools](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md) that allow navigation, input automation, debugging, etc.

The server depends on node.js and Chrome to be installed, and the MCP server can be added to Codex using the `codex mcp` CLI command:

```sh
codex mcp add chrome-devtools -- npx chrome-devtools-mcp@latest
```

Doing so will update the `~/.codex/config.toml` file to include instructions for running the server locally using `npx`:

```toml
[mcp_servers.chrome-devtools]
command = "npx"
args = ["chrome-devtools-mcp@latest"]
```

Multiple [configuration options](https://github.com/ChromeDevTools/chrome-devtools-mcp/?tab=readme-ov-file#configuration) are available via command-line flags you pass in the `args` array. Codex will start the `chrome-devtools-mcp` server on demand using the `command` and `args` we've provided.

Now we can prompt the agent to do things with Chrome, for example, collect performance information, diagnose issues via console errors and logs, inspect failing network calls, query the DOM to fix layout issues, and use the web page by simulating clicks and user interactions. When Codex determines that it needs to do something in the web, it will automatically call the appropriate tool via the MCP server, and the server will perform the action on its behalf.

MCP extends what an agent can do by connecting it to external tools and data. But knowing how and when to use these effectively is a different problem, which Skills attempt to solve.

## Skills

As we've seen, MCP defines a way to present a set of primitives (e.g., resources or tools) to an AI application, which can be used by the user or agent at runtime. MCP servers and clients depend upon standardized interfaces and a client-server architecture to work. In other words, they are very much a technical solution.

[Skills](https://agentskills.io/home) are different, and are a predominantly non-technical solution to extending an agent's abilities. A skill is a set of instructions (i.e., a prompt) for an agent, teaching it how to handle new and specific tasks or workflows.

Agents are increasingly capable, but often don't have the context they need to do real work reliably. They don't know your team's conventions, your deployment process, your particular database schema, etc. Skills solve this by giving agents access to **procedural knowledge** in the form of company-, team-, and project-specific context that they can load on demand. An agent with access to a set of skills can dynamically extend its capabilities based on the needs of a given task, rather than relying solely on its training data or current context.

Skills are useful when you have a repeatable workflow that you need to have an agent go through using consistent steps. They are also valuable for:

- **Domain expertise**: Packaging specialized knowledge into reusable instructions (e.g., code review processes or data analysis pipelines).
- **New capabilities**: Giving agents abilities they wouldn't otherwise have (e.g., creating presentations in a specific format, analyzing datasets with particular tools).
- **Repeatable workflows**: Turning multi-step tasks into consistent and auditable processes.
- **Interoperability**: Reusing the same skill across different compatible agents.

Skills can use MCP, but also CLI tools, scripts, or anything else the agent can in a terminal. Skills are best understood as an orchestration and knowledge layer for using tools like MCP, since they capture the steps necessary to complete a given workflow.

> "MCP provides the professional kitchen: access to tools, ingredients, and equipment.
> Skills provide the recipes: step-by-step instructions on how to create something valuable." --Anthropic

Skills are often used to create documents or presentations that follow strict guidelines or to define multi-step workflows that require adherence to guidelines.

### How Skills Work: Progressive Disclosure

A skill is a folder that contains the following:

- `SKILL.md` - a Markdown file with instructions (prompt) and metadata ([YAML Front Matter](https://jekyllrb.com/docs/front-matter/))
- `scripts/` - an optional directory of code (Bash, Python, Node.js, etc) needed to use the skill
- `references/` - an optional directory of documentation that can be referenced when using the skill
- `assets/` - an optional directory of assets (fonts, icons, etc.) needed to use the skill

For example, consider the layout of a skill to add a data analytics to an agent:

```text
my-skill-name/
├── SKILL.md
├── scripts/
│   ├── process_data.py
│   └── validate.sh
├── references/
│   ├── data-processing-guide.md
│   └── examples/
└── assets/
    ├── logo.png
    └── report-template.md
```

Skills use a three-phase approach called **progressive disclosure** to manage context efficiently, leveraging a coding agent's ability to find and read files from the filesystem:

1. **Discovery** — At startup, the agent loads only the `name` and `description` from each skill's `SKILL.md` front matter. This is meant to be lightweight (e.g., ~100 tokens per skill), so even dozens of installed skills don't waste space in the context window.

2. **Activation** — When a user's task matches a skill's description, the agent reads the full `SKILL.md` instructions into context. As a result, the `description` field must be written in such a way that the agent knows when to use it. If the `description` doesn't convey when the skill is useful, the agent won't know to read more.

3. **Execution** — The agent follows the instructions in the body of the `SKILL.md` file, optionally loading referenced files from `scripts/`, `references/`, or `assets/` as needed.

This means the agent always knows about every installed skill (via the front matter), but only pays attention to skills it actually activates. The `scripts/`, `references/`, and `assets/` directories are only read if the instructions call for them and they exist. In this way, skills are meant to reduce the token burden on the context window, while allowing complex instructions, references, and scripts to be included when needed.

> [!NOTE]
> This progressive disclosure pattern is similar to lazy loading in web development: hint at, but don't load what you don't need yet.

This is also why the [specification](https://agentskills.io/specification) recommends keeping `SKILL.md` under 500 lines: the full body loads into context on activation, competing for attention with everything else in the context window. When a skill legitimately needs more content, we move detailed reference material to separate files in `references/` and tell the agent when to load them (e.g., _"Read `references/api-errors.md` if the API returns a non-200 status code"_).

### Creating a Skill

Each skill starts with a folder, which you name using `kebab-case`: `github-review` or `financial-data-analysis`.

Within this folder, you create a `SKILL.md` file. `README.md` files are meant for users, and don't belong in a skill directory. The `SKILL.md` file is meant for the agent and host application.

At the top of the `SKILL.md` file, you begin with YAML front matter that defines a `name` and short `description` (and optionally other metadata):

```yaml
---
name: my-skill-name
description: What my skill does. Use it when the user says ... or asks about ...
---
```

The `name` should match your skill's folder name and use only lowercase letters, numbers, and hyphens. The `description` should include information about **what the skill does** and triggers for **when to use it**. The description is the most important piece of metadata in the entire skill, because it's the only thing the agent sees during the discovery phase. If the description is vague, the skill won't activate when it should.

There are a few important principles to consider when writing effective descriptions:

- **Use imperative phrasing.** Frame the description as an instruction to the agent: _"Use this skill when..."_ rather than _"This skill does..."_ The agent is deciding whether to act, so tell it when to act. The description is a prompt to the agent.
- **Focus on user intent, not implementation.** Describe what the user is trying to achieve, not the skill's internal mechanics. The agent matches against what the user asked for or wants to do.
- **Be specific about scope.** List the contexts where the skill applies, including cases where the user doesn't name the domain or skill directly.
- **Keep it concise.** A few sentences to a short paragraph. The specification enforces a hard limit of 1,024 characters (~200 words or ~1/2 page).

```yaml
# Poor — too vague for the agent to know when to activate
description: Helps with PDFs.

# Better — specific about capabilities and trigger conditions
description: >
  Extract text and tables from PDF files, fill PDF forms, and merge
  multiple PDFs. Use when working with PDF documents or when the user
  mentions PDFs, forms, or document extraction, or uses a .pdf file.
```

For example, an academic research skill might specify certain keywords as triggers:

```yaml
---
name: research
description: >
  Researches a topic and produces an academic reading list for follow-up.
  Use when user asks you to "research", "investigate", or "explore" a topic.
---
```

After the front matter, write the skill's instructions as a Markdown document:

```text
---
name: research
description: >
  Researches a topic and produces an academic reading list for follow-up.
  Use when user asks you to "research", "investigate", or "explore" a topic.
---

# Research

## Instructions

### Step 1: ...

### Step 2: ...

## Examples

...
```

Here's a [simple, complete example](https://agentskills.io/skill-creation/quickstart#create-the-skill):

````text
---
name: roll-dice
description: >
  Roll dice using a random number generator. Use when asked to roll a die
  (d6, d20, etc.), roll dice, or generate a random dice roll.
---

# Roll Dice

To roll a die, use the following command that generates a random number from 1
to the given number of sides:

```bash
echo $((RANDOM % <sides> + 1))
```

```powershell
Get-Random -Minimum 1 -Maximum (<sides> + 1)
```

Replace `<sides>` with the number of sides on the die (e.g., 6 for a standard
die, 20 for a d20).
````

The `SKILL.md` file is focused on providing the agent with instructions on what to do. Any other documentation should be placed in `references/` and necessary code to run should go in `scripts/`. Your skill's Markdown should then refer to these secondary files, telling the agent when to read or use them.

For example, consider the the OpenAI SKILL for creating [slides](https://github.com/openai/skills/blob/main/skills/.curated/slides/SKILL.md). This skill uses [PptxGenJS](https://gitbrent.github.io/PptxGenJS/) to allow an agent to edit and create PowerPoint slides via the terminal. It includes detailed instructions on how to author or edit slides, and the various commands to run. However, the details are moved to an [API reference document](https://github.com/openai/skills/blob/main/skills/.curated/slides/references/pptxgenjs-helpers.md), and helper scripts are included for doing common things like [capturing screenshots of slides](https://github.com/openai/skills/blob/main/skills/.curated/slides/scripts/render_slides.py), which the agent can use to "see" the slides it makes. The skill uses directories for [scripts](https://github.com/openai/skills/tree/main/skills/.curated/slides/scripts), [references](https://github.com/openai/skills/tree/main/skills/.curated/slides/references), and [assets](https://github.com/openai/skills/tree/main/skills/.curated/slides/assets) to keep the main `SKILL.md` small

````Markdown
---
name: slides
description: Create and edit presentation slide decks (`.pptx`) with PptxGenJS, bundled layout helpers, and render/validation utilities. Use when tasks involve building a new PowerPoint deck, recreating slides from screenshots/PDFs/reference decks, modifying slide content while preserving editable output, adding charts/diagrams/visuals, or diagnosing layout issues such as overflow, overlaps, and font substitution.
---

# Slides

## Overview

Use PptxGenJS for slide authoring. Do not use `python-pptx` for deck generation unless the task is inspection-only; keep editable output in JavaScript and deliver both the `.pptx` and the source `.js`.

Keep work in a task-local directory. Only copy final artifacts to the requested destination after rendering and validation pass.

## Bundled Resources

- `assets/pptxgenjs_helpers/`: Copy this folder into the deck workspace and import it locally instead of reimplementing helper logic.
- `scripts/render_slides.py`: Rasterize a `.pptx` or `.pdf` to per-slide PNGs.
- `scripts/slides_test.py`: Detect content that overflows the slide canvas.
- `scripts/create_montage.py`: Build a contact-sheet style montage of rendered slides.
- `scripts/detect_font.py`: Report missing or substituted fonts as LibreOffice resolves them.
- `scripts/ensure_raster_image.py`: Convert SVG/EMF/HEIC/PDF-like assets into PNGs for quick inspection.
- `references/pptxgenjs-helpers.md`: Load only when you need API details or dependency notes.

## Workflow

1. Inspect the request and determine whether you are creating a new deck, recreating an existing deck, or editing one.
2. Set the slide size up front. Default to 16:9 (`LAYOUT_WIDE`) unless the source material clearly uses another aspect ratio.
3. Copy `assets/pptxgenjs_helpers/` into the working directory and import the helpers from there.
4. Build the deck in JavaScript with an explicit theme font, stable spacing, and editable PowerPoint-native elements when practical.
5. Run the bundled scripts from this skill directory or copy the needed ones into the task workspace. Render the result with `render_slides.py`, review the PNGs, and fix layout issues before delivery.
6. Run `slides_test.py` for overflow checks when slide edges are tight or the deck is dense.
7. Deliver the `.pptx`, the authoring `.js`, and any generated assets that are required to rebuild the deck.

## Authoring Rules

- Set theme fonts explicitly. Do not rely on PowerPoint defaults if typography matters.
- Use `autoFontSize`, `calcTextBox`, and related helpers to size text boxes; do not use PptxGenJS `fit` or `autoFit`.
- Use bullet options, not literal `•` characters.
- Use `imageSizingCrop` or `imageSizingContain` instead of PptxGenJS built-in image sizing.
- Use `latexToSvgDataUri()` for equations and `codeToRuns()` for syntax-highlighted code blocks.
- Prefer native PowerPoint charts for simple bar/line/pie/histogram style visuals so reviewers can edit them later.
- For charts or diagrams that PptxGenJS cannot express well, render SVG externally and place the SVG in the slide.
- Include both `warnIfSlideHasOverlaps(slide, pptx)` and `warnIfSlideElementsOutOfBounds(slide, pptx)` in the submitted JavaScript whenever you generate or substantially edit slides.
- Fix all unintentional overlap and out-of-bounds warnings before delivering. If an overlap is intentional, leave a short code comment near the relevant element.

## Recreate Or Edit Existing Slides

- Render the source deck or reference PDF first so you can compare slide geometry visually.
- Match the original aspect ratio before rebuilding layout.
- Preserve editability where possible: text should stay text, and simple charts should stay native charts.
- If a reference slide uses raster artwork, use `ensure_raster_image.py` to generate debug PNGs from vector or odd image formats before placing them.

## Validation Commands

Examples below assume you copied the needed scripts into the working directory. If not, invoke the same script paths relative to this skill folder.

```bash
# Render slides to PNGs for review
python3 scripts/render_slides.py deck.pptx --output_dir rendered

# Build a montage for quick scanning
python3 scripts/create_montage.py --input_dir rendered --output_file montage.png

# Check for overflow beyond the original slide canvas
python3 scripts/slides_test.py deck.pptx

# Detect missing or substituted fonts
python3 scripts/detect_font.py deck.pptx --json
```

Load `references/pptxgenjs-helpers.md` if you need the helper API summary or dependency details.

````

Notice also how the `SKILL.md` and included `scripts/` provide a mechanism for validating work: _"Render slides to PNGs for review"_ or _"Detect missing or substituted fonts"_. The agent needs to learn not only how to do the task, but how to know it did it properly.

### Writing Effective Skill Instructions

The body of a `SKILL.md` is where you teach the agent how to do the work. The difference between a skill that works reliably and one that produces inconsistent results usually comes down to how well the instructions are written. This is no different from the requirements of any other system prompt you've written in the past.

Several patterns from the [Agent Skills best practices](https://agentskills.io/skill-creation/best-practices) are worth knowing.

#### Add What the Agent Lacks, Omit What It Knows

Focus on what the agent _wouldn't_ know without your skill: project-specific conventions, non-obvious edge cases, and the particular tools or APIs to use. You don't need to explain what a PDF is or how HTTP works. Ask yourself about each piece of content: _"Would the agent get this wrong without this instruction?"_ If the answer is no, remove it.

````markdown
<!-- Too verbose — the agent already knows what PDFs are -->

## Extract PDF text

PDF (Portable Document Format) files are a common file format that contains
text, images, and other content. To extract text from a PDF, you'll need to
use a library. pdfplumber is recommended because it handles most cases well.

<!-- Better — jumps straight to what the agent wouldn't know on its own -->

## Extract PDF text

Use pdfplumber for text extraction. For scanned documents, fall back to
pdf2image with pytesseract.

```python
import pdfplumber

with pdfplumber.open("file.pdf") as pdf:
    text = pdf.pages[0].extract_text()
```
````

#### "Gotchas" Sections

Often the highest-value content in a skill is a list of **gotchas**, which are environment-specific facts that run contrary to reasonable assumptions. These aren't general advice (_"handle errors appropriately"_) but concrete corrections to mistakes the agent _will_ make without being told otherwise:

```markdown
## Gotchas

- The `users` table uses soft deletes. Queries must include
  `WHERE deleted_at IS NULL` or results will include deactivated accounts.
- The user ID is `user_id` in the database, but `uid` in the auth service,
  and `accountId` in the billing API. All three refer to the same value.
- The `/health` endpoint returns 200 even if the database is down.
  Use `/ready` to check full service health.
```

When an agent makes a mistake you have to correct, add the correction to a gotchas section. Accruing memories in the skill is one of the most direct ways to improve a skill over time. This is similar to using few-shot and negative examples when prompting.

#### Provide Defaults, Not Menus

When multiple tools or approaches could work, pick a default and mention alternatives briefly. Presenting too many equal options leads to the agent wasting time deciding or picking the wrong one:

````markdown
<!-- Too many options — the agent has to choose -->

You can use pypdf, pdfplumber, PyMuPDF, or pdf2image...

<!-- Clear default with escape hatch -->

Use pdfplumber for text extraction:

```python
import pdfplumber
```

For scanned PDFs requiring OCR, use pdf2image with pytesseract instead.
````

#### Validation Loops

Instruct the agent to validate its own work before moving on. This is the same "closing the loop" principle we discussed [last week](../week-12/README.md), encoded directly into the skill:

```markdown
## Workflow

1. Make your edits
2. Run validation: `python scripts/validate.py output/`
3. If validation fails, fix the issues and run validation again
4. Only proceed when validation passes
```

A reference document can also serve as the "validator," instructing the agent to check its work against the reference before finalizing. For destructive operations, you can go further with a **plan-validate-execute** pattern: have the agent create an intermediate plan in a structured format, validate it against a source of truth, and only then execute.

### Creating Skills from Real Work

A common pitfall is asking an LLM to generate a skill without providing domain-specific context, relying solely on the model's general training knowledge. The result is vague, generic procedures (_"handle errors appropriately,"_ _"follow best practices for authentication"_) rather than the specific patterns, edge cases, and conventions that make a skill valuable.

The best skills come from **real expertise**. Two approaches work well:

1. **Extract from a hands-on task**: Complete a real task in conversation with an agent, providing corrections and preferences along the way. Then extract the reusable pattern into a skill. Pay attention to the steps that worked, the corrections you made, and the context you had to provide that the agent didn't already know.

2. **Synthesize from existing project artifacts**: Feed internal documentation, [runbooks](https://en.wikipedia.org/wiki/Runbook), code review comments, and real-world failure cases into the creation process. A skill synthesized from your team's actual bug reports will outperform one based on generic best practices because it captures _your_ schemas, failure modes, and recovery procedures.

After creating a skill, run it against real tasks and observe the agent's execution and results. If the agent wastes time on unproductive steps, it's likely that the instructions are too vague, that they don't apply to the current task, or too many options were presented without a clear default.

### Skills in Codex

Coding agents and other AI applications increasingly understand how to work with skills. For example, in Codex, users include `.agents/skills/*` folders in the filesystem, then explicitly mention a `$skill` by name (prefixed with `$`), or use the `/skills` slash command. Codex will also choose to use skills automatically when a task matches the triggers defined in the skill `description`s.

Codex looks for skills the `.agents/skills/*` directories at multiple levels of the filesystem:

```text
/
├── etc/
│   └── codex/
│       └── skills/                ADMIN scope
│                                  System-wide skills for all users
│
├── home/
│   └── <user>/                    ($HOME)
│       ├── .agents/
│       │   └── skills/            USER scope
│       │                          Personal skills across all repositories
│       │
│       └── repos/
│           └── my-repo/           ($REPO_ROOT)
│               ├── .git/
│               ├── .agents/
│               │   └── skills/    REPO scope (repo root)
│               │                  Skills for everyone in this repository
│               │
│               └── services/
│                   ├── .agents/
│                   │   └── skills/   REPO scope
│                   │                 Shared skills for sibling folders
│                   │
│                   └── api/
│                       ├── .agents/
│                       │   └── skills/   REPO scope (CWD)
│                       │                 Skills specific to this module/service
│                       └── src/
│                           └── ...
```

Depending on where you are when you invoke `codex`, the skills in that folder and above will get included by the agent. This cascading approach mirrors what we saw [last week](../week-12/README.md) with how `AGENTS.md` files work at different directory levels: broad defaults at the top, specific overrides closer to the code. The difference is that `AGENTS.md` provides passive context the agent always reads, while skills provide active capabilities the agent chooses to invoke.

### The Skills Ecosystem

Agent Skills were [originally developed by Anthropic](https://www.anthropic.com/) and released as an [open standard](https://agentskills.io/). The format has since been adopted by a wide range of coding agents and AI tools, including OpenAI Codex, Claude Code, Gemini CLI, VS Code Copilot, Cursor, JetBrains Junie, OpenCode, and [many others](https://agentskills.io/home#adoption). This cross-tool compatibility is one of the key advantages of skills: you write a skill once and it works across different agent tools. If you switch from Codex to Claude Code or Gemini CLI, your skills come with you.

Because skills are just folders of files, they work naturally with git. Developers can version them, review them in pull requests, and share them across repositories and teams. There are [thousands of skills repos on GitHub](https://github.com/topics/agent-skills), but a good starting point are the official collections offered by some of the big companies:

- [OpenAI Skills](https://github.com/openai/skills)
- [Anthropic Skills](https://github.com/anthropics/skills)
- [GitHub Copilot Skills](https://github.com/github/awesome-copilot/tree/main/skills)

It's also useful to see how some developers are releasing whole libraries of skills for software development and related tasks:

- [Agent Skills by Addy Osmani](https://github.com/addyosmani/agent-skills)
- [Superpowers by Jesse Vincent](https://github.com/obra/superpowers)
- [Awesome Agent Skills (collection)](https://github.com/VoltAgent/awesome-agent-skills)

## Conclusion

This week we explored two complementary systems for extending what coding agents can do beyond their core abilities of working with files and executing code.

First, we looked at the **Model Context Protocol**, which provides a universal interface for connecting agents to external systems. MCP's client-server architecture lets a host application like Codex discover and use tools, retrieve contextual data from resources, and invoke pre-defined prompts. The protocol used to do this is standardized, and works the same way regardless of the backend system.

Next we discussed **Agent Skills**, a non-technical approach to extending agent capabilities. Where MCP provides agents with tools, skills provide them the knowledge of _when_ and _how_ to use these tools. We examined the `SKILL.md` format and its progressive disclosure model. We discussed what makes skill descriptions and instructions effective. Finally, we saw how the best skills are often extracted from hands-on work or synthesized from existing project artifacts.

Together, MCP and Skills represent the current state of how the ecosystem is solving the problem of agent extensibility. MCP handles the _plumbing_, with standardized connections to external systems. Skills handle the _expertise_, using procedural knowledge that tells the agent how to do specific work.

It's interesting to note that both are open standards with broad adoption across coding agents. Where multiple proprietary solutions have failed to gain traction, the ecosystem increasingly shows an interest in open standards that are transferrable between tools and providers. This is a preference that is worth paying attention to, as you follow developments with coding agents and try to decide what's worth using and what is likely marketing hype.
