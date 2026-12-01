<p align="center"><img src="blueprint/web/static/ark-logo.svg" width="88" height="88" alt="Inspiration Ark’s twin-sail logo"></p>
<h1 align="center">Inspiration Ark · Agent Workshop</h1>
<p align="center"><a href="README.md" lang="zh-CN">简体中文</a> · <strong>English</strong></p>

<p align="center">Design an agent on your own computer. Start with an idea, define its requirements, try out the design, and hand it off to a developer.</p>
<p align="center"><a href="#quick-start">Quick start</a> · <a href="#workbench-features">Workbench features</a> · <a href="#examples">Examples</a> · <a href="#saving-and-backups">Saving and backups</a></p>

Choose a starting point in the workbench. If you have an idea, select **新建产品 (New product)** and describe who would use the agent and when. If you already have code, select **检查一个项目 (Inspect a project)** and choose a local folder to see which capabilities the implementation may still need.

## Who it’s for

- **Product managers and designers** can use the workbench before a project kicks off. When would someone reach for this agent? How much of the task should it handle? Which actions need human approval? Capture those decisions in a requirements document for review.
- **Independent developers** can scope a first release before choosing components. An agent that produces a one-off answer has different requirements from one that needs to remember where the user left off.
- **Developers taking over an existing agent** can start with the code. Inspect the project folder, review the gaps and the requirements inferred from the implementation, and decide what to tackle next.

## Workbench features

| Question | What to do | What you get |
| --- | --- | --- |
| What belongs in the first release? | In **新建产品 (New product)**, describe a user and one concrete task. Work through the open questions. | A requirements document, a component plan, and a record of deferred or unresolved decisions. |
| How would the proposed agent respond? | Use **试玩 (Try it out)** to walk through a task as the user. Flag an unexpected reply and carry it into **加新需求 (Add a requirement)**. | A sample conversation with simulated tool results, plus feedback tied to the interaction that prompted it. |
| How do I hand the design to a developer? | Export the handoff package for a developer or an AI coding tool. | A ZIP with requirements, a design plan, revision history, reference components, and handoff instructions. |
| What’s missing from the code I already have? | Use **检查一个项目 (Inspect a project)** to read a local project folder, then compare the report with the implementation. | A gap report and a requirements document inferred from the code. |

## Examples

### Turn a toy photo into a family play

Imagine a parent photographing the toys on a table and asking for a scene to act out with their child. Before building this “Toy Theater” agent, a developer needs to know the child’s age, whether every toy should get a part, and whether to keep the photo after the play.

Try a request against the first design: “We only have five minutes tonight. Can both puppets have a speaking part?” If the script runs long, add “performable in five minutes” to the requirements and export the revised plan. The repository includes a complete design for this scenario. [Read the Toy Theater example plan (Chinese)](docs/examples/方案示例-玩具剧场-真实运行.md)

### Inspect an existing codebase

The sample project, minimal-bot, is a command-line operations assistant. Read the code alongside its inspection report to see what evidence supports each finding and which gaps to address first. [Explore minimal-bot](evals/reverse/minimal-bot) · [Read the gap report (Chinese)](docs/examples/差距报告示例-minimal-bot-真实运行.md)

## Quick start

**On macOS**, download and extract the source, then double-click `启动界面.command` in the project folder. The workbench opens in your browser. Keep the terminal window open while you use it.

**From a terminal on macOS or Linux**, install Python 3.10 or later and run these commands from the project root.

```sh
bash setup.sh
.venv/bin/python -m blueprint ui
```

Open **设置 (Settings)**, choose a model provider, enter your own API key and model, and save. Online generation uses your provider account’s quota. To explore the workflow without a key, use offline demo mode.

## Saving and backups

Saved products and inspection results live in the project’s `out/` directory. Local model settings are stored in `.env`. To resume after closing the browser or restarting the app, launch it from the same project folder. Some unfinished conversation drafts are stored in the browser and may be lost if you clear site data.

Copy `out/` to back up your work. A fresh download starts with an empty workspace and requires its own model configuration for online use. People connecting to the same running server see that server’s workspace.

Inspiration Ark is released under the [MIT License](LICENSE).
