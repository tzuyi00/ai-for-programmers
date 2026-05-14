# Week 9 - Context Engineering II: Retrieval Augmented Generation (RAG)

## Topics

1. **Introduction to RAG**
   - What problem RAG solves (knowledge cutoffs, hallucinations, private data)
   - How RAG works: retrieval, augmented prompt, grounded response
   - RAG compared to other approaches, including [Web Search](./web-search.md)
   - Real-world use cases

2. **RAG System Architecture**
   - Two phases: indexing (offline) and retrieval (runtime)
   - Full pipeline overview

3. **Indexing Phase**
   - Loading and cleaning documents
   - Chunking strategies and tradeoffs
   - Generating embeddings
   - Storing in a vector database (Chroma)

4. **Retrieval Phase**
   - Embedding the query
   - Similarity search and top-k retrieval
   - Constructing the augmented prompt
   - LLM generation with citations

## Introduction to Retrieval Augmented Generation (RAG)

In [Week 8](../week-08/README.md) we started our exploration of **Context Engineering**. We learned that retrieval building blocks like **embeddings** and **semantic search** allow us to prepare dynamic context for LLMs, enabling responses that are **grounded** in relevant information. We discussed methods for retrieving documents based on _semantic search_ rather than searching for specific _keywords_, and how to provide context to LLMs through both pre-computed retrieval and just-in-time tool calls.

This week we take these ideas further and try to answer an important question: **how do we reliably provide LLMs with external knowledge they weren't trained on?** This is where **Retrieval Augmented Generation (RAG)** comes in. RAG systems improve LLM accuracy by **retrieving** data from trusted data sources in order to **augment** the model's training knowledge before **generating** a response. We're going to learn how to prepare data for use in RAG, and how to build RAG pipelines that we can query in order to construct augmented prompts, which include relevant data.

## What Problem Does RAG Solve?

After weeks of prompting and building LLM applications, we know that models have a number of fundamental limitations that we need to work around. These include:

**1. Knowledge Cutoff Dates**

Every LLM has a [training cutoff date](https://www.allmo.ai/articles/list-of-large-language-model-cut-off-dates). For example, GPT-4's knowledge ends in April 2023 and GPT-5 doesn't know anything past October 2024. If we try to ask a model about events, technologies, or information after its training cutoff date, it simply won't know, or worse, will make things up:

```text
User: What are the new features in React 19?
LLM: I don't have information about React 19 as my training data only goes up to April 2023.
```

Sometimes the model will argue with you, claiming that a fact you are using in your prompt is impossible, since it doesn't know anything about it. It's useful to remember that talking to an LLM is always a conversation with the past.

**2. Hallucinations**

When LLMs don't know something, they still generate plausible-sounding, but completely incorrect information. These hallucinations range from annoying to dangerous, depending on the topic and audience. Part of what makes them so problematic is that the responses sound confident and are well-formatted:

```text
User: What's the return policy for Acme Corp products?
LLM: Acme Corp offers a 60-day return policy for all products.
Simply contact customer service at returns@acme.com with your
order number.
```

If someone at Acme Corp told you incorrect information about the return policy, you'd be upset: _why is this person lying to me_? But the LLM is not "lying" to you. It is fundamentally an _amoral_ technology. A human choosing to deceive is exhibiting an intent which an LLM does not have. LLMs are incapable of "telling the truth" or "telling a lie." LLMs simply **generate text**. They do not hold beliefs, or have moral accountability.

**3. No Access to External Data**

LLMs also can't access your organization's internal documentation, your codebase, your customer data, or any other private information:

```text
User: How do I configure our internal authentication system?
LLM: I don't have access to your company's internal documentation.
```

We've discussed this at length, and some ways to overcome it with tool calling. This week we'll add RAG as another solution.

## How RAG Solves These Problems

When applications reference or rely on existing documentation or databases, RAG architectures are worth considering. RAG works by **retrieving relevant information from a knowledge base and including it in the context** before the LLM generates a response. This **grounds** the LLM's response in factual data rather than relying solely on its training.

The process looks like this:

1. The user asks a question:

   ```text
   What's your return policy?
   ```

2. Before we involve the LLM, we use this query to retrieve semantically similar portions of text from the company documents:
   - "Returns accepted within 30 days of purchase"
   - "Items must be unused and in original packaging"
   - "Contact <support@company.com> to initiate return"
   - ...

3. The user's query is enriched with the retrieved texts to create an **augmented prompt** that we then send to the LLM (i.e., we try to put the question **and** the answer into the prompt):

   ```text
   You are a customer support specialist who answers customer questions
   based on relevant sections from the company documents.

   The customer has the following question: "What's your return policy?"

   Here is some relevant information from the company documents:

   - Returns accepted within 30 days of purchase
   - Items must be unused and in original packaging
   - Contact support@company.com to initiate return
   - ...

   Using the provided information answer the customer's question:

   "What's your return policy?"
   ```

4. The LLM generates a response which is grounded in the source documents:

   ```text
   Based on our policy, returns are accepted within 30 days
   of purchase. Items must be unused and in original packaging.
   To initiate a return, contact support@company.com.
   ```

With RAG we no longer expect the LLM to know the answer to every question we ask. Instead, we expect it to **read and synthesize** the relevant information we provide before answering. RAG applications are best understood as an example of **question-answering** systems (i.e., the answer is likely _there_ in the context, it just needs to be read and returned as the user expects).

If you ask an LLM to tell you about a book it saw during training, it can likely give you a good summary. But if you ask it to answer specific questions about page 136, it's going to struggle unless you also provide the text on page 136. **LLMs are exceptionally good at reading, understanding, and rewording existing text, and RAG leverages this skill**.

## Comparing RAG to Other Approaches

Before diving into how to build RAG systems, let's understand when to use RAG versus other approaches, starting with whether you even need RAG.

### RAG vs. Complete Context

When your knowledge base is small (i.e., could easily fit in the context window), you don't need RAG:

```python
# No RAG needed - just include everything!
system_prompt = f"""
You are a helpful assistant for Acme Corp.

Here is our complete FAQ:

<faq>
{entire_faq_document}
</faq>

Answer user questions based on this FAQ information.
"""
```

There are many cases where pasting an entire source-code file, academic paper, or other document is the perfect way to include the information you need for the LLM. **Don't reach for complex solutions when something simple will do**. If you have 10-20 pages of text, just include it all.

However, as we learned in [week 8](../week-08/README.md), we have to be careful not to overwhelm the model with too much context, such that its attention budget is exceeded. If your extra data is large, or portions of it are unrelated to what you're going to ask, using only small portions makes more sense.

### RAG vs. Web Search

Web search is similar to RAG, but different enough to deserve its own discussion (see this week's discussion and examples in the separate [Web Search](./web-search.md) notes). Adding web search to an LLM is useful when you need real-time, current information (weather, news, stock prices) that changes too quickly to index. Web search results are also useful for obtaining a more broad and diverse set of public sources.

RAG is similar, but focuses on stable knowledge (documentation, policies, historical data, product details). RAG allows us to index and search **private or proprietary data** which isn't available on the web, and keep it up-to-date as that data evolves internally.

The two methods can also be combined, with RAG providing a default set of facts, and the web allowing for additional, real-time information to be pulled in as needed. For example, _"What's new in the latest version of React, and how does it affect our codebase?"_

## Real-World RAG Use Cases

RAG is a good fit when you have a corpus of documents or other information that you want the LLM to prefer over its own training knowledge. Here are some examples:

**1. Customer Support Chatbot**

- **Knowledge base**: Product documentation, FAQs, troubleshooting guides, return policies
- **Query**: _"How do I reset my password?"_
- **RAG retrieves**: Password reset instructions from support docs
- **Benefit**: Always up-to-date, can cite specific help articles

**2. Internal Code Assistant**

- **Knowledge base**: Company GitHub repo, API documentation, style guides, architecture docs
- **Query**: _"How do I authenticate API requests in our system?"_
- **RAG retrieves**: Authentication module code, unit tests, API docs, examples
- **Benefit**: Helps developers navigate large codebases, maintains consistency

**3. Legal Document Q&A**

- **Knowledge base**: Contracts, case law, regulations, internal policies
- **Query**: _"What are the termination clauses in the Smith contract?"_
- **RAG retrieves**: Relevant contract sections
- **Benefit**: Fast search across thousands of documents, exact citations

**4. Medical Research Assistant**

- **Knowledge base**: Clinical studies, treatment guidelines, drug interactions
- **Query**: _"What are the contraindications for prescribing metformin?"_
- **RAG retrieves**: Relevant medical literature
- **Benefit**: Evidence-based answers with source citations

**5. HR Policy Assistant**

- **Knowledge base**: Employee handbook, benefits documentation, company policies
- **Query**: _"How many vacation days do I get?"_
- **RAG retrieves**: PTO policy sections
- **Benefit**: Employees get instant, accurate answers; HR saves time

These examples show the power of RAG, where LLMs are given access to up-to-date and specific knowledge, while maintaining transparency through **citations**. Giving the LLM the ability to cite its sources is one of the most powerful features of RAG, which helps build trust. However, in order to make RAG effective, we have to understand how to build our indexing and retrieval pipeline correctly so that we always return only the correct information.

## Architecture of a RAG System

Now that we have a high-level understanding of what RAG is and when to use it, let's look more closely at how RAG systems are actually built. RAG system have two distinct phases: **indexing** (done offline, before users ask questions) and **retrieval** (done at runtime, when users ask questions).

**1. Indexing Phase (Offline)**

The indexing phase happens once, or periodically when your documents change. For example, we might include indexing as part of a [CI/CD](https://en.wikipedia.org/wiki/CI/CD) pipeline in our company's docs repository. This step is where you prepare your knowledge base for searching. It has a number of key components:

1. Load and convert your documents (Markdown files, PDFs, web pages, PowerPoint, Excel, Word, etc.) to text
2. Split documents into smaller **chunks**
3. Generate **embeddings** for each chunk
4. Store chunks and embeddings in a **vector database** for fast retrieval

This phase can be slow and resource-intensive, but since we do it offline, it doesn't affect users. You might run it once when setting up your system, then re-run it weekly or monthly as your documents are updated.

**2. Retrieval Phase (Runtime)**

The retrieval phase, on the other hand, happens every time a user asks a question. This needs to be fast, and gets included in the prompt/response steps:

1. User submits a **query**
2. **Embed** the query using the same embedding model used for indexing (i.e., same vector space)
3. **Search** the vector database for similar chunks (vector similarity search on query embedding)
4. Retrieve the **top-k** most relevant chunks (e.g., 3-5)
5. Construct an **augmented prompt** with the most relevant chunks included
6. Send to the LLM for generation
7. Return the answer, ideally with citations from referenced chunks

Likely this workflow feels familiar, since it parallels things you did in [Lab 06](../../labs/lab-06/README.md).

### The Complete RAG Pipeline

Here's the full RAG pipeline visualized:

```mermaid
graph TB
    subgraph "Indexing Phase (Offline)"
        A[Documents] --> B[Load & Clean]
        B --> C[Split into Chunks]
        C --> D[Generate Embeddings]
        D --> E[Store in Vector DB]
    end

    subgraph "Retrieval Phase (Runtime)"
        F[User Query] --> G[Embed Query]
        G --> H[Search Vector DB]
        E -.-> H
        H --> I[Retrieve Top-K Chunks]
        I --> J[Construct Augmented Prompt]
        J --> K[LLM Generation]
        K --> L[Response with Citations]
    end
```

Let's walk through each component in detail.

### Indexing Phase Components

**1. Collect Source Data**

Your knowledge base can come from many sources (often proprietary file formats), and ultimately your goal is to produce something that an LLM can process (text). If the source data is binary or another complex format, we'll need to do some conversion first:

- Markdown files in a documentation site
- PDFs (product manuals, research papers)
- Spreadsheets, PowerPoint slides, Word documents and other office documents
- Web pages (scraped documentation)
- Database records (product descriptions, support tickets)
- JSON blobs (metadata, config)
- Code repositories (source files, README files)

> [!NOTE]
> Text (i.e., Markdown) is the most obvious format for document extraction, but many LLMs can also handle images. We'll discuss so-called multi-modal models in the coming weeks, and focus on text for now.

**2. Load & Clean**

Before we can use our data files, we need to load, parse, and potentially clean them up. Cleaning might involve:

- Removing HTML tags, navigation elements, ads
- Fixing encoding issues
- Normalizing or removing whitespace
- Extracting metadata (title, date, author)
- Converting to Markdown or other text format

Typically, our goal in this phase is to produce Markdown or a similar plain text format that we can use with an LLM. There are hundreds of tools, libraries, and services we can leverage for this task. For example, we could use a remote service to parse PDFs like the [Jina.ai Reader API](https://jina.ai/), a local module like Microsoft's [markitdown](https://github.com/microsoft/markitdown), or host our own text extraction service like [Docling](https://www.docling.ai/) or [Apache Tika](https://tika.apache.org/).

> [!NOTE]
> The choice of technology for converting documents will also depend on privacy concerns. A third-party service is great for converting public web pages; but sensitive data will often require private infrastructure and processing. It's important to be aware of various options so that you can make an informed choice.

```ts
// Example: loading and parsing web pages into structured document records

// Define a type that combines metadata and extracted contents for each document
type Document = {
  url: string;
  title?: string;
  description?: string;
  content: string;
};

async function loadDocs(urls: string[]) {
  // Use Jina.ai's Reader API. Prefix any URL with https://r.jina.ai/ to convert it to Markdown
  async function convertToMarkdown(url: string): Promise<Document> {
    const res = await fetch(`https://r.jina.ai/${url}`, {
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`Error converting URL with Jina Reader API: ` + `got code ${result.code}`);
    }

    const result = (await res.json()) as any;

    // Extract the parsed metadata and Markdown content from the result
    const { title, description, content } = result.data;
    return { url, title, description, content };
  }

  return Promise.all(urls.map((url: string) => convertToMarkdown(url)));
}
```

```python
# Example: Loading private office docs into structured document records
from pathlib import Path
# https://github.com/microsoft/markitdown
from markitdown import MarkItDown

def load_docs(directory: str):
    extensions = ["*.docx", "*.pptx", "*.xlsx"]
    target_directory = Path(directory)
    all_files = []
    for ext_pattern in extensions:
        all_files.extend(target_directory.rglob(ext_pattern))

    md = MarkItDown()
    documents = []
    for filepath in all_files:
        result = md.convert(filepath)
        documents.append({
            'content': result.text_content,
            'metadata': {
                'source': str(filepath),
                'filename': filepath.name
            }
        })

    return documents
```

As we prepare documents for indexing, we need to capture not just the content but also information _about_ the content. This metadata serves two critical purposes:

1. **Citation and attribution**: Users need to know where information came from
2. **Filtering and ranking**: We can use metadata to improve retrieval (e.g., prefer recent documents, filter by category)

Common metadata to capture:

- `source`: Filepath or URL (a path-or-url is also referred to as a `URI`)
- `title`: Document or section title
- `modified`: Last modified timestamp
- `author`: Document author (if available)
- `section`: Which section of the document this chunk came from

As we continue to build our RAG pipeline, this metadata will become critical for adding citations in our responses.

**3. Split into Chunks**

This is one of the most critical step in any RAG pipeline. As we discussed in [week 8](../week-08/README.md), unless documents are small, we typically can't embed the entire document because:

- Embedding models have token limits (usually 512-8192 tokens)
- Smaller chunks give more precise retrieval (i.e., their meaning is more focused)
- We want to retrieve only relevant sections, not entire documents

We'll explore chunking strategies in detail below, but the basic idea is to split documents into smaller, semantically coherent pieces of text while **preserving metadata** from the original document.

Here's a simple approach that chunks a document by **character count**, while maintaining metadata. We will break the document into pieces (500 characters), and include some overlap (50 characters) between each chunk so that we don't lose context (e.g., stop in the middle of a sentence):

```python
def chunk_document_with_metadata(document, chunk_size=200, overlap=50):
    """Chunk a document while preserving and enriching metadata."""
    chunks = []
    text = document['content']

    start = 0
    chunk_index = 0

    while start < len(text):
        end = min(start + chunk_size, len(text))
        chunk_text = text[start:end].strip()

        chunks.append({
            'text': chunk_text,
            'source': document['path'],
            'title': document['title'],
            'modified': document['updated_at'],
            # Record info about this chunk in the larger document
            'chunk_index': chunk_index,
            'chunk_start': start,
            'chunk_end': end
        })

        start = end - overlap
        chunk_index += 1

    return chunks

# Example usage
document = {
    'content': 'Artificial intelligence has transformed...',  # Long text
    'source': '/docs/ai-intro.md',
    'title': 'Introduction to AI',
    'updated_at': '2024-01-15'
    }
}

chunks = chunk_document_with_metadata(document)
```

Notice how each chunk carries forward the original document metadata (`source`, `filename`, `title`, `modified`) and adds chunk-specific information (`chunk_index`, `chunk_start`, `chunk_end`). This metadata will be crucial when we retrieve chunks and need to cite sources.

#### Example: Chunking by Character

For example, if we chunked the following document using this function with a `chunk_size=200` with `overlap=50`, we'd get chunks like what you see below:

> Artificial intelligence has transformed the way we interact with technology. Machine learning algorithms can now process vast amounts of data to identify patterns and make predictions. Deep learning, a subset of machine learning, uses neural networks with multiple layers to learn complex representations. These networks have achieved remarkable success in image recognition, natural language processing, and game playing. The field continues to evolve rapidly, with new architectures and techniques emerging regularly. Researchers are now exploring ways to make AI systems more interpretable and aligned with human values.

```text
Chunk 1: 199 chars
Metadata: {'source': '/docs/ai-intro.md', 'title': 'Introduction to AI', 'modified': '2024-01-15', 'chunk_index': 0, 'chunk_start': 0, 'chunk_end': 199}
Artificial intelligence has transformed the way we interact with technology. Machine learning algorithms can now process vast amounts of data to identify patterns and make predictions. Deep learning,

---

Chunk 2: 196 chars
Metadata: {'source': '/docs/ai-intro.md', 'title': 'Introduction to AI', 'modified': '2024-01-15', 'chunk_index': 1, 'chunk_start': 149, 'chunk_end': 345}
tify patterns and make predictions. Deep learning, a subset of machine learning, uses neural networks with multiple layers to learn complex representations. These networks have achieved remarkable

---

Chunk 3: 193 chars
Metadata: {'source': '/docs/ai-intro.md', 'title': 'Introduction to AI', 'modified': '2024-01-15', 'chunk_index': 2, 'chunk_start': 295, 'chunk_end': 488}
entations. These networks have achieved remarkable success in image recognition, natural language processing, and game playing. The field continues to evolve rapidly, with new architectures and

---

Chunk 4: 185 chars
Metadata: {'source': '/docs/ai-intro.md', 'title': 'Introduction to AI', 'modified': '2024-01-15', 'chunk_index': 3, 'chunk_start': 438, 'chunk_end': 623}
nues to evolve rapidly, with new architectures and techniques emerging regularly. Researchers are now exploring ways to make AI systems more interpretable and aligned with human values.

---

Chunk 5: 49 chars
Metadata: {'source': '/docs/ai-intro.md', 'title': 'Introduction to AI', 'modified': '2024-01-15', 'chunk_index': 4, 'chunk_start': 573, 'chunk_end': 623}
more interpretable and aligned with human values.
```

Not bad. We've managed to get a lot of good metadata, and some overlap between chunks. But you can already see that there's lots of room for improvement.

Picking the right chunking strategy takes experimentation and depends on your source material and its structure.

#### Chunking Strategies: Tradeoffs

The fixed-size, character-count approach we used above is the simplest possible chunking strategy. Using this we split every N characters, with optional overlap. It's OK as a starting point, but not ideal:

- ✅ Simple, fast, predictable
- ✅ Works on any text
- ❌ Ignores sentence and paragraph boundaries
- ❌ Can split mid-thought, degrading retrieval quality
- **Use when**: You need a quick baseline, or your text has no meaningful structure (e.g., raw logs)

But there are other chunking strategies we could also use:

**Sentence/Paragraph Splitting**

Split on natural language boundaries (e.g., sentences, paragraphs, or double newlines) then group them into chunks up to a target size.

- ✅ Preserves semantic units
- ✅ Much cleaner than character splitting
- ❌ Chunk sizes vary widely (a paragraph might be 20 words or 500)
- **Use when**: Your source is prose (e.g., articles, documentation, support tickets)

**Recursive Splitting**

Here we try to split on the "best" separator first (e.g., `\n\n`), then fall back to smaller separators (`\n`, `.`, ` `) if the resulting chunk is still too large. This technique is what the popular [LangChain framework uses for the `RecursiveCharacterTextSplitter`](https://reference.langchain.com/python/langchain-text-splitters/character/RecursiveCharacterTextSplitter).

- ✅ Respects structure where it exists, degrades gracefully where it doesn't
- ✅ Good general-purpose default
- ❌ Still doesn't understand _meaning_, only punctuation/whitespace
- **Use when**: Your text has mixed content: some structured, some not. A good default choice.

**Markdown/Structure-Aware Splitting**

Another approach is to split on document structure: headings (`#`, `##`), code blocks, tables. Each section becomes a chunk, optionally with the heading prepended for context.

- ✅ Chunks align with how humans organize information
- ✅ Headings provide natural context for each chunk
- ❌ Only works on structured documents (Markdown, HTML, etc.)
- **Use when**: Your knowledge base is documentation, wikis, or README files — this is often the best choice for developer-facing RAG

> [!TIP]
> Chunk size matters as much as strategy. Smaller chunks (100–300 tokens) give more precise retrieval but lose surrounding context. Larger chunks (500–1000+ tokens) give more context but may dilute relevance.

**4. Generate Embeddings**

Next, we need to convert each chunk into a vector using an embedding model. We've already discussed various options for this in [week 8](../week-08/README.md), for example, using a local embedding model:

```python
# Example: Using local Sentence Transformers embedding model
from sentence_transformers import SentenceTransformer

model = SentenceTransformer('all-MiniLM-L6-v2')
embeddings = model.encode(chunks)
```

```python
# Example: Using an OpenAI Embedding model
response = openai.embeddings.create(
    model="openai/text-embedding-3-small",
    input=chunks,
    encoding_format="float"
)
return [d.embedding for d in response.data]
```

The embeddings capture the semantic meaning for each chunk as a list of numbers.

> [!NOTE]
> The embedding model you choose affects retrieval quality more than almost any other decision. Key considerations:
>
> - **Dimensionality**: More dimensions (e.g., `1536` for `text-embedding-3-large`) generally means better quality but more storage and slower search
> - **Domain fit**: A model trained on general web text may underperform on legal, medical, or code-heavy documents
> - **Consistency**: You _must_ use the same model at index time and query time. If you switch models, you must re-index everything.
> - **Multilingual needs**: If your documents or users are multilingual, use a multilingual model

**5. Store in Vector Database**

Finally, we need to store everything in a database: 1. the chunks; 2. their embeddings; and 3. the metadata. To do this efficiently, we often reach for a **vector database**, although most databases have gained support for vectors. A vector database is optimized for similarity search and mapping between vectors and original document chunks.

For our work, we'll use the open source [Chroma](https://www.trychroma.com/) vector database, which can be run locally or in the cloud, and allows to do quick experiments with minimal setup or hardware requirements.

> [!NOTE]
> There are hundreds of competing solutions for vector databases, and depending on the requirements of your application, you'll want to do more research to find the best fit. [Chroma](https://www.trychroma.com/) is an excellent first choice for us because it can be [run on the command line](https://docs.trychroma.com/docs/run-chroma/client-server), and used in both Python or [JavaScript/TypeScript](https://www.npmjs.com/package/chromadb) projects. See the [Getting Started](https://docs.trychroma.com/docs/overview/getting-started) guide.

```python
# Example: Using Chroma
import chromadb

# Store the vector database locally to a file
client = chromadb.PersistentClient(path="./chroma_db")

# Create (or get an existing) collection of embeddings
collection = client.get_or_create_collection(name="docs")

# Prepare all our data for Chroma
chunk_ids = []
chunk_texts = []
chunk_embeddings = []
chunk_metadatas = []

# Assuming we've already chunked our documents...
for i, chunk in enumerate(chunks):
    chunk_ids.append(f"chunk_{i}")
    chunk_texts.append(chunk['text'])
    chunk_embeddings.append(embeddings[i])

    # Store the metadata for each chunk
    chunk_metadatas.append({
        'source': chunk['metadata']['source'],
        'title': chunk['metadata'].get('title', 'Untitled'),
        'chunk_index': chunk['metadata']['chunk_index'],
        'modified': chunk['metadata'].get('modified', '')
    })

# Add our document chunks, embeddings, and metadata, giving each item a unique id
collection.add(
   ids=chunk_ids,
   documents=chunk_texts,
   embeddings=chunk_embeddings,
   metadatas=chunk_metadatas
)
```

Our Chroma vector database now stores everything we need to query and retrieve documents (i.e., chunks) and metadata based on their embeddings and a similarity search to the user's query.

The document ID (e.g. `"chunk_0"`, `"chunk_1"`) acts as the **primary key** that ties together all four data components stored in Chroma. Think of it like a row ID in a database table.

| Component     | Role                                   | Example                    |
| ------------- | -------------------------------------- | -------------------------- |
| **ID**        | Unique key linking everything          | `"chunk_0"`                |
| **Embedding** | Vector used for similarity search      | `[0.23, -0.41, ...]`       |
| **Document**  | Original text returned in results      | `"The quick brown fox..."` |
| **Metadata**  | Filterable fields for narrowing search | `{source: "doc.pdf"}`      |

> [!NOTE]
> Your documents might have their own unique ID you can use instead of `chunk_0`, for example a URL or number.

### Retrieval Phase Components

Now that indexing is complete, we can move on to retrieval, which also includes multiple steps:

**1. User Query**

We begin with a question (or prompt):

_"How do I authenticate with OAuth2?"_

**2. Embed Query**

In order to find related documents in our collection, we first need to embed the user's query into the same vector space as we used to embed our documents. Therefore, we'll use the **same embedding model** to get a query embedding:

```python
query = "How do I authenticate with OAuth2?"
query_embedding = model.encode(query)
```

This is crucial: the query and documents _must_ be embedded in the vector space for us to compare them.

**3. Search Vector Database**

Now that we have the query and document chunks in the same embedding space, we can perform a similarity search. [Chroma makes this really easy](https://docs.trychroma.com/docs/querying-collections/query-and-get):

```python
results = collection.query(
    query_embeddings=[query_embedding],
    n_results=5  # Retrieve top 5 chunks
)
```

The vector database uses similarity measures (e.g., dot product) to find the closest matches.
Chroma also supports querying with a `where` clause that takes our metadata into account:

```python
# Only search documents that were updated after a given date
results = collection.query(
    query_embeddings=[query_embedding],
    n_results=5,
    where={"modified": {"$gte": "2026-02-15"}}
)

# Only search a specific category
results = collection.query(
    query_embeddings=[query_embedding],
    n_results=5,
    where={"category": "authentication"}
)
```

> [!TIP]
> It's also possible to have Chroma do the query embedding for you by [specifying the embedding function for the collection](https://docs.trychroma.com/docs/collections/manage-collections#creating-collections) and [using `query_texts` instead of `query_embeddings`](https://docs.trychroma.com/docs/querying-collections/query-and-get).

**4. Retrieve Top-K Chunks**

When Chroma returns results, it [includes everything we need](https://docs.trychroma.com/docs/querying-collections/query-and-get#results-shape) to construct our prompt and provide citations. The results are structured as a dictionary with lists:

```python
results = collection.query(
    query_embeddings=[query_embedding],
    n_results=3
)

# Chroma returns results as lists of lists (to support multiple queries)
# Since we only have one query, we use index [0] to get our results
chunk_ids = results['ids'][0]            # ['chunk_42', 'chunk_17', ...]
documents = results['documents'][0]      # ['chunk text 1', 'chunk text 2', ...]
metadatas = results['metadatas'][0]      # [{'source': '...', ...}, ...]
distances = results['distances'][0]      # [0.23, 0.31, ...] (lower = more similar)

# Let's examine what we got back
print(f"Retrieved {len(documents)} chunks\n")
for i, (doc, metadata, distance) in enumerate(zip(documents, metadatas, distances)):
    similarity = 1 - distance  # Convert distance to similarity score
    print(f"Chunk {i+1} (similarity: {similarity:.3f}):")
    print(f"  Source: {metadata['source']}")
    print(f"  Title: {metadata.get('title', 'N/A')}")
    print(f"  Preview: {doc[:80]}...")
    print()
```

**Example output:**

```text
Retrieved 3 chunks

Chunk 1 (similarity: 0.847):
  Source: /docs/auth/oauth2.md
  Title: OAuth2 Authentication Guide
  Preview: OAuth2 is a protocol that allows applications to access user data without...

Chunk 2 (similarity: 0.792):
  Source: /docs/auth/quickstart.md
  Title: Authentication Quickstart
  Preview: To get started with authentication, you'll need to choose between OAuth2...

Chunk 3 (similarity: 0.756):
  Source: /docs/auth/oauth2.md
  Title: OAuth2 Authentication Guide
  Preview: Step 1: Register your application to obtain client credentials. Navigate...
```

The `k` in "top-k" is a parameter we choose (typically 3-10). We need to be careful with how much context we pull in, since our model has limited attention. It's true that _more chunks = more context_ but also more tokens and potential noise.

**5. Construct Augmented Prompt**

We combine the retrieved chunks with the user's query to create an **augmented prompt**. To make citations work, we'll number each source and include that in the context:

```python
def construct_augmented_prompt(query, results):
    """Build an augmented prompt using Anthropic-style XML documents."""
    documents = results['documents'][0]
    metadatas = results['metadatas'][0]

    # Build XML document blocks to hold our context
    doc_blocks = []
    for i, (doc, metadata) in enumerate(zip(documents, metadatas), start=1):
        doc_block = (
            f"<document index=\"{i}\" source=\"{metadata['filename']}\">\n"
            f"{doc}\n"
            f"</document>"
        )
        doc_blocks.append(doc_block)

    # Wrap them in <documents>...</documents>
    documents_xml = (
        "<documents>\n" +
        "\n".join(doc_blocks) +
        "\n</documents>"
    )

    # Construct the full prompt with citation instructions
    prompt = (
        f"{documents_xml}\n\n"
        f"Answer the question based on the documents above.\n"
        f"When referencing information, cite the source filename.\n\n"
        f"If the answer cannot be found in the provided documents, "
        f"say so clearly.\n\n"
        f"Question: {query}\n\n"
        f"Answer (with citations):"
    )

    return prompt
```

This now produces:

```text
<documents>
<document index="1" source="oauth2.md">
OAuth2 is a protocol that allows applications to access user data
without exposing credentials. To use OAuth2, you need to...
</document>
<document index="2" source="quickstart.md">
To get started with authentication, choose between OAuth2 (for
third-party apps) or API keys (for server-to-server)...
</document>
<document index="3" source="oauth2.md">
Step 1: Register your application to obtain client credentials...
</document>
</documents>

Answer the question based on the documents above.
When referencing information, cite the source filename.

If the answer cannot be found in the provided documents, say so clearly.

Question: How do I authenticate with OAuth2?

Answer (with citations):
```

This extra context _augments_ our prompt at runtime with the retrieved information we need in order to provide a useful response, and the `source` attributes give the LLM a way to cite where information came from.

**6. LLM Generation**

Next, we send the augmented prompt to the LLM:

```python
from openai import OpenAI

client = OpenAI()
response = client.chat.completions.create(
    model="openai/gpt-4o-mini",
    messages=[
        {"role": "system", "content": "You are a helpful assistant..."},
        {"role": "user", "content": augmented_prompt}
    ]
)

answer = response.choices[0].message.content
```

**7. Response with Citations**

Finally, we return the answer along with detailed source information so users can verify and explore further:

```python
def format_response_with_citations(answer, results):
    """Format the final response with source information."""
    metadatas = results['metadatas'][0]
    distances = results['distances'][0]

    # Extract unique sources (a document might have multiple chunks)
    sources_seen = set()
    sources = []

    for metadata, distance in zip(metadatas, distances):
        source_path = metadata['source']
        if source_path not in sources_seen:
            sources_seen.add(source_path)
            # Subtract the distance from 1 to get a similarity score
            similarity = 1 - distance
            sources.append({
                'path': source_path,
                'title': metadata.get('title', 'Untitled'),
                'similarity': similarity
            })

    # Sort by similarity (most relevant first)
    sources.sort(key=lambda x: x['similarity'], reverse=True)

    return {
        'answer': answer,
        'sources': sources,
        'num_chunks': len(results['documents'][0])
    }

# Complete example
response = client.chat.completions.create(
    model="openai/gpt-4o-mini",
    messages=[
        {
            "role": "system",
            "content": "You are a helpful assistant that answers questions based on provided documentation."
        },
        {
            "role": "user",
            "content": augmented_prompt
        }
    ],
    temperature=0.1  # Lower temperature for more factual responses
)

answer = response.choices[0].message.content
result = format_response_with_citations(answer, results)

# Display to user
print("Answer:", result['answer'])
print(f"\nSources ({result['num_chunks']} chunks from {len(result['sources'])} documents):")
for i, source in enumerate(result['sources'], 1):
    print(f"{i}. {source['title']} - {source['similarity']:.1%} relevant")
    print(f"   {source['path']}")
```

**Example output:**

```text
Answer: To authenticate with OAuth2, you need to follow these steps [Source 1]:

1) Register your application to obtain client credentials
2) Request authorization from the user
3) Exchange the authorization code for an access token [Source 3]. OAuth2 is recommended for
third-party integrations [Source 2].

Sources (5 chunks from 2 documents):
1. OAuth2 Authentication Guide - 84.7% relevant /docs/auth/oauth2.md
2. Authentication Quickstart - 79.2% relevant  /docs/auth/quickstart.md
```

By including detailed metadata with each chunk throughout the pipeline, users can:

- **Verify information** by checking the original sources
- **Explore further** by reading the full documents, or having the model do it via tool calls
- **Build trust in the system** because they can see where answers came from

For developers, this metadata is also invaluable for:

- **Debugging** retrieval quality (are the right documents being found?)
- **Monitoring** which sources are used most frequently
- **Improving** the system based on which sources produce good answers

## Conclusion

This week we built on our [Week 8](../week-08/README.md) foundation of embeddings and semantic search to construct complete **Retrieval Augmented Generation (RAG)** pipelines. We saw how RAG addresses some of the core limitations of LLMs, namely, knowledge cutoffs, hallucinations, and lack of access to private data. RAG is able to solve this without retraining models, but by **grounding their responses in retrieved information** at runtime.

We walked through the two phases that make up every RAG system: the **indexing phase**, where documents are loaded, cleaned, chunked, embedded, and stored in a vector database; and the **retrieval phase**, where a user's query is embedded, matched against the indexed chunks via similarity search, and used to construct an augmented prompt that the LLM can answer with citations. We also explored critical design decisions, such as chunking strategies and their tradeoffs, embedding model selection, metadata preservation for citations, and top-k retrieval. All of these choices directly impact the quality of a RAG system's output.

RAG changes how we interact with LLM. Rather than expecting the model to _know_ the answer, we expect it to **read and synthesize** the relevant information we provide. This is a fundamentally different, and more reliable way to use language models, especially when accuracy and citations matter. Combined with the context engineering techniques from previous weeks (prompt design, tool calling, embeddings), RAG gives us a powerful pattern for building AI applications that are both useful and trustworthy.
