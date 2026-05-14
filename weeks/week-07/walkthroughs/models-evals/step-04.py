import os
import json
from pydantic import BaseModel, Field
import pandas as pd
from openai import OpenAI

client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ.get("OPENROUTER_API_KEY"),
)

class Judgement(BaseModel):
    """Judgement of Bash One-Liner Explanation"""

    rationale: str = Field(description="Discussion of why the score was chosen")
    score: int = Field(description="Score between 1 (Wrong) and 5 (Perfect)", ge=1, le=5)

# Choose a suitable model to judge the explanations
judge_model = "openai/gpt-4o-mini"


def judge_results():
    # 1. Load the raw results from Step 3
    try:
        with open("eval-results.json", "r") as f:
            results = json.load(f)
    except FileNotFoundError:
        print("❌ Error: eval-results.json not found. Run Step 3 first.")
        return
    
    print("⚖️  Judge is evaluating accuracy...")

    # # 2. Iterate through results and ask the Judge
    for item in results:
        # The Judge Prompt
        prompt = f"""
        You are a Senior DevOps Engineer. 
        Rate this explanation of a bash command for ACCURACY.
        
        Command:
        `{item['input']}`

        Explanation:
        {item['output']}
        
        Respond in JSON with a `score` (1-5) and `rationale` (explain the score).
        """

        try:
            response = client.beta.chat.completions.parse(
                model=judge_model,
                messages=[{"role": "user", "content": prompt}],
                response_format=Judgement
            )
            parsed = response.choices[0].message.parsed
            item['accuracy_score'] = parsed.score
            item['judgement_rationale'] = parsed.rationale
        except Exception as e:
            print(f"Error judging: {e}")
            item['accuracy_score'] = 1
            item['judgement_rationale'] = "Error"

        # Simple progress indicator
        print(f"[{item['model'].split('/')[-1]}] Score: {item['accuracy_score']}/5")

    # 3. Save the raw data
    print("\n💾 Saving detailed judgments to judgement.json...")
    with open("judgement.json", "w") as f:
        json.dump(results, f, indent=2)

    # 4. Generate a Report, comparing models
    df = pd.DataFrame(results)
    
    # Group by model
    summary = df.groupby('model').agg({
        'latency': 'mean',
        'wordCount': 'mean',
        'cost': 'mean',
        'accuracy_score': 'mean'
    }).reset_index()

    # Model Ranking Logic
    # Normalize columns to 0-1 range for a more fair comparison    
    def normalize(series, invert=False):
        min_val = series.min()
        max_val = series.max()
        if max_val == min_val: return 1.0
        norm = (series - min_val) / (max_val - min_val)
        return 1 - norm if invert else norm

    # For accuracy, higher is better
    summary['norm_acc'] = normalize(summary['accuracy_score'], invert=False)
    # For latency and cost, lower is better, so invert
    summary['norm_lat'] = normalize(summary['latency'], invert=True)
    summary['norm_cost'] = normalize(summary['cost'], invert=True)

    # Calculate Weighted Score: Accuracy (50%), Latency (30%), Cost (20%)
    summary['final_score'] = (
        (summary['norm_acc'] * 0.5) + 
        (summary['norm_lat'] * 0.3) + 
        (summary['norm_cost'] * 0.2)
    )

    # Sort by winner
    summary = summary.sort_values('final_score', ascending=False)

    print("\n" + "="*60)
    print("🏆 FINAL LEADERBOARD (Weighted: 50% Acc, 30% Speed, 20% Cost)")
    print("="*60)
    
    display_df = summary[['model', 'accuracy_score', 'latency', 'cost', 'final_score']].copy()
    display_df['cost'] = display_df['cost'].map('${:,.6f}'.format)
    display_df['latency'] = display_df['latency'].map('{:.0f}ms'.format)
    display_df['accuracy_score'] = display_df['accuracy_score'].map('{:.2f}'.format)
    display_df['final_score'] = display_df['final_score'].map('{:.3f}'.format)
    
    print(display_df.to_string(index=False))
    print("="*60)

if __name__ == "__main__":
    judge_results()
