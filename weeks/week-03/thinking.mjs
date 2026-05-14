import OpenAI from 'openai';

const { OPENROUTER_API_KEY } = process.env;
if (!OPENROUTER_API_KEY) {
  console.error('❌ Missing OPENROUTER_API_KEY environment variable');
  process.exit(1);
}

const openai = new OpenAI({
  apiKey: OPENROUTER_API_KEY,
  baseURL: 'https://openrouter.ai/api/v1',
});

// A custom "State Tracking" problem.
// It involves multiple steps of adding/removing items.
// Without CoT, models often miss the final "put back" step or miscount.
const SCENARIO =
  'A bowl starts with 3 x 2 apples, 2 - 1 bananas, and 1 + 1 pear. ' +
  'Dan eats 2 - 1 bananas. ' +
  'Then he adds 1 * 2 oranges to the bowl. ' +
  'Then he takes the pear and an apple out of the bowl to give to a friend. ' +
  'Finally, he puts the pear back in the bowl because his friend did not want it. ' +
  'How many of each fruit are in the bowl now?';

async function solveScenario(useChainOfThought) {
  let systemPrompt = 'You are a logic puzzle solver.';
  let userPrompt = SCENARIO;

  if (useChainOfThought) {
    // CoT Strategy: Ask for reasoning first
    userPrompt += "\nLet's think step by step. Track the content of the bowl after every action";
  } else {
    // Zero-Shot Strategy: Ask for direct answer (prone to hallucination)
    userPrompt += '\nAnswer with just the final counts, no explanation';
  }

  const response = await openai.chat.completions.create({
    model: 'meta-llama/llama-3.3-70b-instruct:free',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.1, // Keep it deterministic
  });

  return response.choices[0]?.message?.content;
}

async function main() {
  console.log(`SCENARIO: "${SCENARIO}"\n`);

  const [standardResult, cotResult] = await Promise.all([
    solveScenario(false),
    solveScenario(true),
  ]);

  console.log('--- Without Chain-of-Thought (Standard) ---');
  console.log(standardResult);

  console.log('\n--- With Chain-of-Thought (Step-by-Step) ---');
  console.log(cotResult);
}

main();

/*

Sample output:

$ node --env-file=.env thinking.mjs
SCENARIO: "A bowl starts with 3 x 2 apples, 2 - 1 bananas, and 1 + 1 pear. Dan eats a 2 - 1 bananas. Then he adds 1 * 2 oranges to the bowl. Then he takes the pear and an apple out of the bowl to give to a friend. Finally, he puts the pear back in the bowl because his friend did not want it. How many of each fruit are in the bowl now?"

--- Without Chain-of-Thought (Standard) ---
Apples: 5
Bananas: 0
Pears: 1
Oranges: 2

--- With Chain-of-Thought (Step-by-Step) ---
Let's break down the steps and track the content of the bowl after each action.

**Initial state:**
The bowl starts with:
- Apples: 3 x 2 = 6 apples
- Bananas: 2 - 1 = 1 banana
- Pears: 1 + 1 = 2 pears

So, initially, the bowl contains 6 apples, 1 banana, and 2 pears.

**Dan eats a 2 - 1 bananas:**
Since Dan eats 2 - 1 = 1 banana and there's only 1 banana in the bowl, he eats the only banana in the bowl.

- Apples: 6
- Bananas: 1 - 1 = 0 bananas
- Pears: 2

**Dan adds 1 * 2 oranges to the bowl:**
Dan adds 1 * 2 = 2 oranges to the bowl.

- Apples: 6
- Bananas: 0
- Pears: 2
- Oranges: 2

**Dan takes the pear and an apple out of the bowl:**
He removes 1 pear and 1 apple from the bowl.

- Apples: 6 - 1 = 5
- Bananas: 0
- Pears: 2 - 1 = 1
- Oranges: 2

**Dan puts the pear back in the bowl:**
He returns 1 pear to the bowl.

- Apples: 5
- Bananas: 0
- Pears: 1 + 1 = 2
- Oranges: 2

So, after all the actions, the bowl contains 5 apples, 0 bananas, 2 pears, and 2 oranges.

*/
