"""TraeCodeTheme demo — Python syntax on the Trae Deep Blue palette."""

from dataclasses import dataclass
from typing import Final, Iterable

DEFAULT_THEME: Final[str] = "Trae Deep Blue"
MAX_RESULTS: Final[int] = 8


@dataclass(frozen=True)
class Theme:
    """A syntax palette extracted from Trae's built-in theme."""

    name: str
    kind: str = "dark"
    keywords: tuple[str, ...] = ("if", "else", "return")

    def describe(self, *, verbose: bool = False) -> str:
        # f-strings stay mint green; numbers and constants pop in pink and blue.
        if verbose:
            return f"{self.name} ({self.kind}) · {len(self.keywords)} keywords"
        return self.name


def rank_themes(themes: Iterable[Theme], minimum: int = 3) -> list[Theme]:
    """Keep themes with enough keywords, ordered by name."""
    ranked = [theme for theme in themes if len(theme.keywords) >= minimum]
    return sorted(ranked, key=lambda theme: theme.name.lower())[:MAX_RESULTS]


if __name__ == "__main__":
    active = Theme(name=DEFAULT_THEME, keywords=("if", "else", "return", "for"))
    print(active.describe(verbose=True))
    print([theme.name for theme in rank_themes([active], minimum=3)])
