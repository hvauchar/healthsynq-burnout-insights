from datetime import datetime
from typing import Any, Dict

from llm_service.prompt_builder import build_prompt


def generate_insights(payload: Dict[str, Any]) -> Dict[str, Any]:
    prompt = build_prompt(payload)
    # Placeholder for actual LLM call. Integrate Azure OpenAI / OpenAI SDKs here.
    insight = (
        "Stress trending high due to consecutive late commits, dense meetings, and reduced sleep. "
        "Recommend scheduling two focus blocks and enforcing digital sunset at 10 PM."
    )
    return {
        "generated_at": datetime.utcnow().isoformat(),
        "prompt": prompt,
        "insight": insight,
        "interventions": [
            {
                "type": "break",
                "title": "15-minute restorative break",
                "expected_effect": "lower stress score by 10%",
            },
            {
                "type": "schedule",
                "title": "Move backlog grooming",
                "expected_effect": "reduce meeting density by 30%",
            },
        ],
    }
