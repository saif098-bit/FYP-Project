import re
import unittest

from app.lesson_quality import guided_notes, refine
from app.story_content import clean_story_content


def fixture():
    def activity(i):
        return dict(kind="branch", mode="practice" if i < 2 else "transfer",
                    setup="[learners] Mina chose to help.", prompt=("Who came first?" if i != 1 else "What happened last?"),
                    options=["Help", "Wait", "Leave"], consequences=["Good", "Late", "Missed"],
                    hint="Look again", feedback="Good", answer_index=0)
    return {"characters": [{"name": "Mina"}], "quiz": {"version": 1, "activities": [activity(i) for i in range(5)]}}


class LessonQuality(unittest.TestCase):
    def test_repeated_resolution_and_merchandise(self):
        data = fixture()
        activities = data["quiz"]["activities"]
        for a in activities:
            a["options"] = ["Take it to the lost and found desk", "Wait", "Leave"]
        for index, item in enumerate(activities[2:]):
            item["prompt"] = f"Where should the child take item {index}?"
            item["setup"] = "[learners] entered a shop. A toy had a price tag. It was on a shelf. Nobody was nearby. A clerk walked by."
            item["consequences"][0] = "The owner can find it."
        result = refine(data, {"learning_objectives": ["Be honest"]}, "example")
        revised = result["quiz"]["activities"][2:]
        self.assertEqual(len({a["options"][a["answer_index"]] for a in revised}), 3)
        self.assertTrue(all("price tag" not in a["setup"] for a in revised))

    def test_repair(self):
        for goal in ["Sharing", "Honesty", "Compare paper shapes", "x" * 200, ""]:
            data = fixture()
            result = refine(data, {"learning_objectives": [goal]}, "demo")
            activities = result["quiz"]["activities"]
            self.assertEqual(clean_story_content(result)["quiz"], result["quiz"])
            self.assertEqual(activities[:2], data["quiz"]["activities"][:2])
            self.assertEqual(len({a["prompt"] for a in activities}), 5)
            for a in activities[2:]:
                self.assertEqual(a["setup"].count("[learners]"), 1)
                self.assertEqual(len(re.findall(r"[.!?]+(?=\s|$)", a["setup"])), 5)
                self.assertNotIn("Mina", a["setup"])
                self.assertNotIn(a["options"][a["answer_index"]], a["setup"])
                self.assertEqual(a["consequences"][a["answer_index"]], a["feedback"])
            self.assertEqual(result, refine(result, {"learning_objectives": [goal]}, "demo"))

    def test_preserves_good_work(self):
        data = fixture()
        item = data["quiz"]["activities"][3]
        item.update(prompt="How can you help?", setup="[learners] walked home. It was late. Rain fell. A friend slipped. No one else was near.")
        self.assertEqual(refine(data, {}, "demo")["quiz"]["activities"][3], item)
        item["setup"] = "After lunch, " + item["setup"]
        self.assertEqual(refine(data, {}, "demo")["quiz"]["activities"][3], item)
        for old in [None, {}, {"quiz": {"activities": []}}]:
            self.assertIs(refine(old, {}, "demo"), old)
        self.assertEqual(guided_notes("x" * 999), "x" * 999)
        self.assertTrue(guided_notes("A park").startswith("A park "))
