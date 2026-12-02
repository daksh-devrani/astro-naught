class MoonPhaseEngine:
    """
    Calculates the exact 8-phase Moon cycle based on the Sun and Moon's degree distance.
    Provides targeted rituals and journaling prompts for spiritual growth.
    """

    @staticmethod
    def get_phase_and_rituals(sun_deg: float, moon_deg: float) -> dict:
        # Calculate how many degrees the Moon is ahead of the Sun
        diff = (moon_deg - sun_deg) % 360
        
        # 8 phases of the Moon, each spanning exactly 45 degrees
        phases = [
            (0, 45, "New Moon", "Set intentions, plant seeds, start new projects.", "What do I want to manifest in the next 28 days?"),
            (45, 90, "Waxing Crescent", "Gather resources, commit to your goals.", "What actions must I take to support my new goals?"),
            (90, 135, "First Quarter", "Overcome obstacles, take decisive action.", "What friction am I facing and how can I break through it?"),
            (135, 180, "Waxing Gibbous", "Refine and edit your plans, build momentum.", "What adjustments do I need to make to ensure success?"),
            (180, 225, "Full Moon", "Release, forgive, and celebrate results.", "What is no longer serving me that I need to let go of?"),
            (225, 270, "Waning Gibbous", "Express gratitude, share your wisdom.", "What have I learned that I can share with others?"),
            (270, 315, "Last Quarter", "Re-evaluate, forgive yourself, rest.", "Where do I need to surrender control?"),
            (315, 360, "Waning Crescent", "Deep rest, clear out the old.", "How can I create space for new energy to enter my life?")
        ]
        
        for start, end, name, ritual, prompt in phases:
            if start <= diff < end:
                return {
                    "phase_name": name,
                    "degrees_ahead_of_sun": round(diff, 2),
                    "ritual_suggestion": ritual,
                    "journaling_prompt": prompt
                }
        return {}
