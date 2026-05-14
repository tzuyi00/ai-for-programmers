/**
 * Define our shared types. These can go in the same file as your code
 * or be extracted so that multiple files can share them.
 */

export interface ModelPricing {
  prompt: string;
  completion: string;
  request: string;
  image: string;
}

export interface ModelArchitecture {
  modality?: string;
  tokenizer?: string;
  instruct_type?: string;
  input_modalities?: string[];
  output_modalities?: string[];
}

export interface ModelProvider {
  max_completion_tokens?: number;
  is_moderated?: boolean;
}

export interface OpenRouterModel {
  id: string;
  name: string;
  created?: number;
  description?: string;
  context_length?: number;
  pricing: ModelPricing;
  architecture?: ModelArchitecture;
  top_provider?: ModelProvider;
  supported_parameters?: string[];
}

export interface ScoreBreakdown {
  contextLength: number;
  maxTokens: number;
  parameters: number;
  multimodal: number;
  moderated: number;
  recency: number;
}

export interface ScoredModel extends OpenRouterModel {
  score: number;
  scoreBreakdown: ScoreBreakdown;
}

export interface FreeModelOptions {
  /** Filter by provider prefix (e.g., 'google', 'openai') */
  provider?: string;
  /** Array of model IDs to exclude */
  exclude?: string[];
}
