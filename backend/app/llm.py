import json
import os
import re
from typing import AsyncGenerator

import httpx

AXLLM_URL = os.environ.get("AXLLM_URL", "http://localhost:8001")
AXLLM_MODEL = os.environ.get("AXLLM_MODEL", "AXERA-TECH/Qwen3-1.7B")
AXLLM_TIMEOUT = float(os.environ.get("AXLLM_TIMEOUT", "120"))

_THINK_BLOCK = re.compile(r"<think>.*?</think>\s*", re.DOTALL)
_THINK_CLOSE = "</think>"


def _strip_think(text: str) -> str:
    return _THINK_BLOCK.sub("", text).strip()


def _messages(question: str) -> list[dict]:
    # /no_think でQwen3の思考モードを無効化。思考トークン分の待ち時間を削減
    return [{"role": "user", "content": question + " /no_think"}]


def answer(question: str) -> str:
    payload = {"model": AXLLM_MODEL, "messages": _messages(question)}
    with httpx.Client(timeout=AXLLM_TIMEOUT) as client:
        r = client.post(f"{AXLLM_URL}/v1/chat/completions", json=payload)
        r.raise_for_status()
        data = r.json()
    return _strip_think(data["choices"][0]["message"]["content"])


async def answer_stream(question: str) -> AsyncGenerator[str, None]:
    payload = {"model": AXLLM_MODEL, "messages": _messages(question), "stream": True}

    # <think></think> をストリーム中に除去するための状態管理
    pending = ""
    think_done = False

    async with httpx.AsyncClient(timeout=None) as client:
        async with client.stream(
            "POST", f"{AXLLM_URL}/v1/chat/completions", json=payload
        ) as r:
            async for line in r.aiter_lines():
                if not line.startswith("data: "):
                    continue
                data = line[6:]
                if data == "[DONE]":
                    break
                try:
                    chunk = json.loads(data)
                    delta = chunk["choices"][0]["delta"].get("content", "")
                    if not delta:
                        continue
                except Exception:
                    continue

                if think_done:
                    yield delta
                    continue

                # </think> が来るまでバッファに溜めて捨てる
                pending += delta
                if _THINK_CLOSE in pending:
                    think_done = True
                    after = pending.split(_THINK_CLOSE, 1)[1].lstrip("\n")
                    if after:
                        yield after
