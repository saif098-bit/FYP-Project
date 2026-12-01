# StorySpark AI project status

## December 2026 · Research and reliability pass

### Architecture and audit

The React/Vite studio submits a story brief to FastAPI. PostgreSQL stores account-owned stories, generation jobs and activity results. FastAPI dispatches to Veloura and receives authenticated progress, upload and completion callbacks. The audited workflow export has 102 nodes and 90 connection entries. The principal paths are story planning and structured output, character bible and references, scene prompts and reference routing, bounded visual review and redraw, narration and Piper, comic planning and layout, quiz validation, local video rendering, upload and completion. Checkpoint and dispatcher behavior beyond the existing regression fixtures still needs live fault-injection verification.

Execution #1310 logged 666 seconds of vision pauses and 251 seconds in comic response recovery. The disconnect did not establish its cause. The release includes the native comic response node, a per-pass 90-second vision retry-wait budget and panel validation that repairs malformed model output. Vision results without sufficient evidence use the existing unverified preview path. Confirmed mismatches still trigger corrective handling. Existing provider and upload contracts remain in use.

### Competitor evidence and product opportunities

| Product | Publicly documented experience | Opportunity and evidence gaps |
| --- | --- | --- |
| [ZunoTales](https://www.zunotales.com/) | Closest verified match for “Zoonotails.” Describes AI illustrated and narrated stories for ages 3–12, curriculum topics, literacy games and classroom tools. | Task-specific follow-up from saved results is a direction to test. Video, continuity enforcement and assessment internals were not independently established. |
| [Storybird](https://storybird.com/books/) | Art-led authoring, writing curriculum, challenges and educator feedback. [Artwork guide](https://storybird.com/blogentry/use_your_own_images) documents supplied art and uploads. | Preserve educator control of the topic and creative brief. AI generation, video and automated assessment were not established for this Storybird product. |
| [Storywizard](https://www.storywizard.ai/education) | Classroom storytelling and personalized education. Its [family offering](https://www.storywizard.ai/families) documents AI illustrations, character naming, styles and voice or typed ideas. | Learn from guided creation. Animated video and internal character consistency methods were not verified. No signed-in classroom test was performed. |
| [StoryBee](https://storybee.app/app) | Describes AI narration and playback for created stories. | Keep narration and flexible playback central. Age-based assessment, continuity tooling and video were not verified in the reviewed material. |
| PibotC | The exact name and close variants did not yield a verifiable official children's storytelling product. | Identity unresolved. No feature claims made. |

### Research and design implications

| Evidence and question | Result, boundary and decision |
| --- | --- |
| [Mayer and Moreno, 2003](https://arctraining.github.io/instructor-training/files/papers/mayer-reduce-cognitive-load-2003.pdf#page=1). How can audiovisual instruction avoid overloading learners? | Align narration and imagery, remove unrelated details and consider pacing. Multimedia experiments motivate scene-level coherence checks, with transfer measured independently. They do not establish effectiveness for generated stories. |
| [Takacs, Swart and Bus, 2015](https://doi.org/10.3102/0034654314566989). Do multimedia and interactive storybook features help children? | Congruent multimedia showed benefits in comprehension and expressive vocabulary. Added interactivity could distract. Study heterogeneity limits conclusions by media type. Keep the new recall activity separate from playback. |
| [Höffler and Leutner, 2007](https://doi.org/10.1016/j.learninstruc.2007.09.013). When does instructional animation outperform static imagery? | Representational motion was more promising than decorative motion. Pooled contexts varied. Use comics for stable scenes and prioritize motion that explains change in future video work. |
| [Karpicke et al., 2014](https://www.sciencedirect.com/science/article/pii/S2211368114000655). Can elementary learners benefit from retrieval with guidance? | Unguided recall was difficult. Keep existing hints and feedback accessible during optional replay. Effects depend on guidance and materials. |
| [Zigterman, Simone and Bell, 2015](https://pubmed.ncbi.nlm.nih.gov/24805305/). Does within-session spacing improve delayed recall in children? | Spaced recall improved 30-minute word-pair retrieval in 7–11-year-olds. A 24-hour story review is a product choice and requires evaluation. |
| [Goossens et al., 2016](https://doi.org/10.1002/acp.3245). Do laboratory retrieval and spacing findings generalize to classroom vocabulary? | The multi-classroom study did not find the expected advantages. Measure delayed recall and transfer separately from immediate quiz scores and engagement. |
| [Zhang et al., 2022](https://doi.org/10.1145/3491102.3517479). How can AI support parent-child story dialogue? | StoryBuddy explored configurable adult involvement and guided interactions. Prototype evidence motivates keeping review in the educator or parent workspace. It does not establish longer-term learning gains. |
| [Sailer and Homner, 2020](https://doi.org/10.1007/s10648-019-09498-w). How does gamification affect learning? | Reported effects varied across cognitive, motivational and behavioral outcomes. Omit extra reward mechanics in this pass and evaluate comprehension directly. |

### Implemented and prioritized

1. **Recall practice.** The progress page uses the latest outcome per learner, story and prompt. A solved activity becomes eligible for revisiting after 24 hours. The section groups links by learner and story and respects the learner filter. The story opens on its existing activity step. No schema change, provider request or paid dependency. Replaying familiar questions is practice. A study of retention should use parallel questions and novel transfer scenarios.
2. **Mobile activity attempts.** The activity runner now creates a UUID with browser random bytes, including on plain HTTP over a local Wi-Fi connection. Existing request and deduplication contracts are preserved.
3. **Workflow reliability.** Ship the verified comic and visual-review fixes together with the native extension and the credential-safe workflow template. Prioritize live provider failure injection and render-stage resume verification before broader rework.
4. **Future experiments.** An objective-to-scene alignment check has higher priority than mid-story branching. It requires explicit objective identifiers through the planner, validated scene evidence and a rubric. Adaptive hints and misconception feedback need stable activity identifiers and a way to measure transfer. These are pending. Comprehensive prompt rewriting, broader academic coverage and child testing are pending.

### Verification

- Frontend tests 10/10, TypeScript and Vite production build passed.
- Backend tests 42/42. Four n8n fixture scripts passed, covering continuity, retry policy, quiz and callback handling, and visual evidence.
- Docker Desktop reported running, but the Linux engine named pipe was unavailable during the audit. Fresh deployment verification, provider-backed story generation, elapsed time, live inbox testing and measured learning outcomes remain open.
