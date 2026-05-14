/**
 * OpenRouter Free Model Selector Library
 * Extracts and ranks free models from OpenRouter API.
 */

// Import our types, which we define elsewhere to keep this file more manageable
import type { FreeModelOptions, OpenRouterModel, ScoreBreakdown, ScoredModel } from './types';

/**
 * Fetch all models from OpenRouter API
 */
async function fetchModels(): Promise<OpenRouterModel[]> {
  const response = await fetch('https://openrouter.ai/api/v1/models');
  if (!response.ok) {
    throw new Error(`Failed to fetch models: ${response.statusText}`);
  }
  const data = await response.json();
  // We can provide the typechecker a hint about the actual type of data.data
  return data.data as OpenRouterModel[];
}

/**
 * Checks if a model is completely free
 */
function isFreeModel(model: OpenRouterModel): boolean {
  const { pricing } = model;
  return (
    pricing.prompt === '0' &&
    pricing.completion === '0' &&
    pricing.request === '0' &&
    pricing.image === '0'
  );
}

/**
 * Scores a model based on quality metrics.
 * Higher score = better model.
 */
function scoreModel(model: OpenRouterModel): {
  total: number;
  breakdown: ScoreBreakdown;
} {
  // Context length (normalized)
  const contextLength = (model.context_length || 0) / 1000;

  // Max completion tokens (normalized)
  const maxTokens = (model.top_provider?.max_completion_tokens || 0) / 1000;

  // More supported parameters = more flexible
  const parameters = (model.supported_parameters?.length || 0) * 10;

  // Multimodal capabilities bonus
  const inputMods = model.architecture?.input_modalities || [];
  const outputMods = model.architecture?.output_modalities || [];
  const multimodal = (inputMods.length + outputMods.length) * 5;

  // Moderation indicates higher quality provider
  const moderated = model.top_provider?.is_moderated ? 20 : 0;

  // Recency bonus
  let recency = 0;
  if (model.created) {
    const ageInDays = (Date.now() / 1000 - model.created) / (60 * 60 * 24);
    recency = Math.max(0, 100 - ageInDays / 10);
  }

  // NOTE: we don't strictly need to specify the type of `breakdown`
  // since the compiler can infer it.  But we could also be explicit:
  // `const breakdown: ScoreBreakdown = {...}`
  const breakdown = {
    contextLength,
    maxTokens,
    parameters,
    multimodal,
    moderated,
    recency,
  };

  // Add up the scores for each category of the breakdown
  const total = Object.values(breakdown).reduce((sum, val) => sum + val, 0);

  // Return both the total score and breakdown of each category
  return { total, breakdown };
}

/**
 * Get a list of free models, ranked by quality score.
 */
export async function getRankedFreeModels(options: FreeModelOptions = {}): Promise<ScoredModel[]> {
  const allModels = await fetchModels();

  // 1. Filter for free models
  let models = allModels.filter(isFreeModel);

  // 2. Filter by provider
  if (options.provider) {
    const providerLower = options.provider.toLowerCase();
    models = models.filter((model) => {
      const modelProvider = model.id.split('/')[0].toLowerCase();
      return modelProvider === providerLower;
    });
  }

  // 3. Exclude specific models
  if (options.exclude && options.exclude.length > 0) {
    const excludeSet = new Set(options.exclude);
    models = models.filter((model) => !excludeSet.has(model.id));
  }

  // Make sure we have some models to work with
  if (models.length === 0) {
    return [];
  }

  // 4. Score and Sort
  return models
    .map((model) => {
      const { total, breakdown } = scoreModel(model);
      return {
        ...model,
        score: total,
        scoreBreakdown: breakdown,
      };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Get the single best free model ID based on the scoring algorithm.
 * Returns `null` if no models match criteria.
 */
export async function getBestFreeModelId(options: FreeModelOptions = {}): Promise<string | null> {
  const ranked = await getRankedFreeModels(options);
  return ranked.length > 0 ? ranked[0].id : null;
}
