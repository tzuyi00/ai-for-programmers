# Week 2 - Building Software with LLM Provider APIs

## Overview

1. Moving beyond "Using ChatGPT"
1. Introduction to LLM Providers, APIs, SDKs
1. Overview of Popular LLM Providers (OpenAI, Anthropic, Google, etc.)
1. Using SDKs, APIs, and direct network calls in different programming languages
   1. Safely Working with API Keys and other secrets
   1. Handling responses: streaming, parsing, error handling
   1. Using Parameters and their effect on responses (e.g., temperature, max_tokens, etc.)
1. Understanding Tokens: tokenizers, token limits, input/output/reasoning tokens
1. Analyzing Cost: cost per token, model cost, and context window limits

## Code Examples

- [Chat Completion](./non-streaming.mjs)
- [Chat Completion with different Parameters](./params.mjs)
- [Streaming Chat Completion](./streaming.mjs)

## Using ChatGPT vs. Programming with LLMs

It's a safe bet that most of the people reading this have used [ChatGPT](https://chatgpt.com/) at least once. Since its release in 2022, ChatGPT has been on a meteoric rise to fame, quickly becoming one of the top 5 most-visited sites on the web. ChatGPT is one of the first AI-based products to make it to the mainstream.

ChatGPT, like many LLM-powered applications, appears deceptively simple to use, but has hidden complexity that creates a steep learning curve for most users. Users are presented with a simple text interface, one that seems to follow the familiar "search bar" pattern they've used for many years with Google and others.

What isn't obvious is how effective use of the underlying LLM requires an understanding of prompt engineering, context management, tool orchestration, and data access. Most users also don't understand that LLMs have a training cut-off date, are as likely to hallucinate as give correct facts, "forget" information in long conversations, and often can't perform tasks despite saying that they can (or refuse when they can!).

It's not just users who struggle to grasp how LLMs work. Companies trying to add AI features to their products have made many mistakes. Apple shipped [Apple Intelligence](https://en.wikipedia.org/wiki/Apple_Intelligence) despite it creating misleading or nonsensical summary messages in notifications. Google has received massive criticism for their AI-generates search summaries, which have suggested putting glue on pizza and eating rocks for mineral intake. Microsoft has also come under fire for forcing Copilot into its applications and Windows operating system, despite it offering unhelpful content.

The reality is that AI, and especially LLMs, are still very much _technology_ and not _products_. You have to work hard to figure out how to effectively integrate AI and LLMs into an application. Sprinkling the terms "AI" and "LLM" into an existing app might make investors happy, but getting genuine benefit for users requires a lot more work.

It turns out that despite the rhetoric around AIs replacing software developers, programmers are actually in the best position to use these tools effectively to solve real world problems. LLMs need good prompting to be steered toward useful outputs, require access to rich context in the right format, and need help connecting to external data and APIs; something programmers are well positioned to do.

> "Someone will pay you to AI-Engineer and no one will pay you to vibe code" --Shawn Wang (@swyx)

## LLM Providers

### The Big 3

- [OpenAI](https://openai.com/), [API docs](https://platform.openai.com/docs/concepts), and [models](https://platform.openai.com/docs/models)
- [Anthropic](https://www.anthropic.com/), [API docs](https://docs.anthropic.com/en/home), and [models](https://docs.anthropic.com/en/docs/about-claude/models/overview)
- [Google](https://gemini.google.com/), [API docs](https://ai.google.dev/gemini-api/docs), and [models](https://ai.google.dev/gemini-api/docs#meet-the-models)

### Major Cloud Providers and other Large Vendors

- [Microsoft Azure OpenAI](https://azure.microsoft.com/en-us/products/ai-services/openai-service), [API docs](https://learn.microsoft.com/en-us/azure/ai-services/openai/), and [models](https://learn.microsoft.com/en-us/azure/ai-services/openai/concepts/models)
- [Amazon Bedrock](https://aws.amazon.com/bedrock/), [API docs](https://docs.aws.amazon.com/bedrock/), and [models](https://docs.aws.amazon.com/bedrock/latest/userguide/models-supported.html)
- [Meta Llama](https://llama.meta.com/), [API docs](https://llama.meta.com/docs/), and [models](https://llama.meta.com/docs/model-cards-and-prompt-formats/)
- [Mistral AI](https://mistral.ai/) (France), [API docs](https://docs.mistral.ai/), and [models](https://docs.mistral.ai/getting-started/models/)
- [Cohere](https://cohere.com/) (Toronto-based), [API docs](https://docs.cohere.com/), and [models](https://docs.cohere.com/docs/models)
- [xAI](https://x.ai/), [API docs](https://docs.x.ai/docs/api-reference), and [models](https://docs.x.ai/docs/models)

### Chinese Providers

- [DeepSeek](https://www.deepseek.com/) ([English site](https://www.deepseek.com/en)), [API docs](https://api-docs.deepseek.com/), and [models](https://api-docs.deepseek.com/quick_start/pricing)
- [Alibaba Cloud](https://www.alibabacloud.com/), [API docs](https://help.aliyun.com/zh/model-studio/developer-reference/), and [models](https://help.aliyun.com/zh/model-studio/getting-started/models)
- [Baidu](https://cloud.baidu.com/), [API docs](https://cloud.baidu.com/doc/WENXINWORKSHOP/index.html), and [models](https://cloud.baidu.com/product/wenxinworkshop)
- [ByteDance/Doubao](https://www.volcengine.com/), [API docs](https://www.volcengine.com/docs/82379), and [models](https://www.volcengine.com/docs/82379/1099475)

### Smaller but Influential

- [Perplexity AI](https://www.perplexity.ai/), [API docs](https://docs.perplexity.ai/), and [models](https://docs.perplexity.ai/docs/model-cards)
- [Together AI](https://www.together.ai/), [API docs](https://docs.together.ai/), and [models](https://docs.together.ai/docs/inference-models)
- [Replicate](https://replicate.com/), [API docs](https://replicate.com/docs), and [models](https://replicate.com/collections/language-models)
- [Groq](https://groq.com/), [API docs](https://console.groq.com/docs/), and [models](https://console.groq.com/docs/models)

### Open Source Platform and Hosting/Aggregators

- [Hugging Face](https://huggingface.co/), [API docs](https://huggingface.co/docs/api-inference/), and [models](https://huggingface.co/models?pipeline_tag=text-generation)
- [Fireworks AI](https://fireworks.ai/), [API docs](https://docs.fireworks.ai/), and [models](https://docs.fireworks.ai/explore/models)
- [Anyscale](https://www.anyscale.com/), [API docs](https://docs.anyscale.com/), and [models](https://docs.anyscale.com/llms/serving/models)
- [OpenRouter](https://openrouter.ai), [API docs](https://openrouter.ai/docs/quickstart), and [models](https://openrouter.ai/models)

## LLM APIs and SDKs

Behind every cool AI-enabled app or feature you'll see people talking about, you can bet that someone has written code to send a chat completion to an LLM provider. They do this over the network using HTTP API requests, since LLMs are mostly too large to run locally and require cloud infrastructure. To improve the experience of making these API calls, most developers use libraries. Learning about these different SDKs and libraries is important, so that you can build similar applications.

### The OpenAI Chat Completions API: Setting the Standard

[OpenAI's Chat Completions API](https://platform.openai.com/docs/api-reference/chat), introduced with GPT-3.5-turbo in March 2023, has become the _de facto_ standard for LLM APIs. This API design was revolutionary because it:

1. **Exposed Large Language Models to the wider developer community** - working with AI models had traditionally been limited to AI/ML developers, and exposing an HTTP API changed that
1. **Enabled multi-turn conversations** - Supporting conversation history natively
1. **Standardized message formats** - Chats include info on how each message is to be understood, whether `system`, `user`, or `assistant` roles
1. **Provided consistent parameters** - Like `temperature`, `max_tokens`, `top_p`, etc. for tuning responses

#### Core API Structure (Raw HTTP)

**Request:**

```http
POST /v1/chat/completions HTTP/1.1
Host: api.openai.com
Authorization: Bearer sk-your-api-key-here........
Content-Type: application/json

{
  "model": "gpt-5",
  "messages": [
    {
      "role": "system",
      "content": "You are a helpful assistant."
    },
    {
      "role": "user",
      "content": "Hello, how are you?"
    }
  ],
  "temperature": 0.7,
  "max_tokens": 150
}
```

**Response:**

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "chatcmpl-123",
  "object": "chat.completion",
  "created": 1741569952,
  "model": "gpt-5",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "Hello! I'm doing well, thank you for asking. How can I help you today?"
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 20,
    "completion_tokens": 18,
    "total_tokens": 38
  }
}
```

##### Key Features that Became Standard

- **API Key in Headers**: Most providers expect an **API Key** to be included as a **Bearer Token** in the **Authorization** header. To protect this key, all requests must be made over HTTPS.
- **`model` to use when running inference**: Many providers expect you to specify which `model` to use when responding
- **`messages` array**: Conversation history with role-based structure
- **Streaming support**: Real-time response generation
- **Token usage tracking**: Input/output token counts in responses

Later in the course we'll also examine:

- **Function calling**: Structured tool use (later called "tools")
- **JSON mode**: Guaranteed JSON output format

#### JavaScript Implementation

To call the OpenAI Chat Completions API, you need to do the following:

```js
const response = await fetch('https://api.openai.com/v1/chat/completions', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'gpt-5',
    messages: [
      { role: 'system', content: 'You are a helpful assistant.' },
      { role: 'user', content: 'Hello, how are you?' },
    ],
    temperature: 0.7,
    max_tokens: 150,
  }),
});
```

### API Variations Across Providers

As LLM providers jockeyed with one another for developer mind-share, the easiest path to success was adopting OpenAI's basic API structure. Over time, much of what OpenAI did became standard practice, and learning the OpenAI API is important for understanding all other APIs. However, there are also important differences between providers that you'll need to keep in mind.

For example, consider how Anthropic and Google expose their APIs.

#### Anthropic Claude API

```js
// Anthropic uses a slightly different structure
const response = await fetch('https://api.anthropic.com/v1/messages', {
  method: 'POST',
  headers: {
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    'content-type': 'application/json',
  },
  body: JSON.stringify({
    model: 'claude-3-sonnet-20240229',
    max_tokens: 1024,
    messages: [{ role: 'user', content: 'Hello, Claude!' }],
  }),
});
```

**Key differences:**

- Uses `/v1/messages` endpoint instead of `/v1/chat/completions`
- Requires `anthropic-version` header
- `max_tokens` is required (not optional)
- System messages handled differently (separate `system` parameter)

#### Google Gemini API

```js
// Google uses a different structure entirely
const response = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: 'Hello, Gemini!' }],
        },
      ],
    }),
  }
);
```

**Key differences:**

- Uses `contents` instead of `messages`
- Different role names (`user`, `model` instead of `user`, `assistant`)
- API key in URL parameter instead of header
- Different parameter names and structure

### OpenRouter: The Universal LLM API

In order to manage the complexity of different provider's API differences, a number of aggregators have created standard APIs that work for everyone. In this course we'll use [OpenRouter](https://openrouter.ai) to solve the API fragmentation problem, using their unified interface. It acts as a proxy that:

1. **Standardizes the interface** - Uses a familiar "OpenAI-compatible" API format
2. **Handles provider differences** - Translates requests to each provider's specific format
3. **Provides model discovery** - Single endpoint for 500+ models
4. **Manages authentication** - One API key that works for all providers
5. **Offers transparent pricing** - Clear per-token costs across models
6. **Model routing**: Automatically fallbacks if primary model provider is unavailable
7. **Rate limiting**: Built-in protection against overuse

#### Why OpenRouter for This Course?

```js
// Same API call works for any model from any provider
const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${OPENROUTER_API_KEY}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    // The vendor/model format allows us to jump between any provider and model
    model: 'anthropic/claude-3-sonnet', // or 'openai/gpt-4' or 'google/gemini-pro'
    messages: [{ role: 'user', content: 'Hello!' }],
  }),
});
```

We'll use OpenRouter as our primary provider in order to gain these benefits:

- **Consistency**: Same code works across all providers and models
- **Experimentation**: Easy to compare different models
- **Cost control**: Pay-per-use without needing subscriptions or multiple vendor accounts
- **Model access**: Try expensive models without full API accounts
- **Simplified setup**: One API key instead of many

### SDK Landscape

While raw HTTP access to models is possible, most providers offer official SDKs in various languages. In addition, many popular SDKs have been created to simplify LLM programming, or make higher-level workflows easier to accomplish. Discussing all the various SDKs and libraries is beyond the scope of what we want to do this week; but you should pay attention as you become aware of different options, since they change all the time.

#### OpenAI SDK

OpenAI has official SDKs for [JavaScript/TypeScript](https://www.npmjs.com/package/openai), [Python](https://pypi.org/project/openai/), and [other languages](https://platform.openai.com/docs/libraries).

The OpenAI SDKs handle various programming tasks automatically for you, such as retrying failed requests, dealing with timeouts and rate limits, serializing and deserializing data, etc. Use of the SDK is recommended over manually requesting data from the HTTP API directly.

```js
// JavaScript/TypeScript
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const completion = await openai.chat.completions.create({
  messages: [{ role: 'user', content: 'Hello!' }],
  model: 'gpt-5',
});
```

```python
# Python
from openai import OpenAI

client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY"))

completion = client.chat.completions.create(
    model="gpt-5",
    messages=[{"role": "user", "content": "Hello!"}]
)
```

> [!TIP]
> The OpenAI SDKs can be used with _any_ OpenAI-compatible provider (e.g., you can use it with OpenRouter, a locally hosted LLM, etc.), as long as you override the `baseURL` to point to the appropriate API endpoint, and provide the right `apiKey`:

```js
// Using OpenAI SDK with OpenRouter
const openai = new OpenAI({
  // Override the baseURL so that we use OpenRouter's API vs. OpenAI
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

// Same code, different models
const gpt5 = await openai.chat.completions.create({
  model: 'openai/gpt-5',
  messages: [{ role: 'user', content: 'Hello!' }],
});
console.log('GPT-5 says', gpt5.choices[0].message);

const claude = await openai.chat.completions.create({
  model: 'anthropic/claude-4-sonnet',
  messages: [{ role: 'user', content: 'Hello!' }],
});
console.log('Claude Sonnet', claude.choices[0].message);
```

```python
from openai import OpenAI

client = OpenAI(
  # Override the baseURL so that we use OpenRouter's API vs. OpenAI
  base_url="https://openrouter.ai/api/v1",
  api_key=os.environ.get("OPENROUTER_API_KEY")
)

# Same code, different models
gpt5 = client.chat.completions.create(
  model="openai/gpt-5",
  messages=[
    {
      "role": "user",
      "content": "Hello!"
    }
  ]
)
print(gpt5.choices[0].message.content)

claude = client.chat.completions.create(
  model="anthropic/claude-4-sonnet",
  messages=[
    {
      "role": "user",
      "content": "Hello!"
    }
  ]
)
print(claude.choices[0].message.content)
```

#### Other Official Vendor SDKs

Once you know how OpenAI's SDK works, picking up one of the other vendors' is simple if you pay attention to the subtle differences.

> [!NOTE]
> Each SDK has slightly different response formats and capabilities. For example, Anthropic requires `max_tokens`, Google uses a simpler string input format, Cohere uses `message` instead of `messages`, and Hugging Face supports various model architectures with different interfaces.

##### Anthropic SDK

```js
// JavaScript/TypeScript
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const completion = await anthropic.messages.create({
  model: 'claude-3-5-sonnet-20241022',
  max_tokens: 1024,
  messages: [{ role: 'user', content: 'Hello!' }],
});
```

```python
# Python
import anthropic
import os

client = anthropic.Anthropic(api_key=os.environ.get("ANTHROPIC_API_KEY"))

completion = client.messages.create(
    model="claude-3-5-sonnet-20241022",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Hello!"}]
)
```

##### Google AI SDK

```js
// JavaScript/TypeScript
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

const completion = await model.generateContent('Hello!');
```

```python
# Python
import google.generativeai as genai
import os

genai.configure(api_key=os.environ.get("GOOGLE_API_KEY"))
model = genai.GenerativeModel('gemini-1.5-pro')

completion = model.generate_content('Hello!')
```

##### Cohere SDK

```js
// JavaScript/TypeScript
import { CohereClient } from 'cohere-ai';

const cohere = new CohereClient({
  token: process.env.COHERE_API_KEY,
});

const completion = await cohere.chat({
  model: 'command-r-plus',
  message: 'Hello!',
});
```

```python
# Python
import cohere
import os

client = cohere.Client(api_key=os.environ.get("COHERE_API_KEY"))

completion = client.chat(
    model="command-r-plus",
    message="Hello!"
)
```

##### Hugging Face SDK

```js
// JavaScript/TypeScript
import { HfInference } from '@huggingface/inference';

const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

const completion = await hf.chatCompletion({
  model: 'microsoft/DialoGPT-medium',
  messages: [{ role: 'user', content: 'Hello!' }],
});
```

```python
# Python
from huggingface_hub import InferenceClient
import os

client = InferenceClient(token=os.environ.get("HUGGINGFACE_API_KEY"))

completion = client.chat_completion(
    model="microsoft/DialoGPT-medium",
    messages=[{"role": "user", "content": "Hello!"}]
)
```

#### Third-Party SDKs

In addition to official SDKs, there are many popular third-party libraries and SDKs:

- [AI SDK](https://sdk.vercel.ai/) - Framework-agnostic library for building AI-powered applications
- [TanStack AI](https://tanstack.com/ai/latest) - Library for working with various providers and platforms
- [OpenRouter TypeScript SDK](https://openrouter.ai/docs/sdks/typescript/overview) and [OpenRouter Python SDK](https://openrouter.ai/docs/sdks/python/overview) - allows working directly with OpenRouter's API
- [LangChain](https://www.langchain.com/langchain) - Framework for building LLM applications with agents, document parsing, and memory in Python and TypeScript
- [Transformers.js](https://huggingface.co/docs/transformers.js) - Run Hugging Face models directly in the browser with WebAssembly

## Safely Working with API Keys and other Secrets

As we've already seen, nearly every interaction with an LLM provider involves the use of at least one secret: an **API Key**.

### Understanding API Keys

An API Key combines a number of things in a single, unique identifier:

- **Authentication** - who are you?
- **Authorization** - what are _you_ allowed to do?
- **Accounting** - how much are _you_ allowed to access?

LLM providers expect an API Key before they allow access to an LLM, use it to validate/limit requests, and track usage.

Users can have multiple API Keys representing different projects, personal vs. work keys, test vs. production keys, etc.

### API Key Format

Each vendor has its own format, but some common examples include:

- OpenAI - `sk-proj-1234567890abcdef...` (~51 characters)
- Anthropic - `sk-ant-api03-1234567890abcdef...` (~108 characters)
- Google - `AIzaSyC1234567890abcdef` (~39 characters)
- OpenRouter - `sk-or-v1-1234567890abcdef...` (~73 characters)

### Using API Keys

Your API Key needs to get included with every request, and each provider handles this slightly differently. Many, like OpenAI, Cohere, and others look in the `Authorization` header for a `Bearer` token. Others, like Anthropic, prefer it to be included as a custom header, `x-api-key`. Still others (e.g., Google) look for it as a query parameter in the request URL.

#### API Keys - Common Gotchas

No matter how you use the API Key, you need to keep in mind some important things to **never** do with an API Key:

- Never hard-code an API Key in your source code
- Never commit an API Key to git or push to GitHub (e.g., `.env` file)
- Never share an API Key with friends or other teammates
- Never log an API Key on the server or include it in error messages
- Never use production API Keys for development or testing
- Never copy/paste API Keys into chat (Discord, Slack) or email messages

#### API Keys - Best Practices

As an individual developer, always use a **password manager** like [1Password](https://1password.com/), [Bitwarden](https://bitwarden.com/), [LastPass](https://www.lastpass.com/), etc. to securely store your API Keys and other secrets.

Regularly rotate your API Keys. If an API Key is ever compromised, you may not know. It's good practice to generate new keys and revoke/delete old keys on a regular basis. You should also keep track of usage statistics and analytics on each of your keys on a regular basis, so you can spot misuse quickly.

Separate development and production API Keys. A development key should have a limited quota, while production keys will have higher limits.

At the application level, API Keys should be injected into your apps at runtime via **environment variables** (i.e., config vs. code) and stored securely (i.e., encrypted) as **secrets**. You'll do this in different ways, depending on the tool and platform:

```sh
# In bash, export your key as an env var
export OPENAI_API_KEY=sk-proj-...

# In node.js, access via process.env
process.env.OPENAI_API_KEY

# Docker - pass as environment variable to a container
docker run -e OPENAI_API_KEY=sk-... myapp

# GitHub Actions - use existing repository secrets
${{ secrets.OPENAI_API_KEY }}
```

If you store API Keys in an `.env` file, make sure you include all `.env` files in your `.gitignore` so they never get committed to git. You can use tools like [git-secrets](https://github.com/awslabs/git-secrets) or [trufflehog](https://github.com/trufflesecurity/trufflehog) to scan for leaked secrets and warn you.

For sharing API Keys on a team (e.g., testing vs. production keys), you can either use [SOPS](https://getsops.io/) (free) to encrypt your config files ( `.env`, `.yaml`, `.json`) for safe inclusion in git, or use an external, cloud "vault" ($$$) like [HasiCorp Vault](https://www.hashicorp.com/en/products/vault), [AWS Secrets Manager](https://aws.amazon.com/secrets-manager/), [Azure Key Vault](https://azure.microsoft.com/en-us/products/key-vault), [GCP Secret Manager](https://cloud.google.com/security/products/secret-manager), etc. CI/CD platforms like [GitHub Actions include secrets management](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets) for things like API Keys, as do deployment platforms like [Vercel](https://vercel.com/docs/environment-variables/sensitive-environment-variables), [CloudFlare](https://developers.cloudflare.com/secrets-store/), and others. Learn how to use them.

In your application code, treat missing API Keys as an error, and error/exit immediately:

```js
// Expect to find the API Key in the env
const apiKey = process.env.OPENAI_API_KEY;
// If not present, we need to throw/crash so one can be added
if (!apiKey) {
  // Use clear error messages to help operators know how to fix the problem (e.g., name of env var)
  console.error('❌ Missing API Key: OPENAI_API_KEY');
  throw new Error('API key not configured! Please set the OPENAI_API_KEY environment variable');
}
```

#### OpenRouter API Key - Checking Usage and Credits

Your [OpenRouter API Key has a credit limit](https://openrouter.ai/docs/api/reference/limits), and once it's spent, you can't make any more requests. You can easily check to see the total usage and available credit for your API Key using OpenRouter's key API:

```js
try {
  const response = await fetch('https://openrouter.ai/api/v1/key', {
    headers: {
      Authorization: 'Bearer <api-key>',
    },
  });
  const data = await response.json();
  console.log(data);
} catch (error) {
  console.error(error);
}
```

```python
import requests

response = requests.get("https://openrouter.ai/api/v1/key", headers={"Authorization": "Bearer <api-key>"})

print(response.json())
```

Your API call should return an object that looks like this, with your API Key's specific totals:

```ts
{
  data: {
    label: string;
    limit: number | null; // Credit limit for the key, or null if unlimited
    limit_reset: string | null; // Type of limit reset for the key, or null if never resets
    limit_remaining: number | null; // Remaining credits for the key, or null if unlimited
    include_byok_in_limit: boolean; // Whether to include external BYOK usage in the credit limit

    usage: number; // Number of credits used (all time)
    usage_daily: number; // Number of credits used (current UTC day)
    usage_weekly: number; // ... (current UTC week, starting Monday)
    usage_monthly: number; // ... (current UTC month)

    byok_usage: number; // Same for external BYOK usage
    byok_usage_daily: number;
    byok_usage_weekly: number;
    byok_usage_monthly: number;

    is_free_tier: boolean; // Whether the user has paid for credits before
    // rate_limit: { ... } // A deprecated object in the response, safe to ignore
  }
}
```

> [!TIP]
> You can use the [tools/check-credits.js](../../tools/check-credits.js) tool to see how many credits you have, and how many you've spent. Awareness of spending and usage is critical with LLM programming.

## Handling responses: streaming, parsing, error handling

As we've already discussed, the chat completion API generates a response from the model based on a list of messages. These messages represent a conversation (_chat_) between a `user` (a person or application) and an `assistant` (the LLM). These messages can include text, images, audio or video. We'll focus on text for now.

The model's response can be sent all at once or streamed, as it is generated, in real-time. Non-streaming responses (the default) are sent using the response format we discussed above, with an array of `choices` that includes one or more `message` objects with the `content` of the response:

```json
{
  "id": "chatcmpl-B9MBs8CjcvOU2jLn4n570S5qMJKcT",
  "object": "chat.completion",
  "created": 1741569952,
  "model": "gpt-4.1-2025-04-14",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "Hello! How can I assist you today?",
        "refusal": null,
        "annotations": []
      },
      "logprobs": null,
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 19,
    "completion_tokens": 10,
    "total_tokens": 29,
    "prompt_tokens_details": {
      "cached_tokens": 0,
      "audio_tokens": 0
    },
    "completion_tokens_details": {
      "reasoning_tokens": 0,
      "audio_tokens": 0,
      "accepted_prediction_tokens": 0,
      "rejected_prediction_tokens": 0
    }
  },
  "service_tier": "default"
}
```

Streaming responses are more complex, and require the use of [Server-Sent Events (SSE)](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events#Event_stream_format). The client makes an [`EventSource`](https://developer.mozilla.org/en-US/docs/Web/API/EventSource) object that connects to the server and waits for `message` events. In the case of an LLM response, each `message` will include a little more of the response text, until the entire thing has been streamed.

> [!TIP]
> One of the advantages of using the official SDKs for connecting to LLM providers is that tasks like streaming responses are already handled for us and require less work to implement.

To enable streaming, we include the `stream: true` property in our request body, or call the `.stream()` method in the OpenAI SDK, then wait for SSE events, which contain _chunks_ of the response. See [`streaming.mjs` example code](./streaming.mjs).

The raw SSE events are text formatted as JSON, with the chunk of text located in `choices[0].delta.content`:

```text
{"id":"chatcmpl-123","object":"chat.completion.chunk","created":1694268190,"model":"gpt-4o-mini", "system_fingerprint": "fp_44709d6fcb", "choices":[{"index":0,"delta":{"role":"assistant","content":""},"logprobs":null,"finish_reason":null}]}

{"id":"chatcmpl-123","object":"chat.completion.chunk","created":1694268190,"model":"gpt-4o-mini", "system_fingerprint": "fp_44709d6fcb", "choices":[{"index":0,"delta":{"content":"Hello"},"logprobs":null,"finish_reason":null}]}

....

{"id":"chatcmpl-123","object":"chat.completion.chunk","created":1694268190,"model":"gpt-4o-mini", "system_fingerprint": "fp_44709d6fcb", "choices":[{"index":0,"delta":{},"logprobs":null,"finish_reason":"stop"}]}
```

## Using Parameters and their effect on responses (e.g., temperature max_tokens, etc.)

We've just seen how we can set the `stream: true` property in a chat completion request in order to change how the model responds. There are other request parameters we can use, and it's useful to understand how they work and what effect they have on responses.

- **temperature** - the sampling temperature to use when choosing the next token, in the range `0` to `1` or `2` (different vendors set the max value differently). The higher the temperature, the more random the response; the lower the temperature, the more predictable. People use temperature in order to make models more or less _creative_ in their responses (i.e., more or less likely to respond with novelty). Compare how we value determinism (low temperature) in technical writing more than creative writing (higher temperature), for example.
- **max_length** - the number of tokens that the model will generate, which can be useful for controlling cost. The value is typically between 0 and the max context length of the model. Some providers refer to this as `max_tokens` or `max_completion_tokens`.
- **frequency_penalty**, **presence_penalty**, **repetition_penalty** - these add a penalty to the next-token prediction logic, such that models don't repeat tokens they have already used. Higher values (e.g., `0` to `2.0`) make it less likely that the model will repeat words, concepts, etc.
- **n** - controls how many chat completion `choices` will be generated for this completion. This is why the model's response is always an array of `choices`, typically with a single message (i.e., `n=1`)

These are a good start, and help make it clear that a chat completion request is comprised of both `messages` (i.e., the prompt and context) as well as metadata that controls how the response is generated. As we progress through the course, we'll start using more parameters in order to control things like response formats, tool calls, and more.

## Tokens

The fundamental unit of LLM programming is the **token**. LLMs decompose text into tokens, and the size of these tokens differs per LLM and tokenization algorithm (e.g., [Byte-Pair Encoding](https://huggingface.co/learn/llm-course/en/chapter6/5), [WordPiece](https://huggingface.co/learn/llm-course/en/chapter6/6?fw=pt), etc.). A token could be an entire word, a portion of a word, or a single character.

Once a text is _tokenized_ into _tokens_, each can be assigned a unique integer ID for LLM operations. The complete set of all possible tokens forms a model's _vocabulary_. When the tokenizer encounters text not found in this vocabulary, it breaks it down into smaller units (subwords, characters, or bytes) until all parts can be represented. For example, `ChatGPT` might be tokenized as `Chat`, `G`, `PT` (3 tokens).

OpenAI has a useful [online Tokenizer tool](https://platform.openai.com/tokenizer) we can use to learn how it tokenizes text. For example, in the text `The fundamental unit of LLM programming is the **token**.` there are `13` tokens:

1. The
2. fundamental
3. unit
4. of
5. L
6. LM
7. programming
8. is
9. the
10. \*\*
11. token
12. \*\*
13. .

We can also use tokenizers programmatically, for example: OpenAI's tokenizer [tiktoken](https://github.com/openai/tiktoken), or [Hugging Face's Tokenizers](https://github.com/huggingface/tokenizers). There are lots of different implementations.

> [!TIP]
> If you don't need an exact count, one handy way to estimate the number of tokens is to divide the number of characters by ~4. In our text above, we have `57` characters or `~14` tokens (pretty close!).

It's important to know token counts because we always need to stay within various token limits when working with LLMs. First, LLM providers bill for usage on a per-token basis. In addition, each model has a total token budget, called a **context window**, that limits how much data the model can accept as _input tokens_ and produce as _output tokens_.

Let's first consider the billing side of working with tokens. Most vendors price API access to their models as a **cost per million tokens**. A million tokens is roughly 750K words or 400-500 book pages. Depending on the cost to run the model (i.e., the vendors compute costs), this price can range from free or pennies to tens or hundreds of dollars. Vendors also charge 4-10x more for output tokens than they do for input, since output tokens are so expensive to generate.

> [!TIP]
> You can see the token **context** size, and cost for **input tokens** and **output tokens** for every model on [OpenRouter's Models page](https://openrouter.ai/models)

For example, at the time of writing, OpenAI's GPT-5 model costs `$1.25 / 1M tokens` for input and `$10.00 / 1M tokens` for output. Compare that with DeepSeek, which costs `$0.07 / 1M tokens` for input and `$1.68 / 1M tokens` for output. Discussing token pricing per 1M tokens is easier than writing `$0.00000125` per token, but it comes to the same thing.

Model pricing is always changing, and the fierce competition between vendors has pushed costs down over time. However, costs are a real part of LLM programming, and picking the _right_ model for your particular use case matters as you scale up your usage. Learning how to use a cheaper but "good enough" model in order to save money is common practice, and something we'll explore in later weeks.

> [!NOTE]
> Token counts differ between models/vendors and the same text might be 100 tokens with one model and 120 tokens in another. Always use the correct tokenizer for your target model when estimating costs

You pay for every token you send in your `input`, and also for every token the model responds with in its `output` (i.e., `total tokens = input tokens + output tokens`). There are also so-called "thinking" or "reasoning" models, which use internal "thinking steps," where the model talks to itself before responding, and these get added to the total token count. In addition, models use internal tokens we don't see that are used for demarcating the end of text, the start and end of individual chat messages, role indicators, etc. (e.g., `<|im_start|>`, `<|im_end|>`, `<|user|>`).

A chat completion response typically includes token `usage` information you can extract for auditing purposes:

```json
{
  "id": "chatcmpl-B9MBs8CjcvOU2jLn4n570S5qMJKcT",
  "object": "chat.completion",
  "created": 1741569952,
  "model": "gpt-4.1-2025-04-14",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "Hello! How can I assist you today?",
        "refusal": null,
        "annotations": []
      },
      "logprobs": null,
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 19,
    "completion_tokens": 10,
    "total_tokens": 29
  },
  "service_tier": "default"
}
```

In the response above, `19` tokens were processed as `input` (the `prompt_tokens`) and `10` tokens were generated by the LLM as `output` (the `completion_tokens`), giving a total of `29` tokens for the entire completion. We will be billed for every token, based on the pricing of the model.

Because every token costs, it's important to find ways to reduce the number of tokens you send as much as possible. For example, using shorter variable names, preferring concise wording over verbose explanations, removing unnecessary whitespace and formatting, or using abbreviations. Consider the effect of minifying JSON (removing whitespace):

```js
// Normal JSON - 12 tokens
{
  "model": "gpt-5",
}

// Minified JSON - 8 tokens
{"model":"gpt-5"}
```

Reducing the amount of text we send to an LLM as input also matters because every model has a maximum **context window** (the total number of input + output tokens it can process in a single request). Over time, model context windows have been expanding, from 4K to 8K to 16K and now up to 128K, 200K, and even 1-2 million tokens. This limit matters a lot because 8K is ~6 pages of text, while 200K is ~150 pages. No matter what, the model we use can only process input tokens and output tokens that are less than or equal to its context window size.

> [!NOTE]
> Later we'll learn how models often can only effectively use a portion of their total context window, before losing track of information. A vendor might claim that you can use 1 million tokens, but results might degrade beyond 128K. See [RULER](https://github.com/NVIDIA/RULER).

Later in the course we'll explore more advanced strategies for reducing the size of the context we send, increasing the overall quality. This will impact our overall costs and also help us get better responses from models by staying within effective context windows.

> [!TIP]
> OpenRouter's [Models API](https://openrouter.ai/docs/api/api-reference/models/get-models) returns current `pricing` information, allowing you to calculate the cost of token `usage` for any request you make in an application. This can be useful for displaying to users, keeping an accounting of ongoing costs, or for exploring cost optimizations.
