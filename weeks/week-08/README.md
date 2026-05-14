# Week 8 - Context Engineering I: Foundations and Retrieval

## Topics

1. **Introduction to Context Engineering**
   - The shift from prompt engineering to context engineering
   - Managing the "attention budget" and avoiding "context rot"
2. **What is Context?**
   - Optimizing message history, system prompts, and tool schemas
   - The challenge of retrieving external documents
3. **Text Embeddings as a Retrieval Foundation**
   - Representing semantic meaning as geometric proximity in vector space
   - Working with hosted (API) vs. local embedding models
4. **From Embeddings to Semantic Search**
   - Calculating vector similarity (Dot Product & Cosine Similarity)
   - Implementing a semantic search system in code
5. **Dynamic Context Retrieval Strategies**
   - Architectural trade-offs: Pre-computed vs. Just-in-Time retrieval
   - Leveraging metadata for higher-signal search results

## Introduction to Context Engineering

> "Prompt engineering is worrying what the user should write. Context engineering is worrying what the model should read." --[Riley Goodside](https://x.com/goodside/status/1985583995644497931?s=51)

Early work on LLM programming was dominated by discussions of **prompt engineering** and the observation that LLMs require detailed and specific types of prompts in order to produce useful results. We've followed a similar pattern in the first half of the course. For example, in [week 3](../week-03/README.md) we explored prompt engineering and learned how to use system prompts, how to structure user prompts and include examples or background information, as well as how to use different prompting techniques (e.g., few shot, chain of thought, etc) in order to improve responses. In [week 6](../week-06/README.md) we learned about the importance of prompting when providing tools to an LLM: models need guidance on how and when to call the tools, as well as when **not** to call them. Later in [week 7](../week-07/README.md) we looked at how evaluations ("evals") can help us systematically test and improve our prompts so that we consistently get the results we expect.

However, as the big AI labs have scaled the size of models, we've seen the focus expand from individual prompts toward higher-level curation of the overall context. Since [week 1](../week-01/) we've been discussing the fact that models have a **context window**, or **maximum number of tokens that can be processed together**. LLMs _attend to_ all tokens in the context window at once, making the context window similar to a human's working memory.

Early models had relatively small context windows (e.g., 8K for GPT-4), which couldn't hold large amounts of data. With significant constraints on what the models could process, developers came up with all sorts of techniques and tricks to write their prompts. Many of these no longer make sense. At the time of writing, modern models have context windows in the 200K to 1M token range. For comparison, an 8K token context can hold ~6,000 words, which might represent an article or chapter of a book. Compare that to a 1M token context, which can fit ~750,000 words, or 2,500+ pages.

### 1 Million Token Context Windows

What happens when you can fit a small library of information into the attention of an LLM? One result of this increased space is _in-context learning_: including reference docs, examples, or entire source code repositories. This post-training "learning" allowing LLMs to work on problems outside of their original training data. The process of deciding what to include in these large contexts, and how to include it effectively, is know as **context engineering**.

As we know, prompt engineering focuses on the particular wording and construction of an individual prompt. In contrast, context engineering tries to provide the model with just the right information (not too much, not too little) in order to correctly follow our instructions. In some ways, prompt engineering and context engineering are both focused on the same problem, with context engineering doing it at larger scale. Many of the skills and methodologies of prompt engineering are still applicable, and the learning you've already done will provide a useful foundation.

We should also pay attention to the fact that context engineering is a classic resource-allocation problem, in that we must find ways to efficiently manage a limited resource at runtime: instead of focusing on RAM or I/O latency, LLMs are limited by the **number of tokens available for the model to process during inference**. While it's true that million and [multi-million](https://openrouter.ai/x-ai/grok-4-fast) token models can process _a lot of data_, it's still a limited resource. If we could simply put _everything_ into the context without worrying about size limits (or cost), we wouldn't need the sophisticated approaches we'll discuss in the second half of the course. The LLM's finite _attention budget_ forces us to optimize.

Even with the massive context windows we see in modern LLMs, there is still a need to be careful with how much information we feed to a model. As the size of the context increases, and the number of tokens goes up, we start to see diminishing returns: models tend to lose track of things, become confused, or ignore previous details. We call this phenomenon, [context rot](https://research.trychroma.com/context-rot)

Context rot happens due to the transformer architecture itself, which requires that **every token attend to every other token**. With a smaller number of tokens, these connections are manageable. For example: 4 tokens require a network of 16 connections (4²); 100 tokens require 10,000 connections (100²). The number of connections necessary for attention grows **quadratically**, following an n² pattern, where `n` is the number of tokens.

At larger context sizes, the model struggles to pay attention to everything at once, like trying to have a meaningful conversation with hundreds of people simultaneously. For example, with even a 100K token context, 10B attention connections are required! Even models with a 1M+ token window will struggle to use all of their available context **effectively**, since the attention mechanism becomes overwhelmed at larger scales.

This means we need to be efficient with how much data we feed to a model and think carefully about the value of everything we include in the context. Larger contexts require us to shift our focus, making sure that the context contains a) everything the model requires to respond properly; but b) the minimal possible amount of information, so as to avoid overwhelming the model (and reducing cost).

To that end, our focus this week is on practical techniques for achieving this balance: from understanding what makes context effective, to using embeddings and retrieval systems in order to dynamically provide just the right information at the right time.

## What is Context?

At this point in the course, we've established that LLMs need detailed prompting in order to produce useful results. We're also now learning that we have to be careful that the overall context we provide doesn't become so large that we exhaust the model's attention budget. Taken together, this means that we need to start thinking about what goes into the context and the techniques we use to optimize it. While the latter is still an emerging area of LLM programming, which is changing rapidly, we'll explore certain best practices that are now commonly accepted.

### Message History

The most obvious thing we include in the context are previous **messages** (i.e., message history), both user prompts and assistant responses. Imagine a long conversation with ChatGPT, with the user asking many follow-up questions about a piece of code, and the model responding to each in turn. How long could this conversation go? Based on what we've learned about context windows and context rot, if we kept adding more and more messages, we'd necessarily hit a limit. It might take time, since most messages are small; but eventually, we'd reach a point where the total available context was filled with user and assistant message history. Even before that limit was reached, we'd get to the point where previous information in the conversation was already fading and the model was starting to make mistakes (e.g., re-introducing a bug in code that we already fixed or forgetting a detail we mentioned early on).

To manage long conversations and simulate an _infinite context window_, several strategies can be employed. Sliding window approaches keep only the most recent N messages, discarding older ones as new messages arrive. Summarization techniques periodically compress/compact earlier parts of the conversation into concise summaries that preserve key information, while reducing token count. Selective retention identifies and keeps only the most important messages (e.g., those containing code, decisions, or critical context) while removing less relevant exchanges.

Each technique involves trade-offs between context preservation and token efficiency, and the choice depends on the specific use case and conversation patterns.

Here's an example of how we might approach message compaction in a Python app:

```python
def compact_conversation_history(messages, max_tokens=8000, recent_messages=5):
    """Keep recent messages, summarize older ones"""

    # If the total message tokens is low, use everything
    if count_tokens(messages) <= max_tokens:
        return messages

    # If the number of messages is low, use all of them
    if len(messages) <= recent_messages + 1:  # +1 for system prompt
        return messages

    # Keep system prompt and last N recent messages
    system_prompt = messages[0]
    older = messages[1:-recent_messages]
    recent = messages[-recent_messages:]

    # Get a summary of the older messages, throw the originals away
    summary = summarize_messages(older)

    return [
        # Retain the original system prompt
        system_prompt,
        # Prefer the summary of older messages
        {
            "role": "system",
            "content": f"## Previous context:\n{summary}"
        },
        # Use all of the recent messages
        *recent
    ]

def summarize_messages(messages, model="gpt-4o-mini"):
    """Summarize a list of messages into a compact context string."""
    return openai.chat.completions.create(
        model=model,
        messages=[
            {
                "role": "system",
                "content": "Summarize the following conversation "
                           "concisely, preserving key facts and decisions."
            },
            *messages
        ]
    ).choices[0].message.content
```

### System Prompts, Tools, and Schemas

Context can include more than message history, though. For example, system prompts, which we know can be quite long, and include things like multiple tool definitions, complex schemas for structured outputs, and instructions. We've already spent time thinking about how to write and structure effective system prompts, which balance being detailed with also providing a generic set of instructions that can adapt to particular situations. We've learned that evals are the best way to tune these for optimal outcomes. We need to leverage this knowledge now to make sure that our system prompt is as efficient as possible, without adding bulk to our system. For example, how many examples are "enough" when using few-shot prompting? Would more be better? To find out, we would need to test using evals.

A similar consideration needs to happen with tool use. As we've seen, tools allow an LLM to interact with the world outside its training data, calculating complex values, requesting data from APIs, and supplementing built-in and dated knowledge. The tools we provide to our models need to be written such that they encourage economical use of tokens. This means returning data in formats that are meant for inclusion in the context.

Consider a tool that returns JSON: do we need to share all of it with the LLM, or could we truncate and extract some of the data? Is JSON the best format for the LLM, or should we post-process it into something more token-friendly? For example, imagine that we are building a tool that can help an LLM read structured logs (i.e., lines of JSON) to debug a failing server:

```json
[
  {
    "timestamp": "2023-07-30 22:48:01.817 UTC",
    "user": "postgres",
    "dbname": "chinook",
    "pid": 18254,
    "remote_host": "[local]",
    "session_id": "64c6e836.474e",
    "line_num": 1,
    "ps": "idle",
    "session_start": "2023-07-30 22:46:14 UTC",
    "vxid": "4/3",
    "txid": 0,
    "error_severity": "LOG",
    "message": "statement: SHOW data_directory;",
    "application_name": "psql",
    "backend_type": "client backend",
    "query_id": 0
  },
  {
    "timestamp": "2023-07-30 22:49:15.342 UTC",
    "user": "app_user",
    "dbname": "chinook",
    "pid": 18301,
    "remote_host": "192.168.1.45:54321",
    "session_id": "64c6e88b.477d",
    "line_num": 2,
    "ps": "active",
    "session_start": "2023-07-30 22:49:15 UTC",
    "vxid": "5/12",
    "txid": 1847,
    "error_severity": "WARNING",
    "message": "connection pool exhausted, waiting for available connection",
    "application_name": "web_api",
    "backend_type": "client backend",
    "query_id": 42891
  },
  {
    "timestamp": "2023-07-30 22:50:03.128 UTC",
    "user": "app_user",
    "dbname": "chinook",
    "pid": 18312,
    "remote_host": "192.168.1.52:49876",
    "session_id": "64c6e8bb.478c",
    "line_num": 1,
    "ps": "idle in transaction",
    "session_start": "2023-07-30 22:50:03 UTC",
    "vxid": "6/8",
    "txid": 1849,
    "error_severity": "ERROR",
    "message": "duplicate key value violates unique constraint \"artist_pkey\"",
    "application_name": "data_importer",
    "backend_type": "client backend",
    "query_id": 42903
  }
]
```

There is _a lot_ of information here. Maybe the model needs it all, maybe it doesn't. What if we wrote some additional code in our tool to filter and transform the JSON lines into a more compact CSV format before returning it to the LLM?

```csv
timestamp,severity,user,message
2023-07-30 22:48:01,LOG,postgres,statement: SHOW data_directory;
2023-07-30 22:49:15,WARNING,app_user,connection pool exhausted
2023-07-30 22:50:03,ERROR,app_user,duplicate key violates constraint
```

The token savings here are significant (from 549 down to 73), and would scale with the number of log lines returned. Making decisions like this requires an understanding not only of your prompts, but also the data you are working with and including in the context for the model. What is and isn't relevant or likely to be helpful in the context of this request? Which tokens have the right **signal to noise ratio** and should be included; which should be ignored? These are the questions that context engineering asks.

> [!TIP]
> When compressing data formats like our JSON to CSV example, we have to make sure that we don't throw out data that would be useful to the LLM. For example, if we were trying to corelate queries in the logs, the `query_id` might be needed. Reduce complexity, but understand what you cut.

### Retrieved Documents and Reference Material

We also needs to deal with huge databases of information that simply can't fit in context. Imagine a law office that has gigabytes of case law to consider, or an HR recruiter with hundreds-of-thousands of job postings and resumes. Or consider a medical research tool that needs to take current studies into account when discussing a case. For any given task, some subset of these documents and other data will be required for an effective response. But which documents do we include?

Retrieved content represents a major category of what fills our context window. This includes things like:

- **Documentation pages or API references** - technical specifications, library docs, or internal wikis
- **Code files or snippets** - relevant functions, classes, or modules from a codebase
- **Database query results** - structured data from SQL queries, NoSQL documents, or search indices
- **Configuration files** - settings, environment variables, or deployment configurations
- **Web pages or articles** - current information from the internet, news, or specialized sources

Each of these can consume significant portions of our context budget: a single page of API documentation page might be 2,000 tokens; a code file could be 5,000 tokens; a database query returning 100 rows of structured data might be 3,000 tokens. The challenge is determining which parts of this are actually relevant to the current task.

#### The Retrieval Challenge

LLM applications often have to deal with large amounts of private data. Document retrieval allows LLM systems to query for and include related information in the context. One way to implement this is through tool calling, providing the model a way to query databases or retrieve documents by name, URL, etc. Imagine a system that can request documents by name when you make reference to them in your prompts.

However, this approach has limitations. LLMs _don't know what they don't know_, which makes it hard for them to properly call tools to get information they're unaware exists. If a user asks _"What did the CEO say about the product launch?"_ the model can't know which specific documents, emails, or meeting transcripts to request without already having some knowledge of what's available.

> [!NOTE]
> We'll address the difficulty of querying for unknown information using Retrieval Augmented Generation (RAG) next week.

The remainder of this week focuses on the foundational techniques that make effective retrieval possible: understanding embeddings, implementing semantic search, and designing systems that can dynamically provide just the right information at the right time.

## Text Embeddings as a Retrieval Foundation

The challenge we have to solve is this: we need to find relevant information from large collections of documents, code, or data without knowing in advance exactly what we're looking for. Traditional search approaches, like keyword matching (aka [BM25](https://en.wikipedia.org/wiki/Okapi_BM25)), often fall short here because if a user asks about "reducing staff" but the relevant document uses the phrase "layoffs," a keyword search will miss it entirely. We need a way to search by similar meaning.

**Text embeddings** provide a solution by representing text in a dense, numerical format (i.e., a list of numbers, or **vectors**) that captures semantic meaning. Instead of matching exact words, embeddings allow us to find conceptually similar content, even when the wording differs.

## What Are Embeddings?

An [embedding](https://platform.openai.com/docs/guides/embeddings) is a **vector representation** of text, that is, a list of numbers that encodes the **semantic meaning** of that text. Think of a vector as a set of coordinates: just as GPS coordinates pinpoint a location in physical space, an embedding places a word, phrase, or document at a specific location in a high-dimensional "meaning space." Embeddings allow us to measure mathematically how _related_ two pieces of text are to one another, determine how _relevant_ search results are to a query, find _similarities_ and _differences_ between documents, or _classify_ related text with a common label.

> [!NOTE]
> We've actually been working with embeddings all along. Before a transformer can process text, each token is first converted into an embedding that the model uses to reason about meaning and context. The embeddings we'll use for retrieval work on the same principle: they're a compressed, numerical summary of meaning, learned from patterns of co-occurrence in text. The key difference is that retrieval embeddings are trained to produce a single vector summarizing an entire passage, rather than one vector per token, making them practical for comparing whole documents against a query.

For example, the sentence _"The cat sat on the mat"_ might be represented as a series of `1,536` floating point numbers:

```js
[0.23, -0.45, 0.67, 0.12, -0.89, ..., 0.34]
```

Each number represents the text's position along one dimension of meaning. While it's tempting to imagine these dimensions corresponding to human-readable concepts like "involves animals" or "describes a location," in practice the dimensions aren't individually interpretable. Instead, the meaning is distributed collectively across all `1,536` numbers, and is an emergent property of training rather than anything explicitly designed.

The number `1,536` itself is a design choice, not something discovered during training. It represents a tradeoff. If we use too few dimensions, the concepts collide; whereas with too many, the model becomes expensive to run with diminishing returns. Different embedding models make different choices, some using `768`, others `3,072`, depending on their goals and constraints.

The numbers themselves are learned by training neural networks on massive amounts of text using a surprisingly simple rule: **words that appear near each other in text get nudged closer together in the vector space, and words that rarely co-occur get pushed further apart**. Repeat this process billions of times across enough text, and clusters of meaning emerge naturally. Words or phrases with similar meanings end up with similar vectors, placing them close together in this high-dimensional space. That proximity is what makes embeddings so powerful.

### Example: Word Embeddings

To better understand how embeddings capture meaning as a geometric relationship, let's consider a simple 2-dimensional embedding space and use it to embed a series of words.

> [!NOTE]
> Embedding spaces for modern LLMs must keep track of many more _features_, and therefore need a larger number of dimensions (768 to 4096 being common). However, our 2-dimension embedding space follows the same ideas.

We'll use two semantic features to map a list of words, with each dimension having a possible value between `-1.0` and `1.0`:

1. Dimension 1 (x-axis): _Is this a living thing or an inanimate object?_ Inanimate (-1.0) to Animate (+1.0)
2. Dimension 2 (y-axis): _How large is this thing?_ Tiny (-1.0) to Huge (+1.0)

Now we'll position each of the following words into this space, where each word will be represented as a list of two numbers that describes its position (we call this representation a **vector**):

| Word     | Embedding Vector | Notes                                      |
| -------- | ---------------- | ------------------------------------------ |
| whale    | `[1.0, 1.0]`     | Animate (alive), Large (massive)           |
| elephant | `[1.0, 0.7]`     | Animate (alive), Large (very big)          |
| mouse    | `[1.0, -0.8]`    | Animate (alive), Small (quite small)       |
| ant      | `[1.0, -1.0]`    | Animate (alive), Small (tiny)              |
| mountain | `[-1.0, 1.0]`    | Inanimate (not alive), Large (massive)     |
| boulder  | `[-1.0, 0.7]`    | Inanimate (not alive), Large (big)         |
| pebble   | `[-1.0, -0.8]`   | Inanimate (not alive), Small (quite small) |
| grain    | `[-1.0, -1.0]`   | Inanimate (not alive), Small (tiny)        |

![Visualize Vectors](./visualize-2d-vectors.png)

Based on these embeddings, we can already see some immediate relationships. For example, both `elephant` and `whale` are similar (alive + large). Similarly, an `elephant` is closer to a `mouse` (both living, different sizes) than to a `mountain` (opposite on the animate dimension: `1.0` vs. `-1.0`).

Words that are **closer together in the vector space** have more similar meanings, and we can get at these relationships through calculations alone, without necessarily understanding the words. LLMs don't _understand_ anything about language; they just do calculations on vectors.

### Meaning as Proximity in Vector Space

Embeddings rely on the fact that **semantic similarity translates to geometric proximity**. By mapping text into a multi-dimensional vector space, we can discover relations between words, phrases, documents, etc. simply by examining what else is nearby. It's a bit like discovering similar books and authors that have been placed on the same shelves at the library.

Consider these examples:

- "dog" and "puppy" will have vectors that are close together
- "king" and "queen" will be nearby, as will "man" and "woman"
- "Paris" and "France" will be closer than "Paris" and "Japan"

This proximity allows us to perform **semantic search**: given a query like _"how to handle errors in async code,"_ we can find a document about _"exception handling in asynchronous functions"_ even though the exact words don't match.

### Vector Dimensions and Model Capacity

Embeddings are created with special **embedding models**, each of which has its own architecture and produces vectors of fixed dimensionality, from `384` (Sentence Transformers, all-MiniLM-L6-v2) up to `4096` (Qwen3).

In general, higher dimensional spaces are able to capture more nuanced semantic information, but also require more storage and computation. The choice of embedding model depends on your accuracy requirements and resource constraints.

> [!TIP]
> Hugging Face maintains a [leaderboard of current embedding models](https://huggingface.co/spaces/mteb/leaderboard).

Many embedding models are proprietary and need to be accessed via an API call (i.e., they aren't free). For example, you can use embedding models from OpenAI, Google, or Qwen via [OpenRouter.ai](https://openrouter.ai/models?q=embedding), or use the [Jina Embeddings API](https://jina.ai/embeddings).

Other open source and locally available models can be run on your own infrastructure or laptop, for example [Sentence Transformers](https://huggingface.co/sentence-transformers). This is a good way to deal with cost (no API charges), privacy (no sensitive data leaves your backend or app), and allow working offline.

In addition to where and how they are run, different embedding models are also optimized for different tasks. General-purpose models work well across many different content types:

- **OpenAI text-embedding-3-large**: Strong general performance, widely used
- **Cohere embed-v3**: Supports multiple languages, good for multilingual applications
- **Sentence Transformers**: Open-source models with various sizes and specializations

Code-specialized models work well with source code:

- **OpenAI text-embedding-ada-002**: Works reasonably well for code despite being general-purpose
- **Voyage Code-2**: Specifically trained on code repositories
- **CodeBERT and GraphCodeBERT**: Microsoft's code-understanding models

Code embeddings can capture not just syntax but also semantic relationships between functions, classes, and programming concepts.

Embedding models also have a maximum input length, usually somewhere between 512 and 8,192 tokens. This limit is a bit like the context window we've been discussing, and means that text must be broken up (i.e., _chunked_) into smaller pieces before it can be embedded (e.g., sentences, paragraphs, sections, pages, etc.). Many embedding APIs support batching requests, which allows sending many chunks simultaneously and getting back all of the associated embeddings.

Once we calculate those embeddings, we need to store them, typically in a database or specialized [vector database](https://en.wikipedia.org/wiki/Vector_database). The stored embeddings then provide a rich data store for semantic queries.

> [!NOTE]
> We'll explore the full embedding workflow next week when we discuss chunking, Retrieval Augmented Generation (RAG), vector databases, etc.

### Embedding Example

Let's create some embeddings. For our example, we'll work with the following "documents," which are a series of quotes:

```json
[
  "Talk is cheap. Show me the code.",
  "Code never lies, comments sometimes do.",
  "First, solve the problem. Then, write the code.",
  "Simplicity is the soul of efficiency.",
  "Make it work, make it right, make it fast.",
  "Programs must be written for people to read.",
  "Any fool can write code that a computer can understand.",
  "The best error message is the one that never shows up.",
  "Deleted code is debugged code.",
  "Code is like humor. When you have to explain it, it's bad.",
  "The only way to do great work is to love what you do.",
  "In the middle of difficulty lies opportunity.",
  "A journey of a thousand miles begins with a single step.",
  "The best time to plant a tree was 20 years ago.",
  "Coffee: because adulting is hard."
]
```

Reading through our list we can see that 10/15 are related to programming in some way, and the other 5 are not. We'll use a number of different embedding models to produce our embeddings, and work with both local and remote API endpoints.

### Example: Embedding with an API

To begin, let's use a hosted embedding model via the OpenRouter API. Working with a hosted model means we don't have to worry about compute, or downloading and running a model; though we will incur some cost, and this trade-off is always something to consider.

We have a number of [different models](https://openrouter.ai/models?q=embed) to choose from, including:

- [openai/text-embedding-3-small](https://openrouter.ai/openai/text-embedding-3-small), which is fast, cheap, and good for general-purpose text embedding tasks
- [openai/text-embedding-3-large](https://openrouter.ai/openai/text-embedding-3-large), which is OpenAI's most capable embedding model with the best performance on benchmarks for both English and non-English tasks, but at a higher cost ($0.13/M tokens)
- [qwen/qwen3-embedding-8b](https://openrouter.ai/qwen/qwen3-embedding-8b), which offers excellent multilingual support and works for longer text (33K context window)
- [mistralai/codestral-embed-2505](https://openrouter.ai/mistralai/codestral-embed-2505), which is specialized for code and optimized for embedding code repositories, databases, etc

For our example text, [openai/text-embedding-3-small](https://openrouter.ai/openai/text-embedding-3-small) is perfect, since we have small text fragments, and we want to keep our costs low.

#### Hosted API TypeScript Example

Let's calculate embeddings using a hosted model and JavaScript:

```js
import OpenAI from 'openai';

// The set of text samples to embed
const quotes = [
  'Talk is cheap. Show me the code.',
  'Code never lies, comments sometimes do.',
  'First, solve the problem. Then, write the code.',
  'Simplicity is the soul of efficiency.',
  'Make it work, make it right, make it fast.',
  'Programs must be written for people to read.',
  'Any fool can write code that a computer can understand.',
  'The best error message is the one that never shows up.',
  'Deleted code is debugged code.',
  "Code is like humor. When you have to explain it, it's bad.",
  'The only way to do great work is to love what you do.',
  'In the middle of difficulty lies opportunity.',
  'A journey of a thousand miles begins with a single step.',
  'The best time to plant a tree was 20 years ago.',
  'Coffee: because adulting is hard.',
];

async function main() {
  const openai = new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: '<OPENROUTER_API_KEY>',
  });

  // We're using the `embeddings.create()` method instead of a chat completion.
  const response = await openai.embeddings.create({
    model: 'openai/text-embedding-3-small',
    // NOTE: we could embed each quote one-by-one, passing a single string to
    // `input`, or batch embed all the quotes at once by passing an Array of strings.
    input: quotes,
    encoding_format: 'float',
  });

  // Display results. The response's `data` property will look like this:
  //
  // "data": [
  //   {
  //     "object": "embedding",
  //     "index": 0,
  //     "embedding": [
  //       -0.006929283495992422,
  //       -0.005336422007530928,
  //       -4.547132266452536e-05,
  //       -0.024047505110502243,
  //       ...
  //     ],
  //   },
  //   ...
  // ],
  response.data.forEach((item, index) => {
    console.log(`\nQuote ${index + 1}: "${quotes[index]}"`);
    // Dimension size for openai/text-embedding-3-small is 1536
    console.log(`Embedding dimensions: ${item.embedding.length}`);
    // Show the first 5 values in the embedding
    console.log(
      `[${item.embedding
        .slice(0, 5)
        .map((v) => v.toFixed(4))
        .join(', ')}...]`
    );
  });
}

main();
```

### Example: Local Model Using Sentence Transformers

Next, let's do the same operation using a locally run model. We'll use the popular [SentenceTransformers](https://sbert.net/) Python module and the [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) embedding model.

Using a locally hosted model changes some things from our previous example:

- **No API key needed**: the model runs completely offline after initial download (~80M)
- **Free**: No per-token costs, other than the cost to run the model
- **Privacy**: Your data never leaves your machine
- **Speed**: No network latency, but the overall speed depends on your hardware
- **Model size**: `all-MiniLM-L6-v2` produces 384-dimensional embeddings vs. 1536 for OpenAI's small model
- **Performance tradeoff**: Smaller local models may be less accurate than larger hosted models

Before we can use the [SentenceTransformers](https://sbert.net/) module, we have to install it:

```sh
pip install -U sentence-transformers
```

Now we can import the module, specify the embedding model to use, and create our embeddings:

```python
from sentence_transformers import SentenceTransformer

# The set of text samples to embed
quotes = [
    "Talk is cheap. Show me the code.",
    "Code never lies, comments sometimes do.",
    "First, solve the problem. Then, write the code.",
    "Simplicity is the soul of efficiency.",
    "Make it work, make it right, make it fast.",
    "Programs must be written for people to read.",
    "Any fool can write code that a computer can understand.",
    "The best error message is the one that never shows up.",
    "Deleted code is debugged code.",
    "Code is like humor. When you have to explain it, it's bad.",
    "The only way to do great work is to love what you do.",
    "In the middle of difficulty lies opportunity.",
    "A journey of a thousand miles begins with a single step.",
    "The best time to plant a tree was 20 years ago.",
    "Coffee: because adulting is hard."
]

def main():
    # Load the pre-trained sentence transformer model locally
    # This model will be downloaded once and cached to disk for future use
    model = SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')

    # NOTE: Unlike the API approach, this runs entirely on your machine.
    # The model.encode() method can take a single string or a list of strings,
    # similar to the OpenAI API's batch embedding capability.
    embeddings = model.encode(quotes)

    # Display results. The embeddings variable is a numpy array with shape:
    # (number_of_quotes, embedding_dimensions)
    #
    # For 'all-MiniLM-L6-v2', each embedding has 384 dimensions
    for index, embedding in enumerate(embeddings):
        print(f"\nQuote {index + 1}: \"{quotes[index]}\"")
        print(f"Embedding dimensions: {len(embedding)}")
        # Show the first 5 values in the embedding
        print(f"[{', '.join(f'{v:.4f}' for v in embedding[:5])}...]")

if __name__ == "__main__":
    main()
```

## From Embeddings to Semantic Search

Now that we can create embeddings and encode text in a multi-dimensional space, let's use this to build a **semantic search** system. Unlike traditional keyword search, which matches exact words, semantic search finds content based on similar **meaning**. This allows us to make queries like _"find all the programming quotes"_ or _"which quotes are about problem-solving?"_ without needing exact keyword matches.

### Measuring Similarity Between Vectors

The key to semantic search is measuring how similar two embeddings are to one another. Since embeddings are vectors (lists of numbers indicating a point in a multi-dimensional space), we can use mathematical operations to calculate their similarity. The most common approaches are [cosine similarity](https://en.wikipedia.org/wiki/Cosine_similarity) and [dot product](https://en.wikipedia.org/wiki/Dot_product). The choice of similarity measure depends on whether your embedding vectors are **normalized** or not.

#### Understanding Normalized Vectors

A **normalized vector** (also called a **unit vector**) is a vector that has been scaled to have a length (magnitude) of exactly 1. Think of it as shortening or lengthening the line that goes from the origin to the vector point until it's exactly one unit long; the direction stays the same, but the magnitude is standardized. For example:

- **Non-normalized vectors**: A = [3, 4] magnitude = 5, B = [6, 8] magnitude = 10
- **Normalized vectors**: C = [0.6, 0.8] magnitude = 1, D = [0.6, 0.8] magnitude = 1

Notice that A and B point in exactly the same direction, and once normalized they become identical vectors. Here normalization strips away the magnitude, leaving only the direction. This has a positive effect on similarity search:

- When vectors are normalized, dot product and cosine similarity produce identical results, and dot product is faster to compute
- Comparisons focus purely on direction (semantic meaning), not magnitude
- Most modern embedding models return normalized vectors by default

#### Checking If Your Embeddings Are Normalized

| Model                           | Normalized by Default? |
| ------------------------------- | ---------------------- |
| OpenAI `text-embedding-3-small` | ✅ Yes                 |
| OpenAI `text-embedding-3-large` | ✅ Yes                 |
| Sentence Transformers (default) | ✅ Yes                 |
| Cohere `embed-v3`               | ✅ Yes                 |
| Qwen `qwen3-embedding-8b`       | ✅ Yes                 |
| Some older/custom models        | ❌ Maybe - check docs  |

You can verify if embeddings are normalized by checking that their magnitude equals 1:

```js
import { norm } from 'mathjs';

function isNormalized(vector, tolerance = 0.0001) {
  const magnitude = norm(vector);
  return Math.abs(magnitude - 1.0) < tolerance;
}
```

```python
import numpy as np

def is_normalized(vector, tolerance=0.0001):
    magnitude = np.linalg.norm(vector)
    return abs(magnitude - 1.0) < tolerance
```

> [!TIP]
> In order to do math in JavaScript or Python, you'll need to use specialized, third-party modules. Many exist for JavaScript and Python and in the example code we'll use [Math.js](https://mathjs.org/) and [numpy](https://numpy.org/).

If your embeddings aren't normalized, you can normalize them yourself:

```js
import { norm, divide } from 'mathjs';

function normalize(vector) {
  const magnitude = norm(vector);
  return divide(vector, magnitude);
}
```

```python
import numpy as np

def normalize(vector):
    return vector / np.linalg.norm(vector)
```

#### Dot Product (Recommended for Normalized Vectors)

For normalized vectors, the **dot product** is the fastest and most common similarity measure. To obtain a dot product, we multiply each pair of corresponding numbers and sum the results together to get a single number that reflects the degree to which they point in the same direction. A dot product result ranges from `-1.0` to `1.0`:

- `1.0` means the vectors point in exactly the same direction (very similar)
- `0.0` means the vectors are perpendicular (unrelated)
- `-1.0` means the vectors point in opposite directions (very dissimilar)

Here's what this looks like in practice:

```text
A = [0.267, 0.535, 0.802]
B = [0.456, 0.570, 0.684]

dot product = (0.267 × 0.456) + (0.535 × 0.570) + (0.802 × 0.684)
            = 0.122 + 0.305 + 0.548
            = 0.975
```

A result of `0.975` means these two vectors point in nearly the same direction, and thus represent semantically similar items. Here's how we'd do the same thing in JS or Python:

```ts
function dotProduct(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    throw new Error('Vectors must be the same length');
  }

  let sum = 0;

  for (let i = 0; i < vecA.length; i++) {
    sum += vecA[i] * vecB[i];
  }

  return sum;
}
```

```python
def dot_product(vec_a, vec_b):
    if len(vec_a) != len(vec_b):
        raise ValueError("Vectors must be the same length")

    return sum(a * b for a, b in zip(vec_a, vec_b))
```

#### Cosine Similarity (For Non-Normalized Vectors)

If your vectors aren't normalized, use **cosine similarity**, which measures the angle between vectors regardless of their magnitude.

```js
import { dot, norm } from 'mathjs';

function cosineSimilarity(vecA, vecB) {
  const dotProduct = dot(vecA, vecB);
  const magnitudeA = norm(vecA);
  const magnitudeB = norm(vecB);
  return dotProduct / (magnitudeA * magnitudeB);
}
```

```python
import numpy as np

def cosine_similarity(vec_a, vec_b):
    dot_product = np.dot(vec_a, vec_b)
    magnitude_a = np.linalg.norm(vec_a)
    magnitude_b = np.linalg.norm(vec_b)
    return dot_product / (magnitude_a * magnitude_b)
```

For normalized vectors, this produces the same result as dot product but with extra computation (i.e., calculating magnitudes that are already 1.0).

### Implementing Semantic Search

Now that we have both normalized embeddings and a way to compare them (dot product), we can build a semantic search system for our quotes example. We'll create a function that:

1. Embeds a search query from the user
2. Compares it to all of the pre-embedded quotes using dot product
3. Returns the 5 most similar quotes (i.e., 5 items with highest dot products)

#### JavaScript Implementation

```js
import OpenAI from 'openai';
import { dot } from 'mathjs';

const quotes = [
  'Talk is cheap. Show me the code.',
  'Code never lies, comments sometimes do.',
  'First, solve the problem. Then, write the code.',
  'Simplicity is the soul of efficiency.',
  'Make it work, make it right, make it fast.',
  'Programs must be written for people to read.',
  'Any fool can write code that a computer can understand.',
  'The best error message is the one that never shows up.',
  'Deleted code is debugged code.',
  "Code is like humor. When you have to explain it, it's bad.",
  'The only way to do great work is to love what you do.',
  'In the middle of difficulty lies opportunity.',
  'A journey of a thousand miles begins with a single step.',
  'The best time to plant a tree was 20 years ago.',
  'Coffee: because adulting is hard.',
];

const openai = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

// Embed all quotes (do this once and cache)
async function createEmbeddings() {
  const response = await openai.embeddings.create({
    model: 'openai/text-embedding-3-small',
    input: quotes,
    encoding_format: 'float',
  });
  return response.data.map((d) => d.embedding);
}

// Search for the embedded query within the quote embeddings, return top results
async function semanticSearch(embeddings, query, topK = 5) {
  // Embed the search query using the same embedding model
  const queryResponse = await openai.embeddings.create({
    model: 'openai/text-embedding-3-small',
    input: query,
    encoding_format: 'float',
  });
  const queryEmbedding = queryResponse.data[0].embedding;

  // Calculate similarity scores using dot product
  const results = quotes.map((quote, index) => ({
    quote,
    similarity: dot(queryEmbedding, embeddings[index]),
  }));

  // Sort by similarity and return top K results
  results.sort((a, b) => b.similarity - a.similarity);
  return results.slice(0, topK);
}

async function main() {
  // Create embeddings for all quotes
  const quoteEmbeddings = await createEmbeddings();

  // 1. Search for "software development" related quotes
  const query1 = 'software development';
  console.log(`Query: '${query1}'\n`);
  const programmingResults = await semanticSearch(quoteEmbeddings, query1);
  programmingResults.forEach((result, i) => {
    console.log(`${i + 1}. [${result.similarity.toFixed(4)}] ${result.quote}`);
  });

  console.log('\n' + '='.repeat(60) + '\n');

  // 2. Search for motivational quotes
  const query2 = 'motivation and inspiration';
  console.log(`Query: '${query2}'\n`);
  const motivationResults = await semanticSearch(quoteEmbeddings, query2);
  motivationResults.forEach((result, i) => {
    console.log(`${i + 1}. [${result.similarity.toFixed(4)}] ${result.quote}`);
  });
}

main();
```

#### Python Implementation

```python
import os
from openai import OpenAI
import numpy as np

quotes = [
    "Talk is cheap. Show me the code.",
    "Code never lies, comments sometimes do.",
    "First, solve the problem. Then, write the code.",
    "Simplicity is the soul of efficiency.",
    "Make it work, make it right, make it fast.",
    "Programs must be written for people to read.",
    "Any fool can write code that a computer can understand.",
    "The best error message is the one that never shows up.",
    "Deleted code is debugged code.",
    "Code is like humor. When you have to explain it, it's bad.",
    "The only way to do great work is to love what you do.",
    "In the middle of difficulty lies opportunity.",
    "A journey of a thousand miles begins with a single step.",
    "The best time to plant a tree was 20 years ago.",
    "Coffee: because adulting is hard."
]

# Initialize OpenAI client
openai = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ.get("OPENROUTER_API_KEY")
)

def create_embeddings():
    """Embed all quotes"""
    response = openai.embeddings.create(
        model="openai/text-embedding-3-small",
        input=quotes,
        encoding_format="float"
    )
    return [d.embedding for d in response.data]

def semantic_search(embeddings, query, top_k=5):
    """
    Search for the embedded query within the quote embeddings,
    return top results
    """
    # Embed the search query using the same embedding model
    query_response = openai.embeddings.create(
        model="openai/text-embedding-3-small",
        input=query,
        encoding_format="float"
    )
    query_embedding = query_response.data[0].embedding

    # Calculate similarity scores using dot product
    results = []
    for i, quote in enumerate(quotes):
        similarity = np.dot(query_embedding, embeddings[i])
        results.append({
            'quote': quote,
            'similarity': float(similarity)
        })

    # Sort by similarity and return top K results
    results.sort(key=lambda x: x['similarity'], reverse=True)
    return results[:top_k]

def main():
    # Create embeddings for all quotes
    quote_embeddings = create_embeddings()

    # 1. Search for "software development" related quotes
    query1 = "software development"
    print(f"Query: '{query1}'\n")
    programming_results = semantic_search(quote_embeddings, query1)
    for i, result in enumerate(programming_results):
        print(f"{i + 1}. [{result['similarity']:.4f}] {result['quote']}")

    print("\n" + "=" * 60 + "\n")

    # 2. Search for motivational quotes
    query2 = "motivation and inspiration"
    print(f"Query: '{query2}'\n")
    motivation_results = semantic_search(quote_embeddings, query2)
    for i, result in enumerate(motivation_results):
        print(f"{i + 1}. [{result['similarity']:.4f}] {result['quote']}")

if __name__ == "__main__":
    main()
```

### Understanding the Results

When you run either implementation, you'll see results like this:

```text
Query: 'software development'

1. [0.3176] Any fool can write code that a computer can understand.
2. [0.3003] Programs must be written for people to read.
3. [0.2842] Deleted code is debugged code.
4. [0.2556] First, solve the problem. Then, write the code.
5. [0.2507] Talk is cheap. Show me the code.

============================================================

Query: 'motivation and inspiration'

1. [0.2801] In the middle of difficulty lies opportunity.
2. [0.2581] The only way to do great work is to love what you do.
3. [0.2475] A journey of a thousand miles begins with a single step.
4. [0.2327] Simplicity is the soul of efficiency.
5. [0.2057] Make it work, make it right, make it fast.
```

Notice how each search finds semantically related quotes even though the actual query words don't appear in the results. "Software development" matches programming quotes, and "motivation and inspiration" finds aspirational quotes.

### Embeddings in Production

#### Caching Embeddings

In production, you should **embed your documents once** and store the embeddings, rather than re-computing them on every search. You need to do this both for latency and cost. This is especially important for large document collections. Next week we'll look at how to use vector databases, for example:

- [Chroma](https://www.trychroma.com/)
- [Pinecone](https://www.pinecone.io/)
- [Weaviate](https://weaviate.io/)
- [Qdrant](https://qdrant.tech/)

However, we could also use the filesystem for a quick prototype:

```js
import { writeFile } from 'fs/promises';

// Store embeddings with metadata
const embeddedQuotes = quotes.map((quote, index) => ({
  id: index,
  text: quote,
  embedding: quoteEmbeddings[index],
}));

// Save to file, database, or vector store
await writeFile('quotes-embeddings.json', JSON.stringify(embeddedQuotes));
```

```python
import json

# Store embeddings with metadata
embedded_quotes = [
    {
        'id': i,
        'text': quote,
        'embedding': embedding.tolist()
    }
    for i, (quote, embedding) in enumerate(zip(quotes, embeddings))
]

# Save to file
with open('quotes-embeddings.json', 'w') as f:
    json.dump(embedded_quotes, f)
```

#### Choosing the Right Top-K Value

Another consideration is the `topK` parameter, which determines how many results to return. As we discussed above, our ultimate goal with context engineering is to make sure that everything we put into the context is useful, without adding tokens unnecessarily. As a result, our choice for `topK` value is important:

- **Too few**: You might miss relevant results
- **Too many**: You waste context window space on low-quality matches
- **Sweet spot**: Usually 3-10 results, depending on your use case

In our example, the "documents" we are working with are very small, so we don't have to worry about overfilling the context. However, with larger databases and documents, we'd want to make sure our `topK` value was appropriate so we balance relevance and size.

## Dynamic Context Retrieval Strategies

Now that we've looked at embeddings and semantic search, we need to address a critical architectural question: **when** should we retrieve extra context? We could decide to **always** get extra results, or we could let the model choose (e.g., tool call). The answer isn't always _"before the LLM runs."_ Different retrieval strategies offer different trade-offs between speed, freshness, cost, and accuracy.

### Pre-Computed Retrieval

**Pre-computed retrieval** means embedding your query, searching for related information, and including the results in the initial context _before_ the LLM begins processing. This is the most common pattern and what we demonstrated in our semantic search examples.

This approach has some advantages:

- **Simple**: One round-trip to the LLM
- **Fast**: No additional LLM calls needed
- **Predictable cost**: You know exactly how many tokens you're using
- **Works with any model**: Doesn't require function calling support

There are also some tradeoffs to consider:

- **Static**: Can't adapt based on what the LLM discovers during reasoning
- **Potentially wasteful**: You might retrieve information the LLM doesn't need, or worse, give it bad or confusing information
- **No refinement**: Can't do follow-up searches based on initial findings

Using pre-computed retrieval makes the most sense for scenarios like:

- Simple Q&A systems where the query clearly indicates what's needed
- When you need guaranteed response times
- When working with models that don't support tool calling
- When the cost of over-retrieving is low (small documents, cheap context)

**Example pattern:**

```js
async function answerWithPrecomputed(query) {
  // 1. Retrieve relevant documents up-front
  const relevantDocs = await semanticSearch(embeddings, query, (topK = 5));

  // 2. Build context with retrieved documents
  const context = relevantDocs.map((doc, idx) => `## Document ${idx}:\n\n${doc.text}`).join('\n\n');

  // 3. Single LLM call with everything included
  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      {
        role: 'system',
        content: `Answer based on the provided documents\n\n${context}`,
      },
      {
        role: 'user',
        content: `${context}\n\nQuestion: ${query}`,
      },
    ],
  });

  return response.choices[0].message.content;
}
```

### Just-in-Time Retrieval

Another approach is to retrieve extra information only when needed. **Just-in-time retrieval** relies on tool calls to let the LLM request documents _during_ its reasoning process. Instead of guessing what the LLM needs, we give it tools to fetch information on demand. It works like this:

1. User submits a query
2. LLM receives the query with retrieval tool(s) available
3. LLM decides whether to search, and what to search for
4. Tool executes the search and returns results
5. LLM processes results and may request more information
6. Final response incorporates only what was actually needed

There are some obvious advantages to this approach:

- **Adaptive**: LLM can refine searches based on what it learns
- **Efficient**: Only retrieves what's actually needed
- **Multi-step reasoning**: Can do multiple searches with different queries
- **Handles ambiguity**: LLM can ask clarifying questions or search multiple angles

However, moving to a just-in-time approach has some drawbacks too:

- **Slower**: Multiple round-trips to the LLM
- **Higher cost**: Additional LLM calls for tool use
- **Requires function calling**: Not all models support this pattern well
- **Unpredictable**: Hard to estimate token usage in advance

It makes sense to use just-in-time retrieval in situations like the following:

- Complex queries that might need multiple searches
- When you have a large document collection and over-retrieving is expensive
- When the LLM needs to reason about what information is relevant
- When you want the LLM to handle ambiguous queries intelligently

**Example pattern:**

```js
import { zodFunction } from 'openai/helpers/zod';
import { z } from 'zod/v4';

const SearchDocumentsParams = z.object({
  query: z.string().describe('The search query'),
  max_results: z
    .number()
    .default(5)
    .describe('Maximum number of results to return (defaults to 5)'),
});

const searchTool = zodFunction({
  name: 'search_documents',
  description: 'Search the document database for relevant information',
  parameters: SearchDocumentsParams,
});
```

### Embedding Metadata Alongside Content

When we embed documents for retrieval, we typically embed the **content** (i.e., the body text). But metadata like file paths, titles, and tags also carries strong semantic signals:

```text
/docs/api/authentication/oauth2.md
/docs/guides/getting-started.md
/docs/reference/error-codes.md
```

Without reading the file, just the path `/docs/api/authentication/oauth2.md` already tells us this is likely technical API documentation about OAuth2 security. That's useful information for matching a query like _"how do I authenticate API requests?"_

We can leverage this by **creating embeddings from metadata** in addition to content, and using them in a two-stage retrieval strategy.

#### Preparing Metadata for Embedding

Embedding models operate on text, so we need to serialize our structured metadata into a string. You could use `JSON.stringify()`, but often it's better to create a more compact, textual format. Compare what the model actually sees:

```text
// Clean serialization (title + tags + path)
"OAuth2 Authentication auth api security /docs/api/authentication/oauth2.md"

// JSON.stringify()
"{\"path\":\"/docs/api/authentication/oauth2.md\",\"title\":\"OAuth2 Authentication\",\"tags\":[\"auth\",\"api\","security\"],\"lastModified\":\"2024-01-15\"}"
```

The JSON version spends tokens on braces, brackets, escaped quotes, and key names — structural syntax that carries no semantic meaning. The embedding model encodes all of it, diluting the signal from the words that actually matter.

A simple serialization function gives us control over what goes in:

```js
function metadataToString(metadata) {
  const tagList = metadata.tags.join(' ');
  return [metadata.title, tagList, metadata.path].join(' ');
}

// "OAuth2 Authentication auth api security /docs/api/authentication/oauth2.md"
```

Notice we deliberately left out `lastModified`, which won't help the embedding model match semantic queries. Instead, we choose what to include based on what will produce useful similarity matches.

> [!TIP]
> `JSON.stringify()` is a useful starting point. Noisy embeddings beat clean embeddings you never ship. Start simple, measure retrieval quality, then optimize.

#### Building the Index

With our serialization in place, we can embed both the metadata and content for each document:

```js
async function indexDocument(content, metadata) {
  const metadataString = metadataToString(metadata);

  return {
    // Generate a unique ID for each document in our index
    id: crypto.randomUUID(),
    metadata,
    metadataEmbedding: await embed(metadataString),
    contentEmbedding: await embed(content),
  };
}

const doc = await indexDocument(readFile('/docs/api/authentication/oauth2.md'), {
  path: '/docs/api/authentication/oauth2.md',
  title: 'OAuth2 Authentication',
  tags: ['auth', 'api', 'security'],
  lastModified: '2026-02-15',
});
```

#### Two-Stage Search

This enables a two-stage search using the same dot product math we've already learned:

```js
async function search(query, documents, topK = 5) {
  // Embed the query
  const queryEmbedding = await embed(query);

  // Stage 1: score query embedding against metadata embeddings
  const metadataScored = documents
    .map((doc) => ({
      doc,
      score: dotProduct(queryEmbedding, doc.metadataEmbedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  // Stage 2: score query embedding against content embeddings
  const contentScored = documents
    .map((doc) => ({
      doc,
      score: dotProduct(queryEmbedding, doc.contentEmbedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  // Merge and deduplicate
  const merged = [...metadataScored];
  for (const r of contentScored) {
    const alreadyIncluded = merged.some((m) => m.doc.id === r.doc.id);
    if (!alreadyIncluded) {
      merged.push(r);
    }
  }

  // Return the best topK from both searches
  merged.sort((a, b) => b.score - a.score);
  return merged.slice(0, topK);
}
```

In a small collection, you could just search content embeddings directly. But as your collection grows, this pattern helps because:

- **Metadata is high-signal per token** — a 10-word title can match intent as well as a 2,000-word document
- **Structural context is free** — folder paths and tags encode human-curated categorization that content alone might not surface

## Conclusion

This week, we shifted our mental model from _prompt engineering_ (worrying about what the user writes) to _context engineering_ (worrying about what the model reads). We established that while modern LLMs have massive context windows,
their attention is a finite resource. Throwing too much raw data at a model leads to context rot, driven by the quadratic scaling of transformer attention mechanisms.

To combat this, we explored how to maximize the signal-to-noise ratio in our context. We looked at techniques for compacting message history, formatting tool outputs efficiently (like converting verbose JSON to dense CSVs), and making
deliberate choices about what information actually matters to the LLM.

Most importantly, we tackled the problem of finding the _right_ external information to include in our context. By converting text into **embeddings** (dense vectors that map semantic meaning to geometric space) we bypassed the
limitations of traditional keyword search. We learned how to use dot products to measure similarity, built a working semantic search engine, and explored the architectural trade-offs between pre-computed and just-in-time retrieval.

Our examples this week used short, easily manageable strings (programming quotes). But what happens when your source material isn't a list of 15 quotes, but rather a 10,000-page PDF, a massive corporate wiki, or a repository with
thousands of source code files?

Embedding models have token limits, and we can't embed a whole book at once. Furthermore, calculating dot products in memory works fine for a few dozen items, but it becomes painfully slow when searching across millions of records.

Next week, we will scale up these foundational concepts by introducing **Retrieval-Augmented Generation (RAG)**. We will cover:

- **Chunking Strategies:** How to intelligently break massive documents into smaller, semantically meaningful pieces that fit into embedding models.
- **Vector Databases:** Moving beyond in-memory arrays to purpose-built databases (like Chroma or Pinecone) that can search millions of embeddings in milliseconds.
- **Advanced RAG Architectures:** How to blend retrieval and generation to build systems that can "chat" with your private data accurately and without hallucination.
