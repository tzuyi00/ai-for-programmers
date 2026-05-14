# Lab 6: Semantic Search & Vector Spaces

## Overview

In previous labs, we focused on **Prompt Engineering**: optimizing what the user asks the model. This week, we shift toward **Context Engineering** and thinking more about how to optimizing what the model _reads_.

Next week, we will build a RAG (Retrieval Augmented Generation) system where an LLM answers questions using your data. But before we can do that, we need to understand the retrieval mechanism itself. In this lab, you will build a **Semantic Search Engine** for a product catalog:

1. **Serialize:** Transform noisy JSON data into high-signal text strings.
2. **Index:** Convert those strings into **Embeddings** and save them to disk.
3. **Visualize:** Export your vectors to 3D space to see how "meaning" is represented mathematically.
4. **Search:** Build a search engine that uses **Cosine Similarity** (via Dot Product) to find products based on intent.
5. **Filter:** Implement **Similarity Thresholding** to ensure your system knows when to say "I don't know."

## Learning Objectives

1. **Data Serialization:** Reducing "Context Rot" by cleaning data before embedding.
2. **Vector Embeddings:** Using OpenAI's API to convert text into high-dimensional vectors.
3. **Index Alignment:** Managing data across multiple files (Metadata vs. Vectors).
4. **Thresholding:** Analyzing similarity scores to determine a "cutoff" for relevance.
5. **Latent Space Visualization:** Seeing how semantic relationships look in 3D space.

## The Stack

- **Language:** TypeScript (Node.js) or Python.
- **Data Set:** [DummyJSON API - Products](https://dummyjson.com/products)
- **Embedding Model:** `openai/text-embedding-3-small`.
- **Visualization Tool:** [TensorFlow Embedding Projector](https://projector.tensorflow.org/).

## File Structure

You will end up with a number of files in this lab, including:

```text
lab-06/
├── utils.ts             # Shared math and helper functions
├── indexer.ts           # Generates the search index
├── search.ts            # An interactive search CLI
├── products.json        # The raw product data (Titles, Prices, etc.)
├── vectors.tsv          # The embeddings (Line 1 = Product 1, Line 2 = Product 2, ...)
└── metadata.tsv         # A simplified file just for visualization
```

---

## Part 1: Data Preparation

The first step is to prepare our data. The [DummyJSON API](https://dummyjson.com/products) has 194 products, which is perfect for our experiment (a real app would contain thousands of products). If you look at a single product, you'll see that each has a lot of information, and that most of it is "noise" (i.e., we don't care about it for search):

```json
{
  "id": 9,
  "title": "Dolce Shine Eau de",
  "description": "Dolce Shine by Dolce & Gabbana is a vibrant and fruity fragrance, featuring notes of mango, jasmine, and blonde woods. It's a joyful and youthful scent.",
  "category": "fragrances",
  "price": 69.99,
  "discountPercentage": 0.62,
  "rating": 3.96,
  "stock": 4,
  "tags": ["fragrances", "perfumes"],
  "brand": "Dolce & Gabbana",
  "sku": "FRA-DOL-DOL-009",
  "weight": 6,
  "dimensions": {
    "width": 27.28,
    "height": 29.88,
    "depth": 18.3
  },
  "warrantyInformation": "3 year warranty",
  "shippingInformation": "Ships in 1 month",
  "availabilityStatus": "Low Stock",
  "reviews": [
    {
      "rating": 4,
      "comment": "Would buy again!",
      "date": "2025-04-30T09:41:02.053Z",
      "reviewerName": "Mateo Bennett",
      "reviewerEmail": "mateo.bennett@x.dummyjson.com"
    },
    {
      "rating": 4,
      "comment": "Highly recommended!",
      "date": "2025-04-30T09:41:02.053Z",
      "reviewerName": "Nolan Gonzalez",
      "reviewerEmail": "nolan.gonzalez@x.dummyjson.com"
    },
    {
      "rating": 5,
      "comment": "Very happy with my purchase!",
      "date": "2025-04-30T09:41:02.053Z",
      "reviewerName": "Aurora Lawson",
      "reviewerEmail": "aurora.lawson@x.dummyjson.com"
    }
  ],
  "returnPolicy": "7 days return policy",
  "minimumOrderQuantity": 2,
  "meta": {
    "createdAt": "2025-04-30T09:41:02.053Z",
    "updatedAt": "2025-04-30T09:41:02.053Z",
    "barcode": "3023868210708",
    "qrCode": "https://cdn.dummyjson.com/public/qr-code.png"
  },
  "images": [
    "https://cdn.dummyjson.com/product-images/fragrances/dolce-shine-eau-de/1.webp",
    "https://cdn.dummyjson.com/product-images/fragrances/dolce-shine-eau-de/2.webp",
    "https://cdn.dummyjson.com/product-images/fragrances/dolce-shine-eau-de/3.webp"
  ],
  "thumbnail": "https://cdn.dummyjson.com/product-images/fragrances/dolce-shine-eau-de/thumbnail.webp"
}
```

Embedding this raw JSON string would be a mistake.

1. **Wasted Dimensions:** The embedding model would try to find meaning in JSON syntax characters like `{`, `"`, and `:`.
2. **Noise:** The `sku`, `qrCode`, `dimensions`, etc are irrelevant to a user searching for a "fruity perfume."
3. **Cost:** Extra tokens increase cost.

We need to extract and serialize just the _meaning_ of each product.

### Step 1: Create `utils.ts` (or `utils.py`)

Write a function to serialize products for embedding that combines the product's `title`, `category`, `description`, `tags`, and `brand` into a single line, readable string. For example, you could use a `"|"` character to join each property:

```js
"Title: Dolce Shine Eau de | Category: fragrances | Description: Dolce Shine by Dolce & Gabbana is a vibrant and fruity fragrance, featuring notes of mango, jasmine, and blonde woods. It's a joyful and youthful scent. | Tags: fragrances, perfumes | Brand: Dolce & Gabbana";
```

**TypeScript (`utils.ts`):**

```typescript
export function serializeProduct(product: any): string {
  // TODO: Combine title, category, description, tags, and brand into a single string
  return '';
}
```

**Python (`utils.py`):**

```python
def serialize_product(product: dict) -> str:
    # TODO: Combine title, category, description, tags, and brand into a single string
    pass
```

---

## Part 2: The Indexer (Pre-computing Embeddings)

Create a file named `indexer.ts` or `indexer.py`. This script will fetch the product data, embed it, and save it to disk in **three file formats**:

1. `products.json`: The full "Database" (ID, Title, Description).
2. `vectors.tsv`: The "Index" (Row 1 corresponds to Product 1).
3. `metadata.tsv`: A helper file for the Visualization tool.

**Write an indexer script that does the following:**

> [!NOTE]
> Make sure you've read through the notes for [week 8](../../weeks/week-08/README.md), specifically the sections dealing with creating embeddings using OpenRouter.

1. **Fetch:** Download `https://dummyjson.com/products?limit=200`.
2. **Save `products.json`:** Save the original array of product objects to a JSON file.
3. **Serialize:** Create an array of strings using your `serializeProduct`/`serialize_product` function.
4. **Embed:** Send the entire array of serialized product strings to the `openai/text-embedding-3-small` model for embedding.
   > [!TIP]
   > **Batching:** You can pass the entire array of strings in a single API call. You do not need a loop for the API call.
5. **Save `vectors.tsv`:** Loop through the embeddings. For each vector, join its numbers with a tab character (`\t`) and write it as a line in the file (i.e., join vector lines with `\n`).
   > [!NOTE]
   > Your `vectors.tsv` should end up looking something like `0.1\t0.2\t0.5\t0.9...\n0.2\t0.1\t5.0\t0.2...`
6. **Save `metadata.tsv`:** This is a special file just for the Visualization tool. It needs a header row. Write `Title\tCategory` as the first line. Then loop through the products and write the `title` and `category` for each, separated by a tab.
   > [!WARNING]
   > **Sanitization:** TSV files break if your data contains tabs or newlines. Ensure you remove any `\t` or `\n` characters from the product titles/categories before writing them to this file!

**Run your indexer.** Verify you have created all three files. Open each file and make sure they look like what you expect.

---

## Part 3: Visualizing the Meaning Space

Before we build the search tool, let's look at what the computer "sees" by creating a visualization of our embedding space:

1. Open the [TensorFlow Embedding Projector](https://projector.tensorflow.org/).
2. Click the **"Load"** button on the left sidebar.
3. Upload your `vectors.tsv` file to the "Step 1: Load a TSV file of vectors" slot.
4. Upload your `metadata.tsv` file to the "Step 2: Load a TSV file of metadata" slot.
5. Click outside the modal to close it.

**Explore your data:**

- You should see a 3D cloud of points.
- Search for "perfume" in the right-hand search bar. Notice how all the fragrance products are clustered tightly together?
- Click on a "Lipstick". Look at the "Nearest points in the original space" list on the right. You should see other makeup items, not "Dog Food."

**Take a screenshot of a cluster (e.g., the fragrances or groceries) for your submission.**

---

## Part 4: The Search Algorithm & Thresholding

Next we build our semantic search engine.

### Step 1: Similarity Math

Add the Dot Product function to your `utils` file. Since OpenAI embeddings are already normalized (i.e., vectors have a magnitude of 1), Dot Product is mathematically identical to Cosine Similarity, but faster to calculate.

**TypeScript (`utils.ts`):**

```typescript
export function dotProduct(vecA: number[], vecB: number[]): number {
  return vecA.reduce((sum, val, i) => sum + val * vecB[i], 0);
}
```

**Python (`utils.py`):**

```python
def dot_product(vec_a: list[float], vec_b: list[float]) -> float:
    return sum(a * b for a, b in zip(vec_a, vec_b))
```

### Step 2: Load the Database

Since we split our data into multiple files, we need a function to load them and zip them back together.

> [!TIP]
> We use 'zip' to combine corresponding items from multiple lists, pairing the first item of list A with the first item of list B, the second with the second, and so on.

Add this to `utils.ts`.

**TypeScript (`utils.ts`):**

```typescript
import { readFile } from 'fs/promises';

export async function loadDatabase() {
  // 1. Read the JSON file
  const productsData = await readFile('products.json', 'utf-8');
  const products = JSON.parse(productsData);

  // 2. Read the TSV file
  const vectorsData = await readFile('vectors.tsv', 'utf-8');
  const lines = vectorsData.trim().split('\n');

  // 3. Attach vectors to products
  // We assume Line 0 of vectors.tsv matches products[0]
  const productsWithEmbeddings = products.map((product: any, index: number) => {
    const vectorString = lines[index];
    // Convert tab-separated values to a list of float numbers
    const vector = vectorString.split('\t').map(Number);
    return { ...product, embedding: vector };
  });

  return productsWithEmbeddings;
}
```

**Python (`utils.py`):**

```python
import json

def load_database():
    # 1. Read the JSON file
    with open('products.json', 'r', encoding='utf-8') as f:
        products = json.load(f)

    # 2. Read the TSV file
    with open('vectors.tsv', 'r', encoding='utf-8') as f:
        vectors_data = f.read()
        lines = vectors_data.strip().split('\n')

    # 3. Attach vectors to products
    # Python's zip() function pairs the two lists automatically
    products_with_embeddings = []

    for product, line in zip(products, lines):
        # Convert tab-separated values to a list of floats
        vector = [float(x) for x in line.split('\t')]

        # Add the embedding to the product dictionary
        product['embedding'] = vector
        products_with_embeddings.append(product)

    return products_with_embeddings
```

### Step 3: Determining the Threshold

In a semantic search, you **always** get results. The math will simply find the vector that is "least different" from your query. To prevent our AI from hallucinating, we need a **Similarity Threshold** to define a cut-off point where values should be considered usable: anything below the threshold should be ignored, anything above should be considered usable.

Create a temporary script to run the following experiment:

1. Load your database using `loadDatabase()`.
2. Embed a query for a product you know exists: **"Nice smelling scent"**.
3. Calculate the dot product against all items and print the **Top 3** matches and their scores.
4. Embed a query for a product you know does NOT exist: **"A textbook on quantum physics"**.
5. Calculate the dot product against all items and print the **Top 3** matches and their scores.

**Analyze the gap.** Pick a number between the "good match" score and the "bad match" score. This is your `MIN_SIMILARITY_SCORE`.

### Step 4: The Search Function

Add this to `utils.ts`. It must filter out results below your chosen threshold.

```typescript
export async function searchProducts(
  query: string,
  products: any[],
  minScore: number = 0.35 // Replace with your discovered number
): Promise<any[]> {
  // 1. Embed the query
  // 2. Calculate dot product of query embedding and all product embeddings
  // 3. Sort by score (descending)
  // 4. Filter out anything below minScore
  // 5. Return top 5 results
  return [];
}
```

```python
from typing import List, Dict, Any

def search_products(
    query: str,
    products: List[Dict[str, Any]],
    min_score: float = 0.35  # Replace with your discovered number
) -> List[Dict[str, Any]]:
    # 1. Embed the query
    # 2. Calculate dot product of query embedding and all product embeddings
    # 3. Sort by score (descending)
    # 4. Filter out anything below minScore
    # 5. Return top 5 results
    return []
```

---

## Part 5: Interactive Search CLI

Create `search.ts` (or `search.py`). This is the final application.

### Requirements

1. **Load Data:** Call `loadDatabase()` at startup.
2. **User Loop:** Continuously ask the user "What are you looking for?".
3. **Search:** Call your `searchProducts`/`search_products` function with the user's query
4. **Display:**
   - If results are found, print them:

     ```text
     Found 3 matches:
     1. [Score: 0.65] Red Lipstick - $12.99
     2. [Score: 0.61] Nail Polish - $8.99
     ...
     ```

   - If **no** results are found (because of the threshold), print:

     ```text
     I'm sorry, we don't have anything like that in stock.
     ```

### Testing Your App

Run your app and try these queries.

**The Happy Path (Should find items):**

- _"I work from home and my back is killing me, what do you recommend?"_
- _"I'm going to a fancy gala tonight and need to make my eyes pop."_
- _"I want to cook a healthy, high-protein dinner tonight."_
- _"I need a nice smelling anniversary gift for my wife."_

**The "Out of Domain" Path (Should return NO results):**

- _"Do you sell any lawnmowers or gardening tools?"_
- _"I want to buy a luxury boat."_
- _"Do you have any vegan cat food?"_

> [!NOTE]
> If your app returns products when it shouldn't, or misses products that exist, adjust your **Threshold**

---

## Submission Requirements

Create a document (Word or PDF) and submit it to Blackboard.

### 1. GitHub URL

Link to your `lab-06/` code on GitHub.

### 2. Visualization Screenshot

A screenshot from the TensorFlow Embedding Projector showing a cluster of related products (e.g., the "fragrances" or "groceries" cluster).

### 3. Threshold Analysis

- What was the similarity score for a "Good Match" (e.g., "Fruit" -> "Apple")?
- What was the similarity score for a "Bad Match" (e.g., "Quantum Physics" -> "Mascara")?
- What value did you choose for your `MIN_SIMILARITY_SCORE`?

### 4. Terminal Output

Paste the output of your `search.ts` session showing:

1. A successful search (showing the scores).
2. A search that triggered the "No results found" message.

### 5. Reflection

Answer these questions:

1. **Context Engineering:** Why did we serialize the products before embedding? Why not just embed the raw JSON string?
2. **Semantic vs. Keyword:** Give two examples from your testing where Semantic Search found a product that a traditional keyword search (e.g., `title.includes(query)`) would have missed. Why did it work?
