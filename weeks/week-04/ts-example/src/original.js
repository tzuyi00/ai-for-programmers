#!/usr/bin/env node

/**
 * # Get the best free model, printing its model ID
 * ./get-free-model.js
 *
 * # See all free models, ranked
 * ./get-free-model.js --list
 *
 * # Get the best free model from a specific provider
 * ./get-free-model.js --provider google
 * ./get-free-model.js -p openai
 *
 * # Get the best free model, excluding one or more (e.g., already rate limited)
 * ./get-free-model.js --exclude openai/gpt-oss-120b:free  -e mistralai/mistral-small-3.1-24b-instruct:free
 *
 * # Combine filters
 * ./get-free-model.js -p google --list
 */

const usage = `
Usage: get-free-model [options]

Options:
  -p, --provider <name>     Filter by provider (e.g., google, openai)
  -e, --exclude <model-id>  Exclude model(s) from results
                            (can be used multiple times)
  -l, --list                List all free models with scores
  -v, --verbose             Show detailed scoring breakdown
  -h, --help                Show this help message

Examples:
  get-free-model
  get-free-model --provider google
  get-free-model --exclude openai/gpt-oss-120b:free
  get-free-model -p google -e model1 -e model2 --list
  get-free-model --verbose
`;

import { parseArgs } from 'node:util';

// https://openrouter.ai/docs/api/api-reference/models/get-models
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/models';

/**
 * Fetches all models from OpenRouter API
 */
async function fetchModels() {
  try {
    const response = await fetch(OPENROUTER_API_URL);
    if (!response.ok) {
      throw new Error(`Failed to fetch models: ${response.statusText}`);
    }
    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error('Error fetching models:', error.message);
    process.exit(1);
  }
}

/**
 * Filters models to only include free ones (i.e., all pricing fields are "0")
 */
function getFreeModels(models) {
  return models.filter((model) => {
    const { pricing } = model;
    return (
      pricing.prompt === '0' &&
      pricing.completion === '0' &&
      pricing.request === '0' &&
      pricing.image === '0'
    );
  });
}

/**
 * Filters models by provider (extracted from model ID)
 */
function filterByProvider(models, provider) {
  if (!provider) return models;

  const providerLower = provider.toLowerCase();
  return models.filter((model) => {
    const modelProvider = model.id.split('/')[0].toLowerCase();
    return modelProvider === providerLower;
  });
}

/**
 * Scores a model based on various quality metrics
 * (higher score = better model)
 * Returns both the total score and breakdown for verbose mode
 */
function scoreModel(model) {
  const breakdown = {};

  // Context length (normalized)
  breakdown.contextLength = (model.context_length || 0) / 1000;

  // Max completion tokens (normalized)
  const maxTokens = model.top_provider?.max_completion_tokens || 0;
  breakdown.maxTokens = maxTokens / 1000;

  // More supported parameters = more flexible
  breakdown.parameters = (model.supported_parameters?.length || 0) * 10;

  // Multimodal capabilities bonus
  const inputMods = model.architecture?.input_modalities || [];
  const outputMods = model.architecture?.output_modalities || [];
  breakdown.multimodal = (inputMods.length + outputMods.length) * 5;

  // Moderation indicates higher quality provider
  breakdown.moderated = model.top_provider?.is_moderated ? 20 : 0;

  // Recency bonus (newer models are often better)
  if (model.created) {
    const ageInDays = (Date.now() / 1000 - model.created) / (60 * 60 * 24);
    breakdown.recency = Math.max(0, 100 - ageInDays / 10);
  } else {
    breakdown.recency = 0;
  }

  const total = Object.values(breakdown).reduce((sum, val) => sum + val, 0);

  return { total, breakdown };
}

/**
 * Formats the score breakdown for verbose output
 */
function formatScoreBreakdown(breakdown) {
  return [
    `     Context Length: ${breakdown.contextLength.toFixed(2)}`,
    `     Max Tokens: ${breakdown.maxTokens.toFixed(2)}`,
    `     Parameters: ${breakdown.parameters.toFixed(2)}`,
    `     Multimodal: ${breakdown.multimodal.toFixed(2)}`,
    `     Moderated: ${breakdown.moderated.toFixed(2)}`,
    `     Recency: ${breakdown.recency.toFixed(2)}`,
  ].join('\n');
}

async function main() {
  const { values } = parseArgs({
    options: {
      provider: {
        type: 'string',
        short: 'p',
      },
      exclude: {
        type: 'string',
        multiple: true,
        short: 'e',
      },
      list: {
        type: 'boolean',
        short: 'l',
        default: false,
      },
      verbose: {
        type: 'boolean',
        short: 'v',
        default: false,
      },
      help: {
        type: 'boolean',
        short: 'h',
        default: false,
      },
    },
  });

  if (values.help) {
    console.log(usage);
    process.exit(0);
  }

  console.error('Fetching models from OpenRouter...\n');

  const allModels = await fetchModels();
  let freeModels = getFreeModels(allModels);

  // Apply provider filter
  if (values.provider) {
    freeModels = filterByProvider(freeModels, values.provider);
    if (freeModels.length === 0) {
      console.error(`No free models found for provider: ${values.provider}`);
      process.exit(1);
    }
  }

  // Apply exclusions
  const excludeList = values.exclude || [];
  if (excludeList.length > 0) {
    freeModels = freeModels.filter((model) => !excludeList.includes(model.id));
  }

  if (freeModels.length === 0) {
    console.error('No free models found!');
    process.exit(1);
  }

  // Score and sort models
  const scoredModels = freeModels
    .map((model) => {
      const { total, breakdown } = scoreModel(model);
      return {
        ...model,
        score: total,
        scoreBreakdown: breakdown,
      };
    })
    .sort((a, b) => b.score - a.score);

  // Show all models with --list/-l
  if (values.list) {
    const header = values.provider
      ? `Free Models from ${values.provider} (ranked by score):\n`
      : 'Free Models (ranked by score):\n';
    console.log(header);

    scoredModels.forEach((model, index) => {
      console.log(`${index + 1}. ${model.name} (${model.id})`);
      console.log(`   Score: ${model.score.toFixed(2)}`);

      if (values.verbose) {
        console.log(formatScoreBreakdown(model.scoreBreakdown));
      }

      console.log(`   Context: ${model.context_length.toLocaleString()}`);
      console.log(`   Max Completion: ${model.top_provider?.max_completion_tokens || 'N/A'}`);
      console.log(`   Modality: ${model.architecture?.modality || 'N/A'}`);
      console.log();
    });
  } else {
    // Just output the best model ID
    const bestModel = scoredModels[0];
    console.log(bestModel.id);

    // Show details to stderr if verbose
    if (values.verbose) {
      console.error(`\nBest model: ${bestModel.name}`);
      console.error(`Score: ${bestModel.score.toFixed(2)}`);
      console.error('\nScore breakdown:');
      console.error(formatScoreBreakdown(bestModel.scoreBreakdown));
    }
  }
}

main();
