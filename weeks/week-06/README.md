# Week 6 - Extending LLM Abilities with Tool Calls

## Overview

- Introduction to Tool/Function Calling: the ReAct (Reason + Act) Pattern
- Enabling LLMs to interact with external systems and data sources
- Moving beyond static knowledge to dynamic information retrieval and action to "ground" responses in real data (e.g., web search, database lookup, API calls)
- How LLMs decide to call a tool based on the prompt
- Requirements for SDKs and APIs on the format of tool/function specifications (e.g., JSON Schema-like descriptions).
- Receiving structured data from LLMs to invoke tools
- Returning tool execution results back to the LLM for further processing.
- Designing effective prompts to guide proper tool use, parallel tool calls, and multi-step tool calling
- Handling errors and unexpected outcomes from tool calls.

## From Structured Output to Tool Calls

Building on our understanding of **Structured Outputs** from [Week 5](../week-05/README.md), we now explore how LLMs can move beyond **static** knowledge, learned through training, in order to integrate **dynamic** data through interaction with the real world. Structured Outputs allowed us to move from non-deterministic response formats to reliable, type-safe outputs. This let us connect LLM responses into applications programmatically. Now we're going to add **Tool Calls** (also known as **Function Calling**) on top of our use of Structured Outputs. With Tool Calls, we take the concept of structured outputs further, enabling LLMs to take actions: querying databases, calling APIs, performing calculations, running code, and accessing real-time information.

> [!NOTE]
> Throughout this document and across the web, when people talk about "Tool Calls" they will sometimes refer to **Tools** and other times **Functions**. Both terms are correct, and refer to a process that takes an **input**, performs some action on it, before returning an **output**. We will also encounter some LLM providers referring to **built-in tools** (e.g., the [web search](https://openrouter.ai/docs/guides/features/plugins/web-search) feature on OpenRouter) vs. user-defined **functions**.

## Introduction to Tool/Function Calling

LLMs are **prediction engines** trained on static datasets. Their knowledge is circumscribed by the scale and scope of their training data, which is one of the reasons that LLM providers are so hungry to get more data from users that can be used to train newer models. As a result, an LLM is incapable of **learning** new facts, and talking to an LLM is always a [conversation with the past](https://github.com/HaoooWang/llm-knowledge-cutoff-dates).

When you ask a model, _"What's the weather in Toronto right now?"_, it may respond with a realistic sounding answer; but since the model can't actually check the weather, the response is only ever going to be _plausible-sounding_ and based on patterns learned during training (i.e., the weather in Toronto during Jan is cold, hot in August). This is a fundamental limitation of LLMs, and means that they:

- Don't know current information (stock prices, weather, news, today's date)
- Can't access private data (your database, files, APIs)
- Can't take actions (send emails, create calendar events, make purchases)

Many users of LLM-based apps express frustration when a model can't answer a "simple" question, which requires access to the real world in order to get right. The problem is made worse because LLMs will always try to respond anyway, even if it makes no sense or contains incorrect information.

> [!TIP]
> Recent LLMs do a better job of this, with system prompts including instructions to have the model respond with statements like "I don't have access to real-time information, including current weather conditions" instead of making up facts. This approach is a good idea for avoiding confident but incorrect responses in your apps.

**Tool calling** provides a way to overcome this limitation by allowing LLMs to request that _external functions_ (i.e., tools) be executed _on their behalf_. Instead of hallucinating an answer, the LLM is given agency:

- User: _"What's the weather in Toronto?"_
- Assistant: _"I need to call the `get_weather` tool with the parameter `city: 'Toronto'`"_
- _...wait for data to be returned and feed it back to the assistant..._
- Assistant, _"The weather is currently..."_ with information grounded in the actual data

> [!NOTE]
> It's worth repeating that LLMs **don't have access to tools** and **don't call tools themselves**. Despite the name "tool calling," LLMs are statistical engines, not entities in the real world. Instead, an LLM _requests_ that a tool _be called on its behalf_, and the resulting data is then _fed back in_ to inform the response. The result of the tool call (e.g., its output) becomes part of the LLM's **context**.

### The ReAct Pattern: Reason + Act

The ideas that led to tool calling came from the paper, ["ReAct: Synergizing Reasoning and Acting in Language Models" (2022)](https://arxiv.org/abs/2210.03629). Specifically, it introduced the **ReAct (Reasoning and Acting)** pattern, which interleaves reasoning and action in the same conversation:

1. **Reasoning**: The LLM analyzes the user's request and determines what information or actions are needed
2. **Acting**: The LLM requests specific tool calls with appropriate parameters
3. **Observing**: The tool executes, and its results are added to the context
4. **Reasoning**: The LLM leverages these results in order to continue reasoning
5. **Responding**: The LLM provides a final answer that is grounded in real data

This creates a **loop** where the LLM can break down complex tasks into steps, gather information **dynamically**, and provide accurate, up-to-date responses that incorporate knowledge outside the training data and prompt context.

#### Example: Weather Query

```mermaid
sequenceDiagram
    participant User
    participant LLM
    participant WeatherAPI

    User->>LLM: What's the weather in Toronto?
    Note over LLM: Reasoning: I need current weather data
    LLM->>User: [Act: Tool Call Request]<br/>get_weather(city: "Toronto")
    User->>WeatherAPI: HTTP GET /weather?city=Toronto
    WeatherAPI->>User: {"temp": 22, "condition": "sunny"}
    User->>LLM: [Tool Call Result - update context]<br/>{"temp": 22, "condition": "sunny"}
    Note over LLM: Reasoning: I can now answer accurately
    LLM->>User: It's currently 22°C and sunny in Toronto.
```

### From Structured Outputs to Tool Calls

To get to Tool Calls we need Structured Outputs. In [Week 5](../week-05/README.md) we learned that Structured Outputs use [JSON Schema](https://json-schema.org/) to describe the format that the LLM must use when responding. In order to get an LLM to produce a response in a specific format, we begin by defining a **schema** in code, which includes the shape, names, and types of the data's properties. An LLM provider then uses this schema in its inference engine to alter the probabilities used by the model in order to force decisions that lead to a response in the correct JSON structure.

Tool calling builds directly on this foundation: **tool calls are structured outputs with a specific purpose**. With structured outputs, the LLM has the ability to form a response in a specific JSON structure. Tool calling then uses this ability to allow the LLM to describe a function invocation as a structured output response.

Instead of the LLM returning structured data for **display**, the formatted data it returns indicates a particular **function** to call, along with the particular **parameters** to use as input. A tool call is an _intent_ to perform some action in the world: _"please do this for me..."_.

The function itself is always **external to the LLM** and called by the "user" (i.e., by the app calling the LLM's API) instead of the "assistant". The parameters defined in the LLM's request are fed into the function, which can do anything that is possible with software (i.e., functions are not limited in the same way as LLMs).

Furthermore, the execution of a function can take any amount of time to complete: instantly, minutes, hours, or days. LLM interactions are asynchronous by design and turn-based. The LLM doesn't **block** on the the tool-call result: when the tool-call output is ready, it is returned in a suitable format (e.g., typically text) to the LLM as part of the context of a subsequent chat completion. In this way, an assistant can alternate between reasoning and acting in a chain (i.e., multiple tool calls can happen back-to-back) until such time as enough information is gathered that a final answer is possible.

## How Tool Calling Works

At a high level, the tool call flow involves a number of steps:

1. User prompts the model, and includes **definitions of available tools** that the model either _could_ or _should_ call
2. The assistant **reasons** through the prompt, and decides whether it can respond or needs to call a tool (or tools)
3. If a tool call is required, the assistant **acts** by returning a **structured response** (JSON) with the **name of the tool** and the **input parameters** to use
4. The user (i.e., app) receives the **tool call request** from the model, along with data to use
5. The user (i.e., app) executes the tool(s) **on behalf of the model**, using the provided input data
6. The **tool result** is fed back into the model as **additional context**
7. Goto Step 2 and repeat until a final response is possible...
8. Assistant responds with a final answer, grounded in the additional tool context

### 1. Defining Available Tools

Tool use begins by telling a model that it has access to some abstract piece of functionality, and the necessary input parameters required to invoke it. In some ways, LLM tool definitions are like C/C++ Header files, which declare the existence of, and type signature of functions; but don't declare the actual implementation. Consider this C++ header file:

```cpp
#ifndef WEATHER_TOOL_H
#define WEATHER_TOOL_H

#include <string>

enum class TemperatureUnit {
    Celsius,
    Fahrenheit
};

/**
 * Get the current weather for a specific city.
 *
 * @param city The city name, e.g., 'Toronto' or 'New York'
 * @param units Temperature units (Optional, defaults to Celsius)
 * @return A string description of the weather.
 */
std::string get_weather(const std::string& city,
                        TemperatureUnit units = TemperatureUnit::Celsius);

#endif // WEATHER_TOOL_H
```

Here the header file indicates the requirements for calling a `get_weather` function, including the necessary input parameters, their types, and what is required vs. optional. We can now use `get_weather` in our program **without knowing its implementation**.

The same is true of LLM tool calls. Before the model can use a tool, we must tell it what the tool is named and how to invoke it; that is, which **parameters** to pass as input. This is done by providing **tool specifications** in a JSON Schema format. Consider the `get_weather` tool as described to an LLM:

```js
const tools = [
  {
    type: 'function',
    name: 'get_weather',
    description: 'Get the current weather for a specific city',
    parameters: {
      type: 'object',
      properties: {
        city: {
          type: 'string',
          description: "The city name, e.g., 'Toronto' or 'New York'",
        },
        units: {
          type: 'string',
          enum: ['celsius', 'fahrenheit'],
          description: 'Temperature units (defaults to celsius)',
        },
      },
      required: ['city'],
      additionalProperties: false,
    },
    strict: true,
  },
  // Define more tools as necessary...
];
```

Notice the familiar structure:

- `name`: The function identifier
- `description`: Helps the LLM understand **when** to use this tool (i.e., prompting)
- `parameters`: A JSON Schema defining the function's arguments, typically expressed as an `Object`
- `strict`: Whether the model must follow the parameter schema exactly or not (defaults to `false`)

> [!TIP]
> As with JSON Schema, the `description` fields are crucial, since they act as prompts that guide the LLM's decision-making about when and how to use each tool.

> [!NOTE]
> There is a practical upper-bound on the number of tools that an LLM can successfully manage. The specific number is always changing, but consider something between 5-10 as a good limit, with no more than 20. Beyond this, models struggle to pick between tools effectively. Also, as we'll discuss later in the course, the best way to provide maximum flexibility with fewer tools is to make your tools more general purpose.

### 2. Making a Request with Tools

When we prompt the LLM, we now include our additional tool definition as part of the chat completion:

```js
const response = await openai.chat.completions.create({
  model: "gpt-5",
  messages: [
    { role: "user", content: "What's the weather in Toronto?" }
  ],
  // Define the list of tools available to the model (we only have one, currently)
  tools: [
    {
      type: "function",
      name: "get_weather",
      description: "Get the current weather for a specific city",
      parameters: {
        type: "object",
        properties: {
          city: {
            type: "string",
            description: "The city name, e.g., 'Toronto' or 'New York'"
          },
          units: {
            type: "string",
            enum: ["celsius", "fahrenheit"],
            description: "Temperature units (defaults to celsius)"
          }
        },
        // The `city` is required, but `units` is optional
        required: ["city"],
        additionalProperties: false
      }
      strict: true
    }
  ],
  // Let the LLM decide whether to use a tool
  tool_choice: "auto"
});
```

The `tool_choice` parameter is an extra instruction to the LLM about how it should view the tool list:

- `"auto"`: LLM decides whether to call tools, and which one(s) to call (default)
- `"none"`: Never call tools
- `"required"`: Must call a specific tool, `{type: "function", function: {name: "get_weather"}}`

> [!NOTE]
> The example above used a raw JSON Schema, but below we'll look at simpler ways to define our tools using Zod and Pydantic.

### 3. Receiving Tool Call Requests

Depending on the `tool_choice` value, the LLM may or may not decide to call a tool. This preference is largely determined by the reasoning capabilities and post-training, reinforcement learning in the model. Some models are excellent at instruction following and reasoning with tools; others are totally useless (see the [Berkeley Function-Calling Leaderboard](https://gorilla.cs.berkeley.edu/leaderboard.html)). If the LLM does decide a tool is needed, its response will contain a `tool_calls` list instead of regular `content`:

```js
const message = response.choices[0].message;

if (message.tool_calls) {
  // LLM wants to call one or more tools...
}
```

The `tool_calls` themselves are formatted as a list of objects defining each function to call, along with its arguments. For example:

```js
[
  {
    id: 'call_abc123',
    type: 'function',
    function: {
      name: 'get_weather',
      arguments: '{"city": "Toronto", "units": "celsius"}',
    },
  },
];
```

Notice a few key features:

- `id`: A unique identifier for this tool call, which we'll reference when returning results
- `function.name`: The particular tool to execute, (hopefully) matching the names from our `tools` definition. LLMs can hallucinate function names, so don't assume.
- `function.arguments`: A JSON **string** containing the input parameters, matching the our tool's parameter schema

> [!WARNING]
> The `arguments` field is a **JSON string**, not a parsed object. You must parse it before use.

### 4. Executing the Tool

As we've discussed previously, the LLM doesn't execute any tools, **you do**. Your application is responsible for:

1. Parsing the tool call request to obtain the function **name** and **parameters**
2. Executing the appropriate function with the given input
3. Handling both success and error cases, and returning the result to the LLM in a format it can use (i.e., you may need to post-process data into an LLM friendly form)

```js
// Define the actual function that will be invoked on the the LLM's behalf
async function getWeather(city: string, units: "celsius" | "fahrenheit") {
  // In a production system we would call an external weather API.
  // For demonstration purposes, we hard-code a value to return
  const temperature = units === 'celsius' ? 22 : 71.6;
  return {
      city,
      temperature,
      condition: "sunny",
      humidity: 65
    };
}

// Parse the tool call request
const toolCall = message.tool_calls[0];
const functionName = toolCall.function.name;
const arguments = JSON.parse(toolCall.function.arguments);

// Execute the correct function
if(functionName === 'get_weather') {
  const weatherData = await getWeather(arguments.city, arguments.units);
  // Returns: { temp: 22, condition: "sunny", humidity: 65 }
  const weatherDataText = JSON.stringify(weatherData);
} else {
  // No such function, the model has hallucinated...
}
```

A tool call to a function like `get_weather` is what **grounds** the model's response in the real world, connecting the LLM to a data source, API, database, or any other external system. Instead of guessing, we now fill the knowledge gap.

### 5. Returning Tool Results

After executing the tool on behalf of the LLM, we need to send the result back by adding additional messages to the conversation (i.e., more context):

```js
// Continue the conversation with the tool result
const finalResponse = await openai.chat.completions.create({
  model: 'gpt-5',
  // Add a tool result message to the list of existing messages, and reference the tool call by id
  messages: messages.concat({
    role: 'tool',
    tool_call_id: toolCall.id,
    // Turn the weatherData into a form the model can consume (text):
    content: JSON.stringify(weatherData),
  }),
});

console.log(finalResponse.choices[0].message.content);
// "It's currently 22°C and sunny in Toronto, with 65% humidity."
```

The chat has flowed through several turns:

1. **User message**: Original prompt
2. **Assistant message**: Tool call request
3. **Tool message**: Tool execution results
4. **Assistant message**: Final answer using the tool results

## Complete Tool Calling Example

Let's build a more complete example with multiple tools, this time using Python and Pydantic:

```python
# pip install openai pydantic

import json
import os
from pydantic import BaseModel, Field
import openai
from openai import OpenAI

client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ.get("OPENROUTER_API_KEY")
)

# Define Tools using Pydantic models
class GetHotelPrice(BaseModel):
    """
    Get the average price of a hotel for a specific city.
    Returns the price in the LOCAL currency of that city.
    """
    city: str = Field(..., description="The name of the city (e.g. Tokyo)")

class GetExchangeRate(BaseModel):
    """
    Get the current exchange rate between two currencies, defaulting to CAD.
    """
    base_currency: str = Field(..., description="Currency to convert FROM")
    target_currency: str = Field("CAD", description="Currency to convert TO")

# Implement Tool Logic ---
def get_hotel_price(city: str):
    """Returns current hotel price in local currency."""
    print(f"   🏨 Checking database for {city}...")

    # We would use a database or API query for this in production...
    data = {
        "tokyo": {"price": 30000, "currency": "JPY"},
        "paris": {"price": 250, "currency": "EUR"},
        "london": {"price": 200, "currency": "GBP"},
        "toronto": {"price": 300, "currency": "CAD"},
    }
    return data.get(city.lower(), {"error": "City not found"})

def get_exchange_rate(base_currency: str, target_currency: str):
    """Returns conversion rates to CAD."""
    print(f"   💱 Checking rate: {base_currency} -> {target_currency}...")

    # Mock rates relative to CAD for simplicity
    # 1 Unit of Base = X Units of CAD
    rates_to_cad = {
        "JPY": 0.009,
        "EUR": 1.50,
        "GBP": 1.75,
        "USD": 1.35,
        "CAD": 1.0
    }

    if target_currency == "CAD" and base_currency in rates_to_cad:
        return {"rate": rates_to_cad[base_currency]}

    return {"error": "Currency conversion not supported"}


# Map Pydantic model names to actual Python functions
function_map = {
    "GetHotelPrice": get_hotel_price,
    "GetExchangeRate": get_exchange_rate
}


def run_conversation(user_message):
    messages = [
        {
            "role": "system",
            "content": (
                "You are an assistant for a Canadian travel app. "
                "Use the `GetHotelPrice` tool to find current hotel prices for a given city. "
                "Users expect all financial answers in Canadian Dollars (CAD). "
                "If data is in another currency, use the `GetExchangeRate` tool."
            )
        },
        {
          "role": "user",
          "content": user_message
        }
    ]

    # Define tools list using the Pydantic helper
    tools = [
        openai.pydantic_function_tool(GetHotelPrice),
        openai.pydantic_function_tool(GetExchangeRate),
    ]

    # As long as there are tool calls, keep processing until done
    while True:
        response = client.chat.completions.create(
            model="gpt-5",
            messages=messages,
            tools=tools,
        )

        message = response.choices[0].message
        messages.append(message)

        if not message.tool_calls:
            # No more tools needed, return final answer
            return message.content

        # Process tool call(s) and continue
        for tool_call in message.tool_calls:
            # The function name matches the Pydantic Class Name
            fn_name = tool_call.function.name

            # Parse arguments using the Pydantic model to validate immediately
            try:
                args_json = json.loads(tool_call.function.arguments)
                if fn_name == "GetHotelPrice":
                    validated_args = GetHotelPrice(**args_json)
                    result = get_hotel_price(validated_args.city)
                elif fn_name == "GetExchangeRate":
                    validated_args = GetExchangeRate(**args_json)
                    result = get_exchange_rate(
                        validated_args.base_currency,
                        validated_args.target_currency
                    )
                else:
                    result = {"error": "Unknown tool"}
            except Exception as e:
                result = {"error": str(e)}

            # Feed result back to LLM
            messages.append({
                "role": "tool",
                "tool_call_id": tool_call.id,
                "content": json.dumps(result)
            })

if __name__ == "__main__":
    prompt = "How much is a hotel in Tokyo?"
    print(f"User: {prompt}\n")

    answer = run_conversation(prompt)
    print(f"\nFinal Answer: {answer}")
```

This will result in something like:

```text
User: How much is a hotel in Tokyo?

   🏨 Checking database for Tokyo...
   💱 Checking rate: JPY -> CAD...

Final Answer: About CAD 270 per night on average. That’s based on a local average of ¥30,000 and an exchange rate of 1 JPY ≈ 0.009 CAD. Prices vary by season and neighborhood.
```

## Designing Effective Tool Specifications

The quality of your tool specifications and your prompt instructions, directly impact how well the LLM does at using them. Here are some best practices for doing both effectively,

### 1. Write Clear, Specific Names and Descriptions

Think of the `name` and `description` as a prompt that guides the LLM's decision-making. The `name` you choose should be as clear as possible, and help to indicate what the tool does. Similarly, the `description` should help the LLM understand when and how to call the tool:

```js
❌ Bad:
{
  name: "find",
  description: "Search for stuff"
}

✅ Good:
{
  name: "search_products",
  description: "Search the product catalog by name, category, or SKU. " +
               "Use this when users ask about product availability, " +
               "pricing, or specifications. Returns up to 10 matching products."
}
```

### 2. Use Descriptive Parameter Names and Descriptions

Similarly, use every parameter name and description as a chance to better guide the LLM on their proper use:

```js
❌ Bad:
{
  parameters: {
    type: "object",
    properties: {
      q: { type: "string" },
      n: { type: "number" }
    }
  }
}

✅ Good:
{
  parameters: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description: "Search query (product name, category, or SKU)"
      },
      max_results: {
        type: "number",
        description: "Maximum number of results to return (1-50)",
        minimum: 1,
        maximum: 50
      }
    }
  }
}
```

### 3. Provide Examples in Descriptions

You can also include examples, defaults, and other guidance in the descriptions:

```js
{
  name: "create_calendar_event",
  description: "Create a new calendar event. The date should be in " +
               "ISO 8601 format (e.g., '2024-03-15T14:30:00Z'). " +
               "Duration is in minutes.",
  parameters: {
    type: "object",
    properties: {
      title: {
        type: "string",
        description: "Event title, e.g., 'Team Meeting' or 'Lunch with Alice'"
      },
      start_time: {
        type: "string",
        description: "Start time in ISO 8601 format, e.g., '2024-03-15T14:30:00Z'"
      },
      duration_minutes: {
        type: "number",
        description: "Event duration in minutes, e.g., 30, 60, 90 (default: 30)"
      }
    },
    required: ["title", "start_time"]
  }
}
```

### 4. Use Enums for Limited Choices

When the LLM needs to pick among a set of values, use an enumeration:

```js
{
  name: "set_temperature",
  parameters: {
    type: "object",
    properties: {
      room: {
        type: "string",
        enum: ["living_room", "bedroom", "kitchen", "bathroom"],
        description: "Which room to adjust"
      },
      temperature: {
        type: "number",
        minimum: 15,
        maximum: 30,
        description: "Target temperature in Celsius (15-30)"
      }
    }
  }
}
```

### 5. Avoid Unnecessary Arguments and Function Chaining or Sequences

As much as possible, make it **easy** for the LLM to call your tool successfully.

For example, if your app already knows key information (e.g, the logged in username, a product id, etc.) don't require the LLM to include it in the parameters. This is one more thing the LLM can get wrong, and it's better to automate as much as you can in code.

If every session with the model **always** requires certain tools to be called, they probably shouldn't be tools but a normal flow of your application. Prior to sending the initial chat completion to the LLM, call your functions to collect the necessary data, and include it in the prompt. Doing so reduces latency (the model already has the info it will need), and you eliminate the problem of the LLM deciding _not_ to call your function.

Similarly, resist the urge to over-engineer your tools. Instead of writing tools that the LLM must call in a particular sequence, or pass data from one tool to the next, combine things into a single function that avoids the need to understand ordering. Pass the data in sequence through your app's call stack, but don't expect the LLM to do this. This can feel counter-intuitive, when you've been taught to write small, focused functions with limited scope.

```python
def get_user_id_by_email(email: str):
    """Tool 1: Look up a user's internal ID."""
    # Mock DB lookup
    if email == "alice@example.com":
        return 100134
    return None

def get_latest_order_id(user_id: int):
    """Tool 2: Find the most recent order for a user ID."""
    # Mock DB lookup
    if user_id == 100134:
        return "ORD-8812"
    return None

def get_shipping_status(order_id: str):
    """Tool 3: Get the status string for a specific order ID."""
    # Mock DB lookup
    if order_id == "ORD-8812":
        return "Shipped - Arriving Tuesday"
    return "Unknown Order"
```

This approach feels right from a software engineering point of view. However, the LLM is going to have to mange three separate tool calls, do them in the right order, and understand how to pass outputs as inputs correctly.

A better approach would be to create a higher-level "Facade" or "Wrapper" tool. The LLM calls _one_ function, and your code handles the dependency chain internally.

```python
def get_order_status_by_email(email: str):
    """
    Single Tool: Gets the shipping status for the latest order
    associated with an email address.
    """
    # 1. Your code handles the logic flow internally
    user_id = get_user_id_by_email(email)
    if not user_id:
        return "User not found"

    order_id = get_latest_order_id(user_id)
    if not order_id:
        return "No recent orders"

    # 2. Return the final result to the LLM
    return get_shipping_status(order_id)
```

By wrapping these three steps into a single tool, you save tokens, reduce latency (1 round trip vs 3), and eliminate the risk of the LLM struggling to call your functions in the right order.

### 6. Make Required vs. Optional Clear

Help the model to do the right thing choosing parameter values to pass to your tool, and needing to understand what is required and what is optional.

```js
{
  parameters: {
    type: "object",
    properties: {
      city: {
        type: "string",
        description: "City name (required)"
      },
      country: {
        type: "string",
        description: "Country code (optional, helps disambiguate). " +
                     "Use ISO 3166-1 alpha-2 codes like 'US', 'CA', 'GB'"
      }
    },
    required: ["city"],
    additionalProperties: false
  }
}
```

If you can simplify your tool so everything is required, even better: one less mistake for the LLM to make.

### 7. Explain the Tools in your System Prompt

Since we already pass the tool definitions as part of our chat completion request, it's tempting to assume that the model will automatically understand how to use them effectively. However, the model doesn't see the tool definitions directly. Models still need to be guided on when and how to use tools, and also provided with information to understand the results they will get back.

In your (system) prompt, you should discuss that the model has tools it can use, naming each, and what they expect as input. In addition, you need to teach the model how to use your tools. Similar to other prompting exercises we've looked at, providing a few examples of how to use the tools is an excellent way to instruct the model.

```js
const systemPrompt = `
You are a helpful travel assistant with access to external tools.

# Available Tools

- get_weather(city, units): Gets current weather. Prefer 'celsius' unless requested otherwise.
- get_hotel_price(city): Gets average hotel prices in the city's local currency.

# Tool Usage Guidelines

1.  **Always** use the provided tools for factual data (weather, prices). Do not guess.
2.  If the user provides a city name that is ambiguous (e.g., "London"),
    ask for clarification (UK vs. Canada) *before* calling the tool.
3.  If a tool returns an error, inform the user about the specific error;
    do not make up a successful response.

# Examples

User: "What's the weather in Toronto?"
Assistant: [Calls get_weather(city="Toronto", units="celsius")]

User: "How much is a hotel in London?"
Assistant: "Did you mean London, UK or London, Ontario?"

User: "What's the weather in Atlantis?"
Assistant: [Calls get_weather(city="Atlantis")]
Tool Output: "Error: City not found."
Assistant: "I'm sorry, I couldn't find weather data for 'Atlantis'. Please check the city name."
`.trim();
```

## Optimizing Tool Outputs

The same level of care needs to go into how we produce our tool results. The way we return outputs in code is different from what we give to an LLM. Code in our applications can handle any format or size of output; but an LLM has a limited context window and different abilities from programming languages. We need to think about what will happen when our return results are added to the context.

### 1. Optimize Tool Outputs for Context Efficiency

A common mistake is creating tools that return massive amounts of data (e.g., `read_logs`) and expecting the model to read through everything. A better design is to filter the full dataset _before_ returning it to the model. For example, we should always implement limits, pagination, or search parameters, which the model can use to narrow its requirements.

```js
// ❌ Bad: Returns 5,000 lines of JSON, wasting tokens
{
  name: "read_logs",
  description: "Returns all server logs"
}

// ✅ Good: Forces the agent to be specific and efficient
{
  name: "search_logs",
  description: "Search logs by keyword or time range.",
  parameters: {
    type: "object",
    properties: {
      keyword: { type: "string" },
      limit: { type: "number", default: 50 },
      response_format: {
        type: "string",
        enum: ["concise", "detailed"],
        description: "Use 'concise' for summaries, 'detailed' for full traces."
      }
    }
  }
}
```

### 2. Post-Process Output

Providing the model a way to filter data is good, but often we can automatically apply various transformations to increase the efficiency of the response. As a programmer, you're trained to be exact and give as much detail as possible. With LLMs, shoving an entire dataset into context can have diminishing returns when the data is large.

JSON is the standard for APIs, but it is also a token-expensive format, due to the repeated syntax of braces `{}`, quotes `""`, and keys. LLMs are excellent at parsing natural language or simple key-value text blocks. By converting the data to a plain text format, you remove the syntactic noise and allow the model to focus purely on the content.

Consider a function to get GitHub profile information for a user:

```js
async function getGithubProfile(username) {
  const response = await fetch(`https://api.github.com/users/${username}`);
  if (!response.ok) {
    return `Error: User '${username}' not found.`;
  }

  const data = await response.json();
  /*
    `data` will be large, with fields we don't need (consider https://api.github.com/users/torvalds)
    ... [omitted large JSON object for brevity] ...
  */

  // We strip out JSON syntax (braces, quotes) and combine related fields.
  // We also do simple cleaning, like removing newlines from the bio
  // to keep the format consistent.
  return `
User: @${data.login} (${data.name || 'No Name'})
Bio: ${data.bio ? data.bio.replace(/[\r\n]+/g, ' ') : 'N/A'}
Location: ${data.location || 'Unknown'}
Stats: ${data.followers} followers, ${data.public_repos} repos
Last Active: ${data.updated_at.split('T')[0]}
  `.trim();
}
```

Beyond reducing object fields, there are several other ways to make data more ergonomic for a model:

1. **Convert HTML to Markdown:**
   If your tool scrapes a website or retrieves an article, raw HTML is incredibly token-dense due to tags and attributes. Converting it to Markdown before returning it preserves the structure (headers, lists, links) but can reduce the token count by 40-60%.

2. **Resolve IDs to Names (Denormalization):**
   Database records usually reference other tables via IDs (e.g., `category_id: 402`). An LLM doesn't know what "402" means. Instead of forcing the LLM to make a second tool call to look up the category, do the lookup in your code and return `category: "Electronics"`.

3. **Truncate Long Text Fields:**
   If a record contains a massive `description` or `log_dump` field, consider truncating it to the first 500 characters and adding a `... (truncated)` marker.

4. **Summarize Lists:**
   If a search returns 1,000 results, don't return them all. Instead, return the top N in detail, and a summary string for the rest: _"And 800 other results including: Item A, Item B, Item C..."_. This gives the LLM a sense of what else is there, without overwhelming the context.

## The Execution Loop & Reliability

Once we have optimized _what_ we return, we need to handle _how_ we execute it. Tool calling introduces new failure modes that must be handled gracefully. In a standard software application, it's fine for a function to throw an exception and stop execution. However, since the LLM's context exists outside of your application's call stack, you can't expect an error in your code to properly manifest to the LLM.

We must catch errors and format them as useful information to the model. If a function fails, we need to let the LLM know, formatting the error message and details so that it can (hopefully) work around it, retry things with better input data, or ask the user for clarification.

### 1. Invalid Tool Name or Arguments

The LLM might hallucinate a tool name, or generate arguments that don't match your schema.

The `name` can often be dealt with through better **System Prompts**, which add additional instructions about the functions available. However, you are still advised to check that the `function.name` property in `tool_calls` matches your list of available functions.

The `arguments` are best dealt with at runtime in code using the same schema validation techniques we looked at in Week 5:

```js
try {
  const args = JSON.parse(toolCall.function.arguments);

  // Validate against your schema
  const validationResult = validateArgs(args, toolSchema);
  if (!validationResult.valid) {
    // Return error to LLM
    messages.push({
      role: "tool",
      tool_call_id: toolCall.id,
      content: JSON.stringify({
        error: "Invalid arguments",
        details: validationResult.errors
      })
    });
    continue;
  }

  // Proceed with execution
  const result = await executeFunction(args);
} catch (error) {
  // Handle JSON parse errors
  messages.push({
    role: "tool",
    tool_call_id: toolCall.id,
    content: JSON.stringify({
      error: "Failed to parse arguments",
      message: error.message
    })
  });
}
```

### 2. Turn Errors into Prompts

When a function fails in an application, we usually throw an exception. When a tool call fails, we should instead use the error as an opportunity to guide the model toward the correct usage. Think of the error case as a mini-prompt.

```js
// ❌ Bad Return Value
'Error: Invalid Input.';

// ✅ Good Return Value
"Error: User 'Sarah' not found. Use the 'search_users' tool to find the correct user.";
```

LLMs often forget specific formats (like dates or strict enums). When catching a validation error, reiterate the rule in the error message, so the next attempt works:

```js
try {
  await scheduleMeeting(date);
} catch (err) {
  // ❌ Bad: return err.message; // might be "Invalid Date"

  // ✅ Good: Catch the error and explain the required format.
  return `Error: The date '${date}' could not be parsed. Please use an ISO 8601 format (YYYY-MM-DD), for example: '2024-05-20'.`;
}
```

Sometimes a tool call is valid syntactically, but fails due to the state of the system. Use the error to tell the model about a step they skipped:

```js
async function mergePullRequest(prId) {
  const pr = await github.getPR(prId);

  if (pr.status !== 'clean') {
    // ✅ Good: Guide the agent to the missing step.
    return (
      `Error: Cannot merge PR #${prId}, which has merge conflicts.\n` +
      `Please use the 'get_pull_request_diff' tool to analyze the conflicts first.`
    );
  }
  // ... proceed with merge
}
```

> [!TIP]
> Errors aren't the end of execution, but a chance to make adjustments. You're telling the model, _"No, not like that, like this..."_

### 3. Handling Tool Execution Failures

When calling external APIs and services, any number of failures are possible. You should plan for failure, and try to guide the LLM on how to proceed. Notice in the code below how we catch specific error types and return helpful "suggestions" alongside the error message.

```js
async function executeToolCall(toolCall) {
  try {
    const functionName = toolCall.function.name;
    const args = JSON.parse(toolCall.function.arguments);
    const func = availableFunctions[functionName];

    const result = await func(...Object.values(args));
    return { success: true, data: result };
  } catch (error) {
    console.error(`Tool execution failed:`, error);

    // Check for common error cases and offer suggestions
    if (error.name === 'SyntaxError') {
      return {
        success: false,
        error: error.message,
        suggestion:
          'The function arguments are malformed. Please check the JSON syntax and try again.',
      };
    }

    if (error.code === 'ETIMEDOUT') {
      return {
        success: false,
        error: error.message,
        suggestion:
          'Network connection failed. The external service ' +
          'may be unreachable. Please try again later.',
      };
    }

    if (error.response?.status === 401 || error.response?.status === 403) {
      return {
        success: false,
        error: error.message,
        suggestion:
          'Authentication failed. Please verify API ' +
          'credentials are valid and have proper permissions.',
      };
    }

    if (error.response?.status === 429) {
      return {
        success: false,
        error: error.message,
        suggestion:
          'Rate limit exceeded. Please wait a moment ' +
          'before retrying or reduce request frequency.',
      };
    }

    // Catch-all for unexpected errors
    return {
      success: false,
      error: error.message,
      suggestion:
        'An unexpected error occurred. Please try again or suggest an alternative approach.',
    };
  }
}
```

Notice that all code paths return a result object. When you feed this back to the LLM, you would typically `JSON.stringify` this object so the model can read both the error and the suggestion.

### 4. Ambiguous Requests

Sometimes the user's request doesn't provide enough information:

```js
{
  name: "get_weather",
  description: "Get weather for a city. If the city name is ambiguous " +
               "(e.g., 'Paris' could be Paris, France or Paris, Ontario, Canada), " +
               "ask the user to clarify before calling this function."
}
```

The LLM can respond with a clarifying question instead of making a tool call:

```text
User: "What's the weather in Paris?"
LLM: "I'd be happy to check the weather for you. Did you mean Paris,
      France or Paris, Ontario, Canada?"
```

## Parallel Tool Calls

Modern LLMs can request multiple tool calls simultaneously when they're independent, for example: getting the weather for multiple cities at once:

```js
const response = await openai.chat.completions.create({
  model: 'gpt-5',
  messages: [
    {
      role: 'user',
      content: "What's the weather in Toronto and New York?",
    },
  ],
  tools: tools,
  parallel_tool_calls: true, // Enable parallel calls (default)
});

// Response might contain multiple tool calls:
// [
//   { function: { name: "get_weather", arguments: '{"city":"Toronto"}' } },
//   { function: { name: "get_weather", arguments: '{"city":"New York"}' } }
// ]
```

Benefits of parallel tool calls:

- **Faster**: Execute independent operations concurrently
- **Efficient**: Fewer round trips to the LLM
- **Natural**: Matches how humans think about multiple independent tasks

You can disable parallel calls if needed with `parallel_tool_calls: false`, but it's often the norm to allow them.

## Improving the Tool Calling Developer Experience (DX)

Much as we did with Structured Outputs, we can improve the experience of building applications with tool calls by using an appropriate library to help with the tool schema definitions. There are many, but we'll continue to use Zod and Pydantic.

### Tool Calling with Zod (TypeScript/JavaScript)

Zod integrates seamlessly with the OpenAI SDK and tool calling, providing type safety and automatic schema generation. We define a schema for our function's **parameters**, then use this schema to define both a TypeScript `type` (i.e., for our function implementation) and a JSON Schema (i.e., for the LLM provider):

```typescript
import * as z from 'zod';
import OpenAI from 'openai';
import { zodFunction } from 'openai/helpers/zod';

// Define tool schema with Zod
const GetWeatherSchema = z.object({
  city: z.string().describe('The city name'),
  units: z.enum(['celsius', 'fahrenheit']).default('celsius').describe('Temperature units'),
});

// Infer TypeScript type from the schema
type GetWeatherParams = z.infer<typeof GetWeatherSchema>;

// Type-safe implementation
async function getWeather(params: GetWeatherParams) {
  // params is fully typed, thanks to Zod schema!
  const { city, units } = params;
  // ... implementation
}

// Create type-safe tool definition
const getWeatherTool = zodFunction({
  name: 'get_weather',
  description: 'Get current weather for a city',
  parameters: GetWeatherSchema,
});

// Use with OpenAI
const response = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: 'Weather in Toronto?' }],
  tools: [getWeatherTool],
});

// Type-safe argument parsing
if (response.choices[0].message.tool_calls) {
  for (const toolCall of response.choices[0].message.tool_calls) {
    const args = GetWeatherSchema.parse(JSON.parse(toolCall.function.arguments));
    const result = await getWeather(args);
  }
}
```

## Tool Calling with Pydantic (Python)

Pydantic provides similar improvements in Python, using typed **models** for our functions:

```python
from pydantic import BaseModel, Field
from typing import Literal
from openai import OpenAI

# Define tool schema with Pydantic
class GetWeatherParams(BaseModel):
    """Parameters for getting weather information"""
    city: str = Field(description="The city name")
    units: Literal["celsius", "fahrenheit"] = Field(
        default="celsius",
        description="Temperature units"
    )

# Create tool definition
get_weather_tool = {
    "type": "function",
    "function": {
        "name": "get_weather",
        "description": "Get current weather for a city",
        "parameters": GetWeatherParams.model_json_schema()
    }
}

# Type-safe implementation
async def get_weather(params: GetWeatherParams) -> dict:
    # params is fully typed!
    city = params.city
    units = params.units
    # ... implementation
    return {"temperature": 22, "condition": "sunny"}

# Use with OpenAI
client = OpenAI()
response = client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user", "content": "Weather in Toronto?"}],
    tools=[get_weather_tool]
)

# Type-safe argument parsing
if response.choices[0].message.tool_calls:
    for tool_call in response.choices[0].message.tool_calls:
        # Safely parse the params from JSON to use with our function
        args = GetWeatherParams.model_validate_json(
            tool_call.function.arguments
        )
        result = await get_weather(args)
```

## Best Practices for Tool Calls

We've covered a lot, and it's worth returning to and reviewing some of the most important ideas when designing tool calls:

1. **Tool Design**
   - Write clear, specific descriptions
   - Provide examples in descriptions
   - Use enums to limit choices
   - Make required vs. optional properties explicit
   - Keep parameter schemas simple and as flat as possible

2. **Error Handling**
   - Validate tool arguments before execution
   - Handle failures gracefully
   - Return helpful error messages to the LLM
   - Log tool calls for debugging

3. **Performance**
   - Enable parallel tool calls when appropriate
   - Cache tool results when possible
   - Limit maximum tool call depth
   - Consider cost of each tool call

4. **User Experience**
   - Provide feedback during long operations
   - Handle ambiguous requests gracefully
   - Offer alternatives when tools fail
   - Make tool capabilities discoverable
   - Test with real user queries

## Conclusion

Tool calling transforms LLMs from static text generators into dynamic agents capable of interacting with the real world. By combining the reasoning capabilities of LLMs with the reliability of functions in traditional software, we can build applications that are both creative and accurate.

The key takeaways this week:

- **Structured Outputs** (Week 5) ensure reliable data formats
- **Tool Calls** (Week 6) enable LLMs to request actions and access real data
- The **ReAct pattern** creates a reasoning loop: think, act, observe, think
- **JSON Schema** defines both data structures and tool interfaces
- **Error handling** is critical for production reliability
- **Type-safe libraries** (Zod, Pydantic) improve developer experience

In the coming weeks, we'll explore more advanced patterns like agents, retrieval-augmented generation (RAG), and building complete LLM-powered applications.
