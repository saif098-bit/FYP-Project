"""Bounded editorial checks at dispatch and completion. No remote calls or changes to saved quizzes."""
import re
from hashlib import sha256

_GUIDANCE = (
    "Show five successive moments in order. Keep face, hair, clothes, shoes and prop colours fixed. "
    "Give recurring props a fixed shape, colour and distinctive details. Give each action a visible pose. Keep the solution out of earlier scenes. Avoid lettering. "
    "Test two different story decisions. Keep a full painted setting behind every action. "
    "Vary the dilemma and solution, not just the object. Start each transfer with [learners] once "
    "as the subject of a past-tense action. Write five short sentences ending at an unsolved dilemma. "
    "Ask the reader what to do in a new situation. No story names, solution, or outcome in the setup. "
    "Give one clearly best action and two plausible mistakes."
)


def guided_notes(notes):
    combined = " ".join(filter(None, [notes, _GUIDANCE]))
    return combined if len(combined) <= 1000 else notes


# Each card pairs every option with its own feedback. The first pair is correct before rotation.
_SHARING = (
    ("[learners] opened the art box at school. Only one green pencil was left. A friend needed it for a leaf. Your picture still needed grass. The bell would ring in five minutes.",
     "How can both pictures get some green before the bell?", "Think about how much time each picture needs.",
     ("Agree on short turns with the pencil.", "Short turns give both artists time to finish."),
     ("Keep it until the bell rings.", "That leaves no time for the leaf."),
     ("Put it back and close the box.", "Neither picture gets any green.")),
    ("[learners] joined a game at the park. Two teams were already playing. A new child stood by the fence. Every place on the field was taken. The next round was about to start.",
     "What could make room for the new player?", "A place in the game can change hands.",
     ("Offer to sit out one round and rotate.", "Taking turns makes space for another player."),
     ("Tell the child to watch every round.", "Watching never gives the child a turn."),
     ("Ask the same player to leave for good.", "That would leave someone else out.")),
    ("[learners] brought six slices of apple to a picnic. Three children wanted a snack. Everyone was equally hungry. One plate sat in the middle. A hand reached for a third slice.",
     "Which plan gives every child an equal snack?", "Count the slices and the people.",
     ("Give each child two slices.", "Two slices each uses all six fairly."),
     ("Give the first child four slices.", "Only two slices would remain for two people."),
     ("Let two children take three each.", "The third child would have none.")),
)
_HONESTY = (
    ("[learners] borrowed a picture book. A page tore as the book slipped off a chair. The librarian was sorting returns. Nobody else saw the tear. Another child was waiting for the book.",
     "What should you tell the librarian?", "Think about who can help mend the page.",
     ("Explain the accident and offer to help.", "An honest account helps the librarian fix the page."),
     ("Say the next reader tore it.", "That puts the blame on someone else."),
     ("Say the book is in perfect shape.", "The next reader would still find a tear.")),
    ("[learners] finished a race at school. A teacher handed out a blue ribbon. The child in the next lane had crossed the line first. The teacher had missed the finish. The class was about to clap.",
     "How can you help the ribbon reach the right runner?", "Remember the order at the finish line.",
     ("Tell the teacher who finished first.", "Reporting what happened makes the result fair."),
     ("Hide the ribbon in a bag.", "The teacher still has the wrong result."),
     ("Claim that nobody finished.", "The runners did cross the line.")),
    ("[learners] stopped at a fruit stall. A pear cost two coins. Three coins went to the seller. The seller handed back two coins. A queue was forming behind the stall.",
     "What would put the payment right?", "Work out how much change was due.",
     ("Explain the mix-up and return one coin.", "Keeping one coin in change means the pear costs two."),
     ("Keep both coins and hurry away.", "The seller would get only one coin."),
     ("Ask for another coin back.", "That would leave the seller with nothing.")),
)


def _general(goal):
    # For unfamiliar topics, teach how to apply or check the actual lesson without inventing facts.
    return (
        (f"[learners] joined a library club. A card gave the group a challenge. It read “{goal}”. Two books gave different advice. The group had time to check one more source.",
         "How can you check which advice fits the challenge?", "Look for evidence you can explain.",
         ("Compare the advice with a trusted example.", "An example helps you check the idea."),
         ("Choose the book with more pictures.", "Pictures alone do not show the advice is right."),
         ("Use the shortest answer.", "Length does not tell you whether it works.")),
        (f"[learners] helped at a classroom fair. The goal was “{goal}”. A younger visitor looked puzzled. The poster had lots of long words. There was just a minute before the next group arrived.",
         "How could you make the idea clearer to the visitor?", "Think of something a younger child knows.",
         ("Show a familiar example and ask what it means.", "An example links the lesson to everyday life."),
         ("Read the same words faster.", "That gives the visitor even less time to think."),
         ("Cover the poster and move on.", "That leaves the visitor without an explanation.")),
        (f"[learners] planned an activity at home. The aim was “{goal}”. The first try did not go as planned. A friend had a different idea. There was enough time for another try.",
         "How could you learn from the first try?", "Look at what happened before choosing a change.",
         ("Talk through what went wrong and adjust one step.", "Changing one step helps reveal what made a difference."),
         ("Repeat everything without looking at the result.", "That misses a chance to find the problem."),
         ("Hide the first result from the friend.", "Your friend needs the facts to help.")),
    )


def _key(text):
    return " ".join(re.findall(r"\w+", text.casefold()))


def _weak(item, seen, cast):
    setup = item["setup"]
    prompt = _key(item["prompt"])
    answer = _key(item["options"][item["answer_index"]])
    return (
        (re.search(r"\b(price tag|store shelf|supermarket shelf)\b", setup, re.I)
         and re.search(r"\b(owner|lost|return)\b", str(item["consequences"]), re.I))
        or
        prompt in seen or setup.count("[learners]") != 1
        or not re.search(r"\[learners\]\s+[a-z]", setup)
        or not 5 <= len(re.findall(r"[.!?]+(?=\s|$)", setup)) <= 6
        or any(name in _key(setup + " " + prompt).split() for name in cast)
        or (len(answer) > 6 and answer in _key(setup))
        or re.search(r"\b(?:decided to|chose to|learned that|in the end|finally|thanked|solved|managed to)\b", setup, re.I)
        or len(set(map(_key, item["options"]))) != len(item["options"])
    )


def refine(content, snapshot, story_id):
    quiz = (content or {}).get("quiz") or {}
    items = quiz.get("activities", [])
    if len(items) != 5 or [a.get("mode") for a in items] != ["practice"] * 2 + ["transfer"] * 3:
        return content
    goals = (snapshot or {}).get("learning_objectives") or content.get("learning_objectives") or []
    goal = next((g.strip() for g in goals if isinstance(g, str) and g.strip()), "")
    if not goal:
        goal = content.get("curiosity_question") or (snapshot or {}).get("title") or "Use the lesson from the story"
    if re.search(r"\b(honest\w*|truth\w*|lying|lies?)\b", goal, re.I):
        cards = _HONESTY
    elif re.search(r"\b(sharing|share|take turns|taking turns|fair shares)\b", goal, re.I):
        cards = _SHARING
    else:
        label = re.sub(r'[.!?;“”\[\]"]+', " ", goal).strip()
        cards = _general(label if 1 <= len(label) <= 155 else "Apply the story lesson")
    cast = {_key(c["name"]).split()[0] for c in content.get("characters", []) if _key(c["name"])}
    cast -= {"the", "a", "an", "may", "will", "summer", "rose", "hope"}
    output = items[:2]
    seen = {_key(a["prompt"]) for a in output}
    seed = sha256(str(story_id).encode()).digest()
    def resolution(activity):
        answer = _key(activity["options"][activity["answer_index"]])
        return "lost and found" if re.search(r"\blost (?:and )?found\b", answer) else answer

    for i, item in enumerate(items[2:]):
        outcome = resolution(item)
        repeated = len(outcome.split()) >= 3 and any(resolution(a) == outcome for a in output)
        if repeated or _weak(item, seen, cast) or item["setup"] in [a["setup"] for a in output]:
            alternatives = cards[i:] + cards[:i] + _general("Apply the story lesson")
            setup, question, hint, *pairs = next(
                (card for card in alternatives if _key(card[1]) not in seen), cards[i])
            if _key(question) in seen:
                question = "Think about this situation. " + question
            shift = (seed[0] + i) % 3
            ordered = pairs[shift:] + pairs[:shift]
            item = dict(item, setup=setup, prompt=question, hint=hint, feedback=pairs[0][1],
                        options=[p[0] for p in ordered], consequences=[p[1] for p in ordered],
                        answer_index=(-shift) % 3)
        seen.add(_key(item["prompt"]))
        output.append(item)
    return {**content, "quiz": {**quiz, "activities": output}}
