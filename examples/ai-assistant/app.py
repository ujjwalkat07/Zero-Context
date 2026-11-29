"""Simple Chatbot powered exclusively by `zero-context` memory and Gemini."""

from __future__ import annotations

import os

from dotenv import load_dotenv
from google import genai
from google.genai.errors import APIError
from zero_context import MemoryConfig, ZeroContext

load_dotenv()

mem = ZeroContext(
    api_key=os.getenv("ZERO_CONTEXT_API_KEY", ""),
    config=MemoryConfig(default_top_k=10, similarity_threshold=0.55),
)
ai = genai.Client(api_key=os.getenv("GEMINI_API_KEY", ""))

USER_ID = "demo_user"
MODELS = ("gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-3.8-flash")
GREETINGS = {"hi", "hello", "hey", "ok", "okay", "thanks", "thank you", "bye"}
QUESTION_STARTS = (
    "who ",
    "what ",
    "when ",
    "where ",
    "why ",
    "how ",
    "is ",
    "are ",
    "do ",
    "does ",
    "did ",
    "can ",
    "could ",
    "would ",
    "will ",
    "tell ",
    "show ",
    "give ",
    "list ",
)


def should_store_memory(text: str) -> bool:
    """Skip greetings and questions so only factual statements are persisted."""
    lowered = text.lower().strip()
    if len(lowered) < 4 or lowered in GREETINGS:
        return False
    if lowered.endswith("?") or lowered.startswith(QUESTION_STARTS):
        return False
    return True


def generate_reply(prompt: str) -> str:
    last_error: Exception | None = None
    for model in MODELS:
        try:
            response = ai.models.generate_content(model=model, contents=prompt)
            return (response.text or "").strip()
        except APIError as err:
            last_error = err
    raise RuntimeError(f"All Gemini models failed: {last_error}")


print("Chatbot ready! Type /exit to quit.\n")

while True:
    user_input = input("You: ").strip()
    if not user_input:
        continue
    if user_input == "/exit":
        break

    # 1. Recall relevant memories from Zero-Context
    matches = mem.search(user_input, user_id=USER_ID)
    memories = "\n".join(f"- {m.memory.text}" for m in matches) or "None"
    print(memories)
    # 2. Generate chatbot reply
    prompt = (
        "You are a friendly, concise chatbot.\n"
        f"Memories about the user:\n{memories}\n\n"
        f"User: {user_input}\nBot:"
    )
    try:
        reply = generate_reply(prompt)
    except Exception as err:
        print(f"Bot error: {err}\n")
        continue

    print(f"Bot: {reply}\n")

    # 3. Save factual statements to Zero-Context memory
    if should_store_memory(user_input):
        mem.add(user_input, user_id=USER_ID)

mem.close()
