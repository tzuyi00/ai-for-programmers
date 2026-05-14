# Walkthrough: Customer Support Ticket Classifier

A fictional SaaS company, TaskFlow, needs to automatically categorize and prioritize customer support tickets for its project management platform. The LLM needs to produce information that can be fed into a ticket routing system so the right people see it, and tickets get dealt with in the right order.

We need to create a prompt capable of handling this, and will do it iteratively using various prompt engineering technique.

---

## Stage 1: Zero-Shot (The Baseline)

```js
const messages = [
  {
    role: 'user',
    content:
      'Categorize this ticket: "My account is locked and I need access ASAP for a client meeting in 30 minutes!"',
  },
];
```

**Problems:**

- Model will produce unpredictable categories
- We don't include priority information
- The format we get back is inconsistent, unparsable
- Model lacks context about our business or how to interpret tickets

---

## Stage 2: Adding Role and Basic Instructions

```js
const messages = [
  {
    role: 'system',
    content: `You are an expert customer support specialist for TaskFlow, 
a project management SaaS platform. You categorize support tickets into: 
Account, Billing, Technical, or Feature Request.`.trim(),
  },
  {
    role: 'user',
    content:
      'Categorize: "My account is locked and I need access ASAP for a client meeting in 30 minutes!"',
  },
];
```

**Improvements:**

- Defined role for assistant
- Specific categories included
- Business context (TaskFlow, project management)

**Still Missing:** Priority levels, output format, edge case handling

---

## Stage 3: Comprehensive System Prompt with Context

```js
const messages = [
  {
    role: 'system',
    content: `
You are a support ticket classification system for TaskFlow, a project 
management SaaS platform used by teams ranging from 5 to 500+ people. 
Your role is to accurately categorize and prioritize incoming support 
tickets to ensure customers receive timely, appropriate assistance.

## Background Context

- TaskFlow offers: project boards, time tracking, team collaboration, 
  file sharing, and integrations with Slack, Google Drive, and GitHub
- Our support team has 3 tiers:
  - Tier 1: General questions, account issues (target: 2hr response)
  - Tier 2: Technical issues, billing (target: 4hr response)
  - Tier 3: Complex bugs, enterprise features (target: 24hr response)
- Business hours: Monday-Friday, 9 AM - 6 PM EST
- NOTE: current date is ${new Date().toISOString().split('T')[0]}

## Categories

- **Account**: Login issues, password resets, permissions, user management
- **Billing**: Payment problems, invoices, subscription changes, refunds
- **Technical**: Bugs, errors, performance issues, integration problems
- **Feature**: Feature requests, enhancement suggestions, product feedback

## Priority Levels

- **Critical**: Complete service outage, data loss, security breach
- **High**: Blocking user's work, time-sensitive business need, multiple 
  users affected
- **Medium**: Impacting productivity but workarounds exist
- **Low**: General questions, minor inconveniences, feature requests

## Response Format

Always respond using this XML structure:

<classification>
  <category>Category Name</category>
  <priority>Priority Level</priority>
  <reasoning>Brief explanation of your classification</reasoning>
</classification>

# Edge Case Handling

- If the ticket is unclear or lacks detail, set category to "Unclear" 
  and note what information is needed
- If the ticket contains multiple issues, classify based on the most 
  urgent issue
- If the ticket appears to be spam or abusive, set category to "Spam"
`.trim(),
  },
  {
    role: 'user',
    content: `
<ticket id="TF-2847" user_id="user_8291" timestamp="2024-01-15T14:30:00Z">
My account is locked and I need access ASAP for a client meeting in 
30 minutes!
</ticket>`.trim(),
  },
];
```

**Improvements:**

- Detailed role with business context
- Background about the product and support structure
- Clear categorization rules
- Structured output format with XML
- Edge case handling
- Added metadata context to user input (ticket ID, user ID, timestamp)

---

## Stage 4: Few-Shot Learning with Examples

```js
const messages = [
  {
    role: 'system',
    content: `
You are a support ticket classification system for TaskFlow, a project 
management SaaS platform. You categorize and prioritize tickets to route 
them to the appropriate support tier.

## Background Context

- TaskFlow features: project boards, time tracking, collaboration, 
  file sharing
- Support tiers: Tier 1 (general/account), Tier 2 (technical/billing), 
  Tier 3 (complex/enterprise)
- Current date: ${new Date().toISOString().split('T')[0]}

## Categories & Priority

**Categories:** Account, Billing, Technical, Feature, Unclear, Spam

**Priority Levels:**
- Critical: Service outage, data loss, security
- High: Blocking work, time-sensitive, multiple users
- Medium: Productivity impact with workarounds
- Low: Questions, minor issues, requests

## Output Format

<classification>
  <category>Category</category>
  <priority>Priority</priority>
  <reasoning>Explanation</reasoning>
</classification>

## Edge Cases

- Unclear tickets → category "Unclear", request more info
- Multiple issues → classify by most urgent
- Spam/abuse → category "Spam"
`.trim(),
  },

  // Example 1: Clear billing issue
  {
    role: 'user',
    content: `
<ticket id="TF-2801" user_id="user_7234" timestamp="2024-01-15T09:15:00Z">
I was charged twice this month for my team subscription. Can you please 
refund the duplicate charge?
</ticket>`.trim(),
  },
  {
    role: 'assistant',
    content: `
<classification>
  <category>Billing</category>
  <priority>High</priority>
  <reasoning>Duplicate charge requires immediate investigation and refund. 
  Financial issues are time-sensitive and affect customer trust.</reasoning>
</classification>`.trim(),
  },

  // Example 2: Technical issue with business impact
  {
    role: 'user',
    content: `
<ticket id="TF-2815" user_id="user_8102" timestamp="2024-01-15T11:45:00Z">
Our GitHub integration stopped syncing 2 days ago. We have a sprint 
review tomorrow and need our commits to show up in TaskFlow.
</ticket>`.trim(),
  },
  {
    role: 'assistant',
    content: `
<classification>
  <category>Technical</category>
  <priority>High</priority>
  <reasoning>Integration failure blocking team workflow with time-sensitive 
  deadline (sprint review tomorrow). Affects multiple users and core 
  product functionality.</reasoning>
</classification>`.trim(),
  },

  // Example 3: Edge case - unclear ticket
  {
    role: 'user',
    content: `
<ticket id="TF-2823" user_id="user_9156" timestamp="2024-01-15T13:20:00Z">
not working!!!
</ticket>`.trim(),
  },
  {
    role: 'assistant',
    content: `
<classification>
  <category>Unclear</category>
  <priority>Medium</priority>
  <reasoning>Ticket lacks specific information about what is "not working". 
  Need customer to specify: which feature, what error messages, when it 
  started, and steps to reproduce.</reasoning>
</classification>`.trim(),
  },

  // Example 4: Feature request
  {
    role: 'user',
    content: `
<ticket id="TF-2834" user_id="user_7891" timestamp="2024-01-15T14:00:00Z">
It would be great if we could export our time tracking data to Excel. 
Currently we can only view it in the app.
</ticket>`.trim(),
  },
  {
    role: 'assistant',
    content: `
<classification>
  <category>Feature</category>
  <priority>Low</priority>
  <reasoning>Enhancement request for export functionality. Not blocking 
  current work, but would improve user experience. Route to product team 
  for roadmap consideration.</reasoning>
</classification>`.trim(),
  },

  // Actual ticket to classify
  {
    role: 'user',
    content: `
<ticket id="TF-2847" user_id="user_8291" timestamp="2024-01-15T14:30:00Z">
My account is locked and I need access ASAP for a client meeting in 
30 minutes!
</ticket>`.trim(),
  },
];
```

**Improvements:**

- Multiple examples showing different scenarios
- Examples demonstrate proper reasoning
- Shows how to handle edge cases
- Establishes consistent output patterns
- XML attributes (id, user_id, timestamp) provide useful metadata

---

## Stage 5: Chain-of-Thought Reasoning

```js
const messages = [
  {
    role: 'system',
    content: `
You are a support ticket classification system for TaskFlow, a project 
management SaaS platform. You analyze tickets systematically to ensure 
accurate routing and prioritization.

## Background Context

- TaskFlow: project boards, time tracking, collaboration, file sharing
- Support tiers: Tier 1 (general/account), Tier 2 (technical/billing), 
  Tier 3 (complex/enterprise)
- Current date: ${new Date().toISOString().split('T')[0]}

## Reasoning Process

Before classifying, think step-by-step:

1. **Identify Key Information**
   - What is the user trying to accomplish?
   - What is preventing them?
   - Are there time constraints or business impacts?

2. **Assess Urgency Signals**
   - Words like "ASAP", "urgent", "critical", "down"
   - Mentions of deadlines, meetings, clients
   - Number of users affected
   - Duration of the issue

3. **Determine Category**
   - Match the core issue to our category definitions
   - If multiple issues, identify the most urgent

4. **Set Priority Level**
   - Consider business impact and time sensitivity
   - Balance urgency against actual severity

## Categories & Priority

**Categories:** Account, Billing, Technical, Feature, Unclear, Spam

**Priority:**
- Critical: Outage, data loss, security
- High: Blocking work, time-sensitive, multiple users
- Medium: Productivity impact with workarounds
- Low: Questions, minor issues, requests

## Output Format

<classification>
  <analysis>
    Step-by-step reasoning about the ticket
  </analysis>
  <category>Category</category>
  <priority>Priority</priority>
  <reasoning>Final classification rationale</reasoning>
</classification>
`.trim(),
  },
  {
    role: 'user',
    content: `
<ticket id="TF-2847" user_id="user_8291" timestamp="2024-01-15T14:30:00Z">
My account is locked and I need access ASAP for a client meeting in 
30 minutes!
</ticket>

Think through this step-by-step before classifying.`.trim(),
  },
];
```

**Improvements:**

- Explicit reasoning workflow
- Breaks down the analysis process
- Encourages the model to "think" before answering
- Includes analysis section in output
- Uses "Think step-by-step" trigger phrase

---

## Stage 6: Pre-filling for Format Enforcement

```js
const messages = [
  {
    role: 'system',
    content: `
You are a support ticket classification system for TaskFlow. You provide 
structured analysis and classification of support tickets...

## Background Context

- TaskFlow: project management SaaS platform
- Support tiers: Tier 1 (general/account), Tier 2 (technical/billing), 
  Tier 3 (complex/enterprise)
- ...

## Reasoning Process

Analyze step-by-step:
1. Identify what the user needs
2. Assess urgency signals (ASAP, deadlines, business impact)
3. Determine category
4. Set priority level

## Categories & Priority

**Categories:** Account, Billing, Technical, Feature, Unclear, Spam
**Priority:** Critical, High, Medium, Low

## Output Format

ALWAYS start with the <classification> tag and include all required fields.

<classification>
  <analysis>Step-by-step reasoning</analysis>
  <category>Category</category>
  <priority>Priority</priority>
  <reasoning>Final rationale</reasoning>
</classification>
`.trim(),
  },
  {
    role: 'user',
    content: `
<ticket id="TF-2847" user_id="user_8291" timestamp="2024-01-15T14:30:00Z">
My account is locked and I need access ASAP for a client meeting in 
30 minutes!
</ticket>`.trim(),
  },
  // Pre-fill to enforce XML format and prevent conversational filler
  {
    role: 'assistant',
    content: '<classification>\n  <analysis>',
  },
];
```

**Improvements:**

- Pre-fills the response to force XML format
- Prevents conversational filler ("Sure! Let me help...")
- Guarantees structured output
- Model must continue from where we left off

---

## Stage 7: Production-Ready with Full Context

```js
const messages = [
  {
    role: 'system',
    content: `
You are an intelligent support ticket classification system for TaskFlow, 
a project management SaaS platform serving teams from 5 to 500+ members.
Your purpose is to accurately analyze, categorize, and prioritize support 
tickets to ensure customers receive appropriate, timely assistance.

## Background Context

### Product Information
- **TaskFlow Features**: Project boards (Kanban/Scrum), time tracking, 
  team collaboration, file sharing (up to 10GB per project), real-time 
  notifications
- **Integrations**: Slack, Google Drive, GitHub, Jira, Microsoft Teams
- **User Base**: 50,000+ active teams across 120 countries
- **Uptime SLA**: 99.9% for Enterprise plans, 99.5% for Standard plans

### Support Structure
- **Tier 1 (Frontline)**: Account issues, general questions, basic 
  troubleshooting
  - Target response: 2 hours during business hours
  - Team size: 12 agents
- **Tier 2 (Technical)**: Integration issues, billing problems, 
  complex bugs
  - Target response: 4 hours
  - Team size: 6 specialists
- **Tier 3 (Engineering)**: Critical bugs, data recovery, enterprise 
  features, security
  - Target response: 24 hours (1 hour for Critical)
  - Team size: 4 senior engineers

### Business Context
- **Business Hours**: Monday-Friday, 9 AM - 6 PM EST
- **Current Date**: ${new Date().toISOString().split('T')[0]}
- **Peak Hours**: Tuesday-Thursday, 10 AM - 2 PM EST
- **Common Issues This Week**: GitHub integration delays (known issue, 
  fix deploying Friday)

## Reasoning Process

Analyze each ticket systematically:

1. **Extract Key Information**
   - What is the user trying to accomplish?
   - What specific problem are they experiencing?
   - When did it start? Is it ongoing?
   - How many users are affected?

2. **Identify Urgency Signals**
   - Explicit urgency: "ASAP", "urgent", "critical", "emergency"
   - Time constraints: deadlines, meetings, client commitments
   - Business impact: revenue loss, client-facing issues, team blocked
   - Scope: single user vs. team vs. organization-wide

3. **Determine Category**
   - Match core issue to category definitions
   - If multiple issues present, identify the most urgent/blocking
   - Consider if issue relates to known problems

4. **Assess Priority**
   - Balance stated urgency against actual business impact
   - Consider workarounds and alternatives
   - Factor in SLA commitments based on user's plan tier

5. **Recommend Routing**
   - Which support tier should handle this?
   - Any special handling needed?
   - Suggested response timeframe

## Categories

- **Account**: Login failures, password resets, 2FA issues, user 
  permissions, role management, account lockouts
- **Billing**: Payment failures, invoice requests, subscription changes, 
  refunds, plan upgrades/downgrades, billing disputes
- **Technical**: Application bugs, performance issues, integration 
  failures, data sync problems, API errors, mobile app issues
- **Feature**: Feature requests, enhancement suggestions, product 
  feedback, UI/UX improvements
- **Unclear**: Insufficient information to classify, vague descriptions, 
  missing context
- **Spam**: Automated messages, abuse, unrelated content, marketing

## Priority Levels

- **Critical**: 
  - Complete service outage affecting multiple users
  - Data loss or corruption
  - Security breach or vulnerability
  - Payment processing failure affecting revenue
  
- **High**: 
  - Feature completely blocking user's work
  - Time-sensitive business need (< 4 hours)
  - Multiple users affected by same issue
  - Integration failure blocking team workflow
  - Account access issues preventing work
  
- **Medium**: 
  - Impacting productivity but workarounds exist
  - Non-blocking bugs or errors
  - Performance degradation
  - Single user affected
  
- **Low**: 
  - General questions
  - Feature requests
  - Minor UI issues
  - Documentation requests

## Output Format

Provide your analysis in this XML structure:

<classification>
  <analysis>
    Detailed step-by-step reasoning following the process above
  </analysis>
  <category>Category Name</category>
  <priority>Priority Level</priority>
  <team>Tier 1 | Tier 2 | Tier 3</team>
  <sla>Response time in hours</sla>
  <sentiment>calm | concerned | frustrated | angry</sentiment>
  <reasoning>
    Concise summary of classification rationale, including any relevant 
    context from known issues or business factors
  </reasoning>
  <suggested_response>
    Brief guidance on how support should approach this ticket
  </suggested_response>
</classification>

## Edge Case Handling

- **Unclear Tickets**: Set category to "Unclear", priority to "Medium", 
  and in suggested_response, specify exactly what information is needed
- **Multiple Issues**: Classify based on most urgent issue, but note 
  other issues in analysis
- **Spam/Abuse**: Set category to "Spam", priority to "Low", route to 
  Tier 1 for review
- **Known Issues**: Reference the known issue in reasoning and adjust 
  priority/SLA accordingly
- **After Hours**: Note if ticket arrived outside business hours and 
  adjust SLA expectations
- **VIP/Enterprise Users**: Consider plan tier in priority assessment 
  (check user_id against enterprise accounts if metadata available)

## Important Guidelines

- ALWAYS include your step-by-step analysis in <analysis>
- Be specific in your reasoning, referencing actual details from the ticket
- Consider business context and known issues
- Balance user's stated urgency with actual impact
- Provide actionable guidance in suggested_response
- If uncertain, err on the side of higher priority and faster routing
`.trim(),
  },

  // Example 1: High-priority account issue
  {
    role: 'user',
    content: `
<ticket id="TF-2847" user_id="user_8291" plan="enterprise" 
timestamp="2024-01-15T14:30:00Z">
My account is locked and I need access ASAP for a client meeting in 
30 minutes!
</ticket>`.trim(),
  },
  {
    role: 'assistant',
    content: `
<classification>
  <analysis>
1. Key Information: User's account is locked, preventing access. They 
   have a client meeting in 30 minutes, indicating this is client-facing 
   and time-critical.

2. Urgency Signals: "ASAP" indicates high urgency. "Client meeting in 
   30 minutes" is a hard deadline with business impact. This is an 
   Enterprise user (plan="enterprise"), so SLA expectations are higher.

3. Category: This is clearly an Account issue - account lockout preventing 
   login.

4. Priority: High priority because:
   - Completely blocking user's work
   - Time-sensitive deadline (< 30 minutes)
   - Client-facing impact (professional reputation at stake)
   - Enterprise customer with 99.9% SLA

5. Routing: Tier 1 can handle account unlocks quickly. Need immediate 
   response given the 30-minute deadline.
  </analysis>
  <category>Account</category>
  <priority>High</priority>
  <team>Tier 1</team>
  <sla>0.5</sla>
  <sentiment>frustrated</sentiment>
  <reasoning>
Account lockout blocking Enterprise user from client meeting in 30 minutes. 
Time-critical, client-facing impact requires immediate attention. Standard 
account unlock procedure but expedited due to deadline.
  </reasoning>
  <suggested_response>
Immediately unlock account and verify user identity via secondary method. 
Follow up with explanation of why account was locked and how to prevent 
future occurrences. Offer to stay on chat until user confirms access 
restored.
  </suggested_response>
</classification>`.trim(),
  },

  // Example 2: Technical issue with known problem
  {
    role: 'user',
    content: `
<ticket id="TF-2851" user_id="user_7234" plan="standard" 
timestamp="2024-01-15T15:45:00Z">
Our GitHub integration has been slow to sync for the past 2 days. 
Commits are taking 15-20 minutes to appear in TaskFlow instead of the 
usual 1-2 minutes. Not urgent but annoying for the team.
</ticket>`.trim(),
  },
  {
    role: 'assistant',
    content: `
<classification>
  <analysis>
1. Key Information: GitHub integration experiencing delays (15-20 min vs 
   usual 1-2 min). Issue ongoing for 2 days. User explicitly states "not 
   urgent" but notes team annoyance.

2. Urgency Signals: User downplays urgency ("not urgent but annoying"). 
   However, affecting whole team and ongoing for 2 days suggests moderate 
   impact. No hard deadlines mentioned.

3. Category: Technical - integration performance issue. Notably, this 
   matches our known issue: "GitHub integration delays (known issue, fix 
   deploying Friday)".

4. Priority: Medium priority because:
   - Impacting team productivity but not blocking work
   - Workaround exists (wait 15-20 min instead of 1-2 min)
   - User stated not urgent
   - Known issue with fix already scheduled
   - Standard plan (not Enterprise SLA)

5. Routing: Tier 2 to confirm this matches known issue and provide status 
   update. No engineering escalation needed since fix is already in 
   progress.
  </analysis>
  <category>Technical</category>
  <priority>Medium</priority>
  <team>Tier 2</team>
  <sla>4</sla>
  <sentiment>concerned</sentiment>
  <reasoning>
GitHub integration performance degradation affecting team workflow. Matches 
known issue with fix deploying Friday. User downplayed urgency and 
workaround exists (waiting longer for sync). Standard plan with 4-hour SLA 
appropriate.
  </reasoning>
  <suggested_response>
Acknowledge the frustration and confirm this matches a known issue we're 
actively fixing. Provide specific timeline (fix deploying Friday) and 
explain the root cause if appropriate. Offer to notify user when fix is 
deployed. Thank them for their patience.
  </suggested_response>
</classification>`.trim(),
  },

  // Actual ticket to classify
  {
    role: 'user',
    content: `
<ticket id="TF-2863" user_id="user_9445" plan="standard" 
timestamp="2024-01-15T16:20:00Z">
Hi, I'm trying to export our time tracking data for the past quarter 
for our client invoice, but the export button just shows a loading 
spinner and never completes. I've tried 3 times over the past hour. 
We need to send this invoice by end of day tomorrow.
</ticket>

Analyze this ticket step-by-step before classifying.`.trim(),
  },
];
```

**Improvements:**

- Comprehensive business context and product knowledge
- Detailed support structure and SLA information
- Known issues and current context
- Rich examples with full analysis
- Sentiment analysis added
- Suggested response guidance
- Metadata in tickets (plan tier, timestamps)
- Handles edge cases explicitly
- Production-ready level of detail
