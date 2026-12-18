import pytest

from lektor.metaformat import serialize
from lektor.metaformat import tokenize


@pytest.mark.parametrize(
    "value", ["--", "---", "----", "-------", "before\n---\nafter"]
)
def test_round_trip_dashes(value):
    """Preserve dash-only values and the field that follows them."""
    fields = [("body", value), ("title", "Next")]
    data = "".join(serialize(fields))
    parsed = tokenize(data.splitlines(keepends=True))
    assert [(key, "".join(lines)) for key, lines in parsed] == fields


def test_serialize_escapes_inline_dashes():
    assert "".join(serialize([("body", "---")])) == "body: ----\n"
