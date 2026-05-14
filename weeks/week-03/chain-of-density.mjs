import OpenAI from 'openai';
import { readFile } from 'node:fs/promises';

const { OPENROUTER_API_KEY } = process.env;
if (!OPENROUTER_API_KEY) {
  console.error('❌ Missing OPENROUTER_API_KEY environment variable');
  process.exit(1);
}

async function main() {
  const openai = new OpenAI({
    apiKey: OPENROUTER_API_KEY,
    baseURL: 'https://openrouter.ai/api/v1',
  });

  const messages = [
    {
      role: 'system',
      content: `
You will be given an article. You need to generate a summary of this article, following these steps:

1. Write an initial summary (~80 words).
2. Re-read your summary and identify 3 important entities from the article missing from the summary.
3. Rewrite the summary using the same word count (approx 80 words), but fuse the new entities into it without losing previous information.
4. Repeat steps 2-3 two more times, improving the summary as you do so
5. Write your final summary based on your previous refinements

Output all of your summaries in the following form:

Initial Summary: {80 word summary}
Improved Summary-1: {80 word summary with improvements}
Improved Summary-2: {80 word summary with improvements}
Improved Summary-3: {80 word summary with improvements}
Final Summary: {80 word summary with all improvements}
`.trim(),
    },
    // Use this week's notes as our article
    { role: 'user', content: await readFile('./README.md', 'utf-8') },
  ];

  const response = await openai.chat.completions.create({
    model: 'meta-llama/llama-3.3-70b-instruct:free',
    messages,
  });

  const text = response.choices[0]?.message?.content;
  console.log(text);
}

main();

/**

Sample output:

$ node --env-file=.env chain-of-density.mjs 
Initial Summary: The article discusses effective prompt engineering for language models, covering topics such as system prompts, user and assistant messages, and various prompting techniques like zero-shot, few-shot, and chain-of-thought prompting.

Improved Summary-1: The article explores prompt engineering for language models, including system prompts that provide instructions and background context, and techniques like zero-shot and few-shot prompting, which leverage pattern-matching abilities to improve response accuracy, with applications in tasks such as text classification and summarization.

Improved Summary-2: Effective prompt engineering involves crafting system prompts that establish clear instructions and context, utilizing techniques like few-shot and chain-of-thought prompting to enhance language model performance, and considering factors such as response format, tone, and edge case handling to ensure reliable and safe outputs in production environments.

Improved Summary-3: The article provides a comprehensive guide to prompt engineering, covering system prompts, user and assistant messages, and advanced techniques like chain-of-thought and self-consistency prompting, emphasizing the importance of systematic experimentation, testing, and iteration to develop reliable and effective prompts for language models in various applications.

Final Summary: The article offers a detailed exploration of prompt engineering for language models, discussing system prompts, user and assistant messages, and various prompting techniques, including zero-shot, few-shot, chain-of-thought, and self-consistency prompting, to improve response accuracy, reliability, and safety in production environments, highlighting the need for systematic experimentation and testing to develop effective prompts.

*/
