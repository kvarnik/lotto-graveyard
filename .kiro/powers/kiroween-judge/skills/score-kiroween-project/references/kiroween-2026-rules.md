# Kiroween 2026 Official Rules: judging-relevant digest

Source: https://kiroween.devpost.com/rules, snapshot taken from the version marked
"Updated November 16, 2026". This file is the single source of truth for the
scoring skill. Do not fetch the rules from the web. If the user says the rules
changed, ask them to paste the changed text and use that instead.

Text in quotation marks is verbatim from the rules.

## 1. Dates (Pacific Time)

| Period | Start | End |
|---|---|---|
| Registration | Oct 13, 2026 8:30 am | Dec 4, 2026 2:00 pm |
| Submission | Oct 30, 2026 9:00 am | Dec 4, 2026 2:00 pm |
| Judging | Dec 16, 2026 1:00 pm | Jan 29, 2027 1:00 pm |
| Winners announced | ~Feb 3, 2027 9:00 am | |

- "No extensions will be granted. Late Submissions will not be accepted."
- Kiro credit requests (4,000 credits per entrant) due Dec 1, 2026 12:00 pm PT; codes must be redeemed by Dec 4, 2026.

## 2. Eligibility (summary)

- Individuals of age of majority, teams of up to 3, or organizations.
- Excluded: residents of Quebec, Argentina, Brazil, Italy, Philippines, Russia, Cuba, Iran, North Korea, Syria, Belarus, Crimea, DNR, LNR, UAE and other OFAC-sanctioned countries; Sponsor (AWS) / Devpost employees, judges, and their families/households/affiliates.
- Projects developed with financial or preferential support from AWS or Devpost are ineligible.

## 3. Categories (pick one)

- **Resurrection**: "Bring your favorite dead technology back to life. Reimagine obsolete tech with today's innovations or solving tomorrow's problems."
- **Frankenstein**: "Stitch together a chimera of technologies into one app. Bring together seemingly incompatible elements to build something unexpectedly powerful."
- **Skeleton Crew**: "Build a skeleton code template lean enough to be clear but flexible enough to support various use cases. Show us its versatility with two distinct applications from your foundation." The repo "must contain 2 separate repo folders for the 2 separate applications."
- **Costume Contest**: "Build any app but show us a haunting user interface that's polished and unforgettable. Bring in spooky design elements that enhance your app's function."

## 4. Project requirements

- "Entrants must build a working software application using Kiro (IDE, CLI, Web, and/or Kiro Crew)". "Insufficient use of Kiro will result in disqualification at the Judges' sole discretion."
- **Functionality**: must install and run consistently on its intended platform and "function as depicted in the video and/or expressed in the text description."
- **New projects only**: newly created after the Submission Period started (Oct 30, 2026). Frameworks, libraries, and starter templates are allowed, but "must disclose any other pre-existing code or work incorporated into the Project."
- **Third-party integrations**: SDKs, APIs, and data must be used in line with their terms and licenses.
- **Open source use**: allowed if licenses are respected and the project "enhances and builds upon" the open source product.
- **IP**: must be the entrant's original work and not infringe others' rights.

## 5. Submission requirements (hard checklist)

1. Project built with Kiro that meets the project requirements.
2. URL to the functional application. Login credentials and instructions go in the Devpost form if needed. Must be available free of charge to judges until judging ends.
3. Text description of features and functionality.
4. Demo video:
   - "should be less than three (3) minutes. Judges are not required to watch beyond three minutes"
   - shows the project functioning on the device it was built for
   - "must be uploaded to and made publicly visible on YouTube"
   - "must not include third party trademarks, or copyrighted music or other material unless the Entrant has permission"
5. Public code repository on **GitHub** ("NOT GitLab or BitBucket"):
   - contains all source, assets, and instructions needed to run it
   - public and open source with a license file "detectable and visible at the top of the repository page (in the About section)"
   - "must contain the /.kiro directory at the root of the project to show usage of Kiro such as specs, hooks, and steering. Do NOT add the /.kiro directory or sub-folders to your .gitignore, as this could disqualify your submission."
6. Name the category and any bonus categories.
7. **Write-up on how Kiro was used.** "Judges must understand how effectively you used Kiro to develop your project. Show us your next-level understanding of Kiro features", for example:
   - Kiro IDE, CLI, Web, Crew: how did they differ, if you tried several?
   - Custom agents: which did you create or use, in which Kiro app, and with what impact?
   - Agent hooks: which workflows did you automate and how did that help?
   - Spec-driven development: how was the spec structured, how did it help, how did it compare to vibe coding?
   - Steering docs: how did steering improve responses, and which strategy helped most?
   - MCP: what did extending Kiro enable that would otherwise be hard or impossible?
   - Property-based testing (PBT): did PBT catch issues unit tests missed, and for which requirements?
   - Kiro powers: which powers did you use, and did they bring in tooling you would not have used otherwise?
8. All materials in English, or with English translations.

## 6. Judging

Judging "may utilize expert panels, peer review, automated AI-driven analysis, or any combination thereof". "Judges are not required to test the Project and may choose to judge based solely on the text description, images, and video provided in the Submission."

### Stage One: pass/fail

"whether the ideas meet a baseline level of viability, in that the Project reasonably fits the theme and reasonably applies the required tools featured in the Hackathon."

### Stage Two: five equally weighted criteria, 10 points each (50 total)

- **Potential Impact** (20%, 10 pts): "Does the project make a credible case for solving a real problem for a real audience? Does the solution address that problem based on what's demonstrated? How useful, intuitive, and accessible is it? Would someone actually use this?"
- **Technological Implementation** (20%, 10 pts): "How thoroughly and skillfully does the project use Kiro? Was there a thoughtful strategy to AI development? Was a variety of Kiro tools used impactfully? Does the project show a deep understanding of Kiro features? Was there experimentation?"
- **Design** (20%, 10 pts): "Does the project deliver a complete, coherent product experience, not just a technical proof of concept? Is the design intuitive, polished, and intentional?"
- **Innovation/Idea** (20%, 10 pts): "How creative and novel is the concept, and does the project differ from existing concepts? Are any unusual technologies or public resources (like datasets) leveraged or combined in a unique way?"
- **Presentation** (20%, 10 pts): "Does the video clearly demonstrate the project working end-to-end? Does the pitch communicate what problem is solved, who it's for, and why it matters? Is the overall presentation easy to follow? Is the presentation creative and memorable?"

Category prizes use the same criteria within each category. Ties are re-scored from scratch on a 20-point-per-criterion scale.

## 7. Prizes

| Prize | Award | Qty | Eligibility notes |
|---|---|---|---|
| 1st / 2nd / 3rd Overall | $30k / $20k / $10k | 1 each | All eligible submissions |
| Best Resurrection / Frankenstein / Skeleton Crew / Costume Contest | $5,000 each | 1 each | Submitted in that category |
| Best Startup Project | $10,000 | 1 | Founder confirmation, LinkedIn, startup website |
| Best Ghost of Kiroween Past | $2,000 | 1 | Registered for Kiroween 2025; 2026 project newly created |
| Best Kiro Crew App | $1,000 | 1 | Separate public GitHub repo for a Kiro Crew app plus write-up; judged by the Kiro team among top 50 on value/usefulness and technical innovation |
| Best Student Project (1 per category) | 1-yr Kiro Pro Max + $1,500 | 4 | All team members are students; LinkedIn, student emails, year, degree, school |
| Best Demo | $1,000 | 1 | Highest Presentation score among the top 10% overall |
| Bonus Blog | 2,000 Kiro credits | 100 | Public blog post on a third-party platform during the submission period that mentions Kiroween 2026 |
| Social Blitz | 3-month Kiro Pro+ | 5 | Post that **starts with** `#KiroweenHackathon26`, shares your favorite thing about Kiro and how it changed your approach; judged on original thoughts (not AI writing), insights, and asset quality |

A project can win one Overall prize OR one Category prize, plus any number of Bonus prizes.

## 8. Common disqualification risks (derived from the rules above)

- `.kiro/` missing at repo root, not committed, or listed in `.gitignore`.
- Repo not on GitHub, not public, or no detectable open source license.
- Project or most of its commits predate Oct 30, 2026 without disclosure of pre-existing work.
- No working app URL, or the app does not match the video/description.
- Video missing, not public on YouTube, or uses copyrighted music or third-party trademarks without permission.
- Skeleton Crew entry without two separate app folders.
- "Insufficient use of Kiro."
