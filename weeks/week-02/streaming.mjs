import OpenAI from 'openai';

// We'll use OpenRouter vs. OpenAI
const baseURL = 'https://openrouter.ai/api/v1';

// Make sure we have an API Key we can use for OpenRouter
const { OPENROUTER_API_KEY } = process.env;
if (!OPENROUTER_API_KEY) {
  console.error('❌ Missing API Key: OPENROUTER_API_KEY');
  throw new Error('API key not configured! Please set the OPENROUTER_API_KEY environment variable');
}

async function main() {
  const openai = new OpenAI({
    apiKey: OPENROUTER_API_KEY,
    baseURL,
  });

  const streamingResponse = openai.chat.completions.stream({
    // Using a free model, https://openrouter.ai/google/gemma-3n-e2b-it:free
    model: 'google/gemma-3n-e2b-it:free',
    messages: [
      {
        role: 'user',
        content: 'Explain how Server-Sent Events work with LLM streaming responses.',
      },
    ],
  });

  // Asynchronously wait for all SSE events using for await...of and parse
  // each chunk of the response. See https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for-await...of
  for await (const chunk of streamingResponse) {
    // Extract the text from this chunk of the streamed response, if any
    const text = chunk.choices[0].delta.content;
    if (text) {
      // Write the streaming text to stdout, without adding a newline
      process.stdout.write(text);
    }
  }

  process.stdout.write('\n');

  // We can also wait on the stream and get the final result
  const result = await streamingResponse.finalChatCompletion();
  console.log('Final Result Info:');
  console.log(result);
}

main();
