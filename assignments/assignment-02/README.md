# Assignment 2

## Overview

In this final assignment, you will build a larger, end-to-end AI application: a **Job Search** assistant that helps you strategically analyze the job market, evaluate your resume against real postings, and prepare targeted applications. This is meant to be a real-world system and the output should be useful for your actual job search.

Your system will ingest job postings and your resume, use LLMs to extract structured data, call tools to research companies, compare your qualifications against market demands, and generate actionable reports with specific recommendations. You will build the final phase using a coding agent.

> [!NOTE]
> Throughout this assignment, references to using a "coding agent" to build portions of the assignment depend on us getting some infrastructure set up with Seneca and Microsoft. Your professor is working on this now, and will let you know more detailed info. If for some reason this process isn't successful in time, we'll adjust.

This assignment leverages many of the techniques and technologies we have worked with in the previous weeks and labs, and should demonstrate your ability to program with LLMs.

## Technical

You can work in any programming language you wish, though TS or Python are **recommended**, and you **should** use types.

The code MUST be developed in your course git repo under `assignments/assignment-02/*`.

You MAY use any SDK, library, tool, or dependency you want to complete the requirements.

You MAY use AI to help you with this assignment, including coding agents. **You are responsible for all code and claims you submit** and must understand and be able to explain everything. Keep track of every AI product you used, so you can discuss it in your final reflection.

You may **NOT** use code from other students. This is not a group project.

You MUST use OpenRouter for all LLM generation/chat completion calls, and use your API Key securely. You MAY use any provider for other API calls (e.g., Tavily for web search, Jina for PDF extraction, etc.).

Keep costs under control. Total cost for development and evaluation should not exceed your alloted OpenRouter credits. Track your spending so you can report it in your reflection.

## Project Structure

Organize your code under `assignments/assignment-02/`. A recommended layout is as follows:

```text
assignment-02/
├── README.md              # Setup, run, and usage instructions
├── .env.example           # Required environment variables (template)
├── src/
│   ├── extract/           # Job posting and resume extraction
│   ├── analysis/          # Market analysis and gap analysis
│   ├── advisor/           # Application advisor (Phase 3)
│   ├── shared/            # An common code used in different phases
│   └── eval/              # Evaluation harness
├── data/                  # Generated structured data (JSON)
│   ├── jobs/              # Extracted job posting data
│   ├── resume/            # Extracted resume data
│   └── analysis/          # Market and gap analysis outputs
├── reports/               # Generated reports
└── docs/
    └── reflection.md      # Written reflection
```

You do not have to follow this exactly, but your project must be clearly organized and navigable, and everything shouldn't be done in a single folder.

> [!NOTE]
> You do NOT need to commit your raw job posting PDFs or your resume to the repo. These are personal data, not code. Your system should be able to run against any set of job postings and any resume (i.e., a user should be able to drop in their own files and run your programs).

Your `README.md` must include:

1. Setup instructions (dependencies, environment variables, any initialization steps)
2. How to run Phase 1 (job market analysis)
3. How to run Phase 2 (resume gap analysis)
4. How to run Phase 3 (application advisor)
5. How to run the evaluation
6. Any extras you implemented

## System Phases

Your application is organized into three phases, each building on the previous one:

1. **Phase 1: Job Market Analysis** — Ingest 8+ job postings, extract structured data, research companies, and produce a market analysis report identifying patterns and trends.
2. **Phase 2: Resume Gap Analysis** — Parse your resume, compare it against the market analysis, and produce a triaged gap report categorizing issues from quick wins to long-term investments.
3. **Phase 3: Application Advisor** — Take a new job posting and, using everything from Phases 1 and 2, produce a comprehensive application report with fit scoring, resume suggestions, cover letter guidance, and interview prep.

Phases 1 and 2 are CLI tools you write yourself and/or with AI assistance. Phase 3 is an application built primarily using a coding agent.

---

### Phase 1: Job Market Analysis

You need to collect at least **8 real job postings** (more is better) for positions you would genuinely consider applying to. These should be in a similar domain (e.g., all web development roles, all data engineering roles, or all DevOps roles) so that cross-posting analysis is meaningful. You are encouraged to add more than 8: the more postings you analyze, the more useful your market analysis becomes.

> [!TIP]
> Use "Print to PDF" in your browser from sites like Indeed, Workopolis, LinkedIn, or other job boards. Job postings disappear, sometimes within days, so it's always wise to capture postings you're interested in as PDFs for later reference. This is a good habit for any job search, and exactly what we're building tooling around here.

In Phase 1, you will write a CLI tool that processes all of your job postings and produces two outputs:

1. structured data for each posting (saved as JSON)
2. market analysis report (saved as Markdown)

#### Structured Extraction

For each job posting, use an LLM with **structured outputs** to extract consistent data. Define your extraction schema using **Zod** (TypeScript/JavaScript) or **Pydantic** (Python) and validate the LLM's output against it. Your schema should include at least:

- Job title
- Company name
- Location / remote status
- Required skills and technologies (hard skills)
- Preferred/nice-to-have skills
- Experience level (years, seniority)
- Education requirements
- Salary range (if listed)
- Key responsibilities

When a field isn't present in the posting, represent it explicitly (e.g., `null` or `"not listed"`) rather than letting the LLM guess or hallucinate a value.

Save the extracted data for each posting as a JSON file in your `data/jobs/` directory (or equivalent). After processing several postings, your directory might look like:

```
data/
└── jobs/
    ├── senior-backend-acme-corp.json
    ├── fullstack-dev-initech.json
    ├── devops-engineer-globex.json
    ├── backend-dev-hooli.json
    └── ...
```

#### Company Research

Create a **web search tool** using the [Tavily Search API](https://docs.tavily.com/documentation/api-reference/endpoint/search) that the LLM can call to research companies, roles, and related topics. The LLM should use this tool to gather information such as:

- Company size and industry
- Recent news or developments
- Company culture signals (from reviews, blog posts, social media, etc.)
- Any other context that would help a job applicant

The LLM decides what to search for based on the posting content. The research results should be included in the structured data for each posting.

#### Market Analysis Report

After processing all postings, have the LLM aggregate the extracted JSON data and generate a **market analysis report** that identifies patterns across all of the analyzed postings. For example:

- Most commonly required skills and technologies
- Typical experience levels and education requirements
- Salary ranges (where available)
- Common responsibilities and role patterns
- Any notable trends or observations

This report must be saved as **Markdown** to disk. It will be loaded as context in Phases 2 and 3, and Markdown keeps token costs low when included in LLM prompts.

#### Running Phase 1

Phase 1 should be runnable as a single command (e.g., `python analyze_market.py` or `npm run market`). Document the command in your README.

Your tool should also be **re-runnable**: if you add new job postings later, you can run it again to update the analysis. Running it twice on the same set of postings should not redo work that's already been completed (i.e., it should skip postings that have already been processed into JSON). Think about how you can detect whether a posting has already been extracted (file naming conventions, a manifest file, checking for existing output, etc.).

---

### Phase 2: Resume Gap Analysis

Provide a resume for analysis. You are welcome to use your own resume, a modified version, or a sample resume if you prefer not to use your real one. **Your resume is not submitted as part of this assignment** and it is input data that stays on your machine (i.e., it doesn't belong in git).

Write a CLI tool that uses an LLM to parse your resume, compares it against the market analysis from Phase 1, and produces a **gap analysis report**.

#### Resume Extraction

Have the LLM parse your resume into **structured data** using the same approach as Phase 1 (i.e., structured outputs validated against a Zod or Pydantic schema). The LLM should extract information using categories that align with how hiring managers and [applicant tracking systems (ATS)](https://en.wikipedia.org/wiki/Applicant_tracking_system) evaluate candidates:

- **Hard skills and technologies** — Programming languages, frameworks, tools, platforms (e.g., "Python", "React", "AWS", "Docker")
- **Soft skills** — Communication, leadership, collaboration, problem-solving
- **Work experience** — Roles, companies, durations, key responsibilities and achievements
- **Education** — Degrees, institutions, relevant coursework
- **Certifications and training** — Professional certifications, completed courses
- **Projects and accomplishments** — Notable projects, quantifiable achievements, portfolio items
- **Keywords and domain expertise** — Industry-specific terminology, methodologies (e.g., "Agile", "CI/CD", "microservices", "REST API design")

Using these categories helps ensure the extracted data maps well to how job postings describe their requirements, which makes the comparison in the next step more accurate.

Save the extracted data as JSON in your `data/resume/` directory.

#### Gap Analysis

Have the LLM compare your extracted resume data against the aggregated market analysis from Phase 1. The LLM should identify:

- **Strengths:** Skills and qualifications you have that are commonly requested across the postings
- **Gaps:** Skills and qualifications that appear frequently in postings but are missing or underrepresented in your resume
- **Unique value:** Things you bring that aren't commonly listed but could differentiate you as a candidate

#### Gap Triage

Have the LLM triage each identified gap by **difficulty and actionability**. Not all gaps are equal: some are quick fixes, while others require more investment. The LLM should categorize gaps into levels such as:

| Level           | Description                                    | Examples                                                                                    |
| :-------------- | :--------------------------------------------- | :------------------------------------------------------------------------------------------ |
| **Quick win**   | Wording or framing changes to your resume      | You have the skill but didn't list it; you used different terminology than the postings use |
| **Short-term**  | Can be addressed in days to weeks              | Complete a tutorial, build a small project, get a free certification                        |
| **Medium-term** | Requires weeks to months of effort             | Learn a new framework, contribute to open source, build a portfolio project                 |
| **Long-term**   | Requires significant time or structural change | Get a degree, accumulate years of experience in a new area                                  |

The triage should be specific and actionable, not generic. "Learn AWS" is too vague. "Get the AWS Cloud Practitioner certification (free tier + ~20 hours of study)" is useful.

#### Gap Analysis Report

Have the LLM generate a report that presents your strengths, gaps (triaged by difficulty), and unique value. Save it as **Markdown** to disk alongside your market analysis report.

#### Running Phase 2

Phase 2 should be runnable as a single command (e.g., `python analyze_resume.py` or `npm run gaps`). It should load the structured data and market analysis produced by Phase 1. Document the command in your README.

---

### Phase 3: Application Advisor

Build an application that takes a **new job posting** (one not in your original set of 8+) and produces a comprehensive **application report** using the context built up in Phases 1 and 2. This can be any kind of application, from a CLI tool, a web app, a TUI, or anything else. It can be a prototype, and you aren't expected to create a polished, production application.

**Development constraint:** Phase 3 **MUST** be built primarily using a **coding agent** (e.g., Codex). You should direct, review, and iterate with the agent, but **not hand-write the application code from scratch**.

The coding agent should produce the **first working version** of your application. You will then review, test, iterate with the agent, and make manual fixes as needed. Your reflection should document this process honestly. You are expected to iterate and do manual corrections. However, you should try to **NOT** write this entirely by hand.

> [!NOTE]
> It might sound odd to tell you that you can't write this code. This part of the assignment is specifically about learning to work with coding agents, which is itself a unique skill, different from programming as such.

#### Input

The application takes a new job posting as input. How you provide it is up to you: a command-line argument pointing to a PDF, a file path, a URL, a web upload form, pasting text, etc. Document the method in your README.

#### Processing

The application should be capable of:

1. Extracting structured data from the new posting (reuse Phase 1 logic)
2. Loading market analysis and resume data from Phases 1 and 2
3. Researching the specific company via web search (reuse Phase 1 tool)
4. Analyzing the posting against your resume and market context
5. Generating the application report

You should **reuse code** from Phases 1 and 2 wherever possible. Your extraction logic, web search tool, schema definitions, etc. can all likely be used again.

Phase 3 is about composing existing pieces into a new application, not rewriting everything from scratch. Whether you structure this as a deterministic pipeline, an agentic loop, or a hybrid is a design decision you should make intentionally and justify in your reflection.

#### Application Report

The report must include four sections:

**1. Fit Assessment**

Have the LLM produce a fit score with a detailed breakdown. The score should show which requirements you meet, which are gaps, and an overall assessment.

**Your scoring system should encourage applying.** Many qualified candidates talk themselves out of applying because they don't meet 100% of the listed requirements. Your system should actively counter this tendency. For example:

| Score Range | Recommendation                                                                       |
| :---------- | :----------------------------------------------------------------------------------- |
| 80%+        | Strong fit, you should definitely apply                                              |
| 50–80%      | Good fit, you meet the core requirements, apply and highlight your strengths         |
| 30–50%      | Stretch, worth applying if the role excites you, here's how to position yourself     |
| Below 30%   | Significant gaps, consider this a growth target rather than an immediate application |

The exact ranges and labels are up to you, but the system should **never** simply say _"you're not qualified, don't apply"_ for a reasonable match. Job postings describe ideal candidates, not minimum requirements.

**2. Resume Adaptation**

Include specific suggestions for tailoring the resume to this posting. Don't give generic advice, but focus on concrete changes like _"move your Python experience to the top of your skills section"_ or _"reframe your project X to emphasize the distributed systems aspect they're looking for."_

**3. Cover Letter Guidance**

Give key points to hit in a cover letter for this specific role. What to emphasize about your background, how to address gaps, company-specific angles to mention based on the research, etc.

**4. Interview Prep**

- Likely interview questions based on the posting's requirements and your background
- Skills and technologies to brush up on before the interview
- Things to research about the company
- Potential talking points that connect your experience to their needs

#### Report Format

The format of the report is your choice, and could be Markdown, HTML, rich terminal output, or something else. This is a place where you can get creative and leverage the coding agent to produce something visually polished. A well-formatted HTML report with clear sections and visual indicators will be more impressive than plain text, but plain text that contains excellent content is better than a pretty report with shallow analysis.

#### Running Phase 3

Phase 3 should be runnable as a single command (e.g., `python advise.py posting.pdf` or `npm run advise -- posting.pdf`). Document the command in your README.

---

## Evaluation

Your system needs to be trustworthy and you will test your system and document how well it works. Your evaluation can be **manual** (run the system, inspect the output, record your judgment), **automated** (write code that checks outputs against expected results, use an LLM-as-a-Judge), or a mix of both.

At minimum, your evaluation should include:

1. **Extraction spot-check:** For at least 3 job postings, manually identify the key fields before running your extractor, then compare what the system extracted against what you expected. Note what it got right and what it missed.

2. **Scoring check:** Run your Phase 3 advisor on at least 3 postings that represent different fit levels (strong fit, moderate fit, weak fit). Record the scores and whether you agree with the system's assessment and recommendation.

3. **Failure analysis:** Identify at least **3 failures or weaknesses** in your system. For each, describe what happened, why you think it happened, and what you would change to fix it.

4. **Brief overall observations:** A short summary of what your system does well and where it falls short.

Save your evaluation results in your `eval/` directory or include them in your reflection.

> [!NOTE]
> You should tune your prompts and other system parameters based on your findings running your evals.

---

## Safety and Reliability

Your code must explicitly address safety and reliability:

1. **Malformed input handling:** What happens when a PDF can't be parsed, or the LLM returns data that doesn't match your schema?
2. **API/network failures:** What happens when OpenRouter, your search API, or your PDF extraction service is unavailable?
3. **Secret handling:** `.env` for API keys, no hardcoded secrets, `.env` in `.gitignore`.
4. **Graceful degradation:** If company research fails, the system should still produce a report with what it has, not crash.
5. **Loop and cost guardrails:** If your application uses agentic loops (multi-step tool calling), ensure you have hard limits on the number of steps and/or tokens per run. Monitor cost per execution. Budget all development and evaluation runs.

## Observability

Your application must have a **debug/verbose mode** (e.g., a `--verbose` flag or `LOG_LEVEL=debug` environment variable) that logs diagnostic information to `stderr` so it doesn't interfere with normal output to `stdout`.

In verbose mode, log things like:

1. **Extraction decisions:** What fields were extracted, any validation failures or retries.

   ```text
   [DEBUG] Extracting posting: senior_dev_acme.pdf
   [DEBUG] Extracted 8 required skills, 4 preferred skills
   [DEBUG] Salary field: not found in posting
   ```

2. **Tool calls:** Which tools were called, with what arguments, and a summary of results.

   ```text
   [DEBUG] Tool call: web_search("Acme Corp engineering culture")
   [DEBUG] Search returned 5 results, top: glassdoor.com/...
   ```

3. **LLM calls:** Which model was called, token counts or cost, and whether the response parsed successfully.

   ```text
   [DEBUG] LLM call: google/gemini-2.0-flash-001
   [DEBUG] Structured output validation: passed
   ```

4. **Scoring breakdown:** How the fit score was calculated.

   ```text
   [DEBUG] Fit scoring: 6/8 required skills matched
   [DEBUG] Fit scoring: experience 4yr vs required 3yr — meets
   [DEBUG] Fit scoring: missing AWS certification (preferred)
   [DEBUG] Overall fit: 74% — "Good fit"
   ```

> [!NOTE]
> The log lines above are only suggestions. Use your judgement about what to log, and how much detail to include.

---

## Extras (Optional, Bonus Marks)

The following are optional features you **COULD** implement for bonus marks. They are evaluated on implementation quality, not count: one well-built extra will score higher than multiple incomplete ones. Document any extras you implement in your README.

### Extra 1: Cover Letter Generator

Go beyond cover letter _guidance_ and actually generate a full, tailored cover letter draft for the specific posting.

- Generate a complete cover letter (not bullet points) that incorporates the fit assessment, resume strengths, and company research.
- The letter should address specific requirements from the posting and connect them to the applicant's experience.
- The tone should be professional but not generic, and should sound like a real person wrote it, not a template.
- Generate at least 2 variants with different tones or emphasis so the user can choose.

### Extra 2: Resume Rewriter

Go beyond resume adaptation _suggestions_ and actually produce a modified version of the resume tailored to the specific posting.

- Output a rewritten resume (or the key sections of one) that reorders, reframes, and adjusts content for the target posting.
- Clearly mark what was changed and why (e.g., diff-style annotations or a changelog alongside the rewritten version).
- Preserve factual accuracy. Your rewrite should reframe and emphasize, not fabricate experience.

### Extra 3: Rich Visual Reports

Generate application reports as visually rich HTML pages with charts and visual indicators.

- Produce an HTML report with actual visual elements (not just styled Markdown).
- Include at least 2 visual components, such as: a skill match chart, a color-coded fit breakdown, or a comparison view showing how this posting compares to your market analysis.
- Use a charting library (e.g., Plotly.js, Chart.js) or generate SVG directly.
- The report should be a self-contained HTML file that opens in a browser.

### Extra 4: Conversation Mode

After generating the application report, allow the user to ask follow-up questions about the analysis in an interactive session.

- The user can ask questions like _"Why did you score communication skills as a gap?"_ or _"What if I got the AWS cert — how would that change the score?"_
- The system uses the full context (posting data, resume data, market analysis, generated report) to answer.
- Conversation history is maintained so follow-up questions work naturally.

### Extra 5: Systematic Evaluation

Expand your evaluation into a rigorous, categorized assessment.

- Expand to **15+ test cases** across categories (strong fit, partial fit, poor fit, edge cases).
- Implement at least one **quantitative metric** (e.g., extraction accuracy, score calibration).
- Document at least **one design change** you made based on eval results, with before/after evidence.
- Automate everything so it's trivial to re-run your evals

### Extra 6: Agentic Architecture

Implement a multi-agent or advanced agentic pattern from [Week 11](../../weeks/week-11/README.md) in your application.

- Use at least one pattern beyond a single agent loop (e.g., router/triage, evaluator-optimizer, subagent delegation, parallelization).
- Document the architecture with a diagram showing how agents interact.
- Explain why this pattern was a better fit than a simpler approach for your use case.
- Include agent traces in your verbose output showing the multi-agent coordination.

---

## Minimum Success Criteria

Your project is considered functionally complete if:

1. Phase 1 processes at least 8 job postings with proper structured extraction and produces a market analysis report.
2. Phase 2 parses a resume, compares it to the market analysis, and produces a triaged gap analysis report.
3. Phase 3 takes a new job posting and produces an application report with all four sections (fit assessment, resume adaptation, cover letter guidance, interview prep).
4. Phase 3 was built primarily using a coding agent, documented in your reflection.
5. A web search tool is used to research companies in at least one phase.
6. Evaluation results are documented with failure analysis.

---

## Submission & Grading

Create a document (Word or PDF) and submit it to Blackboard.

### 1. GitHub URL

Paste the link to your `assignments/assignment-02/` code on GitHub. _Make sure your professor is a collaborator._

**Do NOT commit your resume or job posting PDFs.** These are personal data. Your repo should contain code, generated structured data (JSON), generated reports, eval results, and documentation.

### 2. Demo/Walkthrough Video (Required)

Record a **private YouTube video** that demonstrates and explains your project end-to-end.

Video requirements:

1. Length: **10 minutes**
2. Privacy: **Private on YouTube** (share link with your professor, but it doesn't need to be made public). You are not required to be on camera, only record your screen and voice.
3. Must include:
   - Phase 1 demo: show extraction running on a posting, show the market analysis report
   - Phase 2 demo: show the gap analysis with triaged results
   - Phase 3 demo: feed in a new posting, walk through the full application report
   - Show one example where the scoring system encourages applying despite gaps
   - Discuss at least 2 course techniques you used and how they worked in practice
   - Show one thing the coding agent got wrong in Phase 3 and how you fixed it
   - Brief discussion of eval findings

**Include the YouTube link in your submission document**, and test that it works in a Private/Incognito window (i.e., when not logged in as you).

### 3. Evaluation Evidence

Include your evaluation results as files in your repo (reference them by path). In your submission, discuss:

1. **What you tested:** Which postings you spot-checked for extraction accuracy, which postings you ran through the advisor, and what fit levels they represented.
2. **What worked and what didn't:** At least 3 specific examples where the system produced incorrect, incomplete, or surprising results — and your analysis of why.
3. **Your overall take:** A short paragraph on how reliable your system is. Would you trust its output in a real job search? Where would you want a human to double-check?
4. **Consistency check:** Run your Phase 3 advisor on the same posting at least twice. Note whether the outputs are consistent in scoring, recommendations, and overall quality. If they differ significantly, discuss why and whether this is acceptable.

### 4. Reflection

Answer the following:

- Did you structure your phases as workflows, agents, or a hybrid? What factors influenced this decision? If you considered an agentic approach but chose not to use one (or vice versa), explain your reasoning.
- What prompt engineering choices most improved extraction consistency across varied job postings?
- How did you design and validate your structured output schemas?
- How did you design the fit scoring system? What trade-offs did you make?
- What models did you use, and how did cost influence your choices?
- **Coding agent process for Phase 3:** Which coding agent did you use? What were your initial instructions? How many iterations did it take? What did you have to manually fix? What did the agent get right vs. wrong about your codebase?
- What other AI tools did you use while building? For each, describe one specific instance where it helped and one where it produced something you had to significantly correct or reject.

### Grading Rubric (30%)

This assignment is worth 30% of your course grade. Within that, the breakdown is:

| Criteria                          | Points | Description                                                                                                                                  |
| :-------------------------------- | :----- | :------------------------------------------------------------------------------------------------------------------------------------------- |
| **Extraction & Market Analysis**  | 25     | Structured extraction is consistent and validated, market analysis identifies meaningful patterns, company research adds real value.         |
| **Resume Analysis & Gap Triage**  | 20     | Gap identification is accurate, triage is specific and actionable (not generic), difficulty levels are realistic.                            |
| **Application Advisor & Reports** | 25     | Fit scoring is well-designed and encouraging, all four report sections are detailed and useful, coding agent process is documented honestly. |
| **Evaluation & Reliability**      | 15     | Eval results are documented, failure analysis is thoughtful, error handling is robust, observability works.                                  |
| **Technical Communication**       | 15     | Video walkthrough is clear and connects to course concepts, reflection is honest and specific, code is organized, README is complete.        |

**Extras:** Well-implemented extras earn bonus marks on top of the rubric above.
