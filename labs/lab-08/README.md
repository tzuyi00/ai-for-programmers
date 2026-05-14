# Lab 8: A Visual Debugger

## Overview

This week we're learning that modern LLMs are increasingly able to process more than just text, that is, they are **multimodal**. Rather than always requiring dense prompting with text, we can give models the ability to "see" a blurry terminal error, a misaligned CSS layout, or a complex architectural diagram.

In this lab, you will build a CLI tool called `vis-fix`. It will take a screenshot of an error in a terminal, IDE, or other developer environment, **optimize it** for the web, analyze it using a **vision-capable** LLM, and **search the web** using the Tavily API to find the most current documentation and provide a fix.

### Key Concepts

1. **Image Pre-processing:** Resizing and compressing images to reduce latency and token costs.
2. **Multimodal Prompting:** Sending both text and Base64-encoded images via the OpenAI SDK.
3. **Web Search (Tool):** Defining a schema that allows the LLM to perform a web search.

> [!NOTE]
> You should read [this week's notes](../../weeks/week-10/README.md) before you attempt the lab.

---

## 1. The Stack

- **AI Provider:** [OpenRouter.ai](https://openrouter.ai/)
- **Vision Model:** `google/gemini-3-flash-preview` or another [vision-capable + tool-calling model](https://openrouter.ai/models?fmt=cards&input_modalities=text%2Cimage&supported_parameters=tools).
- **Search Tool:** [Tavily Search API](https://tavily.com/) (Free tier).
- **Libraries:**
  - **Python:** `openai`, `tavily-python`, `Pillow` (for images).
  - **JS/TS:** `openai`, `@tavily/core`, `sharp` (for images).

### Tavily Setup

#### Account and API Key

Create an account on [Tavily](https://app.tavily.com/). You can use your GitHub account to login and don't need a credit card to sign-up. The "Free" tier currently includes `1,000` search credits per month, which is more than enough for this lab. Get a Tavily API Key for your account and add it to your `.env` so you can use it in code.

> [!TIP]
> Tavily also claims to be "free for students" if you contact their support at <support@tavily.com>. However, the 1,000 credits per month in the Free tier is all we need.

#### Tavily Python SDK

- **GitHub Repository:** [tavily-ai/tavily-python](https://github.com/tavily-ai/tavily-python)
- **Official Documentation:** [Tavily Python Quickstart](https://docs.tavily.com/sdk/python/quick-start)
- **Installation:**

  ```bash
  pip install tavily-python
  ```

#### Tavily JavaScript / TypeScript SDK

- **GitHub Repository:** [tavily-ai/tavily-js](https://github.com/tavily-ai/tavily-js)
- **Official Documentation:** [Tavily JavaScript Quickstart](https://docs.tavily.com/sdk/javascript/quick-start)
- **Installation:**

  ```bash
  npm install @tavily/core
  ```

## 2. Step-by-Step Instructions

### Step 1: Image Optimization Data Pipeline

As we discussed in this [week's notes](../../weeks/week-10/README.md), we never want to send a raw 5MB+ PNG screenshot to an API. Doing so will be slow, expensive, and wasteful, since the LLM will have to resize the image anyway. Instead, we will implement a pre-processing step to resize any image where the longest side exceeds **1024px** and convert it to a **JPEG** at **85% quality**. We'll then create a base64 string from the image bytes.

> [!NOTE]
> The image size (`1024px`), format (`JPEG`), and quality (`85%`) are all values you can alter and experiment with as you test your tool. Use these as suggestions to get started.

#### Python (using Pillow)

```python
from PIL import Image
import io
import base64

def process_image(path):
    with Image.open(path) as img:
        img = img.convert("RGB") # Remove alpha channel
        img.thumbnail((1024, 1024)) # Proportional resize
        buffer = io.BytesIO()
        img.save(buffer, format="JPEG", quality=85)
        return base64.b64encode(buffer.getvalue()).decode("utf-8")
```

#### TypeScript (using Sharp)

```ts
import sharp from 'sharp';

async function processImage(path: string): Promise<string> {
  const buffer = await sharp(path)
    .resize(1024, 1024, { fit: 'inside' })
    .jpeg({ quality: 85 })
    .toBuffer();
  return buffer.toString('base64');
}
```

> [!TIP]
> Modify the code to write the size before and after processing to stderr as part of your debug logging, so it's easy to see what's happening.

### Step 2: Defining the Web Search Tool

Just as we did in [lab 5](../lab-05/README.md), we'll create a tool that our assistant can use to research its answers. In this case, we want to provide a `web_search` tool that has a schema like this:

```json
{
  "type": "function",
  "function": {
    "name": "web_search",
    "description": "Searches the web for technical documentation, coding errors, and other details to help with debugging.",
    "parameters": {
      "type": "object",
      "properties": {
        "query": {
          "type": "string",
          "description": "The search query to use based on the screenshot"
        }
      },
      "required": ["query"]
    }
  }
}
```

Use the tool calling techniques you learned to create a tool definition in Zod (TS/JS) or Pydantic (Python) that can be used with the OpenAI SDK.

> [!TIP]
> Use the **Tavily SDK** to do a search and fetch results (see the [Web Search notes from Week 09](../../weeks/week-09/web-search.md)).
> If you're having trouble getting search results on recent frameworks, try using the [additional parameters](https://docs.tavily.com/documentation/api-reference/endpoint/search#body-start-date) available like `start_date` in the Tavily Search docs. 

### Step 3: System Prompting for Vision Analysis and Web Search

You must create a suitable system prompt to define your debugging assistant. A good visual debugger prompt should require the model to approach the problem systematically, tell it how to use your tool, how to respond, etc. Consider things like:

1. **Describe:** "What do you see in the image? Identify error codes, source code, or specific UI elements."
2. **Verify:** "If the error involves a specific version of a library, use the `web_search` tool to find the 2026 documentation for it."
3. **Analyze:** "Describe the problem and how to approach solving it, referencing specific information you discovered doing a web_search"
4. **Fix:** "Provide a specific code snippet, CLI command, or other set of instructions to resolve the issue."

Write your own system prompt to capture all of the steps you want the assistant to follow, as well as the output you expect to receive and level of detail. Also consider how the model should report references to search results, and what it should do if it can't find any information and/or doesn't know the answer (e.g., what if you send it a picture of a horse).

### Step 4: Interaction Loop

In this lab, we'll process the model's response in a loop so that we can handle tool calls:

1. Load and optimize the screenshot, generating a base64 string.
1. Send the user's text prompt and the optimized `image_url` (formatted as a data URL) in a `message`'s `content`, along with the `tools` list to the model.
1. When the model responds, check if there are `tool_calls`.
1. If it did call your `web_search` tool, use the **Tavily SDK** to do a search and fetch results (see the [Web Search notes from Week 09](../../weeks/week-09/web-search.md)).
1. Send a _new_ request to the model containing all the previous messages (e.g., system prompt, user prompt, tool call) **plus** the tool's output (search results) to get the final answer. See the [Week 06 notes on Tool Calling](../../weeks/week-06/README.md) for a refresher.
1. When you get the final response, print it to `stdout`.

> [!IMPORTANT]
> **OpenRouter Image Format:**
> When sending the image, use the structure: `{"type": "image_url", "image_url": {"url": "data:image/jpeg;base64,base64_string..."}}`

---

## 3. Testing Scenarios

Your tool is not finished until it can handle these two specific tests:

1. **A "Modern" Error:** Take a screenshot of an error from a very recent framework (e.g., Next.js 16, TanStack Query v5, or any library released or significantly updated after your model's training cutoff). The goal is to force the model to realize it doesn't know the answer and trigger a web search.
2. **Terminal Screenshot:** Take a screenshot of a big stack trace or error in your terminal. See if the model can extract the relevant line number and file name without you typing it in.

---

## Submission & Grading

### 1. GitHub Repository

Link to your code. Ensure your `README.md` explains how to install the dependencies (`Pillow`/`sharp`, `openai`, `tavily`).

### 2. The Command Line Trace

Paste a transcript of a successful run where the model **used the search tool**.

- _Example:_ "I see a `TypeError` in your screenshot. Searching Tavily for 'Zod v3.23.0 parse issues'..."

### 3. Optimization Stats

Show the file size differences:

- What was the size of your original screenshot?
- What was the size of the processed JPEG before Base64 encoding?
- What is the size of the Base64 string?

### 4. Reflection

1. Was the model able to "read" the text? Did it also seem to understand the layout of the screen/error (e.g., knowing that red text equals an error)? Did you have to adjust the image optimization params to get good results (what did you end up with)?
2. How did adding the Tavily search tool change the quality of the fix compared to just letting the LLM "guess" based on the image alone? Was the model good at using the tool correctly? How did you handle web references in your output?
3. Try a "trick" image (e.g., a photo of a whiteboard with code or sunset). How did the model perform?
4. Were you able to use your tool while you coded this lab? How did it go?
