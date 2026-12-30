# Сторонние компоненты

Код проекта распространяется по лицензии Apache-2.0 (файл [LICENSE](LICENSE)). Ниже — компоненты других авторов со своими лицензиями. Модели в репозиторий не входят, их скачивает пользователь.

| Компонент | Где используется | Лицензия |
|---|---|---|
| GigaAM-Multilingual large CTC (ai-sage), ONNX-экспорт istupakov/gigaam-multilingual-large-ctc-onnx | распознавание речи RU/KZ | MIT |
| onnx-asr | загрузка и запуск ASR | MIT |
| sherpa-onnx (k2-fsa) | извлечение голосовых эмбеддингов | Apache-2.0 |
| NeMo TitaNet-small (NVIDIA), ONNX из релизов sherpa-onnx | голосовые эмбеддинги для диаризации | Apache-2.0 — карточка модели [titanet_small](https://catalog.ngc.nvidia.com/orgs/nvidia/teams/nemo/models/titanet_small) ссылается на лицензию [NeMo Toolkit](https://github.com/NVIDIA/NeMo/blob/main/LICENSE) |
| Silero VAD | поиск речи в записи перед диаризацией | MIT |
| gemma4 (Google), через Ollama | извлечение поручений и саммари | Apache-2.0 (по данным `ollama show gemma4`) |
| React 18 (UMD) | интерфейс | MIT |
| IBM Plex Sans / Mono | шрифты интерфейса (`app/static/fonts/OFL-IBM-Plex.txt`) | SIL OFL 1.1 |
| Montserrat | шрифт PDF-экспорта (`app/static/fonts/pdf/OFL.txt`) | SIL OFL 1.1 |
| FastAPI, uvicorn, python-docx, fpdf2, numpy, soundfile | backend | MIT / BSD / LGPL (fpdf2) |
