# Week 7 - Evals: Evaluation, Testing, and Iteration

## Overview

- Understanding LLM Evaluations in terms of traditional software testing
- The role of evaluations ("evals") in LLM development:
  - "Vibes" are not enough for assessing LLM application quality
  - Using evals to systematically test, compare, and improve prompts and model choice
- Creating "golden datasets" or benchmarks for specific tasks (e.g., code generation, summarization, Q&A)
- Incorporating positive and negative examples to guide desired behavior
- Developing Scoring Metrics
- Iterative Improvement

## Walkthroughs

To demonstrate how evaluations work, we'll work through a number of examples this week:

1. [Comparing Models with Evaluations](./walkthroughs/models-evals/README.md)
2. [Improving Prompts with Evaluations](./walkthroughs/prompts-evals/README.md)

## Introduction

Writing robust software involves automated testing. We write tests to prove that our code works, that it changes don't degrade performance, cause regressions, or re-introduce bugs. These tests act as a safety net, catching issues before they reach production and giving developers confidence to refactor and improve code.

A similar level of automated testing is required when building LLM-based software. However, the methods used are different from code. This week we'll explore how LLM Evaluations, usually shortened to "evals," allow us to build and maintain software that depends on LLMs.

> [!NOTE]
> In the next section, we'll review how traditional software testing works. Understanding these principles is crucial because evals for LLM applications serve the same purpose, though they must adapt to the unique challenges of non-deterministic outputs. We'll make this connection explicit in the following sections.

## Testing in Software Development

Let's begin our discussion of evals by looking at how a traditional type of automated testing, **unit tests**, helps to make software more robust. Imagine that we're shipping a new calculator API, which exposes `add` and `divide` functions:

```js
// calculator.js
function add(a, b) {
  return a + b;
}
function divide(a, b) {
  if (b === 0) throw new Error('Cannot divide by zero');
  return a / b;
}

// calculator.test.js - tests verify behaviour
test('adds two numbers', () => expect(add(2, 3)).toBe(5));
test('divides two numbers', () => expect(divide(10, 2)).toBe(5));
test('throws on divide by zero', () => expect(() => divide(10, 0)).toThrow());
// ...more test cases...
```

### How Tests Make Software More Robust

Well written systems include a lot of test code. Our simple calculator example is no different, with as many lines of tests as implementation. What have we gained by doing all this extra work?

**1. Catch Bugs and Prevent Regressions**
Tests allow us to quickly discover problems and stop previous bugs from being re-introduced (we call this a _regression_). If someone accidentally changes `a + b` to `a - b`, the tests immediately fail, preventing the bug from reaching users. As the number of tests increases, and coverage of our system improves, we are better able to catch bugs _before_ they happen.

> [!NOTE]
> A **regression test** is a test added after fixing a bug to ensure that specific bug never reappears. The name comes from preventing the code from "regressing" back to its broken state.

```js
test('handles edge case from bug #123', () => {
  expect(add(Number.MAX_SAFE_INTEGER, 1)).toBeDefined();
});
```

**2. Document Expected Behavior**
Tests are executable documentation. Our tests provide examples of how functions should be used in our system. Unlike normal documentation, tests don't go out of sync with the actual implementation, and are always up-to-date. For this reason, professional software developers favour tests over documentation or comments.

**3. Enable Confident Refactoring**
After running our new calculator API for a while, suppose we want to optimize the `divide` function:

```js
function divide(a, b) {
  if (b === 0) throw new Error('Cannot divide by zero');

  // New optimization: handle special cases
  if (a === 0) return 0;
  if (b === 1) return a;

  return a / b;
}
```

Does this new code work the way we expect? Our existing tests verify that the optimization doesn't break functionality.

> [!TIP]
> In the world of LLM programming, tests also serve another purpose, allowing us to better prompt an LLM with a more formal description, or spec, of what we want our code to do (i.e., _"Here are the tests you need to pass..."_) and an automated way to check that LLM-written code works as we expect.

This automated testing approach works well for traditional software because:

- **Inputs and outputs are deterministic** - a given input should always produces the same output
- **Assertions are clear** - we can write precise expectations (`2 + 2 = 4`)
- **Tests are fast and cheap** - running 10 or 10,000 tests costs the same and can be done in quickly

## Evals

In LLM programming, **evaluations** (aka **evals**) serve a similar purpose to unit tests in traditional software development. They are **systematic tests that measure how well your LLM application performs on specific tasks**. However, evals must be adapted to the unique challenges of working with LLMs, such as dealing with non-deterministic outputs and replacing exact-match assertions with more flexible scoring approaches.

Think of evals as **unit tests for LLM applications**, but with key differences:

| Traditional Unit Tests             | LLM Evals                                 |
| ---------------------------------- | ----------------------------------------- |
| Deterministic outputs              | Non-deterministic outputs                 |
| Exact match assertions (`toBe(5)`) | Semantic similarity scoring               |
| Binary pass/fail                   | Graduated scoring (quality spectrum)      |
| Fast execution (milliseconds)      | Slower execution (API calls, LLM judges)  |
| Tests code logic                   | Tests language understanding & generation |

## From "Vibes" to AI Engineering

When building LLM applications, it's tempting to test by running a few examples manually and seeing if the output **"feels right."** Using this _"vibe check"_ approach might seem productive initially, but it quickly fails because it is:

- **Not systematic**: You can't remember what you tested last week or which edge cases you've covered
- **Not repeatable**: The same input can produce different outputs, making it impossible to verify consistency
- **Not scalable**: Manually reviewing 5 examples is manageable; reviewing 500 is impractical
- **Not objective**: "Looks good" isn't a useful metric, since different team members will have different standards for what's "good enough"

Using evals, we can address all of these limitations, making it possible to ship updates to our code, configuration, and prompts with confidence. Evals let us systematically compare how variations in prompts affect outputs, run experiments with different models (cheaper, faster, smaller), and tune configuration parameters. They provide repeatable tests that use objective measures to comprehensively evaluate our LLM applications over time, helping us catch regressions before they reach production.

Evals transform LLM development from **vibe coding** into **engineering**:

| Vibe Checks                            | Evals                                                             |
| -------------------------------------- | ----------------------------------------------------------------- |
| "Does this output look good?"          | "Does this output meet our defined criteria?"                     |
| "I think this is better than before"   | "This improved accuracy by 8 percentage points"                   |
| "Probably good enough to ship"         | "Passes 87% of test cases, meeting our 85% threshold"             |
| "I wonder if model X would be better?" | "Model X is 6% more accurate but 8× more expensive and 2× slower" |

Evals also change the way we work over time. They allow us to experiment fearlessly, knowing we can try new approaches without worrying about breaking previous features. We can migrate to new models or technologies with confidence, using data-driven decision making to inform our choices about cost, speed, and quality tradeoffs. We can track concrete progress over weeks and months, seeing clear evidence of improvement rather than relying on gut feelings. Just as automated tests enable confident refactoring in traditional software development, evals enable confident iteration in LLM development.

Reliable LLM applications depend on evals. Just as you wouldn't ship traditional software without tests, you shouldn't ship LLM applications without evals. This shift from informal "vibe checks" to systematic evaluation is a core part of what we mean by **AI Engineering**: applying software engineering principles to make LLM applications reliable, maintainable, and production-ready.

## The Eval Workflow

So how do we go about adding evals to an LLM application? The process involves a workflow that mirrors traditional software testing, but adapts to the unique characteristics of LLMs.

The eval workflow is an iterative cycle of testing and data-driven improvement. At a high level, the process works like this:

1. **Define your task and success criteria** - Clearly specify both what your LLM should do, and a quality threshold for what "good" actually looks like
2. **Create a test dataset** - Build a collection of pairs: example inputs with expected outputs (often referred to as a **golden dataset**)
3. **Run your LLM on the Dataset** - Execute your LLM on each test case and collect the outputs
4. **Score the outputs** - Measure how well the LLM performed using objective and/or subjective metrics
5. **Analyze the results** - Identify patterns in failures and areas for improvement
6. **Iterate** - Improve your prompt, change models, or configuration based on what you learned
7. **Repeat steps 3-6** until you meet your quality threshold
8. **Deploy to production** - Ship your LLM application with confidence
9. **Monitor and improve** - Collect real-world examples and continuously expand your test dataset

> [!NOTE]
> A golden dataset (also called a benchmark or eval set) is a curated collection of high-quality examples with known correct outputs. It's called "golden" because it represents the gold standard against which you measure your system's performance.

We can visualize the eval workflow like this:

```mermaid
graph TB
    A[Define Task & Success Criteria] --> B[Create Test Dataset]
    B --> C[Run LLM on Dataset]
    C --> D[Score Outputs]
    D --> E[Analyze Results]
    E --> F{Meet Threshold?}
    F -->|No| G[Iterate & Improve]
    G --> C
    F -->|Yes| H[Deploy to Production]
    H --> I[Monitor & Collect Data]
    I --> J[Add Production Examples to Dataset]
    J --> C
```

This workflow has two distinct phases:

**Development Phase** (steps 1-7): Build and refine your LLM application until it meets your quality standards. You'll cycle through steps 3-6 multiple times, testing changes and measuring their impact.

**Production Phase** (steps 8-9): After deployment, monitor real-world performance and use production data to improve your test dataset, catching edge cases you didn't anticipate during development.

This is a **loop**, not a linear process. You'll run your evals many times, making small improvements in each iteration, until your LLM application meets your quality bar.

## Step 1: Define Your Task and Success Criteria

Before writing any code or creating test cases, you need to clearly define what you're building and what success looks like. This helps you make objective decisions about when you're ready to ship.

For any LLM application, we need to answer these questions:

**1. What task is your LLM performing?**

Be specific. Instead of _"help users with code,"_ we say _"given a JavaScript code snippet, generate a clear explanation suitable for a beginner programmer."_

**2. What does success look like?**

Define the **qualities** of a good output for your task:

- What should it include?
- What should it avoid?
- What tone or style should it use?
- How long should it be?
- etc

**3. What's your quality threshold?**

We need to establish **measurable** targets:

- Minimum accuracy percentage
- Maximum acceptable error rate
- Performance requirements (latency, cost, size)
- Critical failures that are never acceptable

### Example: Code Explanation Task

Let's work through a concrete example. Suppose we're building a tool that explains code to beginners.

**1. What task is your LLM performing?**

> Given a code snippet in JavaScript, generate a clear, concise explanation suitable for someone learning to program.

**2. What does success look like?**

- **Accuracy**: Explanation correctly describes what the code does
- **Clarity**: Uses simple language beginners understand; explains jargon when necessary
- **Focus**: Describes _what_ the code does without getting bogged down in implementation details
- **Length**: 1-3 sentences (concise, but complete)
- **Audience**: Appropriate for someone with basic programming knowledge

**3. What's your quality threshold?**

- **Average quality score**: ≥ 85% across all examples
- **Pass rate**: ≥ 90% of examples score above 70%
- **Critical failures**: Zero tolerance for completely incorrect explanations
- **Performance**: Average response time < 2 seconds, cost < $0.01 per explanation

**Examples of Success:**

```js
// Input code
const x = [1, 2, 3];
```

1. Good explanation: _"This creates an array containing three numbers: 1, 2, and 3."_
2. Bad explanation (too technical): _"This initializes a constant variable x with a reference to an array literal containing three numeric literals."_
3. Bad explanation (wrong): _"This creates a function that returns three numbers."_

Without clear success criteria, you'll waste time building the wrong thing, arguing about whether outputs are "good enough," optimizing the wrong things, and shipping before you have something that does what you really want.

With clear criteria, you can create focused test cases, make objective comparisons between approaches, know when you've achieved your goal, and confidently communicate progress.

> [!TIP]
> Write down your success criteria before building anything. Share them with your team. This document becomes your guide for making decisions throughout development.

## Step 2: Create a Test Dataset

Having established what success looks like, our next task is to create a **test dataset** (also called a **golden dataset**, **benchmark**, or **eval set**). This is a collection of example **inputs** paired with either expected **outputs** or **scoring** criteria, as well as metadata (tags, notes, etc).

This is similar to a test suite in traditional software development. Just as you write unit tests with known inputs and expected outputs, evals require you to create a dataset of **examples** that represent the **range of inputs** your LLM will encounter.

### What Goes in a Test Dataset?

Each example in the dataset should include:

**1. Input**: what we send to the LLM

```js
'Explain this code: `const x = [1, 2, 3]`';
```

**2. Expected output and/or scoring criteria**: how you'll judge the response, which might be an ideal LLM response, or criteria that can be used to judge the response

```js
// Option A: Exact expected output
{
  expected: "This creates an array containing three numbers: 1, 2, and 3."
}

// Option B: Scoring criteria
{
  mustInclude: ["array", "three", "numbers"],
  mustNotInclude: ["variable", "reference", "literal"],
  maxLength: 20 // words
}
```

You can mix both approaches in the same dataset. Use exact outputs for simple cases where there's one clear answer, use criteria for open-ended cases, where multiple phrasings are acceptable, and use both when you want comprehensive evaluation.

**3. Metadata (optional but recommended)**: Tags, difficulty, notes

For managing a large dataset over time, it's helpful to include metadata you can use to query and filter.

```js
{
  tags: ["javascript", "arrays", "basic"],
  difficulty: "easy",
  notes: "Basic array literal example"
}
```

### Dataset Composition

The dataset needs to include diverse examples that cover the full range of scenarios your LLM will encounter. A good starting point is something like 70-20-10 (though this can vary based on your application):

**Happy Path (70%)**: Typical, expected inputs that represent the most common use cases

```js
{
  input: "Explain: const x = [1, 2, 3]",
  expected: "This creates an array containing three numbers: 1, 2, and 3.",
  tags: ["javascript", "arrays", "basic"]
}
```

**Edge Cases (20%)**: Unusual, complex, or ambiguous inputs that might cause the LLM trouble

```js
{
  input: "Explain: const f = async () => await Promise.all(tasks)",
  expected: "This creates an async function that waits for multiple promises to complete simultaneously.",
  tags: ["javascript", "async", "advanced", "edge-case"]
}
```

**Negative Examples (10%)**: Inputs that should be rejected or handled specially

```js
{
  input: "Explain: ",
  expected: "Error: No code provided",
  tags: ["edge-case", "empty-input", "error-handling"]
}
```

### How Many Examples?

Often when people hear that they need to create a dataset, it can seem like an overwhelming task. Knowing you need hundreds or thousands of samples is enough to stop people before they even get started. However, if we begin with the understanding that this will be an iterative process, we can start small and grow over time.

- **Minimum viable**: 10-30 examples to get started and begin iterating
- **Production ready**: 100+ examples for confidence before shipping
- **Mature system**: 500+ examples with continuous additions from observed production use cases

> [!IMPORTANT]
> Quality matters more than quantity. 30 well-chosen examples covering diverse scenarios is better than 100 similar examples. Focus on coverage of different input types, edge cases, and difficulty levels.

### Creating Your Initial Dataset

There are three main approaches to creating your initial test dataset:

**Option 1: Manual Creation**

Write examples yourself, or as a team, based on your understanding of the task. This gives you the most control over quality and coverage. In this approach, you can play the role of LLM to generate ideal responses.

```js
const dataset = [
  {
    id: 'basic-001',
    input: 'Explain: function add(a, b) { return a + b; }',
    expected: 'This function takes two numbers and returns their sum.',
  },
  {
    id: 'basic-002',
    input: "Explain: const greeting = 'Hello'",
    expected: "This creates a constant variable named `greeting` with the value 'Hello'.",
  },
  // ... manually write 20-30 more
];
```

**Option 2: Use Existing Data**

Depending on where you are in the lifecycle of your application, you might already have existing data you can use: existing examples from documentation, user queries, or other sources. You can often adapt these into an eval format.

**Option 3: LLM-Assisted Generation**

If you don't have existing data, or are time-limited, you can leverage an LLM to help create diverse examples, then manually review and refine them:

```js
const prompt = `
Generate 10 diverse JavaScript code snippets for testing 
a code explanation system. Include:

- 3 basic examples (variables, arrays, simple functions)
- 4 intermediate examples (async/await, array methods, objects)  
- 3 advanced examples (closures, promises, complex patterns)

For each snippet, provide the code and a clear explanation suitable
for beginners.

Format as JSON array with 'code' and 'explanation' fields.`;
```

> [!WARNING]
> Always manually review LLM-generated examples. They may contain errors, inconsistencies, or not match your quality standards. Treat LLM generation as a starting point, not a finished product.

### Dataset Format

Store your dataset in a structured, version-controlled format. JSON or YAML are common choices for this file format, but you could also store everything in a database. However, start simple, and don't make perfecting this a barrier to getting started!:

```js
[
  {
    id: 'basic-001',
    input: 'Explain: const x = 5',
    expected: 'This creates a constant variable named x with the value 5.',
    tags: ['javascript', 'variables', 'basic'],
    difficulty: 'easy',
    notes: 'Basic variable declaration example',
  },
  {
    id: 'async-001',
    input: 'Explain: async function fetch() { return await api.get(); }',
    expected: 'This async function waits for an API call to complete and returns the result.',
    tags: ['javascript', 'async', 'intermediate'],
    difficulty: 'medium',
    notes: 'Tests understanding of async/await',
  },
];
```

We prefer structured, text formats for the dataset for a number of reasons:

- Easy to version (e.g., git) and track changes over time
- Can be shared across team members
- Simple to load and process programmatically in a variety of languages and platforms
- Enables filtering (e.g., by tags, difficulty, etc.)

## Step 3: Run Your LLM on the Dataset

At this point our dataset defines sample inputs and expected results. We're ready to try running each example through an LLM and getting outputs that we can assess.

Once again, the comparison to unit testing is helpful: unit tests define inputs and assertions, but we have to run them against an implementation to determine how well it works. Running unit tests requires a **test harness**, which is a program that loads, executes, and reports on each test in the test suite.

There are many existing systems for running evals, including:

- <https://open-evals.com/>
- <https://www.evalite.dev/>
- <https://deepeval.com/>
- <https://ai.pydantic.dev/evals/>

To get started, we can build something simple

### Basic Eval Runner

```js
/**
 * Take dataset of evals and run them through an LLM, returning the results.
 */
async function runEvals(dataset, llmFunction) {
  // Track the result of running each example in our dataset
  const results = [];

  for (const example of dataset) {
    try {
      // We want to track how long it takes for the LLM to respond
      const startTime = Date.now();
      // Generate a response for the given input
      const output = await llmFunction(example.input);
      // Calculate how long it took (ms)
      const latency = Date.now() - startTime;

      results.push({
        id: example.id,
        input: example.input,
        output,
        expected: example.expected,
        tags: example.tags,
        latency,
        error: null,
      });
    } catch (error) {
      console.warn(`Error running eval id=${example.id}: ${error.message}`);
      results.push({
        id: example.id,
        input: example.input,
        output: null,
        expected: example.expected,
        tags: example.tags,
        latency: null,
        error: error.message,
      });
    }
  }

  return results;
}
```

### Usage Example

We can now use our simple eval runner by creating an LLM function to send each eval to a model and get back the result.

```js
const prompt = `Explain this code in simple terms:\n`;
const model = 'gpt-5';
const temperature = 0.3;

// Define our LLM function
async function explainCode(code) {
  return await openai.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt + code }],
    temperature,
  });
}

// Run the evals
const dataset = await loadDataset('dataset.json');
const results = await runEvals(dataset, explainCode);
```

## Step 4: Score the Outputs

Now that we have LLM outputs for each testcase in our dataset, we need to measure how "good" they are. This is where evals diverge most significantly from traditional unit tests. Instead of binary pass/fail assertions (`expect(result).toBe(5)`), we need to assign **numeric scores** that capture the **quality** of outputs along various dimensions.

Scoring is the at the heart of the eval process, transforming subjective judgments like _"this explanation seems clear"_ into objective measurements like _"clarity score: 8/10."_ These scores let us compare different prompts, models, and configurations systematically, track improvement over time, and make data-driven decisions about when we're ready to ship.

### Approaches to Scoring

Scoring means computing a scalar value, often a number between `0` and `1`, that represents a gradient of success, from `0=failure` to `1=success`. There are three main approaches to scoring LLM outputs, each with different tradeoffs in terms of cost, speed, and accuracy. In practice, you'll often combine multiple approaches to get comprehensive evaluation.

### Approach 1: Objective Metrics

The simplest approach is to measure things we can calculate with code. **Objective metrics** are automated, deterministic checks that can be computed programmatically without human judgment or LLM assistance. They're fast, cheap, and reproducible.

Some good examples include:

1. **Latency**: how long did this take to run?
2. **Keyword Matching**: does the response include keywords we expect?
3. **Response Length**: how many characters/words/tokens in the response?
4. **Cost**: how much did the output cost to produce?

Objective metrics are useful for:

- **Format validation**: checking that outputs follow required templates or schemas
- **Performance requirements**: measuring latency, token count, or cost
- **Quick feedback loops**: you need instant results during rapid iteration

However, they also have limitations:

- Can't measure semantic similarity (different words, same meaning)
- Can't evaluate subjective qualities (clarity, helpfulness, tone)
- May be too rigid for creative or open-ended tasks

### Approach 2: Subjective Metrics (Human Evaluation)

A more accurate approach requires human judgment. **Human evaluation** involves people scoring outputs using a defined **rubric** (i.e., a structured scoring guide that breaks down quality into specific dimensions). This is the gold standard for evaluation because humans can judge nuanced qualities that automated metrics miss.

A scoring rubric is designed for people, not programs. Imagine filling out a form of questions that have your rate things on a numeric scale, for example:

#### Scoring Dimensions

##### 1. Accuracy

**Question:** Does the explanation correctly describe what the code does?

| Score | Criteria                               |
| ----- | -------------------------------------- |
| **0** | Completely wrong or misleading         |
| **1** | Partially correct, missing key details |
| **2** | Fully accurate and complete            |

### 2. Clarity

**Question:** Is the explanation easy for a beginner to understand?

| Score | Criteria                             |
| ----- | ------------------------------------ |
| **0** | Confusing or uses unexplained jargon |
| **1** | Understandable but could be clearer  |
| **2** | Crystal clear for a beginner         |

Human evaluations also have limitations:

- **Expensive**: Requires human time, which doesn't scale
- **Slow**: Can't evaluate hundreds of examples quickly
- **Inconsistent**: Different evaluators may score differently; same evaluator may score differently over time
- **Not automatable**: Can't integrate into continuous testing pipelines

### Approach 3: LLM-as-a-Judge

The final approach is a play on the second, using LLMs instead of people to score results. **LLM-as-a-judge** uses one LLM to evaluate another LLM's output. This combines the semantic understanding of human evaluation with the speed and scalability of automated metrics. Using an LLM to judge is particularly powerful for measuring qualities that are hard to capture with simple rules when you can't use human judgment.

```js
const prompt = `
You are evaluating a code explanation for accuracy and clarity.
You will be given a code snippet, a reference explanation, and a new
explanation generated by an LLM. You will compare the two
explanations and evaluate the new explanation according to criteria
defined below.

The code snippet being explained:
\`\`\`
${code}
\`\`\`

The reference explanation (what we expect):
${expected}

Actual explanation (what the LLM produced):
${output}

Evaluate the actual explanation on two dimensions:

1. ACCURACY: Does it correctly describe what the code does?
   - Score 0: Incorrect or misleading
   - Score 1: Partially correct
   - Score 2: Fully accurate

2. CLARITY: Is it clear for a beginner programmer?
   - Score 0: Confusing or uses unexplained jargon
   - Score 1: Understandable but could be clearer
   - Score 2: Crystal clear

Respond with a JSON object in this format:

{
  "reasoning": "<brief explanation of why you chose your scores>",
  "accuracy": <0, 1, or 2>,
  "clarity": <0, 1, or 2>
}`;
```

**Best practices for LLM-as-a-judge:**

1. **Use a stronger model than you're evaluating**: Evaluate GPT-4o outputs with GPT-5 or Claude Sonnet 4.5, for example
2. **Use a low temperature**: Maximize consistency in scoring
3. **Be specific in prompts**: Clearly define what you're measuring and the scoring scale, ideally with examples (few-shot)
4. **Request structured output**: Use JSON to get parsable, consistent responses
5. **Ask for reasoning**: Have the judge explain its scores to help debug evaluation issues
6. **Validate against human scores**: Periodically check that LLM scores align with human judgment

Using LLM-as-a-judge is useful in many situations:

- **Semantic similarity**: Checking if outputs convey the same meaning as expected, even with different wording
- **Subjective qualities at scale**: Evaluating tone, helpfulness, or appropriateness across hundreds of examples
- **Rapid iteration**: Getting quick feedback during development without waiting for human reviewers
- **Continuous evaluation**: Automatically scoring production outputs to detect quality degradation

As with the other approaches, there are also limitations:

- **Cost**: Each evaluation requires an API call. Costs are cheaper than using human time, but non-zero
- **Not perfectly reliable**: LLMs can be inconsistent or have biases in their judgments
- **Requires validation**: Should be calibrated against human evaluation to ensure accuracy
- **Can inherit biases**: The judge may favor outputs similar to its own style

## Step 5 - Analyze Results and Identify Patterns

After running the evals and scoring the outputs, you have a collection of data points; but raw scores alone don't tell you what to do next. **Analysis** is where you transform those numbers into actionable insights that guide your improvements.

Think of this step as the "debugging" phase of LLM development. Just as you'd examine stack traces and error messages when traditional tests fail, you need to examine patterns in your eval results to understand _why_ your LLM is struggling and _where_ to focus your efforts.

### The Goal of Analysis

Analysis answers three critical questions:

1. **Are we ready to ship?** Does our overall performance meet the quality threshold we defined in Step 1?
2. **Where are we failing?** Which types of inputs or scenarios cause problems?
3. **What should we improve next?** Which changes will have the biggest impact on overall quality?

Without systematic analysis, you might waste time optimizing the wrong things, miss critical failure patterns, or ship before you're actually ready.

### Computing Aggregate Metrics

Start by calculating high-level statistics that give you a snapshot of overall performance. These aggregate metrics answer your first critical question: _"Are we ready to ship?"_

The most important metrics to track are:

**Success Rate**: What percentage of examples ran without errors? This tells you about basic reliability. If 20% of your evals are throwing errors, you have fundamental issues to fix before worrying about quality.

**Average Score**: Across all successful examples, what's the mean quality score? This is your primary quality metric. If you defined success as _"85% average score,"_ this number tells you if you've hit that threshold.

**Score Range**: What are the minimum and maximum scores? A wide range (e.g., 0.2 to 1.0) suggests inconsistent performance—your LLM excels at some tasks but struggles with others. A narrow range (e.g., 0.8 to 0.95) indicates more predictable behavior.

**Latency Metrics**: How fast is your system? Track both average latency (typical performance) and P95 latency (95th percentile, or the slowest 5% of requests). P95 is crucial because it represents the experience of your unluckiest users.

## Step 6: Iterate and Improve

Our analysis phase revealed _what's wrong_, but iteration is where you _fix it_. This is the engineering required in LLM development, where you experiment with different approaches, measure their impact, and gradually improve your system's performance.

Unlike traditional software where bugs have clear fixes, LLM improvements are more exploratory. You might try five different prompt variations before finding one that works, and be surprised at the end result. You might discover that a cheaper model actually performs better on your specific task. The key is to iterate **systematically**, measuring the impact of each change so you can make informed decisions.

Effective iteration follows a disciplined process:

1. **Identify the highest-impact problem** from your analysis (Step 5)
2. **Form a hypothesis** about what might fix it
3. **Make ONE change** at a time
4. **Re-run your evals** to measure the impact
5. **Compare results** to your baseline
6. **Keep or discard** the change based on data
7. **Repeat** until you meet your quality threshold

The critical principle is **change one thing at a time**. If you simultaneously modify your prompt, switch models, and adjust temperature, you won't know which change caused the improvement (or regression). Disciplined iteration means isolating variables.

### Common Iteration Strategies

Let's explore the most effective techniques for improving LLM performance, ordered from quickest wins to more involved changes.

#### Strategy 1: Refine Your Prompt

Prompt engineering is often your highest-leverage improvement. Small wording changes, ordering, and language choice can dramatically affect output quality. Unlike model changes, prompt iterations are free and instant.

Suppose your analysis revealed that explanations are often too technical or too verbose. You can address this by making your requirements explicit:

```js
// Baseline (v1): 73% average score
const promptV1 = (code) => `Explain this code:\n\`\`\`${code}\`\`\``;

// Improved (v2): After analyzing failures, add specific constraints
const promptV2 = (code) => `Explain this code in 1-2 simple sentences.
Focus on WHAT the code does, not HOW it works internally.
Use language suitable for someone learning to program.

Code:
\`\`\`
${code}
\`\`\`

Explanation:
<1-2 simple sentences helping learner understand what code does>`;

// Re-run evals
const resultsV1 = await runEvals(dataset, (code) => llm(promptV1(code)));
const resultsV2 = await runEvals(dataset, (code) => llm(promptV2(code)));

console.log(`v1 accuracy: ${resultsV1.avgScore}`); // 0.730
console.log(`v2 accuracy: ${resultsV2.avgScore}`); // 0.814
// 8.4 percentage point improvement!
```

### Strategy 2: Add Few-Shot Examples

If your prompt describes what you want but the LLM still gets it wrong, it often means you need to show it concrete examples. Few-shot learning is particularly effective for establishing style, format, and level of detail.

```js
// v3: Add few-shot examples
const promptV3 = (code) => `Explain code in simple terms suitable for beginners.

Here are some examples of good explanations:

Code: const x = 5
Explanation: This creates a constant variable named x with the value 5.

Code: function add(a, b) { return a + b; }
Explanation: This function takes two numbers and returns their sum.

Code: const doubled = arr.map(n => n * 2)
Explanation: This creates a new array by doubling each number in the original array.

Now explain this code in the same style:

Code: ${code}
Explanation:`;

const resultsV3 = await runEvals(dataset, code => llm(promptV3(code));
console.log(`v3 accuracy: ${resultsV3.avgScore}`); // 0.871
// Another 5.7 percentage point improvement!
```

### Strategy 3: Try Different Models

Different models have different strengths and weaknesses. A more expensive model might not always be better for your specific task. Sometimes a smaller, faster model performs just as well, or even better, when properly prompted.

```js
// Compare multiple models
const models = [
  { name: 'gpt-3.5-turbo', cost: 0.0005 },
  { name: 'gpt-4o-mini', cost: 0.00015 },
  { name: 'gpt-4o', cost: 0.0025 },
  { name: 'gpt-4-turbo', cost: 0.001 },
];

const modelComparison = [];

for (const model of models) {
  const results = await runEvals(dataset, (code) => llm(promptV3(code), { model: model.name }));

  modelComparison.push({
    model: model.name,
    avgScore: results.avgScore,
    avgLatency: results.avgLatency,
    costPer1000: (model.cost * 1000).toFixed(2),
    // Calculate cost for your dataset
    totalCost: (results.total * model.cost).toFixed(4),
  });
}

console.table(modelComparison);
```

**Example output:**

| model         | avgScore | avgLatency | costPer1000 | totalCost |
| ------------- | -------- | ---------- | ----------- | --------- |
| gpt-3.5-turbo | 0.847    | 892ms      | $0.50       | $0.0150   |
| gpt-4o-mini   | 0.871    | 1247ms     | $0.15       | $0.0045   |
| gpt-4o        | 0.893    | 1834ms     | $2.50       | $0.0750   |
| gpt-4-turbo   | 0.889    | 1456ms     | $1.00       | $0.0300   |

**Analysis:** GPT-4o-mini offers the best balance—87.1% accuracy (meeting our 85% threshold) at 1/5th the cost of GPT-4o and only slightly slower. GPT-4o is marginally better (89.3%) but costs 16× more. For this task, GPT-4o-mini is the clear winner.

### Looking Ahead

The eval workflow we've been exploring is the foundation for building reliable LLM applications. These same principles scale from your first prototype to production systems serving millions of users.

In production environments, you'll encounter additional considerations:

- **Automated eval pipelines** integrated into CI/CD systems
- **Real-time monitoring dashboards** tracking quality metrics
- **A/B testing frameworks** for comparing prompt variations in production
- **Dataset management systems** for versioning and organizing thousands of examples
- **Cost optimization strategies** balancing quality, speed, and expense at scale

But the core discipline remains the same: **measure, analyze, improve, repeat**. Master this workflow now, and you'll have the foundation to build LLM applications that work reliably in any environment.
