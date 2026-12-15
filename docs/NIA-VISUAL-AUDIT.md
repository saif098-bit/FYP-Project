# Visual audit of Nia and the Windy Playground

## Original output

Reviewed all five source scene illustrations, all five comic pages, and frames sampled every four seconds. Sam was named in narration and dialogue in the first two scenes but was missing from the illustrations. Nia's apparent character design shifted across scenes. The red ribbon varied between a hand-held strip, a flag and a broad cloth. Some crops cut off faces and the adventure introduction was clipped during its camera move. The original saved MP4 and comic pages are preserved as historical output.

## Targeted changes

The six modified workflow nodes are Basic LLM Chain, Build Scene Reference + Prompt, Build Request, Build Comic Planner Request, Crop Comic Panels and Comic Page Layout. Validation2 now adds explicitly visible named characters to the cast shared with the image and narration stages. Check Pictures asks the existing reviewer to check the depicted cast, ribbon size, grip and shape. Prompts commit to one visible moment and stable props. Comic crops fall back to the whole illustration when a required person's position is missing. The video renderer fits the entire adventure introduction. These changes add no nodes, model calls or providers.

## Real account test

Maya and Leo Test the Red Ribbon was generated through the regular account. Execution 1389 showed both characters in the declared cast for every scene and visual review reported both present across the five scene reviews. It rejected scenes 3 and 5 for a sash replacing the ribbon. The final scene prompt also requested both calm and moving ribbon states for one still. Tightened the existing prompt to show one current result, require the same hand grip, and refer to the earlier state in the narration.

Execution 1391 completed in 532.9 seconds and saved a 126-second 1080p MP4 and five comic pages. Its result stored five visual review warnings because the Groq cooldown exceeded ten minutes. Actual reviewed output showed Leo only in scene 1. Several ribbons wound around Maya's waist or appeared as several strips. Video captions and comic dialogue still referred to visible actions by Leo where he was absent. The introduction now fits the frame. A later detail crop still clipped faces and the AI-generated adventure illustration still contained stray lettering.

Manual sample rubric uses one pass per scene for each of five checks. Both intended characters are present in 1 of 5 scenes. Maya's core design stays recognizable in 5 of 5. A single narrow hand-held strip is clearly shown in 1 of 5. All captioned and spoken scene actions agree with the pictured cast and action in 0 of 5. Video and comic reuse the corresponding illustration in 5 of 5. The sample scored 12 of 25 checks, or 48%, below the 90% target. This is a score for the observed test only.

All 44 existing backend and workflow tests passed for the local patch. A regression check recovered a named observer omitted from a declared cast and excluded a character who was only remembered. The adapted GitHub copy passed its continuity and visual-review tests. The Desktop and published Veloura carry the targeted fixes. The prepared GitHub changes were held after the visual acceptance target was missed.
