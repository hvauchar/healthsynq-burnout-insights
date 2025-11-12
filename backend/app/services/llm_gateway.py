from __future__ import annotations

import json
from typing import Any, Iterable, Mapping

from openai import AzureOpenAI, OpenAIError
from openai.types.chat import ChatCompletionMessageParam

from app.models import config as config_module
from app.models.idam_token_generator import IDAMTokenGenerator


class LLMGatewayError(RuntimeError):
    """Raised when the LLM gateway cannot fulfil a request."""


def _get_config_value(attr: str) -> str:
    """Fetch required configuration directly from app.models.config."""
    if not hasattr(config_module, attr):
        raise LLMGatewayError(f"Missing configuration attribute: {attr}")
    value = getattr(config_module, attr)
    if value is None:
        raise LLMGatewayError(f"Configuration attribute '{attr}' is not set")
    if isinstance(value, str) and not value.strip():
        raise LLMGatewayError(f"Configuration attribute '{attr}' is empty")
    return str(value)


class WellbeingLLMGateway:
    """Wrapper around Azure OpenAI to generate wellbeing insights."""

    def __init__(self) -> None:
        self._endpoint = _get_config_value("OPENAI_ENDPOINT")
        self._deployment = _get_config_value("OPENAI_DEPLOYMENT_MODEL")
        self._api_version = _get_config_value("OPENAI_AZURE_API_VERSION")
        token_endpoint = _get_config_value("IDAM_TOKEN_ENDPOINT")
        client_id = _get_config_value("IDAM_APP_CLIENT_ID")
        client_secret = _get_config_value("IDAM_APP_CLIENT_SECRET")
        audience = _get_config_value("IDAM_LMAAS_APP_AUDIENCE")
        self._token_generator = IDAMTokenGenerator(
            token_endpoint,
            client_id,
            client_secret,
            audience,
        )

    def generate_wellbeing_insights(
        self,
        messages: Iterable[ChatCompletionMessageParam],
        *,
        temperature: float = 0.4,
        max_tokens: int = 700,
    ) -> Mapping[str, Any]:
        """Send a prompt to Azure OpenAI and return the parsed JSON payload."""
        try:
            azure_token = self._token_generator.get_idam_token()
        except Exception as exc:  # pragma: no cover - network layer issues
            raise LLMGatewayError("Unable to acquire IDAM token") from exc

        client = AzureOpenAI(
            azure_endpoint=self._endpoint,
            azure_deployment=self._deployment,
            api_version=self._api_version,
            azure_ad_token=azure_token,
        )
        try:
            response = client.chat.completions.create(
                model=self._deployment,
                messages=list(messages),
                temperature=temperature,
                max_tokens=max_tokens,
                response_format={"type": "json_object"},
                top_p=0.9,
            )
        except OpenAIError as exc:  # pragma: no cover - depends on remote service
            raise LLMGatewayError("Azure OpenAI request failed") from exc

        if not response.choices:
            raise LLMGatewayError("Azure OpenAI returned no choices")

        content = response.choices[0].message.content
        text_payload: str
        if isinstance(content, str):
            text_payload = content
        else:
            text_payload = "".join(
                part.text for part in content if hasattr(part, "text") and part.text
            )

        if not text_payload:
            raise LLMGatewayError("Azure OpenAI returned empty content")

        try:
            parsed = json.loads(text_payload)
        except json.JSONDecodeError as exc:
            raise LLMGatewayError("Azure OpenAI response was not valid JSON") from exc

        if not isinstance(parsed, Mapping):
            raise LLMGatewayError("Azure OpenAI response was not a JSON object")

        return parsed
