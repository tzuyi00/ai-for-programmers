# Web Search

In our discussion of document retrieval from databases, it's useful to also consider the largest document database of all: the web. RAG and web search are similar, but there are special considerations and techniques to understand.

Web search allows LLMs to **ground** their responses in both real-time information and to access a much larger set of facts. It also means we have to deal with new problems:

- **Volume and noise**: Search results often return many pages, but only portions are relevant
- **Format inconsistency**: Web pages vary wildly in structure, from clean articles to ad-heavy sites
- **Token efficiency**: Raw HTML is extremely token-inefficient and filled with navigation, scripts, and styling
- **Content extraction**: We need tools to extract just the meaningful content (main article text, key data points)

Doing web-search well with LLMs requires multiple tools and techniques, and adds additional cost. Many Web Search APIs can be used, for example: [Tavily](https://www.tavily.com/#api), [Brave Search API](https://brave.com/search/api/), [Exa](https://exa.ai/), and many more.

> [!TIP]
> [Tavily](https://www.tavily.com/#api) is a great first choice, since you can start using it without a credit card, and [students can request free access](https://www.tavily.com/#pricing). Another option is to use the built-in [Web Search](https://openrouter.ai/docs/features/web-search) feature of OpenRouter.ai, which uses [Exa](https://exa.ai/) or a native search provider for your chosen model. We'll explore how to use both in the next sections.

In addition to querying for search results, web pages also have to be parsed in order to get LLM-friendly Markdown. Some services and APIs do this automatically, and others exist to do it manually, including the free [Jina Reader API](https://jina.ai/reader/).

The Jina Reader API allows you to prepend `https://r.jina.ai/` to any URL and get back clean Markdown for an HTML page or PDF document (e.g., <https://en.wikipedia.org/wiki/Toronto_Blue_Jays> vs. <https://r.jina.ai/https://en.wikipedia.org/wiki/Toronto_Blue_Jays>).

You can also use programmatic tools like Microsoft's [markitdown](https://github.com/microsoft/markitdown) to convert MS Office formats to Markdown, or use more robust systems like [Docling](https://docling-project.github.io/docling/) or [Apache Tika](https://cwiki.apache.org/confluence/display/TIKA/TikaServer).

> [!NOTE]
> There is also a growing movement to provide LLM-friendly versions of web resources. For example, CloudFlare is exploring automatic [Markdown conversion of web pages](https://blog.cloudflare.com/markdown-for-agents/). Another is the [llms.txt](https://llmstxt.org/) proposal, where web sites offer parallel content in Markdown format at a known URL. See the [llms.txt directory](https://directory.llmstxt.cloud/), which includes `llms.txt` URLs for things like [OpenRouter](https://openrouter.ai/docs/llms.txt), [Vercel](https://ai-sdk.dev/llms.txt), and many others.

## When to Use Web Search

Not every query benefits from searching the web. You should consider using web search when:

- The query involves **recent** events, current data, or time-sensitive information
- You need factual verification from **authoritative** sources
- The user _explicitly_ asks for _current_ information ("latest", "today", "recent")
- The topic is outside the model's training data cutoff date

It's also important to know when to avoid it. You should skip web search when:

- The query is creative, hypothetical, or task-oriented and extra results won't help
- You need fast responses and the model's training knowledge or existing context is sufficient
- Cost is a primary concern and the query doesn't require current data
- The query involves private/internal information not available on the web, or which shouldn't be shared in a query

## Web Search Implementation Patterns

There are two main approaches to integrating web search into LLM applications:

1. **Search by Default**: Some models (OpenAI, Anthropic, Perplexity) have native web search capabilities that handle everything automatically. You simply pay a bit more, and the search happens automatically as part of the LLM request/response. This is similar to how RAG works.
2. **Search as a Tool Call**: Let the model decide when to search based on the requirements of the prompt (most flexible and cost-effective).

The tool call approach is generally preferred, because it reduces unnecessary searches and cost. Applications and/or models can decide when and how to search, based on the context, potentially doing multiple, simultaneous searches and then finding the best results.

We'll look at how to accomplish both in the following examples.

### Example 1: Using OpenRouter's Built-in Web Search

OpenRouter [provides a simple way to add web search](https://openrouter.ai/docs/features/web-search) to **any** model by appending `:online` to the model name, or using the `web` plugin. This example shows both approaches:

For example: `'openai/gpt-4o` (normal, no web search) vs. `openai/gpt-4o:online` (include web search)

```js
import OpenAI from 'openai';

const openai = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

// Using the :online suffix (simplest approach)
async function searchWithOnlineSuffix(query) {
  const completion = await openai.chat.completions.create({
    // Adding :online to openai/gpt-4o in order to include a web search
    model: 'openai/gpt-4o:online',
    messages: [
      {
        role: 'user',
        content: query,
      },
    ],
  });

  return completion.choices[0].message;
}

// Using the web plugin with custom configuration
async function searchWithPlugin(query) {
  const completion = await openai.chat.completions.create({
    model: 'openai/gpt-4o',
    messages: [
      {
        role: 'user',
        content: query,
      },
    ],
    // OpenRouter-specific plugin configuration for `web` results
    extra_body: {
      plugins: [
        {
          id: 'web',
          engine: 'exa', // or 'native'
          max_results: 3,
        },
      ],
    },
  });

  return completion.choices[0].message;
}

// Processing search results for display
function formatSearchResults(message) {
  const { content, annotations = [] } = message;

  // Extract citations from annotations, which will look like this
  // (see https://platform.openai.com/docs/api-reference/chat/object#chat-object-choices-message-annotations):
  //
  //   "message": {
  //     "role": "assistant",
  //     "content": "Here's the latest news I found: ...",
  //     "annotations": [
  //       {
  //         "type": "url_citation",
  //         "url_citation": {
  //           "url": "https://www.example.com/web-search-result",
  //           "title": "Title of the web search result",
  //           "content": "Content of the web search result", // Added by OpenRouter if available
  //           "start_index": 100, // The index of the first character of the URL citation in the message.
  //           "end_index": 200 // The index of the last character of the URL citation in the message.
  //         }
  //       }
  //     ]
  //   }
  const citations = annotations
    .filter((a) => a.type === 'url_citation')
    .map((a) => ({
      url: a.url_citation.url,
      title: a.url_citation.title,
      snippet: a.url_citation.content,
      position: {
        start: a.url_citation.start_index,
        end: a.url_citation.end_index,
      },
    }));

  return {
    answer: content,
    sources: citations,
    // Create a formatted version with inline citations
    formattedAnswer: content,
    // Create a sources list for UI display
    sourcesList: citations.map((c, i) => `${i + 1}. [${c.title}](${c.url})`).join('\n'),
  };
}

// Example usage
const message = await searchWithPlugin('What are the latest developments in quantum computing?');
const formatted = formatSearchResults(message);

console.log('Answer:', formatted.answer);
console.log('\nSources:');
console.log(formatted.sourcesList);
```

Some points to note about the built-in, web search approach:

- **Cost**: Adding Exa search adds cost (currently $4 per 1,000 results, or ~$0.02/request). Native search pricing varies by provider.
- **Engine selection**: Use `engine: 'native'` for OpenAI/Anthropic native search, `engine: 'exa'` to force Exa, or leave `undefined` to auto-select for the given model.
- **Annotations**: OpenRouter standardizes all search results into the [OpenAI annotation format](https://platform.openai.com/docs/api-reference/chat/object#chat-object-choices-message-annotations), making it easy to extract citations.
- **Always-on vs. conditional**: The `:online` suffix means every request includes search. For conditional search, implement tool calling instead.

### Example 2: Using Tavily Search API as a Tool (Python)

When a model doesn't include native web search support, or we want to selectively use it, we can use a separate web search API like [Tavily's Search API](https://docs.tavily.com/documentation/api-reference/endpoint/search). Tavily's API, like many others, provides a way to search the web and get back results optimized for use with LLMs. This example shows how to use it as a tool for conditional search (i.e., the model decides when to search the web). It works similarly in TypeScript/JavaScript:

```python
import os
from enum import Enum
from openai import OpenAI
import openai
# pip install tavily-python
from tavily import TavilyClient
from pydantic import BaseModel, Field


openai_client = OpenAI()

# Create your own Tavily account and get a free API Key
tavily_client = TavilyClient(api_key=os.environ["TAVILY_API_KEY"])


class SearchDepth(str, Enum):
    basic = "basic"
    advanced = "advanced"


class WebSearchTool(BaseModel):
    """Search the web for current information. Use this when the user
    asks about recent events, current data, or anything that requires
    up-to-date information."""

    query: str = Field(description="The search query")
    search_depth: SearchDepth = Field(
        default=SearchDepth.basic,
        description=(
            "Search depth: 'basic' (1 credit) for quick answers, "
            "'advanced' (2 credits) for detailed research"
        )
    )


def perform_web_search(query: str, search_depth: str = "basic"):
    """Execute a Tavily search and format results for LLM context."""
    response = tavily_client.search(
        query=query,
        search_depth=search_depth,
        max_results=5,
        include_answer=True,
        include_raw_content=False,
        include_images=False
    )
    return response


def format_search_for_context(response: dict) -> str:
    """Convert search results into LLM-friendly context."""
    context_parts = [f"Web search for: {response['query']}\n"]

    if response.get("answer"):
        context_parts.append(f"Summary: {response['answer']}\n")

    context_parts.append("Sources:")
    for i, result in enumerate(response["results"], 1):
        context_parts.append(
            f"\n{i}. {result['title']}\n"
            f"   URL: {result['url']}\n"
            f"   Content: {result['content']}\n"
            f"   Relevance: {result['score']:.2f}"
        )

    return "\n".join(context_parts)


user_query = "What are the latest developments in quantum computing?"
messages = [{"role": "user", "content": user_query}]

response = openai_client.chat.completions.parse(
    model="gpt-4o",
    messages=messages,
    tools=[openai.pydantic_function_tool(WebSearchTool)],
    tool_choice="auto"
)

message = response.choices[0].message

if message.tool_calls:
    print("Model decided to perform web search\n")

    tool_call = message.tool_calls[0]

    # parsed_arguments is already a validated WebSearchTool instance
    args = tool_call.function.parsed_arguments

    print(f"Search query: {args.query}")
    print(f"Search depth: {args.search_depth.value}\n")

    search_response = perform_web_search(
        args.query,
        args.search_depth.value
    )

    search_context = format_search_for_context(search_response)

    messages.append({
        "role": "assistant",
        "content": message.content,
        "tool_calls": message.tool_calls
    })
    messages.append({
        "role": "tool",
        "tool_call_id": tool_call.id,
        "content": search_context
    })

    # Switch back to .create() for the follow-up since we
    # don't need structured output in the final response
    final_response = openai_client.chat.completions.create(
        model="gpt-4o",
        messages=messages
    )

    final_answer = final_response.choices[0].message.content
    print("Answer:", final_answer)
    print("\nSources:")
    for i, result in enumerate(search_response["results"], 1):
        print(f"{i}. [{result['title']}]({result['url']})")
else:
    print("Model answered without web search\n")
    print("Answer:", message.content)
```

Some points to note about using web search as a tool:

- **Cost control**: `search_depth="basic"` uses 1 API credit, `"advanced"` uses 2. We need to choose based on query complexity.
- **Token efficiency**: Set `include_raw_content=False` to get concise snippets instead of full page content. Use `max_results` to limit context size.
- **Answer generation**: `include_answer=True` provides an LLM-generated summary of results, useful for quick answers or as additional context.
- **Tool calling**: Letting the model decide when to search is more cost-effective than searching for every query, but the model might also decide not to use it.
- **Result formatting**: Tavily returns structured data with relevance scores, making it easy to rank and filter sources.

## Processing Search Results

Regardless of which web search solution you use, you need to process results for two audiences:

**For LLMs (context):**

- Keep it concise to minimize token usage in the context
- Include everything in the context by telling the LLM that you're doing a search for some _query_ on the given _date_, and these are the _results_
- If possible, include relevance scores to help the model prioritize
- Provide clear source attribution and metadata (title, URL)
- Use structured formatting and delimiters (numbered lists, clear sections)
- Consider including a summary if available

**For Users (UI):**

- Display clickable source links. Let users follow-up
- Show snippets or previews of content
- Indicate relevance or confidence scores
- Group related results
- Provide visual indicators for citations in the answer

Both examples above demonstrate these patterns: the JavaScript example shows how to extract and format OpenRouter's standardized annotations, while the Python example shows how to structure Tavily results for both LLM context and potential UI display.
