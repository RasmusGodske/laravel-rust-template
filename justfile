# Thin wrappers; the work is done by the `template-recipes` skill (.agents/skills/template-recipes/SKILL.md).
# Interactive is the default way to use it: open Claude Code and ask. These start it for you.

# What a headless run may do without asking: edit, run git and the project's own tools, open a draft pull request.
allowed := "Bash(git:*),Bash(cargo:*),Bash(npm:*),Bash(npx:*),Bash(node:*),Bash(just:*),Bash(gh:*),Bash(cp:*),Bash(mkdir:*),Bash(mv:*),Bash(ls:*),Bash(cat:*),Bash(mktemp:*),Bash(sed:*),Bash(grep:*)"

# Start Claude Code and ask what recipes exist
recipes:
    claude "Use the template-recipes skill: list the recipes of the template this project came from."

# Start Claude Code to catch the project up to a newer template version (a person decides)
catch-up:
    claude "Use the template-recipes skill: catch this project up to a newer version of its template."

# No person around: apply recipes headless; the human steps end up as a checklist in the draft pull request
apply-headless +names:
    claude -p "Use the template-recipes skill in headless mode, no person is around: apply the recipes {{names}}. Collect the human steps in the pull request description." --permission-mode acceptEdits --allowedTools "{{allowed}}"

# No person around: catch up headless
catch-up-headless:
    claude -p "Use the template-recipes skill in headless mode, no person is around: catch this project up to the newest version of its template. Collect the human steps in the pull request description." --permission-mode acceptEdits --allowedTools "{{allowed}}"
