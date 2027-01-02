---
name: safe-release
description: "Use when putting a new version of a website or web app live: preview, tests, the user's yes, switch, check of the live address, way back. Not for local test builds."
---

# Safe release

The flow is: preview, test, yes, switch, check, report. Talk to the user briefly and in their language.

## 1. Before the release

- Put the version at a preview address first. It must be built and served the same way as the live version.
- Run the project's fixed test scripts on desktop and phone size. If there are none, add them to the repository, so that they can be run again without writing them anew.
- Note what was only simulated, such as a real phone, and ask the user to check that.
- Get the user's yes for exactly this version. A later change needs a new yes.
- Look at how the live address is served: which server, which folder, which cache. If that setup changes with the release, treat it as a step of its own and test it in the preview first.
- Make sure that the version before can be restored with one command, and know that command.

## 2. Switch

- Publish the files that were tested in the preview. Do not build them again.
- Exchange only the files and leave the web server running. Use the project's release script if there is one.
- Never let an old and a new server answer on the same address. If a server has to be replaced, stop the old one first and say that there is a short break.
- Keep the version before next to the new one.
- Do not delete data, change databases or touch other services as part of the switch without asking.

## 3. Check the live address

Only say "live" after these checks on the real address:

- Call the page at least ten times in a row. Every answer must be 200 and show the new version. A mix of old, new and errors points to two servers or a cache.
- Load the scripts, styles and images that the page refers to. None may be missing or forbidden.
- Open it in a browser with an empty cache and with the old version in the cache, at desktop and phone size. There must be no script errors.
- Walk through the most important flow once.

## 4. If something is wrong

- Restore the version before first if the cause is not clear at once. Look for the cause afterwards.
- Tell the user what they see, whether the old version is back, and what happens next.
- Add a test or a step to the release script, so that the same fault is found earlier next time.

## Report

State the live link, what is new, what was checked, what was not checked, and how to go back. Name faults openly, with how long they lasted.
