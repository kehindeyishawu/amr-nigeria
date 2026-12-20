from pathlib import Path

import pytest

from amr_nigeria.data import _cell_to_text, sha256_of


def test_sha256_of_known_content(tmp_path: Path) -> None:
    f = tmp_path / "x.txt"
    f.write_bytes(b"abc")
    # Published test vector for SHA-256("abc").
    assert sha256_of(f) == "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"


@pytest.mark.parametrize(
    ("cell", "expected"),
    [
        (None, None),
        ("", None),
        (2016.0, "2016"),  # Excel stores years as floats; keep them readable
        (34.5, "34.5"),
        (7, "7"),
        ("R", "R"),
    ],
)
def test_cell_to_text(cell: object, expected: str | None) -> None:
    assert _cell_to_text(cell) == expected
