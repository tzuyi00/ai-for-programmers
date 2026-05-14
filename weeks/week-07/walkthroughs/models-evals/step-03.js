const { readFileSync, writeFileSync } = require('fs');
const OpenAI = require('openai');

const openai = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

const dataset = JSON.parse(readFileSync('dataset.json', 'utf8'));

// We want to compare our main model to three new models:
//
// 1) open weights
// 2) fast/cheap
// 3) smart/expensive
const MODELS = [
  // Original Model
  'openai/gpt-3.5-turbo',
  // New Models to Compare
  'meta-llama/llama-3.3-70b-instruct',
  'google/gemini-2.5-flash-lite',
  'anthropic/claude-sonnet-4.5',
];

/**
 * Format a numeric value as $ USD
 */
function toUSD(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    // Show small costs
    minimumFractionDigits: 6,
  }).format(value);
}

/**
 * Fetches pricing information for a specific model from OpenRouter
 * @private
 * @param {string} modelId - The model ID
 * @returns {Promise<{prompt: number, completion: number}>}
 */
async function getModelPricing(modelId) {
  try {
    const response = await fetch('https://openrouter.ai/api/v1/models');
    if (!response.ok) {
      throw new Error('Failed to fetch models');
    }

    const data = await response.json();
    const model = data.data.find((m) => m.id === modelId);

    if (!model || !model.pricing) {
      console.warn(`No pricing found for ${modelId}`);
      return { prompt: 0, completion: 0 };
    }

    return {
      prompt: parseFloat(model.pricing.prompt) || 0,
      completion: parseFloat(model.pricing.completion) || 0,
    };
  } catch (error) {
    console.error('Error fetching pricing:', error);
    return { prompt: 0, completion: 0 };
  }
}

/**
 * Calculates the total cost in USD from a chat completion response
 */
function calculateCost(completion, pricing) {
  const usage = completion.usage;
  return usage.prompt_tokens * pricing.prompt + usage.completion_tokens * pricing.completion;
}

async function runEval() {
  const results = [];
  let totalCost = 0;
  console.log('🚀 Starting Multi-Model Eval...');

  for (const model of MODELS) {
    console.log(`\nTesting Model: ${model}`);
    const modelPricing = await getModelPricing(model);

    for (const command of dataset) {
      const start = Date.now();

      const completion = await openai.chat.completions.create({
        model: model,
        messages: [
          { role: 'system', content: 'Explain this bash command in one sentence.' },
          { role: 'user', content: command },
        ],
      });

      // Metric: Latency (how long did it take?)
      const latency = Date.now() - start;

      const output = completion.choices[0].message.content;

      // Metric: Word Count (Conciseness)
      const wordCount = output.split(' ').length;

      // Metric: Cost (USD)
      const cost = calculateCost(completion, modelPricing);
      totalCost += cost;

      results.push({
        model,
        input: command,
        output,
        latency,
        cost,
        wordCount,
      });

      // Simple progress bar ...
      process.stdout.write('.');
    }
  }

  console.log('\n\n✅ Eval Complete. Saving results to eval-results.json...');
  writeFileSync('eval-results.json', JSON.stringify(results, null, 2));
  console.log(`Evals total cost: ${toUSD(totalCost)}`);
}

runEval();
