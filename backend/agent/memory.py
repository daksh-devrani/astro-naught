import json
import os
import urllib.error
import urllib.request
from dotenv import load_dotenv

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434/api/generate")


class MemoryEngine:
    """
    Rolling Summary Buffer & Client Dossier Engine.
    Keeps conversation memory indefinitely without context window overflow.
    """

    @staticmethod
    def compact_memory(existing_summary: str, old_user_msg: str, old_oracle_msg: str) -> str:
        """
        Compacts the oldest dialogue pair into the running Client Dossier.
        Tries Groq -> Gemini -> Ollama -> deterministic offline compaction.
        """
        prompt = f"""You are a memory compaction engine for a Vedic Astrology advisor.
CURRENT CLIENT DOSSIER (Summary of past facts & advice):
{existing_summary if existing_summary else "No prior history recorded."}

NEW DIALOGUE TURN TO FOLD IN:
Client: "{old_user_msg}"
Astrologer: "{old_oracle_msg}"

TASK:
Produce an updated, concise Client Dossier in 3 to 4 tight bullet points:
1. Real-life client facts (job, relationships, health, recent life events).
2. Key astrological predictions or timeline windows already shared with them.
3. Remedies or guidance already prescribed.

OUTPUT ONLY THE 3-4 BULLET POINTS. NO PREAMBLE, NO CHAT."""

        # 1. Try Groq fast 8B endpoint
        groq_key = os.getenv("GROQ_API_KEY", "") or GROQ_API_KEY
        if groq_key:
            try:
                url = "https://api.groq.com/openai/v1/chat/completions"
                headers = {
                    "Authorization": f"Bearer {groq_key}",
                    "Content-Type": "application/json",
                }
                payload = {
                    "model": "llama-3.1-8b-instant",
                    "messages": [{"role": "user", "content": prompt}],
                    "max_tokens": 250,
                    "temperature": 0.2,
                }
                req = urllib.request.Request(
                    url,
                    data=json.dumps(payload).encode("utf-8"),
                    headers=headers,
                )
                with urllib.request.urlopen(req, timeout=5) as res:
                    data = json.loads(res.read().decode("utf-8"))
                    text = data["choices"][0]["message"]["content"].strip()
                    if text:
                        return text
            except urllib.error.HTTPError as e:
                e.close()
                print(f"[MemoryEngine] Groq compaction HTTP {e.code}, trying fallback.")
            except Exception as e:
                print(f"[MemoryEngine] Groq compaction failed, trying fallback: {e}")

        # 2. Try Gemini 2.5 Flash fast compaction if configured
        gemini_key = os.getenv("GEMINI_API_KEY", "") or GEMINI_API_KEY
        if gemini_key:
            try:
                url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
                headers = {
                    "x-goog-api-key": gemini_key,
                    "Content-Type": "application/json",
                }
                payload = {
                    "contents": [{"role": "user", "parts": [{"text": prompt}]}],
                    "generationConfig": {"temperature": 0.2, "maxOutputTokens": 250},
                }
                req = urllib.request.Request(
                    url,
                    data=json.dumps(payload).encode("utf-8"),
                    headers=headers,
                )
                with urllib.request.urlopen(req, timeout=6) as res:
                    data = json.loads(res.read().decode("utf-8"))
                    text = (
                        data.get("candidates", [{}])[0]
                        .get("content", {})
                        .get("parts", [{}])[0]
                        .get("text", "")
                        .strip()
                    )
                    if text:
                        return text
            except urllib.error.HTTPError as e:
                e.close()
                print(f"[MemoryEngine] Gemini compaction HTTP {e.code}, trying fallback.")
            except Exception as e:
                print(f"[MemoryEngine] Gemini compaction failed, trying fallback: {e}")

        # 3. Try Local Ollama endpoint
        ollama_url = os.getenv("OLLAMA_URL", "") or OLLAMA_URL
        try:
            payload = {
                "model": "qwen2.5:3b",
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.2,
                    "num_predict": 250,
                },
            }
            req = urllib.request.Request(
                ollama_url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
            )
            with urllib.request.urlopen(req, timeout=6) as res:
                data = json.loads(res.read().decode("utf-8"))
                text = data.get("response", "").strip()
                if text:
                    return text
        except urllib.error.HTTPError as e:
            e.close()
        except Exception:
            pass

        # 4. Deterministic offline string compaction fallback
        user_snippet = old_user_msg.strip().replace("\n", " ")[:90]
        if len(old_user_msg.strip()) > 90:
            user_snippet += "..."
        oracle_snippet = old_oracle_msg.strip().replace("\n", " ")[:110]
        if len(old_oracle_msg.strip()) > 110:
            oracle_snippet += "..."

        existing_lines = [
            line.strip()
            for line in (existing_summary or "").splitlines()
            if line.strip() and line.strip() != "Client Profile:"
        ]
        # Keep only most recent 3 prior bullets to prevent unbounded growth
        retained = existing_lines[-3:]
        new_bullet = (
            f"- Seeker asked: \"{user_snippet}\" | Guidance noted: \"{oracle_snippet}\""
            if oracle_snippet
            else f"- Seeker asked: \"{user_snippet}\" and received astrological guidance."
        )
        return "Client Profile:\n" + "\n".join([*retained, new_bullet])
