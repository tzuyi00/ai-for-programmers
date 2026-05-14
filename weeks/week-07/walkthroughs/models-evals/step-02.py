import os
from pydantic import BaseModel, Field
from typing import List
import json
from openai import OpenAI


class BashSamples(BaseModel):
    """10 Sample Bash One-Liners"""

    samples: List[str] = Field(description="List of Bash One-Line Samples")


client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ.get("OPENROUTER_API_KEY"),
)


def generate_data():
    print("⚗️  Generating synthetic Bash commands...")
    
    prompt = """
    Generate 10 bash one-liners ranging from easy (file manipulation)
    to hard (process handling, sed/awk). Return a JSON array of samples:

    [ "ls -la", "find . -name '*.js' | xargs rm", ...9 more]
    """

    response = client.beta.chat.completions.parse(
        model="openai/gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        response_format=BashSamples
    )

    message = response.choices[0].message
    if message.parsed:
        samples = message.parsed.samples
    
        with open("dataset.json", "w") as f:
            json.dump(samples, f, indent=2)
        
        print(f"✅ Saved {len(samples)} commands to dataset.json")
        print(json.dumps(samples, indent=2))
    else:
        print(message.refusal)


if __name__ == "__main__":
    generate_data()
