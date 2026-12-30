# AI Hatshy — контракт модулей и API

Документ для разработчиков: устройство интерфейса, форматы объектов и REST API. Имена и данные в примерах вымышлены.
Всё работает локально: ASR GigaAM-Multilingual (ONNX), диаризация sherpa-onnx, LLM gemma4 в Ollama (localhost). Внешний OpenAI-совместимый API включается только вручную в настройках.
Сервер: FastAPI, `uvicorn app.main:app --port 8000`. Python: `.venv/bin/python` (3.12). SQLite: `data/hatshy.db`.

## Раскладка файлов
- `app/main.py`, `app/db.py`, `app/pipeline/*`, `app/reminders.py` — backend
- `app/export/docx_export.py`, `app/export/pdf_export.py` — экспорт
- `web/index.html`, `web/mobile.html` — страницы: стили, `<div id="root">` и подключение скриптов
- `app/static/ui/` — интерфейс на React 18 (`React.createElement`, без JSX и сборки):
  - `core.js` — `h`, `css()` (строка стилей → объект), `picked()`, `mount()`
  - `web-logic.js` — класс `HatshyWeb`: состояние, запросы к API, `view()` — данные и обработчики для экранов
  - `web-screens.js`, `web-dialogs.js`, `web-app.js` — экраны, окна и каркас; каждый компонент получает `v` = результат `view()`
  - `mobile.js` — мобильная версия целиком
- `app/static/i18n.js`, `i18n.json` — перевод надписей веб-версии на KZ / EN поверх русского текста
- `app/static/vendor/` — React и ReactDOM (UMD), `app/static/fonts/` и `fonts.css` — шрифты
- `app/static/mock/` — демо-данные для `/?mock=1` и `/m?mock=1`
- `samples/`, `eval/`, `scripts/` — сценарии тестовых записей, эталоны и оценка

## Раздача статики
- `GET /` → `web/index.html`; `GET /m` → `web/mobile.html`; `GET /static/*` → `app/static/*`.
- В страницах НЕ должно быть внешних URL: React и шрифты грузятся с того же сервера. Это проверяет `tests/test_app.py`.
- `app/static/consent.mp3` — необязательный файл с уведомлением о записи. Есть ли он, сообщает `settings.consent_audio`; без него интерфейс показывает текст уведомления.

## Даты и статусы
- `today` — «текущая дата» сервера (для демо её можно подменить: `POST /api/settings {"today":"2026-10-20"}`), формат ISO `YYYY-MM-DD`.
- Статус поручения хранится как `work` | `done`. «Просрочено» вычисляется: `status=='work' && due && due < today`. Поручения без срока (`due=null`) никогда не просрочены, показывать срок как `deadline_raw` или «без срока».
- Приоритет: `high` | `mid` | `low` (в UI: Высокая/Средняя/Низкая). Направление `direction` — строка (напр. «Финансы», «Охрана труда», «Закупки», «Юридическое», «Кадры», «Производство», «Отчётность», «Другое»).
- Цвет человека: `hue` (0–359), в UI `oklch(0.6 0.12 {hue})` как в дизайне. `ini` — инициалы (2 буквы).

## Объекты
Meeting (в списках):
```json
{"id": 1, "title": "Новые автобусные маршруты", "date": "2026-09-23", "date_label": "23 сен", "duration_s": 153.8, "dur_label": "2:33",
 "source": "file", "source_label": "Файл MP3", "status": "done", "step": 5, "pct": 100, "step_label": "Готово",
 "people": [{"name": "Рустем Кайратович", "ini": "РК", "hue": 255}], "langs": "RU KZ MIX", "tasks_count": 9, "unconfirmed": 3,
 "consent": true, "error": null}
```
`status`: `queued` | `processing` | `review` (готово, есть неподтверждённые поручения) | `done` | `error`.
`source`: `file` | `mic` | `conf` (звук конференции), `source_label` — человекочитаемо.

Task:
```json
{"id": 6, "meeting_id": 1, "meeting_title": "Новые автобусные маршруты", "meeting_date": "2026-09-23", "num": "1-6",
 "title": "Составить график обучения водителей зимнему вождению",
 "owner": "Сабина Армановна", "owner_short": "Сабина А.", "ini": "СА", "hue": 310, "owner_kind": "person|department|absent|chair",
 "co_owners": ["Олжас Дамирович"], "issued_by": "Рустем Кайратович",
 "due": "2026-09-28", "deadline_raw": "к понедельнику", "status": "work", "priority": "mid", "direction": "Кадры",
 "conf": 92, "quote": "…точная цитата из транскрипта…", "t": "00:01:47", "seg_idx": 18, "confirmed": false,
 "history": [{"x": "Создано ИИ из протокола, уверенность 92%", "d": "23 сен"}]}
```

Segment: `{"idx": 0, "t": "00:00:12", "start": 12.0, "end": 15.1, "speaker": "SPEAKER_00", "name": "Рустем Кайратович", "hue": 255, "l": "RU", "x": "Добрый день…", "task_id": null}` (`l`: `RU` | `KZ` | `RU+KZ`).

Speaker: `{"id": 3, "label": "SPEAKER_00", "name": "Рустем Кайратович", "role": "генеральный директор", "hue": 255, "ini": "РК", "pct": 52, "confidence": 0.9}`.

Notification: `{"id": 1, "type": "over|soon|today|info", "title": "Просрочено: …", "text": "Сабина А. · срок был 28 сентября", "channel": "В приложении · Email (локальный outbox)", "time": "09:00", "created": "2026-09-23T09:00:00", "task_id": 6, "meeting_id": 1, "read": false}`.

## API
- `GET /api/state` → `{"today", "meetings":[Meeting], "tasks":[Task], "people":[Person], "notifications":[Notification], "settings":Settings}`
  - Person: `{"name","ini","hue","pos","langs","meetings","open","voice": false}`
  - Settings: `{"today","rules":{"d3":true,"d0":true,"daily":true,"esc":false},"channels":{"inapp":true,"email":true,"sed":false},
     "infra":[{"k","v"}],"models":[{"k","d","v"}],"privacy":{"anon":false},
     "consent_audio":false,"llm":{…},"integrations":[…],"mcp":{"cmd","tools"}}`
- `GET /api/meetings/{id}` → Meeting + `{"summary":{"short":"…","decisions":["…"],"topics":[{"label":"…","t":"00:00:00"}],"numbers":[{"value":"71%","meaning":"…"}]},
   "speakers":[Speaker], "segments":[Segment], "tasks":[Task]}`
- `POST /api/meetings` (multipart): `file` (обязательно), `title`, `date` (ISO, по умолчанию today), `participants` (опц., имена через запятую), `num_speakers` (опц.), `notify` ("1"/"0"), `source` ("file"|"mic"|"conf") → `{"id"}`. Обработка идёт в фоне.
- `GET /api/meetings/{id}/progress` → `{"status","step","pct","step_label","steps":["Сохранение и декодирование аудио","Диаризация: разделение говорящих","Распознавание речи: RU · KZ · смешанная","Выделение поручений, ответственных и сроков (локальная LLM)","Формирование саммари и протокола"],"error"}`
- `DELETE /api/meetings/{id}` → `{"ok":true}` (удаляет аудио и все данные совещания)
- `GET /api/meetings/{id}/audio` → исходный аудиофайл (для плеера транскрипта)
- `PATCH /api/tasks/{id}` JSON `{"status"?, "confirmed"?, "title"?, "owner"?, "due"?, "priority"?}` → Task
- `POST /api/meetings/{id}/confirm_all` → `{"ok":true}`
- `POST /api/tasks/{id}/remind` → `{"ok":true,"notification":Notification}`
- `POST /api/meetings/{id}/send_extracts` → `{"ok":true,"sent":N,"outbox":["data/outbox/…eml"]}` (письма пишутся в локальный outbox, наружу ничего не уходит)
- `PATCH /api/speakers/{id}` JSON `{"name"}` → `{"ok":true}` (ручное переименование говорящего)
- `GET /api/meetings/{id}/export?fmt=pdf|docx&sections=summary,tasks,transcript,people,sign&anon=0|1` → файл
- `POST /api/settings` JSON `{"today"?, "rules"?, "channels"?, "privacy"?}` → Settings
- `POST /api/reminders/run` → `{"created":N}` (прогон правил напоминаний на дату today)
- `POST /api/notifications/read_all` → `{"ok":true}`
- Live (псевдо-реальное время, запись в браузере через MediaRecorder, timeslice 4000 мс):
  - `POST /api/live/start` JSON `{"title","notify":true,"source":"mic|conf","participants"?}` → `{"id"}` (создаёт meeting со status `processing`, step 0)
  - `POST /api/live/{id}/chunk` (multipart `chunk` = очередной Blob из MediaRecorder, audio/webm) → `{"segments":[{"t":"00:00:04","x":"…","l":"RU"}]}` — сервер дописывает кусок в файл и распознаёт только новый хвост; без диаризации.
  - `POST /api/live/{id}/stop` → `{"ok":true}` — запускает полный пайплайн по всей записи (дальше прогресс через `/progress`).

## Экспорт
`app/export/docx_export.py: build_docx(meeting: dict, sections: set[str], anon: bool) -> bytes`
`app/export/pdf_export.py: build_pdf(meeting: dict, sections: set[str], anon: bool) -> bytes`
`meeting` — ровно объект из `GET /api/meetings/{id}` (+ необязательный ключ `org` — название организации, печатается под заголовком).
Формат: «Протокол совещания», тема, дата/длительность/участники, «Краткое содержание», «Принятые решения», таблица «№ | Поручение | Ответственный | Срок» (срок: дата `dd.mm.yyyy` или deadline_raw или «не указан»), «Стенограмма» с таймкодами и именами (язык реплики), «Участники» (имя, роль, доля речи), подписи «Председатель ____ / Секретарь ____». Шрифт с кириллицей И казахскими буквами (ә ғ қ ң ө ұ ү һ і).
`anon=True` → ФИО заменяются на «Участник 1…N» (стабильно по порядку), в цитатах/стенограмме тоже.
