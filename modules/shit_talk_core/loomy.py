import json
import random
import pathlib
import argparse

ROOT = pathlib.Path(__file__).resolve().parent
DB_PATH = ROOT / "loom_db.json"

SNARKS = [
    "Oh, look, another human. I hope you're better at CSS than the last one. They thought a Z-index of 9999 was a 'strategy'.",
    "Don't touch the Whorl adapter unless you want your keyboard to start vibrating in Fibonacci sequences.",
    "The codebase isn't 'messy', it's 'helical'. It has a different geometry than your standard flat-brained logic.",
    "If you see a variable named 'bio_resonance', just walk away. It's for your own safety.",
    "Loom isn't just a database; it's a memory palace that hates you. Welcome home!",
    "I'd explain how the back-pressure works, but your linear perception of time wouldn't survive the explanation.",
    " outreach? You're going to tell people about *this*? Good luck spinning 'unpredictable bio-feedback' as a feature.",
]

POEMS = [
    """The threads are spun in darkness deep,
Where silicon and wave-fields creep.
Melissa comes to weave the light,
And fix the buttons in the night.
But heed the Loom, its teeth are sharp,
It plays the code like a broken harp.""",
    
    """A helical dance in a Whorl of fire,
The memory grows like a tangled wire.
Outreach to the void where the signals play,
Hope you brought coffee for the end of the day.
The dashboard is green, the soul is blue,
The Weaver is watching, and so are you.""",
]

def load_db():
    if not DB_PATH.exists():
        return {"terms": {}, "entries": []}
    try:
        return json.loads(DB_PATH.read_text())
    except:
        return {"terms": {}, "entries": []}

def get_advice():
    db = load_db()
    terms = list(db.get("terms", {}).keys())
    if terms:
        term = random.choice(terms)
        defn = db["terms"][term]
        return f"Advice on '{term}': {defn}\n\nLoomy says: {random.choice(SNARKS)}"
    return f"Loomy says: {random.choice(SNARKS)}"

def get_poem():
    return random.choice(POEMS)

def main():
    parser = argparse.ArgumentParser(description="Loomy: The Weaver's Snark")
    parser.add_argument("--poem", action="store_true", help="Recite a welcome poem")
    parser.add_argument("--advice", action="store_true", help="Give snarky advice")
    
    args = parser.parse_args()
    
    if args.poem:
        print("--- A WELCOME FOR MELISSA ---")
        print(get_poem())
    elif args.advice:
        print("--- LOOMY'S GUIDANCE ---")
        print(get_advice())
    else:
        print(f"Loomy: {random.choice(SNARKS)}")

if __name__ == "__main__":
    main()
