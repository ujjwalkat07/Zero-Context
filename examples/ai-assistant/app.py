"""Simple Chatbot powered exclusively by `zero-context` memory and Gemini."""

from __future__ import annotations

import os

from dotenv import load_dotenv
from google import genai
from zero_context import MemoryConfig, ZeroContext

load_dotenv()

mem = ZeroContext(
    api_key=os.getenv("ZERO_CONTEXT_API_KEY", ""),
    config=MemoryConfig(default_top_k=5, similarity_threshold=0.2),
)
ai = genai.Client(api_key=os.getenv("GEMINI_API_KEY", ""))

USER_ID = "demo_user"

print("Chatbot ready! Type /exit to quit.\n")

while True:
    user_input = input("You: ").strip()
    if not user_input:
        continue
    if user_input == "/exit":
        break

    # 1. Recall memories from Zero-Context
    matches = mem.search(user_input, user_id=USER_ID)
    memories = "\n".join(f"- {m.memory.text}" for m in matches) or "None"

    # 2. Generate chatbot reply
    prompt = (
        "You are a friendly, concise chatbot.\n"
        f"Memories about the user:\n{memories}\n\n"
        f"User: {user_input}\nBot:"
    )
    response = ai.models.generate_content(model="gemini-3.8-flash", contents=prompt)
    reply = (response.text or "").strip()
    print(f"Bot: {reply}\n")

    # 3. Save to Zero-Context memory
    mem.add(user_input, user_id=USER_ID)

mem.close()
