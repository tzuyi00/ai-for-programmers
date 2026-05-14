# Lab 5: Tool Calling with GitHub Context

## Overview

In [Lab 3](../lab-03/README.md), you built a CLI tool, `pr-explain`, to analyze GitHub Pull Requests by fetching the diff and comments, then asking an LLM to explain what's happening. The LLM was able to generate a useful analysis because it had access to the code changes and the discussion in a single prompt.

However, there there was only so much you could accomplish with this approach: **a diff only shows the lines that changed, not the surrounding code**. To truly understand _why_ a change was made, the LLM often needs to see more, or all of the file, or related files in the repository.

In this lab, you will extend your `pr-explain` tool to give the LLM the ability to **fetch additional context from GitHub when needed** using **Tool Calling**.

> [!NOTE]
> We are going to be updating the code for lab 3 to include a tool call. Consider making a copy of your `labs/lab-03/*` files into `labs/lab-05`, and use them as a starting point for modifications.

## Learning Objectives

1. **Tool Calling:** Implement the OpenAI Function Calling API to give LLMs access to external data sources.
2. **GitHub Raw URLs:** Learn the URL pattern for fetching raw file content from GitHub repositories.
3. **Context Management:** Handle large files that exceed token limits.
4. **Prompt Engineering:** Write system prompts that teach the LLM _when_ and _how_ to use tools appropriately.

## The Difficulty of Understanding Diffs Without Full Context

A diff is a highly compressed description of a code change. Consider this diff that refactors some error handling logic:

```diff
diff --git a/packages/react-reconciler/src/ReactFiberWorkLoop.js b/packages/react-reconciler/src/ReactFiberWorkLoop.js
index a1b2c3d..e4f5g6h 100644
--- a/packages/react-reconciler/src/ReactFiberWorkLoop.js
+++ b/packages/react-reconciler/src/ReactFiberWorkLoop.js
@@ -1847,6 +1847,12 @@ function handleThrow(root, thrownValue) {
   }

   if (thrownValue === SuspenseException) {
+    // Check if we're already handling a Suspense boundary
+    if (suspenseHandlerStackCursor.current !== null) {
+      // Re-throw to let the outer boundary handle it
+      throw thrownValue;
+    }
+
     thrownValue = getSuspendedThenable();
     suspendedThenable = thrownValue;
   }
```

**Question:** Why is this check necessary? What is `suspenseHandlerStackCursor`? What happens if we don't re-throw?

Looking at just these 6 new lines, the LLM can see:

- There's a `null` check on something called `suspenseHandlerStackCursor.current`
- If it's not `null`, we re-throw
- There's a comment about "outer boundary"

But without seeing the rest of the file, the LLM cannot understand:

- How `suspenseHandlerStackCursor` is initialized and managed
- What the existing error handling flow looks like
- What other Suspense-related logic exists in this file
- Whether there are other similar checks elsewhere in the function

If the LLM could **fetch the full file from GitHub** for `packages/react-reconciler/src/ReactFiberWorkLoop.js`, it could see:

- The full `handleThrow` function (maybe 100+ lines) to understand the complete error handling flow
- How `suspenseHandlerStackCursor` is defined and used throughout the file
- Other Suspense boundary checks that establish the pattern
- The broader context of when this function is called
- Related helper functions that work with the stack cursor

This is exactly what we'll build in this lab: a tool that lets the LLM act and say _"I need to see the full file to understand this change"_, then fetch it.

## Part 1: Understanding the GitHub Raw URL Pattern

Before implementing the new tool, we need to review how to fetch raw file content from GitHub. As we learned in [Week 4's notes on Reading Code on GitHub](../../weeks/week-04/README.md), GitHub provides multiple ways to access files. For our purposes, we need the **raw text content**, not the standard HTML view.

Raw file access is available via the `raw.githubusercontent.com` origin, for example: <https://raw.githubusercontent.com/{owner}/{repo}/{ref}/{filepath}>. The URL parameters we need to supply are:

- `{owner}`: The GitHub username or organization (e.g., `microsoft`)
- `{repo}`: The repository name (e.g., `vscode`)
- `{ref}`: A branch name (e.g., `main`), tag (e.g., `v1.99`), or commit SHA
- `{filepath}`: The path to the file (e.g., `package.json` or `src/vs/base/common/strings.ts`)

For example:

- **Latest version on main branch:** <https://raw.githubusercontent.com/microsoft/vscode/refs/heads/main/package.json>
- **Specific commit:** <https://raw.githubusercontent.com/microsoft/vscode/2fd8ee18be0ab58d74c2120dc5ba29f62be49fde/package.json>
- **Specific release:** <https://raw.githubusercontent.com/microsoft/vscode/refs/heads/release/1.99/package.json>

### Manual Testing

Before writing code, test this pattern manually:

1. Pick a public GitHub repository you're familiar with (or use `microsoft/vscode`)
2. Navigate to a file in your browser (e.g., `README.md`)
3. Note the current branch or commit SHA
4. Construct the raw URL using the pattern above
5. Paste it in your browser and verify you get the raw file content (not HTML)

**Remember this URL, which we'll use later for testing.**

## Part 2: Implement the `get_github_file` Tool

Create a new file `tools.ts` (or `tools.py`) in your `labs/lab-05` directory.

### Requirements

You need to implement a function, `getGitHubFile` (TypeScript/JavaScript) or `get_github_file` (Python), that does the following:

1. **Accepts parameters:**
   - `owner`: GitHub username/org
   - `repo`: Repository name
   - `filepath`: Path to the file
   - `ref`: Branch/tag/commit (should default to `"main"`)
   - `maxLines`: Maximum lines to return (should default to something reasonable like `500`)

2. **Fetches the file:**
   - Constructs the raw GitHub URL using the pattern from Part 1
   - Uses `fetch` (Node) or `requests` (Python) to get the content
   - Handles errors appropriately (404 not found, network issues, rate limits, etc.)

3. **Handles large files:**
   - Files can be huge (thousands of lines). You need to prevent the LLM from wasting tokens on massive files.
   - Count the total number of lines in the file
   - If the file exceeds `maxLines`, truncate it to the first `maxLines` lines
   - Add a message at the **bottom** of the truncated content: `\n\n[File truncated: showing first 500 of 1,234 lines]`
   - This placement ensures the LLM sees the beginning of the file (usually most important) and knows there's more

4. **Returns:**
   - The file content as a string
   - Or a clear error message if something went wrong, which helps the LLM fix its own error

#### Rate Limits

The `raw.githubusercontent.com` endpoint has rate limits:

- **Unauthenticated**: 60 requests/hour per IP
- **Authenticated**: 5,000 requests/hour

For this lab, unauthenticated requests are fine, but be aware:

- Don't test with PRs that have dozens of files
- If you hit the limit, wait an hour or use a GitHub token
- In production, you'd want to implement caching and authentication

**Optional Enhancement**: Add a simple cache to avoid re-fetching the same file multiple times in one session (e.g., write it to a `.cache/` directory and prefer reading it from there vs. the network when available).

### Testing Your Tool

Before integrating your tool with the LLM, test your function directly. Create a simple test file to invoke your function with a known repo and file:

**TypeScript/JavaScript:**

```javascript
// test-tool.js
import { getGitHubFile } from './tools';

async function test() {
  console.log('Testing get_github_file...\n');

  const content = await getGitHubFile('microsoft', 'vscode', 'package.json', 'main');

  console.log(content);
}

test();
```

**Python:**

```python
# test_tool.py
from tools import get_github_file

def test():
    print("Testing get_github_file...\n")

    content = get_github_file(
        "microsoft",
        "vscode",
        "package.json",
        "main"
    )

    print(content)

if __name__ == "__main__":
    test()
```

**Run it:** `node test-tool.js` (or `python test_tool.py`)

**Expected:** You should see the contents of VSCode's `package.json`, possibly truncated with a message if it's too long.

**Test edge cases:**

- What happens if you request a file that doesn't exist?
- What happens if you misspell the repo name?
- What happens with a very large file?

Once you're confident that your function is working correctly, you can turn it into an LLM-accessible tool.

## Part 3: Defining the Tool Schema

The LLM needs to know that your function exists and how to call it. You do this by providing a **Tool Definition** in the form of a JSON Schema. A tool definition tells the LLM:

1. The function's **name**
2. A **description** of what it does and when to use it
3. The **parameters** it accepts (`name`, `type`, `description`)
4. Which parameters are **required**

> [!TIP]
> Review the [Week 6 notes](../../weeks/week-06/README.md) to understand this structure and how to create a schema in Zod (TypeScript/JavaScript) or Pydantic (Python).

In your main PR analysis file (i.e., where you call the LLM to analyze the PR), create a tool definition for your function. You need to consider the following:

- **Description:** How do you explain to the LLM when this tool is useful? Be specific. Don't just say "fetches files." Explain the _context_ where it should be used, and _how_ to use it.
- **Parameter descriptions:** The LLM will read these to understand what to pass. Make them clear and include examples.
- **Required vs Optional:** Which parameters must always be provided? Which have sensible defaults?

### Example Tool Definition Structure

Your tool definition will look something like this:

**TypeScript/JavaScript:**

```javascript
const tools = [
  {
    type: 'function',
    function: {
      name: 'get_github_file',
      description: '...', // Your description here
      parameters: {
        type: 'object',
        properties: {
          owner: {
            type: 'string',
            description: '...',
          },
          // ... other parameters
        },
        required: ['owner' /* other properties here ... */],
        additionalProperties: false,
      },
    },
  },
];
```

**Python:**

```python
tools = [
    {
        "type": "function",
        "function": {
            "name": "get_github_file",
            "description": "...",
            "parameters": {
                "type": "object",
                "properties": {
                    "owner": {"type": "string", "description": "..."},
                    # ... other parameters
                },
                "required": [
                    "owner",
                    # other properties here ...
                ],
                "additionalProperties": False
            }
        }
    }
]
```

## Part 4: Implementing the Tool Calling Loop

When you add `tools` to your chat completion API call, the LLM's behavior changes:

**Before (Normal Chat, no Tools):**

```text
user: "Explain this diff..."
assistant: "This diff adds a new dependency..."
```

**After (With Tools):**

```text
user: "Explain this diff..."
assistant: "I need more context. Let me fetch package.json..."
    [Returns a tool_call instead of text]
user: [Execute the tool, return the result]
assistant: "Based on the diff, comments, and file I've read, this adds ripgrep, which is used for..."
```

We need to add support for the new tool call and tool result steps, and make it possible for the LLM to do them multiple times.

### Updated Flow

You need to implement a loop that handles this back-and-forth for tool calls and results:

1. Send initial message to LLM (with tools available)
2. Check the response:
   - If it's a text message, return it (we're done)
   - If it's a `tool_call`, execute the function, add the result to the conversation, go to step 1 and repeat

> [!TIP]
> See the TypeScript/JavaScript and Python code examples in the [Week 6 notes](../../weeks/week-06/README.md) for help implementing this.

Modify your PR analysis function to:

1. Add the `tools` array to your API call
2. Check if `response.choices[0].message` contains `tool_calls`
3. If yes:
   - Extract the function name and arguments
   - Call your `get_github_file` function with those arguments
   - Add the result back to the messages array with the correct format
   - Call the API again with the updated conversation
4. If no:
   - Return the text response as before

**Important:** You need to maintain the full conversation history as your loop progresses. Each tool call and result must be added to the `messages` array in the correct format.

#### Loop Structure Pseudocode

Here's the general structure you need to implement:

```python
def analyze_pr_with_tools(pr_data):
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": f"Analyze this PR:\n{pr_data}"}
    ]

    max_iterations = 5  # Prevent infinite loops (5 is picked at random, use your judgement)
    iteration = 0

    while iteration < max_iterations:
        iteration += 1

        # 1. Call the LLM with current messages and tools
        response = call_llm(messages, tools)
        assistant_message = response.choices[0].message

        # 2. Add assistant's response to messages
        messages.append(assistant_message)

        # 3. Check if there are tool calls
        if not assistant_message.tool_calls:
            # No more tool calls - we have a final answer
            return assistant_message.content

        # 4. Execute each tool call
        for tool_call in assistant_message.tool_calls:
            # Parse arguments
            args = json.parse(tool_call.function.arguments)

            # Execute the function
            result = execute_tool(tool_call.function.name, args)

            # 5. Add tool result to messages
            messages.append({
                "role": "tool",
                "tool_call_id": tool_call.id,
                "content": result
            })

        # Loop continues with updated messages

    return "Max iterations reached"
```

### Debugging

- Add `console.log`/`print` statements to see what the LLM is requesting and when your tool is being called
- Print the tool call arguments to verify that they are correct
- Check that you are formatting the tool result message properly
- Test with a simple case first (a PR that clearly needs one file)

## Part 5: Update Your System Prompt

Your system prompt from Lab 3 needs to be updated to include information about your tool and to teach the LLM how to use this new capability.

### What to Add

You need to add instructions that explain:

1. **That a tool is available**: Let the model know that it has access to the tool and what it is called
2. **What the tool does:** Describe the function in plain English
3. **When to use it:** Give specific scenarios where fetching a file would be helpful
4. **How to use it:** Explain what information the LLM needs to provide
5. **When NOT to use it:** The LLM shouldn't fetch files unnecessarily, only when it genuinely needs more context

### Prompt Engineering Considerations

It can be challenging to get an LLM to use a tool correctly. Your system prompt needs to anticipate common problems and give good guidance. Think about:

- Should the LLM fetch files proactively, or only when it's uncertain?
- How do you prevent the LLM from fetching every file mentioned in the diff?
- Should the LLM explain to the user what it's doing? (e.g., "Let me fetch package.json to understand the dependency structure...")

Once you've thought these through, add a new section to your system prompt that teaches the LLM how to use your tool effectively.

## Part 6: Testing & Iteration

### Models

You should experiment with some different models. Here are a few suggestions (prices change frequently):

- [Step 3.5 Flash (free)](https://openrouter.ai/stepfun/step-3.5-flash:free) - 256K context
- [GLM 4.7 Flash](https://openrouter.ai/z-ai/glm-4.7-flash) - 200K context, $0.06/M input, $0.40/M output
- [Gemini 2.5 Flash Lite](https://openrouter.ai/google/gemini-2.5-flash-lite) - 1M context, $0.10/M input, $0.40M output
- [Grok 4.1 Fast](https://openrouter.ai/x-ai/grok-4.1-fast) - 2M context, $0.20/M input, $0.50/M output
- [GPT-5 Mini](https://openrouter.ai/openai/gpt-5-mini) - 400K context, $0.25/M input, $2.00/M output
- [Kimi K2.5](https://openrouter.ai/moonshotai/kimi-k2.5) - 262K context, $0.45/M input, $2.50/M output

### Test Cases

Find or use these types of PRs to test your tool:

1. **Simple case:** A PR that modifies `package.json` or `README.md`
   - The LLM should fetch the full file to understand context
2. **Multi-file case:** A PR that changes multiple related files
   - Does the LLM fetch the right files?
   - Does it fetch too many files?
3. **No context needed:** A PR with a very clear, self-contained change
   - The LLM should NOT fetch files unnecessarily

### Iteration

You will likely need to iterate on:

- Your tool implementation (handling edge cases)
- Your tool description (clarifying when to use)
- Your system prompt (teaching better judgment and understanding)

**Document your iterations:** What didn't work at first? How did you fix it?

## Submission Requirements

Create a document (Word or PDF) and submit it to Blackboard.

### 1. GitHub URL

Link to your `lab-05/` code on GitHub.

### 2. Tool Implementation

Paste your function code with comments explaining:

- How you handle large files
- How you handle errors
- Any design decisions you made

### 3. Tool Definition

Paste your tool schema (the JSON object you pass to the API).

### 4. Updated System Prompt

Paste the section you added to teach the LLM about using the tool.

### 5. Test Results

Run your tool on **two different PRs**:

1. One where the LLM should fetch additional context
2. One where it shouldn't need to

For each, include:

- The PR URL
- A screenshot or paste of the console showing the tool being called (or not called)
- The final analysis output

### 6. Reflection

Answer these questions:

1. **Testing and Development Iterations**: What didn't work at first? How did you fix it?

2. **Tool Calling Behavior:** How good was the LLM at using the tool appropriately? Did it fetch files when it should? Did it avoid fetching when it shouldn't?

3. **Prompt Engineering:** What was involved in teaching the LLM when to use the tool? What instructions worked? What didn't?

4. **Context Quality:** When the LLM fetched additional files, did it produce better analysis? Give a specific example.

5. **Challenges:** What was the hardest part of implementing tool calling? How did you overcome it?
