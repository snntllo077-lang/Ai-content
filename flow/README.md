# Белый грузовик: реалистичный ролик через Google Flow (бесплатно)

Flow: https://labs.google/fx/tools/flow. Вход через аккаунт Google.
Бесплатно, по обзорам: около 50 кредитов в день. Veo 3.1 Lite стоит около 10 кредитов за клип 8 с,
то есть примерно 5 генераций в день. **Точную цену Flow показывает перед запуском, сверьтесь с ней.**

Ролик = 2 клипа по 8 с → склейка с наплывом 0,5 с → ровно 15 с → 4K (`assemble.sh`).

## Настройки перед генерацией

- Модель: **Veo 3.1 Lite** (или Fast, если хватает кредитов)
- Формат: **16:9 (landscape)**
- Outputs per prompt: **1**, чтобы не тратить кредиты на лишние варианты

## Шаг 1. План 1, спереди-сбоку (Text to Video). 1–2 генерации

```
Live-action car commercial footage. A modern long-nose American semi-truck with a spotless glossy pearl-white cab and a plain unmarked white trailer drives fast toward the camera on a wide snowy four-lane interstate at sunset. Tasteful multicolor Christmas string lights outline its chrome grille, cab roof, mirrors and trailer edges. Low dramatic front-side tracking shot from a camera car just ahead and to the left; the truck closes in, wheels spinning with natural motion blur, snow spraying from the tires. Heavy but gentle snowfall, big flakes catching the headlights. The low sun breaks under dark snow clouds at the horizon: gold, orange and pink fading to deep blue. Tall snowy spruce trees line both sides, covered in glowing colorful Christmas lights and ornaments. The wet road reflects the lights and the sunset. Small cars with headlights on follow far behind at a safe distance. Shot on ARRI Alexa, anamorphic lens, shallow depth of field, film grain, photorealistic. Sound: deep diesel engine, tire hiss on wet snow, wind. No text, no logos, no lettering on the truck.
```

Выберите лучший вариант: грузовик белый, без надписей, колёса крутятся естественно.

## Шаг 2. План 2, боковое сопровождение. 1–2 генерации

Лучше всего через **Scenebuilder → Extend** от клипа из шага 1: тот же грузовик и тот же свет.
Если Extend недоступен, используйте **Frames to Video**: в качестве первого кадра загрузите последний кадр клипа 1.

```
The camera smoothly arcs around the cab of the same white semi-truck into a side-following shot, moving parallel at the same speed and framing the full length of the white cab and plain white trailer. Lit spruce trees streak past in soft bokeh behind the truck. The low golden sun flares between the trees and reflects off the glossy white paint and the wet road. Snow keeps falling. Small cars follow behind with soft headlights. The truck holds its lane steadily; the camera settles into a stable side hero shot. Same lighting, same truck, same Christmas lights. Live-action commercial, ARRI Alexa, anamorphic, film grain, photorealistic. Sound: diesel engine, tire hiss, wind. No text, no logos.
```

Оставьте 1 кредит-генерацию в запасе на переделку.

## Шаг 3. Скачать

Каждый клип: **Download → 1080p** (если 1080p недоступен, берите 720p).

## Шаг 4. Передать мне

Загрузите оба файла в **Google Drive**, назовите их `shot1.mp4` и `shot2.mp4`, и напишите мне.
Я заберу их из Drive и соберу финальный ролик.

## Шаг 5. Сборка (делаю я)

```bash
./flow/assemble.sh shot1.mp4 shot2.mp4 white-truck-christmas-4k.mp4
```

- склейка с наплывом 0,5 с, длина ровно 15,0 с
- киношная цветокоррекция (тёплые света, холодные тени) и лёгкое зерно
- 3840×2160, H.264, звук 320 kbps: звук самого Veo плюс рождественская музыкальная подложка
- **Честно:** 4K здесь получается апскейлом из 1080p. Резкость лучше исходника, но это не нативные 4K-детали.

## Если результат не тот

- Появились надписи или логотипы → допишите в начало промпта: `completely blank white trailer with no graphics`
- Грузовик не белый → `pure white paint, white cab, white trailer`
- Мало огней на ёлках → `thousands of colorful Christmas lights on every tree`
