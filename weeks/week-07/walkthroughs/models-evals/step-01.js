const OpenAI = require('openai');

if (!process.env.OPENROUTER_API_KEY) {
  console.error('❌ Error: OPENROUTER_API_KEY is missing');
  process.exit(1);
}

const openai = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

async function main() {
  const bashCommand = "ps aux | grep node | awk '{print $2}' | xargs kill -9";

  console.log(`\n🤖 Asking LLM to explain: \`${bashCommand}\`...\n`);

  const start = Date.now();

  const completion = await openai.chat.completions.create({
    model: 'openai/gpt-3.5-turbo',
    messages: [
      { role: 'system', content: 'You are a helpful DevOps assistant.' },
      { role: 'user', content: `Explain this bash command: ${bashCommand}` },
    ],
  });

  const latency = Date.now() - start;

  console.log(completion.choices[0].message.content);
  console.log(`\n⏱️  Latency: ${latency} ms`);
  console.log(
    `\nQuestion: how good is this explanation? Is it too wordy? Was it fast enough? We need to measure this?`
  );
}

main();
