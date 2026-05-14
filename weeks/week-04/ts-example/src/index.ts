#!/usr/bin/env node

import { parseArgs } from 'node:util';
import { getRankedFreeModels } from './openrouter-free';
import type { ScoreBreakdown } from './types';

const usage = `
Usage: get-free-model [options]

Options:
  -p, --provider <name>     Filter by provider (e.g., google, openai)
  -e, --exclude <model-id>  Exclude model(s) from results
                            (can be used multiple times)
  -l, --list                List all free models with scores
  -v, --verbose             Show detailed scoring breakdown
  -h, --help                Show this help message
`;

/**
 * Helper to format the score breakdown for display
 */
function formatScoreBreakdown(breakdown: ScoreBreakdown): string {
  return [
    `     Context Length: ${breakdown.contextLength.toFixed(2)}`,
    `     Max Tokens:     ${breakdown.maxTokens.toFixed(2)}`,
    `     Parameters:     ${breakdown.parameters.toFixed(2)}`,
    `     Multimodal:     ${breakdown.multimodal.toFixed(2)}`,
    `     Moderated:      ${breakdown.moderated.toFixed(2)}`,
    `     Recency:        ${breakdown.recency.toFixed(2)}`,
  ].join('\n');
}

async function main() {
  // 1. Parse Command Line Arguments
  const { values } = parseArgs({
    options: {
      provider: { type: 'string', short: 'p' },
      exclude: { type: 'string', multiple: true, short: 'e' },
      list: { type: 'boolean', short: 'l', default: false },
      verbose: { type: 'boolean', short: 'v', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help) {
    console.log(usage);
    process.exit(0);
  }

  try {
    // 2. Fetch and Rank Models using the library
    // We use getRankedFreeModels instead of getBestFreeModelId so we have
    // access to the full object for verbose logging and listing.
    const models = await getRankedFreeModels({
      provider: values.provider,
      exclude: values.exclude,
    });

    if (models.length === 0) {
      console.error('No free models found matching your criteria.');
      process.exit(1);
    }

    // 3. Handle Output
    if (values.list) {
      // -- List Mode --
      const header = values.provider
        ? `Free Models from ${values.provider} (ranked by score):\n`
        : 'Free Models (ranked by score):\n';
      console.log(header);

      models.forEach((model, index) => {
        console.log(`${index + 1}. ${model.name} (${model.id})`);
        console.log(`   Score: ${model.score.toFixed(2)}`);

        if (values.verbose) {
          console.log(formatScoreBreakdown(model.scoreBreakdown));
        }

        // Safe access to optional properties
        const maxComp = model.top_provider?.max_completion_tokens || 'N/A';
        const modality = model.architecture?.modality || 'N/A';
        const context = model.context_length?.toLocaleString() || 'N/A';

        console.log(`   Context: ${context}`);
        console.log(`   Max Completion: ${maxComp}`);
        console.log(`   Modality: ${modality}`);
        console.log();
      });
    } else {
      // -- Single Best Model Mode --
      const bestModel = models[0];

      // Output ONLY the ID to stdout (useful for piping to other scripts)
      console.log(bestModel.id);

      // Output details to stderr (so it doesn't interfere with piping)
      if (values.verbose) {
        console.error(`\nBest model: ${bestModel.name}`);
        console.error(`Score: ${bestModel.score.toFixed(2)}`);
        console.error('\nScore breakdown:');
        console.error(formatScoreBreakdown(bestModel.scoreBreakdown));
      }
    }
  } catch (error: any) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

main();
