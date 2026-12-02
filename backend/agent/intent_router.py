import re
from typing import Any

INTENT_MAPPINGS = {
    "MARRIAGE_LOVE": {
        "keywords": [
            "marry", "marriage", "wedding", "husband", "wife", "partner", "love",
            "breakup", "divorce", "dating", "relationship", "ex", "soulmate", "spouse",
            "bride", "groom", "affair", "cheating", "proposal", "engagement", "romance",
            "compatibility", "love life",
        ],
        "target_houses": [2, 7, 11],
        "primary_planets": ["Venus", "Jupiter"],
        "life_query_key": "marriage",
    },
    "CAREER_JOB": {
        "keywords": [
            "job", "career", "promotion", "boss", "work", "business", "fired",
            "layoff", "interview", "startup", "salary", "profession", "company",
            "clients", "deal", "resume", "hire", "unemployed", "office", "colleague",
            "workplace", "raise", "switch", "occupation", "vocation",
        ],
        "target_houses": [2, 6, 10, 11],
        "primary_planets": ["Saturn", "Sun", "Mercury", "Mars"],
        "life_query_key": "career",
    },
    "FINANCE_WEALTH": {
        "keywords": [
            "money", "debt", "loan", "loss", "wealth", "crypto", "stock",
            "investment", "invest", "rich", "poverty", "savings", "bankruptcy",
            "inherit", "inheritance", "income", "profit", "cash", "bank",
            "finance", "finances", "financial", "prosperity",
        ],
        "target_houses": [2, 11, 12, 8],
        "primary_planets": ["Jupiter", "Mercury", "Venus"],
        "life_query_key": "wealth",
    },
    "HEALTH_ANXIETY": {
        "keywords": [
            "health", "sick", "disease", "anxiety", "depression", "hospital",
            "stress", "sleep", "insomnia", "peace", "fear", "mental", "pain",
            "healing", "tired", "exhaustion", "doctor", "medical", "illness",
            "recovery", "vitality", "anxious", "panic",
        ],
        "target_houses": [1, 6, 8, 12],
        "primary_planets": ["Moon", "Sun", "Saturn", "Rahu"],
        "life_query_key": "health",
    },
    "FOREIGN_TRAVEL": {
        "keywords": [
            "visa", "travel", "foreign", "abroad", "relocate", "immigration",
            "passport", "settlement", "relocating", "pr", "green card", "overseas",
            "citizenship", "emigrate", "settle abroad",
        ],
        "target_houses": [3, 9, 12],
        "primary_planets": ["Rahu", "Moon", "Jupiter"],
        "life_query_key": "foreign_travel",
    },
    "SPIRITUAL_KARMA": {
        "keywords": [
            "karma", "karmic", "past life", "spiritual", "moksha", "meditation",
            "purpose", "destiny", "why me", "suffering", "enlightenment", "soul",
            "dharma", "liberation", "guru", "intuition",
        ],
        "target_houses": [1, 5, 9, 12],
        "primary_planets": ["Ketu", "Jupiter", "Saturn"],
        "life_query_key": "spiritual",
    },
    "EDUCATION_STUDY": {
        "keywords": [
            "study", "studies", "education", "exam", "exams", "college",
            "university", "degree", "phd", "masters", "school", "scholarship",
            "academic", "learning", "admission", "competitive", "certification",
            "tuition", "research",
        ],
        "target_houses": [4, 9, 5, 11],
        "primary_planets": ["Mercury", "Jupiter", "Moon"],
        "life_query_key": "education",
    },
    "PROPERTY_HOME": {
        "keywords": [
            "property", "real estate", "house", "home", "apartment", "flat",
            "land", "plot", "mortgage", "vehicle", "car", "renovation",
            "buying a home", "buy a house", "residence", "mother",
        ],
        "target_houses": [4, 11, 12],
        "primary_planets": ["Mars", "Venus", "Moon"],
        "life_query_key": "property",
    },
}

_PRASHNA_LEAD_RE = re.compile(
    r"\b("
    r"will i|will my|will this|will it|will he|will she|will we|will they|"
    r"should i|should we|can i|could i|is it|am i going to|are we going to|"
    r"does he|does she|do i have|yes or no|right time to|good time to|"
    r"favorable to|chances of|likely to"
    r")\b"
)
_PRASHNA_OUTCOME_RE = re.compile(
    r"\b(will|should|can|pass|win|get|succeed|marry|buy|accept|sign|happen|approve)\b"
)


class IntentRouter:
    """Classifies seeker questions into astrological domains, houses, and horary style."""

    @staticmethod
    def _is_prashna_query(q_clean: str) -> bool:
        if not q_clean:
            return False
        if _PRASHNA_LEAD_RE.search(q_clean):
            return True
        if q_clean.endswith("?") and _PRASHNA_OUTCOME_RE.search(q_clean):
            # Distinguish open-ended "why/what/how" introspection from binary outcome questions
            if not re.match(r"^(why|how|what is my|tell me about)\b", q_clean):
                return True
        return False

    @classmethod
    def classify(cls, query: str) -> dict[str, Any]:
        """
        Classifies the user query into primary/secondary astrological domains,
        target houses, primary planets, life query key, and Prashna-style flag.
        """
        q_clean = (query or "").strip().lower()
        is_prashna = cls._is_prashna_query(q_clean)

        matches: list[tuple[int, str, list[str]]] = []
        for intent_name, config in INTENT_MAPPINGS.items():
            matched_kws = []
            for kw in config["keywords"]:
                pattern = r"\b" + re.escape(kw) + r"\b"
                if re.search(pattern, q_clean):
                    matched_kws.append(kw)
            if matched_kws:
                # Weight multi-word keywords slightly higher for precision
                score = sum(2 if " " in kw else 1 for kw in matched_kws)
                matches.append((score, intent_name, matched_kws))

        if matches:
            matches.sort(key=lambda item: item[0], reverse=True)
            _, primary_intent, primary_kws = matches[0]
            secondary_intents = [item[1] for item in matches[1:]]
            config = INTENT_MAPPINGS[primary_intent]
            return {
                "intent": primary_intent,
                "secondary_intents": secondary_intents,
                "target_houses": list(config["target_houses"]),
                "primary_planets": list(config["primary_planets"]),
                "life_query_key": config["life_query_key"],
                "is_prashna_style": is_prashna,
                "matched_keywords": primary_kws,
            }

        return {
            "intent": "GENERAL_TRANSIT_TIMING",
            "secondary_intents": [],
            "target_houses": [1, 5, 9, 10],
            "primary_planets": ["Jupiter", "Saturn", "Rahu"],
            "life_query_key": "general",
            "is_prashna_style": is_prashna,
            "matched_keywords": [],
        }
