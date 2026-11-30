#!/usr/bin/env bash
# Collects read-only evidence from a project repo for Kiroween 2026 scoring.
# Makes no network calls and changes no files.
# Usage: collect-evidence.sh [project_root]

set -u

ROOT="${1:-.}"
cd "$ROOT" 2>/dev/null || { echo "ERROR: cannot cd to $ROOT"; exit 1; }

SUB_START="2026-10-30"
SUB_END="2026-12-04"

section() { printf '\n## %s\n' "$1"; }
kv() { printf -- '- %s: %s\n' "$1" "$2"; }

IS_GIT=0
git rev-parse --is-inside-work-tree >/dev/null 2>&1 && IS_GIT=1

# Files that would be pushed: tracked plus untracked-but-not-ignored.
list_files() {
  if [ "$IS_GIT" -eq 1 ]; then
    git ls-files --cached --others --exclude-standard
  else
    find . -type f -not -path './node_modules/*' -not -path './.git/*' | sed 's|^\./||'
  fi
}

ALL_FILES="$(list_files)"
TEXT_FILES="$(printf '%s\n' "$ALL_FILES" | grep -E '\.(html?|css|scss|js|jsx|ts|tsx|vue|svelte|py|md|json|ya?ml|sh)$' | grep -v -E '(^|/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$')"

grep_files() {
  # grep_files <grep args...>  -- runs grep over TEXT_FILES safely
  printf '%s\n' "$TEXT_FILES" | tr '\n' '\0' | xargs -0 grep -I "$@" 2>/dev/null
}

echo "# Kiroween evidence report"
kv "Project root" "$(pwd)"
kv "Collected at" "$(date '+%Y-%m-%d %H:%M %Z')"

section "Git and GitHub"
if [ "$IS_GIT" -eq 1 ]; then
  REMOTE="$(git remote get-url origin 2>/dev/null || echo none)"
  kv "origin" "$REMOTE"
  case "$REMOTE" in *github.com*) kv "Hosted on GitHub" "yes" ;; none) kv "Hosted on GitHub" "no remote" ;; *) kv "Hosted on GitHub" "NO (rules require GitHub)" ;; esac
  kv "Branch" "$(git rev-parse --abbrev-ref HEAD 2>/dev/null)"
  kv "HEAD" "$(git rev-parse --short HEAD 2>/dev/null)"
  kv "Commit count" "$(git rev-list --count HEAD 2>/dev/null)"
  kv "First commit" "$(git log --reverse --format='%aI %s' 2>/dev/null | head -1)"
  kv "Latest commit" "$(git log -1 --format='%aI %s' 2>/dev/null)"
  kv "Commits before submission start ($SUB_START)" "$(git log --before="$SUB_START 00:00" --format=%h 2>/dev/null | wc -l | tr -d ' ')"
  kv "Commits after submission end ($SUB_END)" "$(git log --after="$SUB_END 23:59" --format=%h 2>/dev/null | wc -l | tr -d ' ')"
  kv "Uncommitted changes (files)" "$(git status --porcelain 2>/dev/null | wc -l | tr -d ' ')"
  kv "Untracked files not ignored" "$(git ls-files --others --exclude-standard | wc -l | tr -d ' ')"
else
  kv "Git repository" "NO"
fi

section ".kiro directory"
if [ -d .kiro ]; then
  kv ".kiro exists at root" "yes"
  for sub in specs steering hooks agents settings skills powers prompts; do
    if [ -d ".kiro/$sub" ]; then
      kv ".kiro/$sub files" "$(find ".kiro/$sub" -type f | wc -l | tr -d ' ')"
    fi
  done
  if [ -d .kiro/specs ]; then
    echo "- Specs:"
    for d in .kiro/specs/*/; do
      [ -d "$d" ] || continue
      parts=""
      for f in requirements.md design.md tasks.md bugfix.md; do [ -f "$d$f" ] && parts="$parts $f"; done
      total=0; done_n=0
      if [ -f "${d}tasks.md" ]; then
        total=$(grep -c -E '^\s*- \[( |x|X|-)\]' "${d}tasks.md" 2>/dev/null)
        done_n=$(grep -c -E '^\s*- \[(x|X)\]' "${d}tasks.md" 2>/dev/null)
      fi
      printf '  - %s:%s (tasks done %s/%s)\n' "$(basename "$d")" "${parts:- none}" "$done_n" "$total"
    done
  fi
  [ -d .kiro/steering ] && { echo "- Steering files:"; find .kiro/steering -type f | sed 's/^/  - /'; }
  [ -d .kiro/hooks ] && { echo "- Hooks:"; find .kiro/hooks -type f | sed 's/^/  - /'; }
  [ -d .kiro/agents ] && { echo "- Custom agents:"; find .kiro/agents -type f | sed 's/^/  - /'; }
  if [ -f .kiro/settings/mcp.json ]; then
    echo "- MCP servers (names only):"
    grep -o -E '"[A-Za-z0-9_.@/-]+"[[:space:]]*:[[:space:]]*\{' .kiro/settings/mcp.json | grep -v '"mcpServers"' | sed -E 's/[[:space:]]*:[[:space:]]*\{//; s/^/  - /'
  fi
  if [ "$IS_GIT" -eq 1 ]; then
    kv ".kiro files tracked in git" "$(git ls-files .kiro | wc -l | tr -d ' ')"
    kv ".kiro files untracked" "$(git ls-files --others --exclude-standard .kiro | wc -l | tr -d ' ')"
    if git check-ignore -q .kiro 2>/dev/null || git check-ignore -q .kiro/specs 2>/dev/null; then
      kv ".kiro ignored by git" "YES (disqualification risk)"
    else
      kv ".kiro ignored by git" "no"
    fi
  fi
else
  kv ".kiro exists at root" "NO (required by the rules)"
fi
[ -f .gitignore ] && grep -n -i 'kiro' .gitignore | sed 's/^/- .gitignore mentions kiro: line /'

section "License"
LIC="$(ls -1 LICENSE* LICENCE* COPYING* 2>/dev/null | head -1)"
if [ -n "$LIC" ]; then
  kv "License file" "$LIC"
  TYPE="unknown"
  grep -q -i 'MIT License\|Permission is hereby granted, free of charge' "$LIC" && TYPE="MIT"
  grep -q -i 'Apache License' "$LIC" && TYPE="Apache"
  grep -q -i 'GNU GENERAL PUBLIC' "$LIC" && TYPE="GPL"
  grep -q -i 'Mozilla Public' "$LIC" && TYPE="MPL"
  grep -q -i 'BSD' "$LIC" && TYPE="BSD"
  kv "Detected type" "$TYPE"
  [ "$IS_GIT" -eq 1 ] && kv "Tracked in git" "$( [ -n "$(git ls-files "$LIC")" ] && echo yes || echo NO )"
else
  kv "License file" "NONE (required: open source license detectable on GitHub)"
fi
PKG_LIC="$( [ -f package.json ] && grep -o -E '"license"[[:space:]]*:[[:space:]]*"[^"]*"' package.json )"
[ -n "$PKG_LIC" ] && kv "package.json license" "$PKG_LIC"

section "README and write-up"
README="$(ls -1 README* readme* 2>/dev/null | head -1)"
if [ -n "$README" ]; then
  kv "README" "$README ($(wc -w < "$README" | tr -d ' ') words)"
  for pat in 'youtube\.com|youtu\.be' 'devpost' 'kiro' 'spec' 'hook' 'steering' 'mcp' 'install|setup|getting started|quick ?start' 'demo|live|try it' 'resurrection|frankenstein|skeleton crew|costume contest' 'screenshot|\.png|\.gif|\.jpg'; do
    kv "README lines matching /$pat/" "$(grep -c -i -E "$pat" "$README")"
  done
  echo "- URLs in README:"
  grep -o -E 'https?://[^ )>"]+' "$README" | sort -u | head -25 | sed 's/^/  - /'
else
  kv "README" "NONE"
fi
echo "- Files that look like a Kiro write-up or Devpost draft:"
printf '%s\n' "$ALL_FILES" | grep -i -E '(kiro.*(usage|writeup|write-up)|devpost|submission|how-we-used|video.?script|storyboard)' | head -10 | sed 's/^/  - /'

section "Testing and property-based testing"
kv "Test-like files" "$(printf '%s\n' "$ALL_FILES" | grep -i -E '(^|/)(tests?/|__tests__/)|(test|spec)[-_.]|[-_.](test|spec)\.' | grep -v '^\.kiro/' | wc -l | tr -d ' ')"
PBT_DEPS="$(cat package.json requirements*.txt pyproject.toml */package.json */requirements*.txt 2>/dev/null | grep -o -i -E 'fast-check|hypothesis|jsverify|testcheck|proptest|quickcheck' | sort -u | tr '\n' ' ')"
kv "PBT libraries in manifests" "${PBT_DEPS:-none}"
kv "PBT usages in code (fc.assert/fc.property/@given)" "$(grep_files -l -E 'fc\.(assert|property)|@given\(' | grep -v '^\.kiro/' | wc -l | tr -d ' ') files"
if [ -f package.json ]; then
  echo "- package.json scripts:"
  sed -n '/"scripts"/,/}/p' package.json | grep -E '"[^"]+":' | grep -v '"scripts"' | sed 's/^[[:space:]]*/  - /'
fi

section "Stack (file counts by extension, excluding lockfiles)"
printf '%s\n' "$ALL_FILES" | grep -v -E '(^|/)node_modules/' | sed -n 's/.*\.\([A-Za-z0-9]*\)$/\1/p' | sort | uniq -c | sort -rn | head -12 | sed 's/^ */- /'
for f in package.json cdk/package.json requirements.txt lambda/requirements.txt pyproject.toml; do
  [ -f "$f" ] && kv "Manifest" "$f"
done
[ -d .github/workflows ] && { echo "- GitHub workflows:"; ls -1 .github/workflows | sed 's/^/  - /'; }

section "Theme signals"
kv "Spooky words in code and docs (excluding .kiro/)" "$(printf '%s\n' "$TEXT_FILES" | grep -v '^\.kiro/' | tr '\n' '\0' | xargs -0 grep -I -o -i -E 'halloween|kiroween|ghost|ghoul|skull|skeleton|tomb|grave|haunt|spook|witch|pumpkin|curse|crypt|undead|zombie|vampire|coffin|funeral|tarot|occult|eerie' | wc -l | tr -d ' ')"
kv "CSS custom properties (design tokens)" "$(printf '%s\n' "$TEXT_FILES" | grep -E '\.s?css$' | tr '\n' '\0' | xargs -0 grep -o -E '^[[:space:]]*--[A-Za-z0-9-]+:' 2>/dev/null | wc -l | tr -d ' ')"
kv "Audio assets" "$(printf '%s\n' "$ALL_FILES" | grep -c -i -E '\.(mp3|wav|ogg|m4a)$')"
kv "Image assets" "$(printf '%s\n' "$ALL_FILES" | grep -c -i -E '\.(png|jpe?g|gif|svg|webp)$')"

section "Repo hygiene"
kv "Markdown files at repo root" "$(printf '%s\n' "$ALL_FILES" | grep -c -E '^[^/]+\.md$')"
kv "HTML files at repo root" "$(printf '%s\n' "$ALL_FILES" | grep -c -E '^[^/]+\.html?$')"
echo "- Test, demo, or backup files at repo root:"
printf '%s\n' "$ALL_FILES" | grep -E '^[^/]+$' | grep -i -E '(^test|^demo|-test\.|_test\.|\.backup$|\.bak$|\.old$|^diagnostics)' | head -40 | sed 's/^/  - /'
kv "node_modules tracked in git" "$( [ "$IS_GIT" -eq 1 ] && git ls-files node_modules | head -1 | grep -q . && echo YES || echo no )"
kv ".env files present" "$(printf '%s\n' "$ALL_FILES" | grep -c -E '(^|/)\.env(\.|$)')"

section "Possible secrets (file names only, values not printed)"
SECRETS="$(grep_files -l -E 'AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|sk-[A-Za-z0-9]{32,}|xox[abp]-[A-Za-z0-9-]{10,}|ghp_[A-Za-z0-9]{36}|aws_secret_access_key[[:space:]]*=')"
if [ -n "$SECRETS" ]; then printf '%s\n' "$SECRETS" | sed 's/^/- /'; else echo "- none found"; fi

section "Skeleton Crew check"
echo "- Top-level directories:"
printf '%s\n' "$ALL_FILES" | grep '/' | cut -d/ -f1 | sort -u | grep -v -E '^\.(git|kiro|github)$' | sed 's/^/  - /'

echo
echo "_End of evidence report._"
