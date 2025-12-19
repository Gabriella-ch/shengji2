"""
统一的大模型客户端封装（支持多提供商，OpenAI 兼容协议）

环境变量默认值（可被前端传入的 apiKey/baseUrl/model 覆盖）：
- QWEN_API_KEY / QWEN_API_BASE / QWEN_MODEL
- DEEPSEEK_API_KEY / DEEPSEEK_API_BASE / DEEPSEEK_MODEL
- DOUBAO_API_KEY / DOUBAO_API_BASE / DOUBAO_MODEL
- CUSTOM_API_KEY / CUSTOM_API_BASE / CUSTOM_MODEL
"""

from __future__ import annotations

import json
import os
import time
from typing import Any, Dict, List, Tuple

import requests

from app.core.config import settings
from app.core.logger import get_logger

logger = get_logger(__name__)


PROVIDERS: Dict[str, Dict[str, str]] = {
    "qwen": {
        "env_key": "QWEN_API_KEY",
        "env_base": "QWEN_API_BASE",
        "env_model": "QWEN_MODEL",
        "default_base": "https://dashscope.aliyuncs.com/compatible-mode/v1",
        "default_model": "qwen-plus",
    },
    "deepseek": {
        "env_key": "DEEPSEEK_API_KEY",
        "env_base": "DEEPSEEK_API_BASE",
        "env_model": "DEEPSEEK_MODEL",
        "default_base": "https://api.deepseek.com",
        "default_model": "deepseek-chat",
    },
    "doubao": {
        "env_key": "DOUBAO_API_KEY",
        "env_base": "DOUBAO_API_BASE",
        "env_model": "DOUBAO_MODEL",
        "default_base": "",  # 需用户填写或通过环境变量提供
        "default_model": "doubao-pro",
    },
    "custom": {
        "env_key": "CUSTOM_API_KEY",
        "env_base": "CUSTOM_API_BASE",
        "env_model": "CUSTOM_MODEL",
        "default_base": "",
        "default_model": "",
    },
}

# 简单的本地速率限制（每个提供商每秒最多N次）
_RATE_LIMIT_WINDOW = 1.0  # seconds
_RATE_LIMIT_MAX_CALLS = 5
_provider_call_timestamps: Dict[str, List[float]] = {}


def _resolve_provider_config(
    provider: str | None,
    model: str | None,
    api_key: str | None,
    base_url: str | None,
) -> Tuple[str, str, str]:
    """根据提供商解析最终使用的 key/base/model"""
    provider_key = (provider or "qwen").lower()
    cfg = PROVIDERS.get(provider_key, PROVIDERS["qwen"])

    resolved_key = (api_key or os.getenv(cfg["env_key"], "")).strip()
    resolved_base = (base_url or os.getenv(cfg["env_base"], cfg["default_base"])).strip().rstrip("/")
    resolved_model = (model or os.getenv(cfg["env_model"], cfg["default_model"])).strip()

    if not resolved_model:
        resolved_model = cfg["default_model"]

    return resolved_key, resolved_base, resolved_model


def has_llm_config(provider: str | None = None) -> bool:
    """是否已配置对应提供商的 API Key"""
    key, _, _ = _resolve_provider_config(provider, None, None, None)
    return bool(key)


def call_chat(
    messages: List[Dict[str, Any]],
    provider: str | None = None,
    model: str | None = None,
    api_key: str | None = None,
    base_url: str | None = None,
) -> Dict[str, Any]:
    """
    通用 Chat Completions 调用（OpenAI 兼容）
    """
    use_key, use_base, use_model = _resolve_provider_config(provider, model, api_key, base_url)

    if not use_key:
        raise RuntimeError("API key is missing. 请填写 API Key 或在环境变量中配置。")
    if not use_base:
        raise RuntimeError("Base URL is missing. 请填写 Base URL 或在环境变量中配置。")

    url = f"{use_base}/chat/completions"
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {use_key}",
    }
    payload = {"model": use_model, "messages": messages}

    provider_key = (provider or "qwen").lower()

    # 简单速率限制：滑动时间窗
    now = time.time()
    history = _provider_call_timestamps.setdefault(provider_key, [])
    history[:] = [t for t in history if now - t < _RATE_LIMIT_WINDOW]
    if len(history) >= _RATE_LIMIT_MAX_CALLS:
        raise RuntimeError(f"LLM rate limit exceeded for provider={provider_key}")

    timeout = settings.LLM_REQUEST_TIMEOUT_SECONDS
    max_retries = settings.LLM_MAX_RETRIES
    backoff = settings.LLM_RETRY_BACKOFF_SECONDS

    last_exc: Exception | None = None

    for attempt in range(max_retries + 1):
        try:
            logger.info(
                "llm_call_start",
                provider=provider_key,
                model=use_model,
                url=url,
                attempt=attempt,
            )
            resp = requests.post(url, headers=headers, data=json.dumps(payload), timeout=timeout)
            history.append(time.time())
            resp.raise_for_status()
            logger.info(
                "llm_call_success",
                provider=provider_key,
                model=use_model,
                status_code=resp.status_code,
            )
            return resp.json()
        except (requests.Timeout, requests.ConnectionError) as e:
            last_exc = e
            logger.warning(
                "llm_call_retry",
                provider=provider_key,
                model=use_model,
                attempt=attempt,
                error=str(e),
            )
            if attempt >= max_retries:
                break
            time.sleep(backoff * (attempt + 1))
        except Exception as e:
            # 不对4xx/5xx无限重试，直接抛出，避免错误放大
            logger.error(
                "llm_call_failed",
                provider=provider_key,
                model=use_model,
                error=str(e),
                exc_info=True,
            )
            raise

    raise RuntimeError(f"LLM request failed after retries: {last_exc}")


