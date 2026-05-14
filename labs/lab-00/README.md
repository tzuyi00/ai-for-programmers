# Week 1 - Welcome Exercise

We begin with a short exercise for Week 1 to get everyone started. In this exercise, you will implement the same piece of code twice, once _without_ AI, and once _with_ AI. We'll each share our experience after we're done in the GitHub Discussions.

## Implementing code With and Without AI

First, you will implement a utility function from scratch (no dependencies, no AI) in **any programming language you know well**. Then, you will use an AI assistant of your choice to **port that function to an unfamiliar programming language** and guide you through the process of setting up the environment and testing it.

## The Function to be Implemented

`formatDuration(seconds)` - converts a total number of seconds into a human-readable string.

For example, `formatDuration(3661)` should return the string, `"1 hour, 1 minute and 1 second"`.

The function must handle all of these cases properly:

- Handles days, hours, minutes, and seconds.
- Uses singular vs. plural correctly (e.g., "1 second" vs "3 seconds", etc).
- Formats the output with commas and "and" in the final position (e.g., "1 hour, 1 minute and 1 second").
- Does not show zero-value units (e.g., "1 minute and 2 seconds" doesn't show days or hours).

### Examples

The following are some example cases to consider and get working in your implementations:

#### Basic Cases

```js
formatDuration(1);
// "1 second"

formatDuration(62);
// "1 minute and 2 seconds"

formatDuration(120);
// "2 minutes"

formatDuration(3600);
// "1 hour"

formatDuration(3661);
// "1 hour, 1 minute and 1 second"
```

#### Singular vs. Plural

```js
formatDuration(60);
// "1 minute"

formatDuration(61);
// "1 minute and 1 second"

formatDuration(121);
// "2 minutes and 1 second"

formatDuration(122);
// "2 minutes and 2 seconds"
```

#### Multiple Units with Commas

```js
formatDuration(7322);
// "2 hours, 2 minutes and 2 seconds"

formatDuration(86461);
// "1 day, 1 minute and 1 second"

formatDuration(90061);
// "1 day, 1 hour, 1 minute and 1 second"

formatDuration(132000);
// "1 day, 12 hours and 40 minutes"
```

#### Skipping Zero Values

```js
formatDuration(3601);
// "1 hour and 1 second"
// (notice: no minutes shown)

formatDuration(86400);
// "1 day"
// (notice: no hours, minutes, or seconds shown)

formatDuration(90000);
// "1 day and 1 hour"
// (notice: no minutes or seconds shown)
```

#### Edge Cases

```js
formatDuration(0);
// "0 seconds" or "now"
// (you should decide how to handle this)

formatDuration(604800);
// "7 days"

formatDuration(1000000);
// "11 days, 13 hours, 46 minutes and 40 seconds"
```

#### Reference Values

- 1 minute = 60 seconds
- 1 hour = 3,600 seconds
- 1 day = 86,400 seconds

## Step 1. Manual Implementation (No AI)

Using your favourite programming language (e.g., C++, Python, JavaScript/TypeScript, whatever you want), implement the function and get the examples above working.

Set yourself a time budget of about 1 hour max for this, and record how long it actually takes you to get it working.

> [!NOTE]
> You may **NOT** use AI for any part of this step: no AI chat, no Copilot, etc. Be honest and force yourself to do it all on your own!

## Step 2. Port to Another Language (With AI)

Choose a programming language you are **not familiar** with (e.g., Go, Rust, Zig, Ruby, Elixir, C#) and an AI assistant you have access to (e.g., ChatGPT, Microsoft Copilot, Google Gemini, etc).

Your goal is to port (i.e., translate) your original code, and get it working, in the new language.

You **MUST** use AI to help with the _entire_ process:

- **Port the Code:** Give the AI your working function and ask it to port it into the new language.
- **Set Up the Environment:** Ask the AI for simple, step-by-step instructions on how to install the necessary tools and run a simple "Hello, World!" program in your chosen language.
- **Test the Function:** Ask the AI how to create a file that uses your ported function and prints the output for a few test cases (e.g., `formatDuration(62)`, `formatDuration(3661)`).
- **Debug:** As you test your code, get the AI to help you debug and fix things until it's working perfectly.

As before record how long it takes you to get it working (again, aim for 1 hour max).

## Step 3. Document the Results

Create a Word Doc or PDF document with all of the following information included:

1. Which programming languages did you choose?
2. How long did it take to write manually vs. with AI?
3. Reflections on the experience:
   1. **Time & Effort:** Compare the time and effort for the manual vs. the AI-assisted part. Which felt faster or easier, and why?
   2. **AI's Strongest Role:** Where did the AI help you the most? Was it writing the initial code, explaining how to set up the project, or helping you test/debug?
   3. **AI's Weakest Role:** Where did the AI struggle or give you incorrect information? Did you have to correct its code or instructions?
   4. **Impact on Learning:** Do you feel you learned the basics of the new language, or did the AI act as a "black box" that just gave you the answer? Explain briefly.

## Submissions

Submit your completed document to Blackboard. While this exercise is not formally graded, upon successful completion you will be given an API key to access paid LLMs for the remainder of the course (i.e., you must complete this exercise successfully to get the API key).
