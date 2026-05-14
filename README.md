# Course

AIP444: AI Programming for Developers

## Course Description

This course immerses students in the emerging world of Artificial Intelligence (AI) with a focus on Large Language Model (LLM) programming. LLMs are fundamentally reshaping knowledge work, in particular how software is conceived, designed, and developed. This course provides a comprehensive exploration of LLM principles, from their underlying architecture to practical application development. Students will gain hands-on experience with LLMs, explore the art and science of prompt engineering, and learn to generate reliable structured data. The course also explores advanced techniques such as Retrieval Augmented Generation (RAG) to overcome knowledge limitations, function calling and tool use to interact with external systems, the use of multi-modal LLMs for richer multi-media applications, and the use of LLMs as agents. A significant focus is placed on the critical aspects of evaluating LLM outputs and ensuring data integrity. Through practical labs and projects, students will develop the skill necessary to build innovative LLM-powered solutions, critically assess their performance, and understand the potential for combining software development with AI. Students will also gain the skills necessary to research and navigate the dynamic and rapidly changing landscape of AI-driven development.

## Course Schedule

| Week                                    | Topics                                                                                                                                                                               | Assessment and Weight                                         |
| :-------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------ |
| [Week&nbsp;01](weeks/week-01/README.md) | <ul><li>Course Introduction and Overview<li>Key Terminology: AI, ML, NN, Transformers, LLM<li>History and Evolution of GPT (2017-Present)<li>LLM Paradigm Shift for Programmers</ul> | [Welcome Exercise](labs/lab-00/README.md)                     |
| [Week&nbsp;02](weeks/week-02/README.md) | <ul><li>LLM Provider APIs and SDKs<li>Working with API Keys and Secrets<li>Understanding Tokens, Parameters, and Cost<li>Building Resilient AI Code</ul>                             | [Lab 1](labs/lab-01/README.md) (3%)                           |
| [Week&nbsp;03](weeks/week-03/README.md) | <ul><li>Anatomy of a Prompt<li>System Prompts and Model Steering<li>Prompt Optimization and Iteration<li>Common Prompting Techniques</ul>                                            | [Lab 2](labs/lab-02/README.md) (3%)                           |
| [Week&nbsp;04](weeks/week-04/README.md) | <ul><li>Using LLMs for Code Generation, Refactoring, and Documentation<li>Code Reading, Review, and Debugging<li>Using LLMs in IDEs and CLIs</ul>                                    | [Lab 3](labs/lab-03/README.md) (3%)                           |
| [Week&nbsp;05](weeks/week-05/README.md) | <ul><li>Generating Structured Output<li>Using JSON Schema for Validation<li>Handling Non-determinism</ul>                                                                            | [Lab 4](labs/lab-04/README.md) (3%)                           |
| [Week&nbsp;06](weeks/week-06/README.md) | <ul><li>Introduction to Tool/Function Calling (ReAct)<li>Integrating LLMs with External APIs and Data Sources<li>Designing Prompts for Tool Use</ul>                                 | [Lab 5](labs/lab-05/README.md) (3%)                           |
| [Week&nbsp;07](weeks/week-07/README.md) | <ul><li>The Role of Evaluations ("Evals")<li>Creating Evaluation Datasets<li>Developing Scoring Metrics<li>Integrating Evals into the Development Lifecycle</ul>                     | [Assignment 1](assignments/assignment-01/README.md) Due (20%) |
|                                         | Study Week                                                                                                                                                                           |                                                               |
| [Week&nbsp;08](weeks/week-08/README.md) | <ul><li>Context Engineering Foundations<li>Introduction to Embeddings and Vector Space<li>Semantic Search vs. Keyword Search<li>Dynamic Context Retrieval</ul>                       | [Lab 6](labs/lab-06/README.md) (3%)                           |
| [Week&nbsp;09](weeks/week-09/README.md) | <ul><li>Retrieval Augmented Generation (RAG) Architecture<li>Data Ingestion, Chunking, and Embedding<li>Building and Evaluating RAG Systems<li>RAG vs. Fine-tuning</ul>              | [Lab 7](labs/lab-07/README.md) (3%)                           |
| [Week&nbsp;10](weeks/week-10/README.md) | <ul><li>Introduction to Multi-Modal LLMs<li>Common Tasks: Speech-to-Text, Text-to-Image, Visual Question Answering<li>Processing Images, Audio, and PDF Documents</ul>               | [Lab 8](labs/lab-08/README.md) (3%)                           |
| [Week&nbsp;11](weeks/week-11/README.md) | <ul><li>Introduction to AI Agents<li>Core Components: Planning, Tool Use, Memory<li>Revisiting ReAct (Reason + Act)<li>Goal-Oriented Problem Solving</ul>                            | [Lab 9](labs/lab-09/README.md) (3%)                           |
| [Week&nbsp;12](weeks/week-12/README.md) | <ul><li>Introduction to Coding Agents<li>Software Engineering with Coding Agents<li>OpenAI Codex CLI</ul>                                                                            | [Lab 10](labs/lab-10/README.md) (3%)                          |
| [Week&nbsp;13](weeks/week-13/README.md) | <ul><li>Model Context Protocol (MCP)<li>SKILLs and other emerging coding agent practices</ul>                                                                                        | [Research Report](./research/report.md) Due (15%)             |
| [Week&nbsp;14](weeks/week-14/README.md) | <ul><li>The Rapidly Evolving LLM Landscape<li>Continuous Learning Strategies<li>Course Recap and Emerging Trends</ul>                                                                | [Assignment 2](assignments/assignment-02/README.md) Due (30%) |

## Course Evaluation

- **Labs** 30% (10 labs each worth 3%)
- **Research Project** 20% ([presentation (5%)](./research/presentation.md), [report (15%)](./research/report.md), and [peer reviews (Done/Not Done)](./research/peer-review.md))
- **Assignments** 50% (two assignments worth 20% and 30%)

## Course Contact Hours per Week

- 2 Hours Lecture (In-Person)
- 2 Hours Lab (Online Asynchronous)

## Course Learning Outcomes

1. **Analyze** the fundamental concepts, evolution, and architecture of Large Language Models (LLMs) and **evaluate** their impact.
2. **Apply** LLM provider APIs and SDKs to **construct** applications, managing API keys, parameters, and response handling effectively.
3. **Design** and **optimize** prompts using various techniques (e.g., zero-shot, few-shot, chain-of-thought, system prompts) to steer and elicit desired behaviors from LLMs.
4. **Utilize** LLMs to perform code-related tasks such as generation,refactoring, explanation, and documentation, and **evaluate** the quality of LLM-generated code.
5. **Implement** methods for generating and validating structured data (e.g., JSON, YAML) from LLM outputs for programmatic use.6. **Develop** applications that **integrate** LLMs with external tools and data sources using function/tool calling mechanisms.
6. **Create** evaluation datasets and **apply** systematic methodologies ("evals") to **assess**, **compare**, and iteratively **improve** LLM application performance and reliability.
7. **Design** and **implement** Retrieval Augmented Generation (RAG) systems to provide LLMs with external knowledge and reduce hallucinations.
8. **Apply** multi-modal LLMs to process and generate diverse data types, including text, images, and audio, in applications.
9. **Design** AI agentic systems that can plan, make decisions, and execute multi-step tasks by **integrating** LLMs with tools, following patterns like ReAct and the Model Context Protocol (MCP).
10. **Research**, **analyze**, and **present** emerging trends and techniques in AI/LLM development, demonstrating ability to navigate the rapidly evolving landscape.
11. **Synthesize** knowledge from multiple sources to **evaluate** and **recommend** appropriate AI solutions for specific use cases.

## Essential Employability Skills

- Use a variety of thinking skills to anticipate and solve problems in a rapidly evolving technological domain.
- Analyze, evaluate, and apply relevant information from a variety of sources, including technical documentation, research papers, and blogs.
- Securely manage API keys, credentials, and sensitive data when interacting with LLM providers.
- Develop, debug, and iterate on LLM-powered applications using provider APIs and SDKs.
- Design, test, and optimize prompts to reliably control model behavior and output.
- Implement strategies for generating and validating structured data (e.g., JSON) from non-deterministic models.
- Develop systematic evaluation pipelines ("evals") to measure, compare, and improve application quality.
- Implement context retrieval strategies using embeddings and vector databases (RAG).
- Design and build agentic systems that can reason, plan, and use external tools to accomplish goals.
- Utilize command-line tools for data processing, model interaction, and workflow automation.
- Evaluate the trade-offs between using cloud-based APIs and running models locally.
- Identify and mitigate security risks unique to LLMs, such as prompt injection.
- Apply principles of responsible AI, considering ethics, bias, and data privacy in application design.
- Take responsibility for one's own actions, decisions, and consequences, especially regarding the ethical use of AI.
