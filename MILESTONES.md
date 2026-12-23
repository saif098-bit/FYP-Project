# Lernova verification milestones

These branches build on the existing application at a8ef4d7. Each commit adds a reviewable checkpoint and reruns the earlier checks. This is a retrospective engineering review, not the original development chronology.

Use the [Actions history](https://github.com/saif098-bit/FYP-Project/actions/workflows/lernova.yml) to inspect individual commits. CI uses disposable data and no production credentials. It does not deploy or generate paid stories.

### 01 · Establish a repeatable source review

Check project entry points, JSON syntax, excluded runtime files and common credential patterns. Run `python checks/source.py` locally.

