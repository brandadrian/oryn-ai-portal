#!/usr/bin/env python3
"""Let the local language model build one new thing from a guide and a finished specification.

Usage: tools/build_with_local.py docs/guides/GUIDE.md SPECIFICATION.md [--try]

The model answers with changes to content files only. They are put into the files, then `npm run check` runs.
What the check says goes back to the model, at most twice. With --try the files are restored at the end.
"""
import json
import re
import subprocess
import sys
import time
from pathlib import Path

from ask_local import ask

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "src/content"
ROUNDS = 3
FORMAT = """Answer only with JSON, no other text:
{"changes": [{"file": "src/content/2027/name.json", "path": ["list", 0, "lines"], "add": "value"}]}
"path" leads from the top of the file to a list or an object. "add" puts the value at the end of that list.
For an object give "key" as well: {"file": ..., "path": [...], "key": "name", "add": value}.
Change nothing else. Use texts and numbers exactly as in the specification. If something is missing there,
answer {"question": "what is missing"} instead and do not guess."""


def skip(text, at):
    while text[at] in " \t\r\n":
        at += 1
    return at


def span(text, path, at=0):
    """Start and end of the value at `path`, so that the rest of the file stays as it is."""
    decoder = json.JSONDecoder()
    at = skip(text, at)
    if not path:
        return at, decoder.raw_decode(text, at)[1]
    wanted, is_object = path[0], text[at] == "{"
    if text[at] not in "{[" or is_object != isinstance(wanted, str):
        raise ValueError(f"{wanted!r} does not fit here")
    at, index = skip(text, at + 1), 0
    while text[at] not in "]}":
        name = index
        if is_object:
            name, at = decoder.raw_decode(text, at)
            at = skip(text, skip(text, at) + 1)
        if name == wanted:
            return span(text, path[1:], at)
        at = skip(text, decoder.raw_decode(text, at)[1])
        at, index = skip(text, at + 1) if text[at] == "," else at, index + 1
    raise ValueError(f"{wanted!r} does not exist")


def put(change):
    """Writes one change into its file."""
    file = (ROOT / change["file"]).resolve()
    if not file.is_relative_to(CONTENT) or file.suffix != ".json" or not file.exists():
        raise ValueError(f"{change['file']} is not a content file")
    text = file.read_text()
    start, end = span(text, change["path"])
    target = json.loads(text[start:end])
    value = json.dumps(change["add"], ensure_ascii=False)
    if isinstance(target, dict):
        if change["key"] in target:
            raise ValueError(f"{change['key']!r} exists already")
        value = json.dumps(change["key"], ensure_ascii=False) + ": " + value
    elif not isinstance(target, list) or "key" in change:
        raise ValueError(f"{change['path']} is not a list")
    before = text[: end - 1].rstrip()
    file.write_text(before + (", " if target else " ") + value + "\n" + text[end - 1 :])


def run(*command):
    done = subprocess.run(["tools/node.sh", *command], cwd=ROOT, capture_output=True, text=True)
    return done.returncode == 0, re.sub(r"\x1b\[[0-9;]*m", "", done.stdout + done.stderr)


def reasons(output):
    """The lines of the check that say what is wrong."""
    lines = [line.strip() for line in output.splitlines()]
    return "\n".join([line for line in lines if re.search(r"\.json:|[Ee]rror|AssertionError", line)][:12])


def build(guide, specification):
    question = f"{guide}\n\n# Specification\n\n{specification}\n\n# Answer\n\n{FORMAT}"
    before = {file: file.read_text() for file in CONTENT.rglob("*.json")}
    problem, most = "", 0
    for attempt in range(1, ROUNDS + 1):
        for file, text in before.items():
            file.write_text(text)
        start = time.time()
        answer, _ = ask(question + problem)
        print(f"Attempt {attempt}: answer after {time.time() - start:.1f} s")
        try:
            result = json.loads(re.search(r"\{.*\}", answer, re.S)[0])
            if "question" in result:
                print("The specification is incomplete:", result["question"])
                return before, False
            if len(result["changes"]) < most:
                raise ValueError(f"{most} changes are needed. Do not leave out the wrong one, correct it")
            most = len(result["changes"])
            for change in result["changes"]:
                print(" ", json.dumps(change, ensure_ascii=False))
                put(change)
            run("npx", "prettier", "--write", "src/content")
            is_good, output = run("npm", "run", "check")
            mistakes = "" if is_good else reasons(output)
        except (KeyError, TypeError, ValueError) as error:
            is_good, mistakes = False, f"The answer could not be used: {error}"
        if is_good:
            print("Check passed")
            return before, True
        print(mistakes)
        problem = f"\n\nYour last answer:\n{answer}\n\nIt was wrong:\n{mistakes}\n\nCorrect it."
    return before, False


if __name__ == "__main__":
    names = [name for name in sys.argv[1:] if name != "--try"]
    if len(names) != 2:
        sys.exit(__doc__)
    old, is_done = build(*(Path(name).read_text() for name in names))
    if "--try" in sys.argv or not is_done:
        for path, content in old.items():
            path.write_text(content)
        print("The content files are as before")
    sys.exit(0 if is_done else 1)
