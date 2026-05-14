const { readdirSync, readFileSync, writeFileSync } = require('fs');
const { join } = require('path');
const OpenAI = require('openai');
const { z } = require('zod');
const { zodFunction } = require('openai/helpers/zod');

const openai = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

// 1. Load Data & Prompts
const dataset = JSON.parse(readFileSync('dataset.json', 'utf8'));
const promptFiles = readdirSync('./prompts').filter((f) => f.endsWith('.md'));

// 2. Define the Tool Schema (Zod)
// We want the LLM to strictly adhere to this structure
const TicketSchema = z.object({
  department: z.enum(['technical', 'billing', 'sales']),
  priority: z.enum(['low', 'high']).describe('System outages, billing disputes > $500'),
  summary: z.string().describe('A concise summary of the issue'),
});

// Define the tool definition for the API
const createTicketTool = zodFunction({
  name: 'create_ticket',
  description: 'Log a support ticket in the database',
  parameters: TicketSchema,
});

async function runEval() {
  console.log('🚀 Starting Prompt Comparison Eval...\n');
  const results = [];

  // LOOP 1: Iterate over each prompt version
  for (const filename of promptFiles) {
    const promptText = readFileSync(join('./prompts', filename), 'utf8');
    console.log(`\n📄 Testing Prompt: ${filename}`);

    let score = 0;
    let total = 0;
    const failures = [];

    // LOOP 2: Iterate over each test case in dataset
    for (const testCase of dataset) {
      const completion = await openai.chat.completions.create({
        model: 'openai/gpt-4o-mini',
        messages: [
          { role: 'system', content: promptText },
          { role: 'user', content: testCase.input },
        ],
        tools: [createTicketTool],
        tool_choice: 'auto',
      });

      const message = completion.choices[0].message;
      const toolCalls = message.tool_calls || [];
      const calledTool = toolCalls.length > 0;

      // --- SCORING LOGIC ---
      let passed = false;
      let reason = '';

      if (testCase.expectedTool === false) {
        // We expected NO tool call
        if (!calledTool) {
          passed = true;
          reason = 'PASS: Correctly avoided tool call';
        } else {
          passed = false;
          reason = 'FAIL: Called tool when should not have';
        }
      } else {
        // We expected A tool. Did it call it?
        if (!calledTool) {
          passed = false;
          reason = 'FAIL: Should have called tool, did not';
        } else {
          // It called the tool. Did it get the arguments right?
          const args = JSON.parse(toolCalls[0].function.arguments);

          if (args.department !== testCase.expectedDept) {
            passed = false;
            reason = `FAIL: Called tool with wrong department (Actual ${args.department}, Expected ${testCase.expectedDept})`;
          } else if (args.priority !== testCase.expectedPriority) {
            passed = false;
            reason = `FAIL: Called tool with Wrong priority (Actual ${args.priority}, Expected ${testCase.expectedPriority})`;
          } else {
            passed = true;
            reason = 'PERFECT: Tool & Args match';
          }
        }
      }

      if (passed) {
        score++;
      } else {
        failures.push({ input: testCase.input, reason });
      }
      total++;

      results.push({
        prompt: filename,
        input: testCase.input,
        passed,
        reason,
      });

      process.stdout.write(passed ? '✅' : '❌');
    }

    console.log(`\n   Score: ${score}/${total} (${Math.round((score / total) * 100)}%)`);
    console.log(`\n   Failures:\n`, failures);
  }

  // Save Results
  writeFileSync('prompt-results.json', JSON.stringify(results, null, 2));
  console.log('\n💾 Saved detailed results to prompt-results.json');
}

runEval();
