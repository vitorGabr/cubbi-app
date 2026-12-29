#!/usr/bin/env python3
import collections
import json
import pathlib
import re
import sys

base = pathlib.Path(__file__).resolve().parent.parent
languages = ("pt-BR", "en", "es")
quoted = r'"(?:\\.|[^"\\])*"'
entry = re.compile(rf"\s*({quoted})\s*=\s*({quoted})\s*;\s*")
printf = re.compile(r"%(?:%|(?:[1-9]\d*\$)?(?:lld|llu|ld|lu|d|u|@|f|s))")
named = re.compile(r"\{\{([^}]+)\}\}")
errors = []


def read_strings(path):
    values = {}
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip() or line.strip().startswith(("//", "/*", "*")):
            continue
        match = entry.fullmatch(line)
        if not match:
            errors.append(f"{path.relative_to(base)}:{number}: malformed .strings entry")
            continue
        key, value = map(json.loads, match.groups())
        if key in values:
            errors.append(f"{path.relative_to(base)}:{number}: duplicate key {key!r}")
        values[key] = value
    return values


def placeholders(value):
    return (
        collections.Counter(re.sub(r"^%[1-9]\d*\$", "%", token) for token in printf.findall(value)),
        collections.Counter(named.findall(value)),
    )


resources = {
    language: read_strings(base / "App" / "Resources" / f"{language}.lproj" / "Localizable.strings")
    for language in languages
}
keys = set(resources["pt-BR"])
for language, values in resources.items():
    for key in sorted(keys - values.keys()):
        errors.append(f"{language}: missing {key!r}")
    for key in sorted(values.keys() - keys):
        errors.append(f"{language}: extra {key!r}")
    for key in keys & values.keys():
        if not values[key] and key:
            errors.append(f"{language}: empty value {key!r}")
        if placeholders(resources["pt-BR"][key]) != placeholders(values[key]):
            errors.append(f"{language}: mismatched placeholders for {key!r}")

direct = re.compile(
    r"\b(?:Text|Button|Label|ProgressView|LabeledContent|TextField|SecureField|Section|Toggle|Picker|Menu|Link)\s*\(\s*"
    r"|\.(?:navigationTitle|navigationSubtitle|alert|confirmationDialog|accessibilityLabel|accessibilityHint|accessibilityValue)\s*\(\s*"
    r"|\bString\s*\(\s*localized\s*:\s*|\bCubbiLocalization\.text\s*\(\s*"
)
literal = re.compile(quoted)
scanned = set()
for path in (base / "App").rglob("*.swift"):
    source = path.read_text(encoding="utf-8")
    for occurrence in direct.finditer(source):
        match = literal.match(source, occurrence.end())
        if not match or r"\(" in match.group(0):
            continue
        try:
            key = json.loads(match.group(0))
        except json.JSONDecodeError:
            continue
        if not key or key in scanned:
            continue
        scanned.add(key)
        if key not in keys:
            number = source.count("\n", 0, match.start()) + 1
            errors.append(f"{path.relative_to(base)}:{number}: untranslated direct literal {key!r}")

if errors:
    print("\n".join(errors), file=sys.stderr)
    sys.exit(1)

print(f"Verified {len(keys)} keys × {len(languages)} languages; {len(scanned)} direct static Swift literals and placeholder parity.")
print("Runtime locale routing, interpolated key extraction and plurals still require UI tests.")
