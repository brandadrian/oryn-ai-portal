#!/usr/bin/env python3
"""Ask the local language model (OpenAI-compatible endpoint) for a small, checkable piece of work.

Usage: tools/ask_local.py "question" [picture.jpg ...]     or     tools/ask_local.py - < question.txt
Set LOCAL_MODEL_URL and LOCAL_MODEL to use another endpoint or model.
"""
import base64
import json
import mimetypes
import os
import sys
import urllib.request

URL = os.environ.get("LOCAL_MODEL_URL", "http://127.0.0.1:11444/v1")
MODEL = os.environ.get("LOCAL_MODEL", "glimmer15-linux")


def ask(text, pictures=(), max_tokens=16000, temperature=0.2, timeout=1500):
    """Return (answer, reason for stopping)."""
    content = text
    if pictures:
        content = [{"type": "text", "text": text}]
        for path in pictures:
            kind = mimetypes.guess_type(path)[0] or "image/jpeg"
            with open(path, "rb") as f:
                data = base64.b64encode(f.read()).decode()
            content.append({"type": "image_url", "image_url": {"url": f"data:{kind};base64,{data}"}})
    body = {"model": MODEL, "messages": [{"role": "user", "content": content}],
            "temperature": temperature, "max_tokens": max_tokens}
    request = urllib.request.Request(URL + "/chat/completions", json.dumps(body).encode(),
                                     {"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        choice = json.load(response)["choices"][0]
    return choice["message"]["content"], choice["finish_reason"]


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    question = sys.stdin.read() if sys.argv[1] == "-" else sys.argv[1]
    print(ask(question, sys.argv[2:])[0])
