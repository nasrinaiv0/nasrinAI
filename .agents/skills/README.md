# NasrinAI development-agent skills

NasrinAI vendors 42 development skills from two MIT-licensed collections.

| Collection | Skills | Pinned commit | License |
|---|---:|---|---|
| [Matt Pocock Skills](https://github.com/mattpocock/skills) | 27 | [`4ae2317`](https://github.com/mattpocock/skills/tree/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d) | [LICENSE.mattpocock](LICENSE.mattpocock) |
| [Superpowers](https://github.com/obra/superpowers) | 15 | [`22f0b46`](https://github.com/obra/superpowers/tree/22f0b463e7a5e579904dd6211a520321035526f7/skills) | [LICENSE.superpowers](LICENSE.superpowers) |

The Superpowers import preserves each skill's companion files, including its references, prompts, templates, and local helpers. Compatible agents discover them from this directory. Optional features use the tools and permissions provided by the host agent. Set `SUPERPOWERS_DISABLE_TELEMETRY=1` when using the optional visual brainstorming companion to suppress its remotely hosted branding.

The files live under `.agents/skills/<skill-name>/SKILL.md` for discovery by compatible coding agents. They support development, testing, reviews, specifications, debugging, and handoffs. They **do not grant website users OS, repository, network, or tool access** or automatically install as a runtime capability in NasrinAI chat.

Experimental, deprecated and in-progress upstream skills are excluded. To refresh this pinned copy, review the upstream diff, security implications, links, and license, then run the existing regression suite before merging. No automatic upstream execution or runtime fetching is enabled.

Run `python3 scripts/validate_superpowers_skills.py` from the repository root to check the 15 pinned Superpowers entrypoints and license file. The check reads the files without running their bundled helpers. CI runs the same check through the Python regression suite.
