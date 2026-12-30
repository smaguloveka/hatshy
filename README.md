# AI Hatshy

**English** · [Русский](README.ru.md)

Self-hosted meeting secretary for Kazakh, Russian and mixed Kazakh-Russian speech. Upload or record a meeting and get a transcript with speakers, a summary, and a list of action items with owners and due dates. *Хатшы* ("hatshy") is Kazakh for "secretary".

Speech recognition and speaker separation always run on your own machine. The language model also runs locally by default, through [Ollama](https://ollama.com).

> **Status: hackathon prototype.** One user, no authentication, quality measured on synthetic recordings only. Read [Limitations](#limitations) before using it for real meetings.

## What it does

- **Transcript** in Russian, Kazakh and mixed speech, with speakers, language tags and timecodes.
- **Action items**: who, what, by when, with a quote and the moment in the recording. Deadlines such as "до пятницы" or "жұмаға дейін" are turned into dates by rules, not by the language model.
- **Summaries**: a short one, and a detailed report for people who were not there.
- **Export** to PDF and DOCX, with optional name anonymization.
- **Task dashboard**, reminders and overdue escalation. Emails are written to a local folder as `.eml` files; nothing is sent.
- **Assistant** that answers questions about your meetings and links to the exact moment.
- **Voice profiles**: known speakers are recognized in new meetings.
- **Webhooks** to any system that accepts JSON over HTTP.
- **MCP server** for Claude Code, Claude Desktop and other agents: see [docs/MCP.md](docs/MCP.md) (in Russian).
- **Web interface** at `/` and a mobile one at `/m`.

Minutes and summaries are written in Russian. The web interface is available in Russian, Kazakh and English; the mobile one is in Russian only.

## Quick look without models

The interface has a demo mode with fictional data. It needs no models and no LLM:

```bash
git clone https://github.com/smaguloveka/hatshy.git
cd hatshy
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -r pyproject.toml
.venv/bin/python -m uvicorn app.main:app --port 8000
```

Open http://localhost:8000/?mock=1 or http://localhost:8000/m?mock=1.

## Installation

| | Requirement | Notes |
|---|---|---|
| OS | macOS or Linux | Developed on macOS (M1 Pro, 16 GB). The full pipeline has not been tested on Linux or Windows |
| Memory | 16 GB | For the local LLM |
| Disk | about 11 GB | Speech models 0.63 GB, gemma4 9.6 GB, Python packages 0.3 GB |
| Tools | [uv](https://docs.astral.sh/uv/), ffmpeg, [Ollama](https://ollama.com) | uv installs Python 3.12 by itself |

1. Install the tools. On macOS:

   ```bash
   brew install git ffmpeg uv ollama && brew services start ollama
   ```

   On Ubuntu or Debian, install `ffmpeg` with `apt`, then follow the instructions on the [uv](https://docs.astral.sh/uv/getting-started/installation/) and [Ollama](https://ollama.com/download) sites.

2. Clone the project and install the packages as in [Quick look](#quick-look-without-models).

3. Download the speech models and the LLM. You can skip this step: the setup wizard in the browser does the same.

   ```bash
   ./scripts/download_models.sh
   ```

   ```bash
   ollama pull gemma4
   ```

4. Start the server and open http://localhost:8000. The setup wizard opens on the first run.

   ```bash
   .venv/bin/python -m uvicorn app.main:app --port 8000
   ```

After installation the app works without internet access.

### Settings

All environment variables are optional, see [.env.example](.env.example).

| Variable | Default | Meaning |
|---|---|---|
| `OLLAMA_URL` | `http://localhost:11434` | Ollama address |
| `LLM_MODEL` | `gemma4:latest` | Local model |
| `HATSHY_DATA` | `./data` | Database, recordings, outgoing emails |
| `ASR_THREADS` | `4` | CPU threads for speech recognition |
| `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL` | — | OpenAI-compatible API instead of Ollama |

To start over, stop the server and delete `data/`.

## Recording notice

Tell people that they are being recorded. When a recording starts, the app shows a notice in Kazakh and Russian for you to read aloud.

To play a sound instead, put your own file here:

```
app/static/consent.mp3
```

No restart is needed. The file is in `.gitignore`. Use a recording of your own voice or a text-to-speech voice whose license allows it. If the browser refuses to play the file, the app falls back to the text.

## How it works

```
audio ─► ffmpeg 16 kHz ─► Silero VAD ─► TitaNet embeddings ─► clustering ─► turns
                                                                              │
     PDF/DOCX, dashboard ◄─ rules: quotes, deadlines, names ◄─ LLM ◄─ GigaAM ASR
```

- **Speech recognition:** GigaAM-Multilingual large CTC, int8 ONNX, on CPU.
- **Speakers:** Silero VAD and NeMo TitaNet-small through sherpa-onnx, with clustering written for this project. Names come from how people address each other.
- **Language model:** gemma4 in Ollama by default, or any OpenAI-compatible API.
- **Checks after the model:** a quote must be found in the transcript, a deadline is recalculated by rules, an owner is matched against the speakers.
- **Server:** FastAPI and SQLite. **Interface:** React 18 without a build step or CDN.

API and data formats are described in [CONTRACT.md](CONTRACT.md) (in Russian).

### What leaves your machine

By default, nothing after installation. There are two exceptions, both off until you turn them on:

1. an OpenAI-compatible API in the settings receives the transcript text (never the audio);
2. a webhook receives the action items you send to it.

An MCP client also passes what it reads to its own model. If that model is in the cloud, meeting text goes there.

## Quality

Measured on two **synthetic** recordings of about 1.5 minutes each: clean text-to-speech voices with no noise and no interruptions. Expect worse results on real meetings.

| Speech | Character error rate | Word error rate |
|---|---|---|
| Kazakh | 0.6% | 3.9% |
| Mixed Kazakh-Russian | 0.7% | 6.1% |
| Russian | 1.7% | 5.0% |

- **Action items with local gemma4:** all 4 of 4 and 5 of 5 were found, with correct owners and dates. That is too few to generalize.
- **Number of speakers:** correct on both recordings (4 and 3).
- **Speed on an M1 Pro with 16 GB:** 13–16 s for audio and recognition, 5–10 minutes for the local LLM.

Details: [eval/results.md](eval/results.md), [samples/asr_report.md](samples/asr_report.md).

**The recordings are not in the repository.** They were made with macOS system voices, and Apple's license does not allow publishing them. The scripts, reference data and reports are here; on macOS you can regenerate the audio for yourself with `scripts/make_samples.sh`. Do not publish the result.

## Limitations

- **No authentication.** Anyone who can reach the port can read, change and delete every meeting. Keep the server on `localhost`. If you need remote access, put it behind a proxy with authentication and HTTPS.
- **One user.** The role switcher changes the interface only; the server has no roles or permissions.
- **Data is not encrypted.** Recordings, voice profiles, the API key and webhook tokens are stored in `data/` as they are.
- **Quality is measured on synthetic speech only.** Accuracy on real meetings is unknown.
- **Overlapping speech** is not handled. Short replies may be assigned to the wrong speaker.
- **Long meetings.** The transcript goes to the LLM in one piece, up to 32k tokens. Meetings of 1–2 hours may not fit.
- **While recording**, only text is shown. Speakers and action items appear after you stop.
- **No bot** joins Zoom, Teams or Meet. Call audio is captured through a virtual audio device such as BlackHole.
- **No SMTP.** Emails are only written to `data/outbox/`.
- **Microphone recording** works on `localhost` or over HTTPS only: this is a browser rule.
- **Anonymization** replaces names in exports but may leave other identifying details. Check the file before sharing it.

## Tests

```bash
.venv/bin/python -m unittest -v
```

```bash
.venv/bin/python scripts/test_export.py
```

They need no models and no LLM. See [CONTRIBUTING.md](CONTRIBUTING.md) for more.

## Origin

The project started at the HackAlem AI hackathon in September 2026. The organizers' materials are not included. All names, companies and figures in the examples are fictional.

## License

[Apache-2.0](LICENSE). Third-party components and models have their own licenses: see [THIRD_PARTY.md](THIRD_PARTY.md). Models are downloaded separately and are not part of this repository.
