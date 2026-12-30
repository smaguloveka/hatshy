# Contributing

Issues and pull requests are welcome in English, Russian or Kazakh.

## Setup

```bash
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -r pyproject.toml
.venv/bin/python -m uvicorn app.main:app --port 8000 --reload
```

You can work on the interface without any models: open `/?mock=1` or `/m?mock=1`.

## Before you open a pull request

These checks run in CI and need no models, no LLM and no network:

```bash
.venv/bin/python -m unittest -v
.venv/bin/python scripts/test_export.py
.venv/bin/python -m app.pipeline.llm.deadline_resolver
```

If you changed recognition, speaker separation or prompts, also run the evaluation on your own recordings and put the numbers in the pull request:

```bash
.venv/bin/python scripts/eval.py --api http://localhost:8000 --id <meeting id> --gold <your gold.json>
```

The reference format is shown in [eval/gold.json](eval/gold.json).

## Rules

- **No real meetings.** Never commit recordings, transcripts, names or figures from real people or organizations. Examples must be fictional.
- **No audio from system voices.** macOS voices may not be published. This includes the output of `scripts/make_samples.sh`.
- **No secrets.** Keys and tokens belong in `data/` or `.env`; both are ignored by git.
- **No external URLs in the interface.** Scripts, styles and fonts are served from `app/static/`.
- **No build step.** The interface is plain JavaScript with `React.createElement`. See the file layout in [CONTRACT.md](CONTRACT.md).
- **New dependencies and models** go into [THIRD_PARTY.md](THIRD_PARTY.md) with their license.
- **Interface text** is written in Russian in the code. Add Kazakh and English translations to `app/static/i18n.json`.
- **README.md and README.ru.md** should say the same thing. Update both.

## Security

The server has no authentication: see [Limitations](README.md#limitations). To report a vulnerability, use "Report a vulnerability" on the Security tab if it is available. Otherwise open an issue without details and ask for a private channel.

## License

By contributing, you agree that your work is licensed under [Apache-2.0](LICENSE).
