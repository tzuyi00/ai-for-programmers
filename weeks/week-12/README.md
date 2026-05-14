# Week 12 - Introduction to Coding Agents

## Topics

- **From Chat to Coding Agents**
  - The spectrum: chat, autocomplete, pair programming, delegation
  - Why coding agents are different from assistants
- **What is a Coding Agent?**
  - Read, write, edit, execute: the four core tools
  - Closing the loop: agents that verify their own work
- **Test-Driven Development with Agents**
  - Red/Green TDD: write failing tests, then implement
  - Why automated tests are the best guardrail for coding agents
- **Agentic Engineering**
  - The developer's role: taste, guidance, review
  - Working in constrained increments; avoiding slop
  - Exploring codebases interactively
  - Reviewing AI-generated code; standing by what you ship
  - Git discipline: branches, small PRs, experiments you can throw away
- **Popular Coding Agents**
  - Codex CLI, Claude Code, Gemini CLI, OpenCode, Pi
  - Common architecture: primary agents, plan agents, subagents
- **OpenAI Codex CLI: Hands-On**
  - Installation, permissions, and first run
  - Slash commands, steering, and session management
  - Plan mode, review mode, and diff workflows
- **AGENTS.md**
  - Giving the agent project-level context
  - Structure: repo map, scripts, guardrails, conventions
  - Hierarchical configuration across directories

## Using Agents to Code

[Last week](../week-11/README.md) we worked toward an understanding of the term "agent," which has increasingly come to mean: **LLMs using tools in a loop to accomplish a goal**. We talked about how agentic applications differ from traditional workflows because of the delegation of decision making. Where workflows require the developer to define the flow of data and steps that will be taken up-front and during development, multi-step agentic systems put the LLM in control (or _more_ in control) of the process at runtime, allowing for open-ended and ambiguous tasks to be undertaken with autonomy.

This week we will apply these ideas to the task of software development itself. The idea of using LLMs to write code autonomously is something that's been seriously discussed for a while, with people like the [CEO of Anthropic regularly predicting](https://www.businessinsider.com/anthropic-ceo-ai-90-percent-code-3-to-6-months-2025-3) the end of software development as a human activity. Since the beginning of 2026, there has been an explosion of agents being used to create software, and these **coding agents** have quickly progressed from toys to professional tools used by "everyone."

We need to look seriously at the question of whether LLMs and coding agents are good enough to replace us. Is it still worth learning to program and build software? Are coding agents tools for software developers to use, or outright replacements? The answer to these questions, as we've seen with similar ideas throughout the course, is much more nuanced than media headlines would lead you to believe.

This week we are going to look at how current coding agents work, discussing both what they are good at and also where they run into trouble. We'll also explore the implications for developers.

## From Chat to Agents to Coding Agents

Over the past several months we've progressed our use of LLMs from simple prompt-response style interactions to building multi-step agentic systems. Before we take the next step with coding agents, it's worth considering the various levels of how developers interact with LLMs today. Each level involves a different level of autonomy:

| Mode                 | What it does                                                                                                      | Who's in control                     |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| **Chat**             | You ask a question, the model answers. Copy-paste into your editor if useful.                                     | Developer, completely                |
| **Autocomplete**     | The model suggests the next few lines as you type (e.g., GitHub Copilot inline suggestions).                      | Developer, with suggestions          |
| **Pair programming** | An LLM-powered panel in your IDE that can read your files, propose edits, and run commands with your approval.    | Shared; developer approves each step |
| **Coding agent**     | You describe a goal, the agent reads your codebase, writes code, runs tests, and iterates until the task is done. | Agent, with developer oversight      |

We've progressively moved through these levels, and this week we focus on the final level: **delegation of long-running coding tasks to an autonomous agent**.

The shift from pair programming (e.g., "Copilot" style work) to a coding agent is the same shift we discussed last week between programming workflows and agents. In pair programming, you drive: the developer decides which file to open, what change to make, and when to run the tests.

A coding agent inverts this relationship. Now, the developer provides a goal (_"add pagination to the API endpoint"_ or _"fix the failing CI build"_) and the agent decides which files to read, the appropriate edits to make, what commands to run, and when the work is done. The control flow moves from the developer to the model.

This is a significant change in how software gets built, and it requires a corresponding change in how developers think about their role. Developers also need to spend more time focused on different parts of the software development lifecycle and build new skills to successfully drive the process.

## What is a Coding Agent?

A coding agent is an LLM agent whose tools give it the ability to **read**, **write**, and **execute code**, which they use in order to complete software development tasks. Like any agent, a coding agent runs in a ReAct loop: it reasons about the current state of the task, takes an action, observes the result, and repeats until the job is done. What makes coding agents distinctive is that their **tools are the same ones that a developer uses in the terminal**. Unlike so many of the LLM programs we've written so far, where the model was capable but limited, **a coding agent has the same potential to act as the developer**.

Every coding agent, regardless of which product or framework you use, provides the same four core tools:

| Tool           | What it does                                | Developer equivalent                         |
| -------------- | ------------------------------------------- | -------------------------------------------- |
| **File Read**  | Inspect files, understand project structure | Opening files, grepping, browsing code       |
| **File Write** | Create new files from scratch               | Writing new modules, configs, tests          |
| **File Edit**  | Apply targeted patches to existing files    | Making changes without rewriting everything  |
| **Bash**       | Execute terminal commands                   | Running tests, builds, git, linters, scripts |

These four primitives are the minimum viable toolset for AI-assisted development, and everything else is a specialized variation. Using only these tools, a coding agent can understand a codebase (read), create new functionality (write), modify existing code (edit), and verify that everything works (bash). The combination of filesystem access and a bash shell is remarkably powerful.

> [!NOTE]
> It's an interesting thought exercise to consider just how powerful the _filesystem + bash_ paradigm really is. As a developer learning to program, the lesson is clear: learn your way around the filesystem and get good at working in your terminal, since that's where all the power lies. This is true whether you're the one typing the commands or an agent is doing it on your behalf.

Some agents extend this core set of tools with some with additions:

- **Web search and fetch** — to look up documentation, APIs, or error messages
- **Browser automation** — using headless browsers like [Playwright](https://playwright.dev/) (or wrappers like Vercel's [agent-browser](https://github.com/vercel-labs/agent-browser)) to test web applications in a real browser
- **Image generation** — for creating assets or diagrams
- **MCP servers** — the [Model Context Protocol](https://modelcontextprotocol.io/docs/getting-started/intro), which gives agents a standardized way to connect to external tools and data sources (we'll discuss this more in coming weeks)

But the four core tools remain the foundation. Everything a coding agent accomplishes is built on reading, writing, editing, and executing, and `bash` provides the ability to compose new tools.

### "Closing the Loop"

The single most important aspect of coding agents, the thing that separates them from a chatbot or copilot that produces code, is their ability to **verify their own work**. Developers often refer to this as process as _"closing the loop."_.

When a coding agent writes a function, it doesn't just produce the code and hand it back to the developer. Instead, it also has the ability (and responsibility) to run the code and somehow verify it, usually with tests. If the tests fail, it reads the error output, reasons about what went wrong, edits the code, and tries again. This _write-run-observe-fix_ cycle is exactly the ReAct loop we studied last week, but applied to software development. The agent uses test results, compiler errors, linter warnings, and runtime output as **observations** that feed back into the context and inform the agent's reasoning.

This is why coding agents are so much more effective than simple AI code generation. A chatbot that produces incorrect code leaves you to debug it. A coding agent that produces incorrect code debugs it _itself_, iterating until the tests pass or it needs your help. The ability to execute code and observe the results gives the agent a **grounding** mechanism that prevents it from hallucinating progress, which is the same principle we discussed last week, namely, that agents need to ground themselves in reality. Here, our ground truth becomes **working code**.

### Test-Driven Development with Agents

If there's one software engineering practice that becomes dramatically more important when working with coding agents, it's **automated testing**. Agents perform best when they can verify their own work, and tests are the mechanism that makes this possible.

#### Red/Green TDD

Historically, we've referred to the method of writing tests **before** implementation as **Test-Driven Development** (TDD). The TDD workflow looks like this:

1. **Write a test** that describes the desired behavior. Initially, the test should **fail** because the feature doesn't exist yet.
2. **Run the test** and confirm it fails. This is the **Red** phase. If your tests are already passing, it means you won't know if your implementation is making a difference. Always start from failure.
3. **Write the implementation** in order to make the test pass. This is the **Green** phase.
4. **Refactor** the code while keeping the tests green.

With coding agents, TDD becomes the preferred method of writing code:

1. You (or the agent, with your guidance) write the **test suite** that describes how the code should work. Because the **tests become the specification for the implementation**, describing in detail how it should behave, it's important to put a lot of time and effort into thinking about the test cases.
2. The agent runs the tests and confirms that hey **fail**. This is expected and necessary.
3. The agent is then set loose on creating an implementation that satisfies the test cases. The agent works autonomously, but with significant guardrails in place. The normal hallucinations, incorrect code, and invalid dependencies still happen, but because they won't pass the tests, the agent can self correct.
4. The agent iterates--writing code, running tests, reading errors, fixing issues--until all tests pass.

This is the **evaluator-optimizer pattern** we discussed last week, but with the test suite acting as the evaluator. The agent generates code, the tests critique it, and the agent revises. The cycle repeats until the quality criteria (all tests passing) are met.

#### Beyond Unit Tests

Agents should also be asked to try **manually running code** to make sure it works. Often you need to test something larger than a single unit or function (e.g., _"make sure the program does what we expect in these cases..."_). An agent can quickly create a simple test script or run commands that would be laborious to look up and write yourself.

This can also mean running formatting checks, linters, type checkers, static analysis tools, and any other automated verification your project uses. The more automated checks you have, the tighter the feedback loop for the agent, and the better the results.

> [!TIP]
> Coding agents often refer to such verification steps as "gates" (i.e., blocking progress until they pass) and will talk about "running full gates" when they mean running all verification steps.

#### Tests Are Code Too

If you haven't worked on a project with extensive tests, it's worth pointing out that tests are also code, and they need to be written well in order to give a useful signal about the quality of the implementation. Coding agents are trained to produce lots of tests, which may or may not be valuable. While it's fun to watch an agent quickly produce 100 test cases and see the pass rate go up, are those tests actually testing real things?

For example, an agent might add a test to check that a UI component uses a specific text string in a title. But ask yourself: do we **need** a test for this? Probably not. A test that verifies error handling when the database connection drops? Absolutely.

Treat the production of test code the same way you would implementation code: review it and push back in order to produce the best possible result. Bad tests are worse than no tests, because they give you and the agent false confidence.

> [!TIP]
> When it comes to testing, more isn't always better. If you are writing an `add(x, y)` function, having 1,000 tests for the same case (e.g., `add(1,1)`, `add(1,2)`, `add(1,3)`, ...) isn't achieving anything. Each test needs to test something different, and taken together, all of the test cases should test **everything**.

## Agentic Engineering

If coding agents can read, write, edit, and execute code autonomously, what's left for the developer to do? When spreadsheet software like VisiCalc and Lotus 1-2-3 first appeared in the early 1980s, many assumed accountants would become obsolete. What we saw instead was that the profession grew because cheap computation meant more financial analysis was possible, and someone still needed to ask the right questions, interpret the results, and ensure correctness.

The developer's role is shifting, but it hasn't been removed. In fact, it arguably becomes _more_ important, because the consequences of poor software engineering practices and a lack of guidance are amplified by the agent, which can produce thousands of lines of code in minutes.

We need to understand the skills you need, and the discipline required, to work effectively and responsibly with coding agents.

### The Evolving Developer's Role

An agentic engineer needs to decide **what** the agent should write, **which** patterns and technologies to use, and **how** to choose between the various options available. This means bringing experience, taste, and above all, proper guidance and review to the work of the coding agent, which can easily get off track, make poor decisions, or write bad code. Developers continue to be responsible for producing correct, performant, maintainable, and secure solutions, even if they aren't typing the code.

> [!TIP]
> The industry often refers to poorly-written, AI ode as _"slop."_

One of the main reasons that developers are still necessary is because LLMs don't learn from past mistakes. Every new session with a coding agent reverts the model back to its initial state. The task of choosing, steering, guiding, reviewing, and deciding is never done. Developers provide the long-term continuity that the agents lack.

AI has been an amazing force multiplier for senior developers, who already have extensive experience writing software and using the tools and best practices they've learned over decades. As a result, a lot of what you read about AI and software development is coming from people who are in a different phase of their career, and living in a different world than those who are just getting started.

Since AI coding is here now and there's no way you can ignore it. you need to learn to use it properly **while still building the necessary experience and good taste** you need in order to drive it. To do this, you need to focus on the following:

- **Awareness of technologies, documentation, sample code, and GitHub repos** is key to being able to communicate with coding agents while you're still building experience. You need to know _about_ these things, that they exist, the names and proper terms to use. This is key because you can then point the agent at them to pull in more context. If there's a snippet of code online, a library that does part of what you need, or a blog post that explains how to use a particular technique, you can leverage this to prompt the agent to incorporate the experience of others. Learn from those around you in the larger software ecosystem.
- **Understanding what's possible** is more important than knowing how to implement it from memory. To build software, you need to understand which pieces already exist and what could be used to fill in the gaps. The agent handles the implementation details while you handle the architecture and the judgment calls.
- **Reading code critically** becomes your primary technical skill. You will spend more time reading and reviewing code than writing it. This is a significant shift, and it requires practice. We've discussed this previously, but it is all the more important as we let agents write code for us.

### Working in Constrained Increments

A core idea in software engineering is to avoid large, sweeping changes to systems, and instead iterate over time in stages, improving the quality of the project as we work. However, coding agents can (and do!) produce thousands of lines of code quickly. Thus, there is a tension between humans who need time and space to think through a solution and AI, which can produce _something_ very fast.

As a user of coding agents, you need to force yourself to work on constrained problems, and not allow the agent to sweep you up in complex waves of changes that you don't fully understand. You have to be disciplined. Always read, review, and push back against the code that agents produce. Avoid committing and shipping code that hasn't been fully reviewed.

Coding agents simplify the _production_ of code. Historically, the slowest and most expensive part of the software development lifecycle was actually writing the code. Today, agents make coding fast and cheap. Agents remove the need to **type** the code. However, quickly generating code and building quality software you can ship to production are still very different activities. Being able to make a quick prototype is one thing, but we eventually need to have faith in our implementation and trust that it's working in ways that can be proven, that it's solving the _right_ problem, that it takes into account edge cases and handles errors, that it does all this with minimal complexity and can be understood and maintained, and uses proper software engineering best practices.

There's a big gap between _"write me code to do X"_ and developing a proper implementation of X that is correct, secure, maintainable, and accessible. The gap between the two is what the agentic engineer brings to the process. As a result, you still have a huge role to play as a developer.

### The Danger of Speed

Coding agents allow us to go faster. However, moving faster in the wrong direction isn't useful, and accumulating technical debt in the form of thousands of lines of slop isn't the same as "shipping faster." The short history of coding agents is already littered with cautionary examples. The Cursor team announced that they had [built a browser from scratch](https://cursor.com/blog/scaling-agents) using agents, but what they made [fell short under scrutiny](https://emsh.cat/cursor-implied-success-without-evidence/). A similar experiment from Anthropic claimed to have had [Claude Code write a C compiler](https://www.anthropic.com/engineering/building-c-compiler), with agents that passed all its tests; but it turns out to be [a long way from being usable](https://www.modular.com/blog/the-claude-c-compiler-what-it-reveals-about-the-future-of-software).

Coding agents produce a lot of output quickly, and it's easy to offload too much of your work to them. Using them properly takes great care and discipline.

### Exploring Codebases

One of the most immediately useful applications of coding agents is **understanding unfamiliar code**. Instead of spending hours reading through a new repository trying to piece together how it works, you can ask the agent to explore it interactively. The agent can produce documentation that explains the flow of data through the system, the types of dependencies it uses, common patterns employed, how the tests work, and more. A coding agent can be a partner to help you reason about how unfamiliar systems work.

This is valuable whether you're onboarding to a new team, contributing to an open-source project, or revisiting code you wrote months ago and have forgotten.

### Try Things and Throw Them Away

Being able to move faster means that it's easier to try out different solutions and compare. Previously, you had to decide up front how you'd approach a problem. A coding agent can write the same thing multiple ways (e.g., on separate git branches) and then you can compare performance, complexity, etc. to see which option is the best. This _"try before you buy"_ approach is something that agents enable that was prohibitively expensive before. As Fred Brooks famously said in _The Mythical Man-Month_:

> "In most projects, the first system built is barely usable....Hence plan to throw one away; you will, anyhow."

Throwing one away used to be hard to justify. Now it's trivial. With coding agents and the reduced cost of writing code, you should try lots of things and then throw the majority of them away, so that you can build more production-quality solutions informed by what you learned.

### Review Everything

Always read, review, and push back against the code that agents produce. Avoid committing and shipping code that hasn't been fully reviewed. When collaborating with teammates or contributing to open-source projects, **never send AI-generated code that you haven't fully reviewed yourself**. You need to stand by the code you share.

People don't want to receive massive pull requests written by AI. Prefer small, focused, high-quality, working changes. Split big work up over many smaller pull requests. If you're not sure how, ask your coding agent to do it.

### Git Discipline

The mention of pull requests points to another critical practice: **you have to be good at using git**. Agents should be working within a single git repo, and the agent can be asked to drive git for you, or you can play that role on behalf of the agent.

Especially as you learn to use git more effectively, you can ask the coding agent to help you try things out (e.g., rebase vs. merge), investigate what's going on (e.g., read logs, old commits), and give you confidence to experiment and recover, _"I've made a mess in git, can you help me fix this?"_.

You should become comfortable with **git branching** and learn how to conduct experiments that may or may not get merged into `main`. Being able to work on multiple things at once and switch between them is essential when working with coding agents, because the "try it and throw it away" workflow depends on cheap branching.

## Popular Coding Agents

The coding agent ecosystem is evolving rapidly, with dozens of major tools competing for developer adoption. The best thing you can do at the moment is experiment and avoid committing to any particular vendor or approach. No one has figured this out yet, and everyone is very much still in the the learning phase.

Here are some of the most popular coding agents to consider:

- [OpenAI Codex](https://developers.openai.com/codex/cli)
- [Anthropic's Claude Code](https://code.claude.com/docs/en/overview)
- [Google's Gemini CLI](https://developers.google.com/gemini-code-assist/docs/gemini-cli)
- [OpenCode](https://opencode.ai/)
- [Pi Coding Agent](https://shittycodingagent.ai/)

Most of these agents can be installed and run in different ways: CLI and TUI, IDE extensions, web interfaces, and full desktop apps. By far the most powerful and common approach for developers is to use the CLI and work with a TUI (terminal user interface). The terminal is the most powerful of the interfaces, since your terminal can do anything via a text interface, and as we already know, LLMs are great at working with text. This is part of the reason that developers spend so much time in a terminal rather than GUIs, and it's why we'll focus on the CLI approach.

### Multi-Agent Architecture

Under the hood, these coding agent tools rely on many of the multi-agent architectures models we discussed last week:

- **Build agent** — Full tool access (read, write, edit, bash) for active development
- **Plan agent** — Read-only or restricted access for analysis without risk of unintended changes
- **Subagents** (specialized helpers):
  - **General/Explore** — Broad-purpose tasks like codebase exploration
  - **Code Reviewer** — Analysis only, no write permissions
  - **Custom subagents** — User-defined specialists for particular tasks

This maps directly onto the router/triage and pipeline architectures from last week. The plan agent is essentially a subagent with restricted permissions, ensuring that analysis and planning can't accidentally modify your code.

### Permission Systems

All coding agents implement a consistent permission model for tool access, which directly reflects the guardrails discussion from last week. Because we allow coding agents to run in a terminal environment, we have to impose sufficient limits and restrictions to ensure safety while allowing them to work independently:

| Permission | Meaning                                              |
| ---------- | ---------------------------------------------------- |
| **Allow**  | Execute without asking                               |
| **Ask**    | Prompt the user before executing (Human-in-the-Loop) |
| **Deny**   | Block entirely                                       |

Typical configurations give each agent role appropriate permissions:

| Tool  | Build Agent | Plan Agent | Review Agent |
| ----- | ----------- | ---------- | ------------ |
| Read  | Allow       | Allow      | Allow        |
| Write | Allow       | Deny       | Deny         |
| Edit  | Allow       | Ask        | Deny         |
| Bash  | Allow       | Ask        | Deny         |

This implements the **principle of least privilege**: agents only get the permissions their role requires. A "planing" agent that can't write files also can't accidentally break your code while it's thinking through an approach.

> [!TIP]
> Most coding agents also allow you to run in a so-called `--yolo` mode, where you let the agent do whatever it needs without asking for permission. You should avoid this, especially while you are learning what a given coding agent will do.

## OpenAI Codex CLI

For the remainder of the course, we'll focus on [OpenAI's Codex CLI](https://developers.openai.com/codex/cli) as our primary coding agent. The concepts transfer directly to other agents (Claude Code, Gemini CLI, etc.), but Codex gives us a concrete tool to learn with, and is currently considered one of the best in the industry.

Codex is also an [open source project](https://developers.openai.com/codex/open-source) that is [developed on GitHub](https://github.com/openai/codex) and primarily written in Rust.

### Microsoft Foundry and Codex Setup

In order to use coding agents like Codex, you have to process millions of tokens an hour, and doing so costs a lot of money. Using a coding agent [with _pay-as-you-go_ pricing is possible](https://openrouter.ai/docs/guides/coding-agents/codex-cli), but can be dangerous, since the token usage is higher than anything we've seen before. As a result, most developers opt to use a subscription model, spending a monthly flat fee of $20, $200, or even $2,000 to access the best LLMs in the world with high token-usage limits.

In a classroom setting, this additional cost per student is a challenge. To offset it, we are going to run Codex using a private LLM generously hosted by Seneca on its cloud infrastructure using [Microsoft Azure and AI Foundry](https://ai.azure.com/). Seneca will pay the cost of running the model and make it available to you for free during the course.

In order to make use of this model with Codex, you need to setup your Seneca account access through Foundry and install the necessary CLI tools and configuration files to make it work. The full set of instructions are available here:

- [Setup Instructions](./codex.md)
- [Visual Walkthrough](./codex-setup-instructions-visual.pdf)

> [!NOTE]
> This setup is complex, so take your time. Use AI to help you understand or fix any issues you run into. However, don't give up. It's worth getting it to work, since you'll have access to one of the best coding experiences in the industry right now.

### Installation

Codex is available as a [desktop app](https://openai.com/codex), [IDE extensions](https://developers.openai.com/codex/ide) (VS Code, JetBrains, Xcode), and a [CLI tool](https://developers.openai.com/codex/cli). As mentioned above, we will focus on the CLI:

```bash
# Install via npm
npm install -g @openai/codex

# Or via Homebrew on macOS
brew install codex
```

Updates happen quickly in this space. Get in the habit of updating frequently.

### Unix vs. Windows

While it's possible to do all of this natively on Windows, you'll want to consider using a Unix environment like [WSL2](https://learn.microsoft.com/en-us/windows/wsl/install), [Git Bash](https://gitforwindows.org/), Docker, etc. so you have access to bash rather than PowerShell for commands. Coding agents are trained on Unix-style tooling and filesystems, and you'll do better using Codex in a Unix environment.

### First Run and Permissions

As discussed above, you need to use git when working with a coding agent. The only way to _trust_ a coding agent is to put proper safety mechanisms in place. Git allows us to make changes without ever worrying about losing work or messing up our environment. Everything in git can be undone or recovered with the right commands.

Begin by navigating to a git repo where you want to work, or create a new one. Codex should be isolated to a particular location on your filesystem (i.e., your project directory).

```bash
cd ~/projects
mkdir my-project
cd my-project
git init .
codex
```

The first time you run `codex` in a folder, it will ask you how you want to handle permissions: should Codex ask before doing things, or just do things? **Start by requiring it to seek your permission** while you learn what it's going to do. You can always grant broader access later, but it's not a great starting point to give full access.

Codex works in a sandbox. By default, it can read and edit files within your git project directory. It will request approval to run other types of commands. When you approve a command, you can also allow the same command to be run again in the future, so you don't have to grant permission repeatedly.

### Working with Codex

Once Codex is running, you can type prompts to instruct the agent on what it should do. These can be questions about your code, discussions of what to build, or specific requirements that need to be followed:

```text
> What does the authentication middleware in this project do?

> Add input validation to the `/api/users` endpoint using zod

> The tests in tests/auth.test.ts are failing. Fix them.
```

You can **@mention files** in your repo by name or path, and Codex will provide find-as-you-type to make it easier. This is useful for directing the agent's attention:

```text
> Look at @src/routes/api.ts and add rate limiting to all endpoints
```

As Codex works, you'll see a mix of thinking tokens as well as tool calls (e.g., reading files, running bash commands, editing code) before it eventually completes its task and responds.

You can also run any bash command directly by prefixing it with `!`:

```text
> !npm test
> !git status
> !cat package.json
```

Codex will see both the command and its output, so this is a useful way to add context to the session. It's also common to have two terminals open when working with Codex: one running the agent and another for your own bash commands.

### Steering

Prompting in codex happens both before the agent starts, but also while it is working. We call this second type of prompting, **steering**. When you see the agent getting off track, or want it to go another way, write additional prompts to provide more instructions and _steer_ it back on track. For example:

> That approach is too complex. Use a simple Map instead of a full Redis cache

These instructions will be added to the current task and help guide the model. Steering is an important skill in agentic engineering: you aren't a passive participant in the creation of a solution and you should be actively participating all the time.

### Slash Commands

In addition to natural language prompts and steering messages, Codex provides slash commands for many common operations:

| Command    | What it does                                                              |
| ---------- | ------------------------------------------------------------------------- |
| `/init`    | Bootstrap a project for Codex, create an `AGENTS.md` template             |
| `/plan`    | Enter Plan Mode: Codex creates a plan but doesn't modify anything         |
| `/review`  | Enter Review Mode: Codex reviews changes in the repo or a specific commit |
| `/diff`    | See a diff of changes made so far in this session                         |
| `/undo`    | Undo what was done in the previous turn                                   |
| `/new`     | Start a new session, clearing the context                                 |
| `/compact` | Summarize and compress the context to free up space                       |
| `/status`  | Get information about the current session                                 |
| `/copy`    | Copy the latest output to the clipboard                                   |
| `/clear`   | Clear the terminal (same as `Ctrl+K`)                                     |
| `/quit`    | Exit Codex                                                                |

### Session Management

Sessions are the primary unit of work, analogous to a chat. As you work with codex on a problem, you add to the context of the current session. Eventually you'll fill that context and need to `/compact` it or start a `/new` session with its own context. Often an individual session will correspond to something you'd want to commit in git (e.g., a particular bug fix or feature).

When you quit Codex, you'll be given the session ID for the session you just left. You can always restart it later:

```bash
# Resume a specific session
codex resume <session_id>

# Resume the most recent session
codex resume --last
```

Your session context is cached under `~/.codex/sessions/`. This mirrors how developers organize work: focused sessions per task, easy resumption, and the ability to pick up where you left off or switch sessions mid-way through.

> [!TIP]
> The Access Token you use to access the Seneca hosted Foundry model will expire every hour, and you can use the `az` CLI to generate a new one. To do so you'll need to stop then restart codex (i.e., to update the environment variable that holds the access token), and you can use `codex resume --last` to continue where you were when you quit.

### Agent Workflows

Codex supports the full software development lifecycle through different modes and commands. Here's how a typical workflow maps onto the stages of building software:

**Plan** (`/plan`) — Work on specs, prioritize and estimate work, and figure out the sequence of tasks. In plan mode, the agent breaks a task down into sub-steps and gets your approval before starting. It's important to note that **the agent won't modify any files while in plan mode**, whereas in normal mode it will call tools freely. This is the "planning" agent with restricted permissions that we discussed above.

**Build** — The default mode. Give the agent a task and let it work: reading files, writing code, running commands, iterating until the task is complete.

**Test** — As discussed in the TDD section above, agents work best when they can verify their work. The agent will run tests, linters, type checks, and any other automated verification you have in place, iterating until everything passes.

**Review** (`/diff` and `/review`) — Review changes against a base branch (e.g., `main`) or review all local changes. The agent goes through the diffs and suggests bugs, issues, and improvements to fix. This is the review agent: read-only analysis of what's been done.

**Document** — Ask the agent to write or update documentation for the changes it has made, keeping docs in sync with code.

## AGENTS.md

When a coding agent starts a session, it doesn't know anything about your project, such as your coding conventions, tooling, project practices, preferred technologies, directory layout, etc. [Many projects](https://github.com/search?q=path%3AAGENTS.md+NOT+is%3Afork+NOT+is%3Aarchived&type=code) now use an [AGENTS.md](https://agents.md/) file to solve this problem by giving the agent **project-level context** before it begins working. An `AGENTS.md` file is a tool-agnostic way to have a coding agent read and include extra information in the context of every session, acting as a kind of dynamic system prompt.

> [!TIP]
> Most coding agents support `AGENTS.md`, so you can easily switch between agent harnesses and still get the same benefit.

You can have codex create an initial `AGENTS.md` file using the `/init` slash command, which will scaffold a template for you. From there, you customize it to match your project and team practices.

### Hierarchical Configuration

`AGENTS.md` files belong in git and can be placed at different levels of your directory tree:

- **Home directory** (`~/AGENTS.md`) — Global preferences that apply everywhere
- **Project root** (`./AGENTS.md`) — Project-specific context
- **Subdirectories** (`./src/api/AGENTS.md`) — Module-specific instructions

When the agent starts, these files are **concatenated** and added to the context, with more specific files taking precedence. This cascading approach lets you set broad defaults and override them where needed, similar to how `.gitignore` or ESLint configs work.

### What to Include

We're all familiar with `README.md` files, which are meant for humans and provide project descriptions, installation instructions and guidance on how to use the code. A `README.md` file is useful for **users** but overly verbose and non-specific for coding agents.

A good `AGENTS.md` file is **brief**, aiming for no more than 100 lines. It should include things like:

**Repo Map** — What's in the project: key directories, what is located where, the overall architecture.

```markdown
## Project Structure

- `src/api/` — Express route handlers
- `src/db/` — Database models and migrations
- `src/utils/` — Shared utility functions
- `tests/` — Test files, mirroring src/ structure
```

**Scripts and Commands** — How to run, test, lint, and build the project.

```markdown
## Commands

- `npm test` — Run the full test suite
- `npm run test:watch` — Run tests in watch mode
- `npm run lint` — Run ESLint
- `npm run build` — TypeScript compilation
```

**Guardrails** — Coding conventions, expectations for changes, things to avoid.

```markdown
## Conventions

- Use TypeScript strict mode; avoid `any` types
- All API endpoints must have input validation with zod
- Commit messages follow conventional commits format
- Never commit directly to main; always use feature branches
- Run `npm test` and make sure everything passes before considering any task complete
```

**Non-coding expectations** — Write comments, keep docs in sync, remove dead code, etc.

```markdown
## Expectations

- Add JSDoc comments to all exported functions
- Update README.md if adding new features or changing setup steps
- Remove unused imports and dead code
```

When you need to include more than 100 lines of context, **reference other Markdown files via Markdown links**, which the agent can read on demand when necessary (e.g., code review guidelines, architecture decision records). The agent can read these files when it needs them, keeping the base context light.

You should periodically update `AGENTS.md` as your project evolves. You can even ask the agent to help you update it based on recent changes.

## Conclusion

This week we moved from agents in general to the specific domain of **coding agents**: LLM agents whose tools let them read, write, edit, and execute code. We traced the spectrum from chat to autocomplete to pair programming to full delegation, and saw how coding agents represent a fundamental shift in the developer's role from writing code to guiding, reviewing, and making judgment calls about code.

We discussed how the ability to **close the loop**, verifying work through automated tests, is what separates coding agents from simple code generation, and how **Test-Driven Development** becomes the most powerful guardrail available: write failing tests first, then let the agent iterate until they pass. We explored the concept of **agentic engineering**, where the developer brings taste, experience, and discipline to a collaboration with an autonomous agent, including reviewing everything, maintaining git discipline, and never forgetting that generating code and building software are fundamentally different activities.

We surveyed the popular coding agent tools (Codex, Claude Code, Gemini CLI, OpenCode, Pi) and their shared architecture of primary agents, plan agents, and subagents with role-based permissions. We went deeper with **OpenAI's Codex CLI**, learning its permission model, slash commands, session management, and workflow modes. And we saw how **AGENTS.md** gives agents the project-level context they need to work effectively within a specific codebase.

Next week, we'll go further and explore the **Model Context Protocol** and explore how to build and connect MCP servers that give coding agents access to external tools, APIs, and data sources. We'll also look at more advanced patterns for multi-agent collaboration and how teams are organizing their workflows around coding agents in production.
