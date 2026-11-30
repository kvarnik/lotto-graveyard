# Scoring rubric

Use these anchors to keep scores consistent across runs. Score each criterion as
an integer from 0 to 10. Choose the highest band whose conditions are all met
by evidence you actually found, then adjust by at most one point within the band.
When evidence is missing, score on what a judge would see, not on what the
project might contain.

Give every score a confidence level:
- **High**: based on files you read in the repo.
- **Medium**: based partly on the README or write-up claims you could not check.
- **Low**: depends mostly on artifacts not in the repo, such as the video or the live site.

## Stage One gate (pass/fail)

Pass only if both are true:
1. **Theme fit**: the project clearly fits Halloween/Kiroween and at least one category definition.
2. **Kiro usage**: `.kiro/` exists at the repo root with real content (at least one spec, hook, steering file, agent, or MCP config) that relates to the code.

If either fails, still score Stage Two, but say clearly that the project would
probably be cut before Stage Two.

## Potential Impact

| Score | Anchors |
|---|---|
| 0–2 | No stated problem or audience. A toy or joke with no use case. |
| 3–4 | Audience is implied but the problem is vague. Hard to see repeat use. |
| 5–6 | Clear audience and problem in the README. The demonstrated flow solves part of it. Basic accessibility. |
| 7–8 | Credible problem for a named audience. The main flow works end to end. Accessibility work is visible (labels, contrast, keyboard use, responsive layout). Someone would plausibly come back. |
| 9–10 | All of the above, plus evidence of real demand (user quotes, data, a niche that is clearly underserved) and a polished, accessible experience. |

Note: entertainment counts as a real problem if the audience is specific and the fun is real. Do not penalize playful projects just for being playful.

## Technological Implementation (how well Kiro was used)

Count these Kiro feature types in `.kiro/` and the write-up:
specs, steering, hooks, custom agents, MCP servers, property-based tests, powers, skills, and use of more than one Kiro surface (IDE, CLI, Web, Crew).

| Score | Anchors |
|---|---|
| 0–2 | No `.kiro/` or empty. No write-up on Kiro use. |
| 3–4 | One feature type, usually a single spec. No explanation of strategy. |
| 5–6 | Two or three feature types. Specs have requirements, design, and tasks, and tasks map to real code. Some write-up. |
| 7–8 | Four or more feature types used with a purpose (for example, hooks that run tests or lint on save, steering that encodes the design system, MCP that does real work). The write-up explains the strategy and compares spec-driven work with vibe coding. Code quality is solid. |
| 9–10 | Broad and deep use with experimentation: custom agents or powers built for the project, PBT tied to spec requirements, several Kiro surfaces compared, and clear before/after evidence of how Kiro changed the build. |

Also check engineering quality, since it shows skill: tests that run, a clean structure, no committed secrets, reproducible setup.

## Design

| Score | Anchors |
|---|---|
| 0–2 | Unstyled or broken UI. A proof of concept only. |
| 3–4 | Styled but inconsistent. Dead ends, placeholder text, or debug pages exposed to users. |
| 5–6 | Consistent visual style and a complete main flow. Some rough edges. |
| 7–8 | Intentional design system (tokens, typography, spacing), a coherent spooky theme that supports the function, error/empty/loading states handled, responsive. |
| 9–10 | Memorable and polished across all states, with motion, sound, or interaction details that feel deliberate. For Costume Contest, this is the bar for winning. |

Repo signals: CSS design tokens, a design spec or steering file, consistent components, few leftover demo/test pages in the deployable root, screenshots in the README.

## Innovation/Idea

| Score | Anchors |
|---|---|
| 0–2 | A tutorial-grade clone (todo app, generic chatbot). |
| 3–4 | A known idea with a Halloween skin. |
| 5–6 | A fresh angle on a known idea, or one unusual pairing of technologies. |
| 7–8 | A clearly novel concept, or an unexpected mix of technologies or public datasets that creates something new. |
| 9–10 | Surprising and original. Judges will remember it, and it would be hard to find an existing equivalent. |

## Presentation

Most Presentation evidence lives outside the repo (YouTube video, Devpost page). Score from what exists: README quality, any video link, a video script, screenshots or GIFs, a Devpost write-up draft. Mark confidence Low if you cannot see the video.

| Score | Anchors |
|---|---|
| 0–2 | No video or write-up exists or is planned. |
| 3–4 | README exists but it is technical only, with no pitch, problem, or audience. |
| 5–6 | Clear README with a pitch and screenshots. A video link exists but the content is unverified. |
| 7–8 | Pitch states problem, audience, and why it matters. Video script or storyboard covers the full flow in under 3 minutes. Live URL works. |
| 9–10 | All of the above, plus a creative, memorable presentation (strong hook in the first 10 seconds, narrative, original music or sound, Kiro usage shown on screen). |

## Total and interpretation

Total = sum of the five criteria, out of 50.

| Total | Rough meaning |
|---|---|
| < 20 | Unlikely to place. Fix blockers first. |
| 20–29 | Solid entry, mid-pack. |
| 30–39 | Competitive for a category prize. |
| 40+ | Contender for an overall prize. |

These bands are a heuristic for prioritising work, not a prediction of the result.

## Choosing the 10 suggestions

1. Disqualification risks and hard-requirement gaps come first, whatever their point value.
2. Order the rest by estimated points gained per hour of effort.
3. Each suggestion must name the criterion it targets, an estimated gain (for example "+1 to +2 Design"), an effort size (S < 1h, M 1–4h, L > 4h), and concrete files, paths, or features in this repo.
4. Do not give generic advice ("improve the UI", "add more tests"). Say what to change and where.
5. Cover at least three different criteria across the 10 suggestions.
6. Include at least one suggestion about the Kiro write-up and at least one about the video, unless both are already strong.
7. Mention bonus prizes the user could still realistically qualify for (Blog, Social Blitz, Best Demo) when the effort is small.
