# Озвучка: промпт для ElevenLabs

## 1. Голос

**Voice Design** (описание вставлять на английском, превью-текст — русский):

```
Male narrator, 30-35, native Russian speaker with standard Moscow pronunciation.
Warm low-mid baritone, calm and confident, a hint of a smile. Documentary storyteller:
intimate but authoritative, like a premium history channel. Clear diction, soft
consonants, no theatrical overacting, no radio-announcer pitch. Close-mic studio
recording, dry, no reverb, no music. Moderate pace with natural pauses at full stops.
```

Превью-текст: «Четыре с половиной тысячи лет назад люди с медными зубилами сложили гору из камня. Как?»

Или из **Voice Library**: фильтр Russian · Male · Narrative / Documentary; выбирать тёплый баритон без «рекламной» подачи.

## 2. Настройки

| Параметр | Значение |
|---|---|
| Model | Eleven Multilingual v2 |
| Stability | 45 % |
| Similarity | 80 % |
| Style exaggeration | 15 % |
| Speaker boost | вкл. |
| Speed | 0.95 |
| Формат | MP3 44.1 kHz 192 kbps или WAV |

Весь текст — **одним запросом** (2 499 знаков, лимит 10 000): так голос ровный, а тайминги приходят на весь ролик сразу.

## 3. Режиссура по смыслу

| Бит | Подача |
|---|---|
| intro | тихая интрига; «Как?» — отдельно, ниже и тише, как вопрос себе |
| khufu → twenty | уверенно; цифры чётко, с микропаузой перед числом |
| myth | лёгкая ирония на «рабы под плетью»; «Это миф.» — коротко и твёрдо |
| village → crews | теплее, живее; «Пекарни. Склады зерна. Длинные бараки.» — как перечисление кадров |
| papyrus | интонация открытия |
| log | рублено, как записи в журнале; пауза после каждой фразы |
| nile → granite | плавно, «течёт»; «до восьмидесяти тонн» — с весом |
| mural → physics | любопытство → «Сила тяги падает вдвое.» — чётко, как вывод |
| ramp → debate | вовлечённо; финал — открытый вопрос |
| white → record | восхищение; «сияла на солнце» — мягко |
| finale | эмоциональная кульминация: имена с паузами, «Бригада «Друзья Хуфу»» — с улыбкой |
| outro | тихо, тепло, почти доверительно |

В Multilingual v2 подача управляется пунктуацией: точка — пауза, тире — короткая пауза, пустая строка — длинная. Если отдельный абзац прочитан не так — перегенерировать только его (в Studio) и прислать итоговый файл с таймингами.

## 4. Ударения — проверить на слух

Ху́фу · Ги́за · Ме́рер / Ме́рера · Джехутихоте́па · Хатну́б · Асуа́на · Ту́ра / Ту́ры · Амстерда́ма

Если имя прочитано неверно — поставить знак ударения (U+0301) после ударной гласной только в этом слове и перегенерировать. Конвертер таймингов знак ударения игнорирует.

## 5. Тайминги для монтажа

Нужен ответ эндпоинта **with-timestamps** — по нему ролик сам подстроится под голос (сцены, субтитры, приглушение музыки):

```bash
curl -X POST "https://api.elevenlabs.io/v1/text-to-speech/VOICE_ID/with-timestamps?output_format=mp3_44100_192" \
  -H "xi-api-key: ВАШ_КЛЮЧ" -H "Content-Type: application/json" \
  -d @narration/request.json -o response.json
```

`narration/request.json` уже содержит текст и настройки. Затем:

```bash
npm run timeline:elevenlabs -- response.json   # -> timeline.json + narration.wav
npm run render
```

## 6. Текст (числа прописью)

См. `narration/elevenlabs.txt` — абзац = бит таймлайна, порядок не менять.
