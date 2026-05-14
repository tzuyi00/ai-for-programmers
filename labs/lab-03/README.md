# Lab 3: GitHub PR Explainer

## Overview

As a developer you will be asked to look at many Pull Requests (PR) on GitHub, and often the code or conversation may be confusing. The code changes might be complex (the **DIFF**), and the discussion between the author and the maintainers might be heated, technical, or assume things you don't know about (the **Comments**).

In this lab you will build a CLI tool called `pr-explain` that takes a GitHub PR URL, fetches **both** the code changes and the conversation history, and uses an LLM to act as a "Principal Engineer," synthesizing the technical changes with the human context, helping you read and understand what's going on.

### Key Concepts

1. **URL Parsing:** Converting UI URLs to Raw/API URLs.
2. **Code-as-Text Prompting:** Combining Code (Diffs) and Natural Language (JSON Comments) in one prompt.
3. **Use of Delimiters:** Using fenced code blocks, Markdown, and other delimiters to keep the LLM from getting confused.
4. **Prompt Engineering:** Applying techniques from Week 3 and 4 (Roles, XML Delimiters, Chain of Thought, code reading prompt strategies) to generate high-quality analysis.

## 1. The Stack

- **Language:** Python or Node.js (Types/TypeScript highly encouraged).
- **AI Provider:** OpenRouter.ai.
- **Model:** Use a free model like [gemini-2.0-flash-exp:free](https://openrouter.ai/google/gemini-2.0-flash-exp:free), falling back to a cheap, paid model like [google/gemini-2.5-flash-lite](https://openrouter.ai/google/gemini-2.5-flash-lite) if you get rate-limited.
- **Data Source:** Public GitHub Repositories.

## 2. Step-by-Step Instructions

### Step 1: URL Parsing

Your tool needs to accept a standard GitHub PR URL, for example:

<https://github.com/microsoft/vscode/pull/206668>

Write a function that confirms the URL's `origin` (i.e., `https://github.com`) and parses the `path` to extract the following information:

1. The **Owner**: `microsoft`
2. The **Repo**: `vscode`
3. The **Pull Request Number**: `206668`

If the user provides a URL that is not a valid GitHub PR, print an error and exit.

### Step 2: Fetching the Code (The DIFF)

As we learned in the [notes this week](../../weeks/week-04/README.md), we don't want to scrape the HTML page when better formats exist. For a code change on GitHub, we prefer using the raw **DIFF** or **patch** format.

> [!NOTE]
> A DIFF is a code change, while a patch is that same code change formatted as an email message, with info about who made the change, when it was made, etc. Think about which would be most useful to use in your tool.

Construct the diff or patch URL by appending `.diff` or `.patch` to the input URL, for example:

<https://github.com/microsoft/vscode/pull/289861.diff>
<https://github.com/microsoft/vscode/pull/289861.patch>

Fetch the text, and if the diff/patch is longer than `100,000` characters (our models this week have a 1 million token context), truncate it, warn the user with a message, and add a note to the prompt `...[Diff Truncated]...`. This prevents us from using our entire token budget on massive PRs.

### Step 3: Fetching the Context (The API)

To understand _why_ the code changed, we also need the conversation history. We will use the [GitHub API](https://docs.github.com/en/rest?apiVersion=2022-11-28) for this.

> [!TIP]
> In the GitHub API, Pull Requests are technically called "Issues." To get the comments for a PR, you query the [issues comments endpoint](https://docs.github.com/en/rest/issues/comments?apiVersion=2022-11-28). If you'd like to use a library to help you do this, there are [many options](https://docs.github.com/en/rest/using-the-rest-api/libraries-for-the-rest-api?apiVersion=2022-11-28).

Construct the Issue Comment API URL:

<https://api.github.com/repos/[OWNER]/[REPO]/issues/[NUMBER]/comments>

Fetch the issue's comment data as JSON, passing the required request headers:

1. **`User-Agent`**: `AIP444-Lab-03` (GitHub requires app identity)
2. **`Accept`**: `application/vnd.github+json` (Ensures GitHub's JSON format)
3. **`X-GitHub-Api-Version`**: `2022-11-28` (Ensures API stability)

> [!NOTE]
> We are fetching the "Issue Comments" (the general conversation timeline), but are ignoring "Review Comments" (comments on specific lines of code) to keep this lab simple. If you were interested in the latter, you'd use the `pulls/[number]/comments` endpoint.

Since you [are NOT using an authentication token](https://docs.github.com/en/rest/authentication/authenticating-to-the-rest-api?apiVersion=2022-11-28), you **must** provide a `User-Agent` header or GitHub will reject the request (`403 Forbidden`).

> [!WARNING]
> Without a token, GitHub limits you to **60 requests per hour**. If the code fails with a `403` error, wait an hour.

### TypeScript Version

This function fetches the raw JSON and maps it to an array of objects containing only the required fields.

```ts
interface Comment {
  username: string;
  body: string;
  date: string;
}

async function fetchComments(owner: string, repo: string, issueNum: number): Promise<Comment[]> {
  const url = `https://api.github.com/repos/${owner}/${repo}/issues/${issueNum}/comments`;

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'AIP444-Lab-03',
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });

  if (!response.ok) {
    throw new Error(`GitHub API Error: ${response.status}`);
  }

  const data = await response.json();

  // Extract only the fields we need
  return data.map((item: any) => ({
    username: item.user.login,
    body: item.body,
    date: item.updated_at,
  }));
}
```

### Python Version

This uses the `requests` library and list comprehensions to return a list of dictionaries containing the specific data.

```python
# `pip install requests`
import requests
from typing import List, Dict

def fetch_comments(owner: str, repo: str, issue_num: int) -> List[Dict[str, str]]:
    url = f"https://api.github.com/repos/{owner}/{repo}/issues/{issue_num}/comments"

    headers = {
        "User-Agent": "AIP444-Lab-03",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }

    response = requests.get(url, headers=headers)

    if response.status_code != 200:
        raise Exception(f"GitHub API Error: {response.status_code}")

    # Extract only the fields we need
    return [
        {
            "username": item["user"]["login"],
            "body": item["body"],
            "date": item["updated_at"]
        }
        for item in response.json()
    ]
```

### Step 4: Prompt Engineering with Code and Data

This is the most important part of the lab. You are not just pasting strings together; you are engineering a prompt using the techniques from [Week 3](../../weeks/week-03/README.md) and [Week 4](../../weeks/week-04/README.md).

You must construct a **System Prompt** that implements the following requirements:

#### Requirement A: Role Definition (Persona)

Define a specific persona for the AI. It is not just a "helper." It is a **Principal Engineer** advising a junior developer. Its tone should be educational but rigorous. It should value code safety and maintainability over cleverness, etc. Try to create an assistant who will guide you expertly.

#### Requirement B: Delimiters for Context

You are passing two very different types of data: a **DIFF** (code syntax) and **Comments** (natural language JSON/Text). To prevent the model from getting confused, use proper delimiters to mark these sections in your prompt.

- Wrap the diff in a fenced code block, with the language being `diff`
- Wrap the comments in XML tags, for example: `<comments>...</comments>`, and each individual comment in `<comment username="..." date="...">...body...</comment>`

#### Requirement C: Chain of Thought (Reasoning Steps) Assessment

Do not let the model just guess at the summary. Force it to follow a reasoning process. In your system instructions, tell the model to:

1. First, analyze the `diff` carefully to understand the technical reality.
2. Next, analyze the `<comments>` to understand the human context and concerns.
3. Next, reflect on the underlying assumptions, constraints, implementation, larger context, etc. to assess the PR
4. Finally, synthesize these into the final report.

#### Requirement D: The Output Format

Instruct the model to output a Markdown report with these exact sections:

1. **Summary:** What is the goal of this PR?
2. **The Discussion:** Summarize the discussion. What was discussed? Who agreed? Who disagreed? Are there any blockers?
3. **Assessment:** Identify potential bugs, unhandled edge cases, or hidden assumptions in the code.
4. **Socratic Questions:** Generate 3 questions that would test the user's understanding of the changes (e.g., "Why did the author choose `map` instead of `forEach` on line 45?").

### Step 5: Chat Completion API Call

Send your constructed prompt to OpenRouter, breaking the prompt into two parts:

1. **System Message:** Your instructions.
2. **User Message:** The string containing your formatted diff and comments

## 4. Testing & Dogfooding

To test your tool, you need real data. Use the following PRs (or find your own):

1. **Simple Fix:** Find a few small PRs in a repo like `facebook/react` or `microsoft/vscode` that fixes a typo or a small bug.
2. **Complex Discussion:** Find a PR that has at least 3-4 comments.
   - _Example:_ [VSCode PR #289801](https://github.com/microsoft/vscode/pull/289801)

**Run your tool:**

```sh
node pr-explain.ts https://github.com/microsoft/vscode/pull/289801
```

**Verify:**

1. Does it correctly identify the goal?
2. Does it summarize the conversation between the maintainers?
3. Are the "Key Takeaways" actually useful?

Iterate on your prompt until it's working well. Push the model to give you better and more meaningful information about this PR.

## 5. Optional Challenges

**Type Safety:**
Add type annotations to your code (e.g., for function definitions). Use an LLM to help you, either doing it as you go, or converting to add types after you finish. Get the LLM to help you understand how the types work, don't copy/paste.

**Prompt Optimization:**
Try using the **"Chain of Density"** technique from Week 3 to make the "Summary" section as dense and information-rich as possible through multiple iterations.

---

## Submission & Grading

Create a document (Word or PDF) and submit it to Blackboard.

### 1. GitHub URL

Paste the link to your `lab-03/` code on GitHub.

### 2. The Prompt

Paste your final System Prompt

### 3. The Output

Run your tool on a **real, public GitHub PR** (not one of your own). Paste the full Markdown output generated by the LLM.

- _Include the URL of the PR you analyzed._

### 4. Reflection

1. _How did adding the comments (context) change the LLM's ability to explain the code compared to if you had just sent the DIFF alone?_
2. _Did you struggle to get the LLM to produce useful output and provide good analysis? How did you overcome it in your prompting?_
3. _When the model finally gave good responses, how useful was the analysis as someone at your stage?_
4. _Did you try using types? If so, how did it go? If not, what stopped you and how can we fix that next time?_
5. _What other issues did you face, and how did you overcome them?_
