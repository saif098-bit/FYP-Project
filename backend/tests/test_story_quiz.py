import unittest

from app.story_content import clean_story_content


class StoryQuizTests(unittest.TestCase):
    def test_story_completion_keeps_valid_quiz_and_existing_content(self):
        choice = {
            "kind": "choice", "prompt": "What should Maya do?",
            "options": ["Use the bin", "Ignore the litter"], "answer_index": 0,
            "feedback": "The bin keeps the park clean.",
        }
        recall = {"kind": "recall", "prompt": "What was the lesson?", "feedback": "Use a bin."}
        raw = {"final_answer": "Use a bin.", "quiz": {
            "version": 1, "activities": [{**choice, "answer_index": True}, choice, recall],
        }}
        self.assertEqual(clean_story_content(raw), {
            "final_answer": "Use a bin.", "quiz": {"version": 1, "activities": [choice, recall]},
        })

    def test_invalid_or_missing_quiz_does_not_block_story(self):
        self.assertEqual(clean_story_content({"final_answer": "Use a bin.", "quiz": {
            "version": 2, "activities": [],
        }}), {"final_answer": "Use a bin."})
        self.assertIsNone(clean_story_content({"quiz": None}))

    def test_branch_preserves_action_outcomes_and_rejects_missing_transfer_outcomes(self):
        scene = {"kind": "branch", "mode": "transfer", "setup": "At a picnic.",
                 "prompt": "Where does the cup go?", "hint": "Think about litter.",
                 "options": ["Bin", "Grass"], "consequences": ["The park stays clean.", "The cup stays outside."],
                 "answer_index": 0, "feedback": "The park stays clean."}
        stored = clean_story_content({"quiz": {"version": 1, "activities": [
            scene, {**scene, "consequences": ["", "The cup stays outside."]},
        ]}})
        self.assertEqual(stored["quiz"]["activities"], [scene])

    def test_transfer_retains_long_scenario_and_learner_marker(self):
        setup = ("[learners] found a flat paper bridge in the library. They tried pushing a toy across it. "
                 "The paper bent down between two books. There was another sheet on the desk. "
                 "They wanted to test a shape that could hold the toy.")
        self.assertGreater(len(setup), 180)
        activity = {"kind": "branch", "mode": "transfer", "setup": setup,
                    "prompt": "Which shape could support the toy?", "hint": "Remember how folds helped.",
                    "options": ["A sheet with folds", "A flat sheet", "A torn strip"], "answer_index": 0,
                    "consequences": ["The toy crossed.", "It bent.", "It tore."], "feedback": "Folds help."}
        story = clean_story_content({"quiz": {"version": 1, "activities": [activity]}})
        self.assertEqual(story["quiz"]["activities"][0]["setup"], setup)
