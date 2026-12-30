"""Тесты работают во временном каталоге данных и не трогают data/."""
import os
import tempfile

os.environ.setdefault("HATSHY_DATA", tempfile.mkdtemp(prefix="hatshy_test_"))
