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

  // Asynchronously wait for the entire response (non-streaming)
  const response = await openai.chat.completions.create({
    // Using a free model, https://openrouter.ai/mistralai/devstral-2512:free
    model: 'mistralai/devstral-2512:free',
    messages: [
      {
        role: 'user',
        content: 'How do I safely use an API Key in my JavaScript code?',
      },
    ],
  });

  // Parse out the actual text content
  const text = response.choices[0]?.message?.content;

  if (text) {
    console.log(text);
  }

  // Parse out the token usage info as well
  const { usage } = response;
  console.log('\n\nUsage:', usage);
}

main();
