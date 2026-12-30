#!/usr/bin/env python3
"""Tokenize the examples for the offline design preview.

Development-only helper. Install Pygments first (`pip install pygments`) and run
from the repository root:

    python scripts/tokenize_preview.py

It writes preview/content.json, which scripts/build-preview.mjs turns into the
self-contained preview/index.html. The preview is an illustration of the token
mapping; it is not a screenshot of OpenIDEA.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

from pygments import lex
from pygments.lexers import JavaLexer, PythonLexer, TypeScriptLexer
from pygments.token import Comment, Error, Keyword, Literal, Name, Number, Operator, Punctuation, String, Text

ROOT = Path(__file__).resolve().parent.parent
FILES = [
    ("java", "ThemeDemo.java", "examples/java/ThemeDemo.java", JavaLexer()),
    ("typescript", "theme-demo.ts", "examples/typescript/theme-demo.ts", TypeScriptLexer()),
    ("python", "theme_demo.py", "examples/python/theme_demo.py", PythonLexer()),
]


def short(kind) -> str:
    text = str(kind)
    return text[6:] if text.startswith("Token.") else text


def make_tokens(source: str, lexer):
    return [{"kind": short(kind), "value": value, "role": "plain"} for kind, value in lex(source, lexer) if value]


def is_trivia(token) -> bool:
    kind = token["kind"]
    return kind.startswith("Text") or kind.startswith("Comment") or kind == "Literal.String.Doc" or not token["value"].strip()


def prev_sig(tokens, index):
    i = index - 1
    while i >= 0 and is_trivia(tokens[i]):
        i -= 1
    return i


def next_sig(tokens, index):
    i = index + 1
    while i < len(tokens) and is_trivia(tokens[i]):
        i += 1
    return i


def value_at(tokens, index):
    return tokens[index]["value"].strip() if 0 <= index < len(tokens) else ""


def split_punctuation(value: str):
    """Brackets use --syn-bracket, other punctuation uses --syn-separator."""
    out = []
    for char in value:
        role = "bracket" if char in "()[]{}" else "separator"
        if out and out[-1][0] == role:
            out[-1] = (role, out[-1][1] + char)
        else:
            out.append((role, char))
    return out


def set_role(tokens, index, role, value=None):
    tokens[index]["role"] = role
    if value is not None:
        tokens[index]["value"] = value


def classify_common(tokens):
    for i, token in enumerate(tokens):
        kind, value = token["kind"], token["value"]
        if kind.startswith("Text") or not value.strip():
            token["role"] = "plain"
        elif kind == "Error":
            token["role"] = "invalid"
        elif kind.startswith("Comment"):
            if value.startswith("/**"):
                token["role"] = "doc-comment"
            else:
                token["role"] = "comment"
        elif kind.startswith("Operator"):
            token["role"] = "punct"
        elif kind == "Punctuation":
            token["role"] = "separator"


def expand_doc_tags(tokens):
    out = []
    for token in tokens:
        if token["role"] != "doc-comment":
            out.append(token)
            continue
        parts = re.split(r"(@[A-Za-z][A-Za-z0-9_-]*)", token["value"])
        for part in parts:
            if not part:
                continue
            role = "doc-comment-tag" if part.startswith("@") else "doc-comment"
            out.append({"kind": token["kind"], "value": part, "role": role})
    return out


NUMERIC = re.compile(r"^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?[fFdDlL]?$")


def finalize_tokens(tokens):
    """Split mixed punctuation, keep a trailing `?` out of property names, expand doc tags."""
    out = []
    for token in tokens:
        if token["role"] == "property" and token["value"].endswith("?"):
            out.append({"kind": token["kind"], "value": token["value"][:-1], "role": "property"})
            out.append({"kind": "Punctuation", "value": "?", "role": "separator"})
            continue
        if token["kind"] == "Punctuation" and token["value"] and any(c not in "()[]{}" for c in token["value"]):
            for role, text in split_punctuation(token["value"]):
                out.append({"kind": token["kind"], "value": text, "role": role})
        else:
            out.append(token)
    return expand_doc_tags(out)


def classify_java(tokens):
    classify_common(tokens)
    for i, token in enumerate(tokens):
        kind, value = token["kind"], token["value"]
        if kind.startswith("Comment"):
            continue
        if kind.startswith("Keyword"):
            if kind == "Keyword.Type":
                role = "builtin-type"
            elif kind == "Keyword.Constant":
                role = "literal"
            else:
                role = "keyword"
            token["role"] = role
        elif kind.startswith("Literal.Number") or NUMERIC.match(value.strip()):
            token["role"] = "number"
        elif kind.startswith("Literal.String"):
            token["role"] = "escape" if kind.endswith("Escape") else "string"
        elif kind == "Name.Decorator":
            token["role"] = "annotation"
        elif kind == "Name.Namespace":
            token["role"] = "namespace"
        elif kind == "Name.Class":
            token["role"] = "type"
        elif kind == "Name.Function":
            token["role"] = "function"
        elif kind == "Name.Attribute":
            nxt = value_at(tokens, next_sig(tokens, i))
            token["role"] = "function-call" if nxt == "(" else "property"
        elif kind == "Name":
            text = value.strip()
            nxt = value_at(tokens, next_sig(tokens, i))
            prv_i = prev_sig(tokens, i)
            prv = value_at(tokens, prv_i)
            before_prv = value_at(tokens, prev_sig(tokens, prv_i)) if prv_i >= 0 else ""
            if NUMERIC.match(text):
                token["role"] = "number"
            elif re.fullmatch(r"[A-Z][A-Z0-9_]*", text) and len(text) > 1:
                token["role"] = "constant"
            elif text[:1].isupper():
                token["role"] = "type"
            elif prv == "::" or (prv == ":" and before_prv == ":") or nxt == "(":
                token["role"] = "function-call" if nxt == "(" else "function"
            else:
                token["role"] = "variable"
        elif kind == "Punctuation":
            token["role"] = "bracket" if value and all(c in "()[]{}" for c in value) else "separator"
    return finalize_tokens(tokens)


def mark_parameter_indices(tokens):
    """Indices of names inside a `function name(...)` parameter list."""
    marked = set()
    for i, token in enumerate(tokens):
        if token["value"].strip() != "function":
            continue
        j = next_sig(tokens, i)
        # `function` may be followed by `*` (generator); skip to the first `(`.
        while j < len(tokens) and tokens[j]["value"].strip() != "(":
            j += 1
        depth = 0
        while j < len(tokens):
            value = tokens[j]["value"]
            if value == "(":
                depth += 1
            elif value == ")":
                depth -= 1
                if depth == 0:
                    break
            elif depth > 0 and value.strip():
                marked.add(j)
            j += 1
    return marked


def classify_typescript(tokens):
    classify_common(tokens)
    params = mark_parameter_indices(tokens)
    builtin_types = {"string", "number", "boolean", "void", "any", "unknown", "never", "object", "symbol", "bigint", "undefined", "null"}
    for i, token in enumerate(tokens):
        kind, value = token["kind"], token["value"]
        text = value.strip()
        if kind.startswith("Comment"):
            continue
        if kind.startswith("Keyword"):
            if kind == "Keyword.Constant":
                token["role"] = "literal"
            elif kind == "Keyword.Type" and NUMERIC.match(text):
                token["role"] = "number"
            elif kind == "Keyword.Type":
                token["role"] = "builtin-type" if text in builtin_types else "type"
            else:
                token["role"] = "keyword"
        elif kind.startswith("Literal.Number") or NUMERIC.match(text):
            token["role"] = "number"
        elif kind.startswith("Literal.String"):
            if kind.endswith("Interpol"):
                token["role"] = "tag"
            elif kind.endswith("Escape"):
                token["role"] = "escape"
            else:
                token["role"] = "string"
        elif kind == "Name.Other":
            nxt = value_at(tokens, next_sig(tokens, i))
            prv = value_at(tokens, prev_sig(tokens, i))
            nxt_kind = tokens[next_sig(tokens, i)]["kind"] if next_sig(tokens, i) < len(tokens) else ""
            if text in ("true", "false"):
                token["role"] = "literal"
            elif NUMERIC.match(text):
                token["role"] = "number"
            elif text in ("console",):
                token["role"] = "builtin"
            elif re.fullmatch(r"[A-Z][A-Z0-9_]*", text) and len(text) > 1:
                token["role"] = "constant"
            elif prv in ("interface", "class", "type", "enum", "extends", "implements", "new"):
                token["role"] = "type"
            elif prv == "function":
                token["role"] = "function"
            elif prv == ".":
                token["role"] = "function-call" if nxt == "(" else "property"
            elif i in params and nxt == ":":
                token["role"] = "param"
            elif nxt == ":" and not (text.endswith("?") and prv in ("?", ":")):
                token["role"] = "property"
            elif nxt == "(":
                token["role"] = "function-call"
            elif text[:1].isupper() or nxt == "<" or nxt_kind == "Keyword.Type":
                token["role"] = "type"
            else:
                token["role"] = "variable"
        elif kind.startswith("Name"):
            # e.g. a decorator or class in future samples
            token["role"] = "type" if text[:1].isupper() else "variable"
        elif kind == "Punctuation":
            token["role"] = "bracket" if value and all(c in "()[]{}" for c in value) else "separator"
    return finalize_tokens(tokens)


PY_TYPE_BUILTINS = {"str", "int", "float", "bool", "list", "tuple", "dict", "set", "bytes", "bytearray", "complex", "object", "type", "memoryview", "frozenset", "Exception", "ValueError", "TypeError", "KeyError"}
PY_FUNC_BUILTINS = {"len", "print", "sorted", "range", "enumerate", "zip", "map", "filter", "sum", "min", "max", "any", "all", "open", "isinstance", "issubclass", "hasattr", "getattr", "setattr", "repr", "id", "iter", "next", "reversed", "abs", "round", "hash", "callable", "super", "staticmethod", "classmethod", "property"}


def classify_python(tokens):
    classify_common(tokens)
    in_params = set()
    # Parameter names: `def name(... ) -> ...:`
    for i, token in enumerate(tokens):
        if token["value"].strip() != "def":
            continue
        j = next_sig(tokens, i)
        while j < len(tokens) and tokens[j]["kind"] != "Name.Function":
            j += 1
        while j < len(tokens) and tokens[j]["value"].strip() != "(":
            j += 1
        depth = 0
        while j < len(tokens):
            if tokens[j]["kind"] == "Punctuation":
                depth += tokens[j]["value"].count("(") - tokens[j]["value"].count(")")
            elif depth > 0 and tokens[j]["value"].strip():
                in_params.add(j)
            j += 1
            if depth <= 0:
                break
    for i, token in enumerate(tokens):
        kind, value = token["kind"], token["value"]
        text = value.strip()
        if kind.startswith("Comment"):
            continue
        if kind.startswith("Keyword"):
            if kind == "Keyword.Constant":
                token["role"] = "literal"
            elif kind == "Keyword.Type":
                token["role"] = "builtin-type"
            else:
                token["role"] = "keyword"
        elif kind == "Operator.Word":
            token["role"] = "keyword"
        elif kind.startswith("Operator"):
            token["role"] = "punct"
        elif kind.startswith("Literal.Number") or NUMERIC.match(text):
            token["role"] = "number"
        elif kind == "Literal.String.Doc":
            token["role"] = "docstring"
        elif kind.startswith("Literal.String"):
            if kind.endswith("Interpol"):
                token["role"] = "tag"
            elif kind.endswith("Escape"):
                token["role"] = "escape"
            elif ".Regex" in kind:
                token["role"] = "regexp"
            else:
                token["role"] = "string"
        elif kind == "Name.Builtin.Pseudo":
            token["role"] = "self" if text in ("self", "cls") else "builtin"
        elif kind == "Name.Builtin":
            if text in PY_TYPE_BUILTINS:
                token["role"] = "builtin-type"
            elif text in PY_FUNC_BUILTINS:
                token["role"] = "builtin-function"
            else:
                token["role"] = "builtin"
        elif kind == "Name.Decorator":
            token["role"] = "decorator"
        elif kind == "Name.Class":
            token["role"] = "type"
        elif kind == "Name.Namespace":
            token["role"] = "namespace"
        elif kind == "Name.Function":
            token["role"] = "function"
        elif kind == "Name.Variable.Magic":
            token["role"] = "variable"
        elif kind == "Name":
            nxt_i = next_sig(tokens, i)
            nxt = value_at(tokens, nxt_i)
            prv_i = prev_sig(tokens, i)
            prv = value_at(tokens, prv_i)
            if NUMERIC.match(text):
                token["role"] = "number"
            elif re.fullmatch(r"[A-Z][A-Z0-9_]*", text) and len(text) > 1:
                token["role"] = "constant"
            elif prv in ("class",):
                token["role"] = "type"
            elif prv == "def":
                token["role"] = "function"
            elif prv == ".":
                token["role"] = "function-call" if nxt == "(" else "property"
            elif i in in_params:
                token["role"] = "param"
            elif nxt == "(":
                token["role"] = "function-call"
            elif nxt == ":" and not text.startswith("_"):
                token["role"] = "property"
            elif text in ("Final", "Iterable", "Theme", "Optional", "Any", "Callable"):
                token["role"] = "type"
            elif text[:1].isupper():
                token["role"] = "type"
            elif prv == "import":
                token["role"] = "type" if text[:1].isupper() else "namespace"
            else:
                token["role"] = "variable"
        elif kind == "Punctuation":
            token["role"] = "bracket" if value and all(c in "()[]{}" for c in value) else "separator"
    return finalize_tokens(tokens)


def to_lines(tokens):
    lines = [[]]
    for token in tokens:
        role = token["role"]
        pieces = token["value"].split("\n")
        for index, piece in enumerate(pieces):
            if piece:
                if lines[-1] and lines[-1][-1]["r"] == role:
                    lines[-1][-1]["t"] += piece
                else:
                    lines[-1].append({"r": role, "t": piece})
            if index < len(pieces) - 1:
                lines.append([])
    while lines and not lines[-1]:
        lines.pop()
    return lines


def main():
    content = []
    for lang, title, relative, lexer in FILES:
        source = (ROOT / relative).read_text(encoding="utf-8")
        tokens = make_tokens(source, lexer)
        if lang == "java":
            tokens = classify_java(tokens)
        elif lang == "typescript":
            tokens = classify_typescript(tokens)
        else:
            tokens = classify_python(tokens)
        content.append({"id": lang, "title": title, "path": relative, "lines": to_lines(tokens)})
    (ROOT / "preview").mkdir(exist_ok=True)
    out = ROOT / "preview" / "content.json"
    out.write_text(json.dumps(content, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Wrote {out.relative_to(ROOT)}: " + ", ".join(f"{item['id']} {len(item['lines'])} lines" for item in content))


if __name__ == "__main__":
    main()
