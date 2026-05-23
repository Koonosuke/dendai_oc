import os
import re

import httpx

AXLLM_URL = os.environ.get("AXLLM_URL", "http://localhost:8001")
AXLLM_MODEL = os.environ.get("AXLLM_MODEL", "AXERA-TECH/Qwen3-1.7B")
AXLLM_TIMEOUT = float(os.environ.get("AXLLM_TIMEOUT", "120"))

_THINK_BLOCK = re.compile(r"<think>.*?</think>\s*", re.DOTALL)


def _strip_think(text: str) -> str:
    return _THINK_BLOCK.sub("", text).strip()


def answer(question: str) -> str:
    payload = {
        "model": AXLLM_MODEL,
        "messages": [{"role": "user", "content": question}],
    }
    with httpx.Client(timeout=AXLLM_TIMEOUT) as client:
        r = client.post(f"{AXLLM_URL}/v1/chat/completions", json=payload)
        r.raise_for_status()
        data = r.json()
    content = data["choices"][0]["message"]["content"]
    return _strip_think(content)
