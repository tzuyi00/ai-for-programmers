# Lab 4: Structured Outputs & Code Reading

## Overview

In [Lab 2](../lab-02/README.md), you built a CLI tool that generated flashcards using prompt engineering and regular expression extraction. With a lot of patience and careful prompting, it was possible to get the model to (mostly) follow our instructions and produce the desired output. However, this approach was fragile. If the LLM added an extra newline, forgot to include the flashcard footer, or changed anything in the formatting of the response, your program wouldn't work correctly.

In this lab, you will **refactor** your application to use **Structured Outputs**. Instead of describing the format of the text we want the LLM to produce using words, you will force the LLM to return valid **JSON** that adheres to a strict **Schema**.

Additionally, you will migrate your app from a CLI tool into an **HTTP API Server**. This better simulates a real-world architecture, where a frontend app (e.g., web or mobile) requests data from your AI-powered backend using JSON as the interchange format.

## Learning Objectives

1. **Structured Outputs:** Use the structured output helpers in the OpenAI SDK to guarantee valid JSON.
2. **Schemas & Types:** Use **Zod** (TypeScript) or **Pydantic** (Python) to define a schema (i.e., the "shape" of your data).
3. **Code Reading:** Use an LLM to help you understand an existing server code containing "production-style" patterns (Middleware, CORS, Typing).
4. **API Testing:** Write a simple client script to send data to your API.

## The Stack

- **Language:** TypeScript (Node.js) or Python.
- **Server Framework:** [Hono](https://hono.dev/) (Node) or [FastAPI](https://fastapi.tiangolo.com/) (Python).
- **Schema Validation:** [Zod](https://zod.dev/) (Node) or [Pydantic](https://docs.pydantic.dev/) (Python).
- **Models:** Not all models are capable of responding using structured outputs ([OpenRouter has ~200 models that do support it](https://openrouter.ai/models?order=pricing-low-to-high&supported_parameters=structured_outputs)). Experiment with a few different models to see which ones work the best. For example, here are some options to try from OpenAI and Google: `openai/gpt-5-nano`, `google/gemini-2.5-flash-lite`, `openai/gpt-4.1-nano`, `openai/gpt-4o-mini`, `openai/gpt-5-mini`, `openai/gpt-4.1-mini`, `google/gemini-3-flash-preview`, etc. Keep track of the models you try, and how well they work, so you can report on this in your reflection.

> [!IMPORTANT]
> Since we're going to be working with non-free models this week, you should pay attention to your spending. The [cost.js](../lab-02/cost.js) and [cost.py](../lab-02/cost.py) code from lab 2 can be incorporated to log spending info, and/or the [check-credits.js](../../tools/check-credits.js) script can be used to check your API Key spending and remaining credit. You don't have to be afraid of spending money (this lab shouldn't cost very much), but since you always need to pay attention to costs when using LLMs, this is a good practice.

## Part 1: Server Setup & Code Reading

In the real world, you rarely write everything from scratch. Instead, you usually have to integrate your AI logic into an existing application that uses APIs, dependencies, or patterns you might not know.

Below you've been provided with the code for an existing HTTP API server. **Do not write this code yourself.** Copy the code for your chosen language.

### Step 1: Create the Server File

#### Option A: TypeScript (Node.js) and Hono

We'll try working with something new and use the [Hono](https://hono.dev/) web framework. Hono includes excellent [HTML docs for humans](https://hono.dev/docs/) and [full Markdown docs for LLMs](https://hono.dev/llms-full.txt). The docs for LLMs can be used when discussing Hono with LLMs in prompts.

- Create the `labs/lab-04` and initialize a new project: `npm init -y`
- Install dependencies: `npm install hono @hono/node-server @hono/zod-validator dotenv openai zod`
- Install dev dependencies: `npm install -D typescript @types/node tsx`
- Create a `tsconfig.json` file:

  ```json
  {
    "compilerOptions": {
      "target": "ESNext",
      "module": "NodeNext",
      "strict": true,
      "skipLibCheck": true,
      "types": ["node"],
      "outDir": "./dist"
    },
    "exclude": ["node_modules"]
  }
  ```

- Create a `scripts` object in your `package.json` file:

  ```json
  "scripts": {
    "dev": "tsx watch server.ts",
    "build": "tsc",
    "typecheck": "tsc --noEmit",
    "start": "node dist/server.js"
  },
  ```

- Create `server.ts` and paste the following code:

  ```typescript
  import { serve } from '@hono/node-server';
  import { Hono } from 'hono';
  import { cors } from 'hono/cors';
  import { timing } from 'hono/timing';
  import { logger } from 'hono/logger';
  import { zValidator } from '@hono/zod-validator';
  import * as z from 'zod';

  // NOTE: you will implement this code
  import { generateFlashcards } from './flashcard-generator';

  const app = new Hono();

  app.use(logger(), timing());
  app.use('/api/*', cors());

  const generateSchema = z.object({
    notes: z.string().min(1, "Field 'notes' is required."),
    count: z.number().optional().default(3),
  });

  app.post('/api/generate', zValidator('json', generateSchema), async (c) => {
    try {
      const { notes, count } = await c.req.valid('json');
      const result = await generateFlashcards(notes, count);

      return c.json(result);
    } catch (error: any) {
      console.error('Server Error:', error);
      return c.json(
        {
          error: 'Failed to generate flashcards.',
          details: error.message,
        },
        500
      );
    }
  });

  const port = 3000;
  console.log(`🚀 Server running on http://localhost:${port}`);

  serve({
    fetch: app.fetch,
    port,
  });
  ```

- Run your server with `npm run dev`

#### Option B: Python and FastAPI

We'll try working with something new and use the [FastAPI](https://fastapi.tiangolo.com/) web framework. FastAPI has excellent [HTML docs for humans](https://fastapi.tiangolo.com/learn/), and is well understood by LLMs.

- Install dependencies: `pip install fastapi uvicorn python-dotenv openai pydantic`
- Create `server.py` and paste the following:

  ```python
  import uvicorn
  import time
  from fastapi import FastAPI, HTTPException, Request
  from fastapi.middleware.cors import CORSMiddleware
  from pydantic import BaseModel

  # NOTE: you will implement this code
  from flashcard_generator import generate_flashcards

  app = FastAPI()

  app.add_middleware(
      CORSMiddleware,
      allow_origins=["*"],
      allow_methods=["*"],
      allow_headers=["*"],
  )

  @app.middleware("http")
  async def add_process_time_header(request: Request, call_next):
      start_time = time.time()
      response = await call_next(request)
      process_time = time.time() - start_time
      response.headers["X-Process-Time"] = str(process_time)
      return response

  class GenerateRequest(BaseModel):
      notes: str
      count: int = 3

  @app.post("/api/generate")
  async def generate_cards(request: GenerateRequest):
      try:
          result = await generate_flashcards(request.notes, request.count)
          return result
      except Exception as e:
          print(f"Server Error: {e}")
          raise HTTPException(status_code=500, detail=str(e))

  if __name__ == "__main__":
      print("🚀 Server running on http://localhost:3000")
      uvicorn.run(app, host="0.0.0.0", port=3000)
  ```

- Run your server with `python server.py`

### Step 2: Code Reading Exercise

The server code above uses several concepts we haven't explicitly covered, and dependencies that are likely new. Instead of guessing what they do, we will use code reading techniques we learned in [week 4](../../weeks/week-04/README.md) to have an LLM help us read and understand the code.

Use the following text as a starting point to create a prompt you'll use to read this code with the help of an LLM. Modify the text as you see fit, then paste the prompt and server code into an LLM (ChatGPT, Claude, Gemini, etc.). Read the response carefully and ask follow-ups until you can discuss the code in your own words.

> I'm working on a lab for one of my programming courses, and we have to integrate code with this existing API server. There are parts of this code that I don't understand, and I'm not familiar with all of its dependencies and patterns/practices being used.
>
> Here is the server code:
>
> `...server code...`
>
> Before I start working with the code, I need to understand how it works:
>
> 1. I'm familiar with `express.js`, but I need to learn this new HTTP framework. Can you get me started by explaining this code in terms I'll understand?
> 2. There's a bunch of middleware being used. Explain the purpose of each. Why would a production app need these? What value are they adding here?
> 3. The `/api/generate` route uses a schema, which is new to me. How is it defined and used? What data format does it expect to receive and how does it validate this?
> 4. The TypeScript/Hono version uses `c.req.valid('json')`, and the Python/FastAPI version uses a class `GenerateRequest`. How does this approach achieving the goal of validating input data? What's happening in the background?
> 5. If I wanted to test this server in a simple way, how would I approach it?
> 6. What are some other important questions that I didn't ask, but should have, in order to understand this code? What are the answers to these questions?

**Save the LLM's explanation.** You will need to summarize your findings in the submission reflection.

Now, using your own words, **manually add comments** to the server code to add clarity (i.e., don't have the LLM do it). Start with a large comment block at the top, which summarizes the server code in general. Then add inline comments throughout the code to help clarify the purpose of everything in the file.

> [!IMPORTANT]
> Remember, you are responsible for every line of code you ship, whether you wrote or not. You have to understand all of the code in your programs.

Share your commented version of the server code into the LLM chat and prompt again:

> Based on our previous discussion, I've tried to document how this server code works, in order to improve my understanding.
>
> Here is my commented server code:
>
> `...commented server code...`
>
> Can you review my work and offer any suggestions for improving or correcting it? Specifically:
>
> 1. Does my initial comment block properly explain what the server code is doing in general? Have I missed any important details?
> 2. My inline code comments are there to aid my understanding, but I also want to make sure they follow best practices. Do any of them need to be improved in terms of content, style, or format?
> 3. Have I missed any important comments about how this code is working?
>
> Only respond with suggestions for changes that I should make, don't repeat the code with the changes (i.e., I want to do this myself so I learn).

---

## Part 2: Defining the Schema

In [Lab 2](../lab-02/README.md), you described the SQR flashcard format in English as part of the system prompt. In this lab, you will define it more precisely using a **schema** in code. This will serve as a contract between what your application expects and what the LLM produces.

Create a file named `schemas.ts` (TS) or `schemas.py` (Python) to hold your schema. Then define a schema using **Zod** (TS) or **Pydantic** (Python) that matches the following requirements. Refer to the [Week 5 Notes on Structured Output](../../weeks/week-05/README.md) for syntax examples.

### Flashcard Fields

Your schema should include the proper type and description of each flashcard field.

1. `scenario`: A realistic situation where this concept applies
2. `question`: A specific question about the scenario
3. `response`: The correct answer
4. `reference`: A direct quote from source notes
5. `why_it_matters`: An explanation of significance
6. `common_mistake`: A quote of what a confused student might say

> [!TIP]
> **Simplify the Common Mistake:** In [Lab 2](../lab-02/README.md), we asked for a quote AND an explanation. To keep the schema simple for this lab, you can simply ask for the **quote** string of the common mistake.

### Flashcards Response Format

The API should return an object containing a `flashcards` list.

- Field name: `flashcards`
- Type: Array/List of the Flashcard objects defined above.

```json
{
  "flashcards": [
    {...},
    {...},
    {...}
  ]
}
```

---

## Part 3: Implementing the Flashcard AI Generation Logic

Now you will implement the logic to call the LLM. Create a file named `flashcard-generator.ts` (TS) or `flashcard_generator.py` (Python).

Below, you have been provided with a **stub** (the function signature). You must fill in the body of the function.

### Requirements

1. **System Prompt:** Create a new `INSTRUCTIONS.md`.
   - It should still define the role and rules for generating flashcards.
   - **Remove** all instructions about formatting, `=== CARD ===`, etc. Instead, we'll use the schema to enforce the format.
   - **Add** new instructions explicitly telling the model to return **JSON** formatted flashcards matching the provided schema, giving examples (e.g., turn your few-shot examples into JSON that matches the schema). Structured outputs still require you to help the model understand what it must produce.
2. **Structured Output:** Use the OpenAI SDK structured output helpers to enforce your schema.
   - **TS:** Use `zodResponseFormat` from `openai/helpers/zod`.
   - **Python:** Use `client.beta.chat.completions.parse` with `response_format=YourPydanticClass`.
3. **Return Value:** The function must return the parsed object (the list of flashcards), not a string.

### TypeScript Stub

```typescript
import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';

// Import your Zod schema (modify the names to match)
import { FlashcardResponseSchema } from './schemas';

/**
 * Generates flashcards from the provided notes using Structured Outputs.
 * @param notes - The raw text of the course notes
 * @param count - The number of cards to generate
 * @returns A Promise resolving to the structured JSON data
 */
export async function generateFlashcards(notes: string, count: number) {
  // TODO:
  // 1. Load your system prompt from INSTRUCTIONS.md
  // 2. Call openai.chat.completions.create (or .parse)
  // 3. Use response_format: zodResponseFormat(FlashcardResponseSchema, "flashcards")
  // 4. Return the parsed data (completion.choices[0].message.parsed)
}
```

### Python Stub

```python
import os
from openai import OpenAI

# Import your Pydantic model (modify the names to match)
from schemas import FlashcardResponse

async def generate_flashcards(notes: str, count: int) -> FlashcardResponse:
    """
    Generates flashcards from the provided notes using Structured Outputs.
    Args:
        notes: The raw text of the course notes
        count: The number of cards to generate
    Returns:
        The validated Pydantic object containing the flashcards
    """
    # TODO:
    # 1. Load your system prompt from INSTRUCTIONS.md
    # 2. Call client.beta.chat.completions.parse
    # 3. Use response_format=FlashcardResponse
    # 4. Return the parsed data (completion.choices[0].message.parsed)
    pass
```

---

## Part 4: Client Script for Testing

Since we are building an API, we can't just run the generator from the command line. We need to send an `HTTP POST` request to our running server. We will write a simple client script to test our server.

1. Create a file named `test-client.js` or `test_client.py`.
2. Create a `notes.md` test file with your sample notes for testing
3. Use the code below, modifying as necessary.
4. Start your server in one terminal (`npm run dev` or `python server.py`).
5. Run this client script in a **second** terminal.

### Node.js Client

_Run with: `node test-client.js`_

```typescript
import { readFile } from 'node:fs/promises';
import path from 'node:path';

// TODO: define a path to a notes file for testing...
const notesPath = 'notes.md';

async function main() {
  try {
    // 1. Read the notes file (make sure this file exists!)
    console.log(`📖 Reading notes from: ${notesPath}`);
    const notesContent = await readFile(notesPath, 'utf-8');

    // 2. Prepare the payload
    const payload = {
      notes: notesContent,
      count: 2,
    };

    console.log('⚡ Sending request to server...');
    const startTime = performance.now();

    // 3. Send POST request
    const response = await fetch('http://localhost:3000/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const endTime = performance.now();
    console.log(`⏱️  Request took ${(endTime - startTime) / 1000}s`);

    // 4. Handle Response
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Server error ${response.status}: ${errorText}`);
    }

    const data = await response.json();

    // 5. Pretty Print the JSON
    console.log('\n✅ Success! Received Structured Data:');
    console.log(JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

main();
```

### Python Client

_Run with: `python test_client.py`_

```python
# `pip install requests`
import requests
import os
import json
import time

# TODO: define a path to a notes file for testing...
notes_path = "notes.md"


def test_server():
    try:
        print(f"📖 Reading notes from: {notes_path}")
        with open(notes_path, "r", encoding="utf-8") as f:
            notes_content = f.read()

        # 2. Prepare the payload
        payload = {
            "notes": notes_content,
            "count": 2
        }

        print("⚡ Sending request to server...")
        start_time = time.time()

        # 3. Send POST request
        response = requests.post(
            "http://localhost:3000/api/generate",
            json=payload
        )

        end_time = time.time()
        print(f"⏱️  Request took {end_time - start_time:.2f}s")

        # 4. Handle Response
        if response.status_code != 200:
            print(f"❌ Server error {response.status_code}: {response.text}")
            return

        data = response.json()

        # 5. Pretty Print the JSON
        print("\n✅ Success! Received Structured Data:")
        print(json.dumps(data, indent=2))

    except FileNotFoundError:
        print(f"❌ Error: Could not find file at {notes_path}")
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    test_server()
```

## Submission Requirements

Push all of your code to GitHub, then create a document (Word/PDF) with the following:

1. **Link to code for lab on GitHub:**
   1. Make sure it's under `labs/lab-04/*`
   2. Make sure you've pushed the latest commits
   3. Make sure you haven't leaked any secrets
2. **Code Reading Reflection:**
   - Summarize what you learned from the LLM about the server code.
   - Paste the final commented version of your server code
3. **Prompt Changes:**
   - Include your new `INSTRUCTIONS.md` with the changes for structured outputs and your schema.
   - Briefly explain the changes, and any issues you encountered when testing the new prompt
4. **Evidence of Success:**
   - A screenshot of your **Client Script terminal** showing the "✅ Success!" message and the pretty-printed JSON output with the expected flashcards.
5. **Structured Outputs Reflection:**
   - List the models you tried, and briefly how they each did at producing high-quality, well formatted flashcards
   - Did you run into any issues getting your model to produce the correct format? How did you overcome them?
   - Did the model get "dumber" when you forced it to respond in JSON or were the results similar?
6. **Code:**
   - Paste the contents of your `schemas` file.
   - Paste the contents of your `flashcard-generator` file.

**Submit to Blackboard.**
