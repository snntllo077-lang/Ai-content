# ref/

`nox_sheet.png` — референс-лист NOX. Позы режутся без перерисовки:

```bash
npm run nox:cut
```

Области поз заданы в `nox_regions.json` (box в пикселях листа и точка на торсе). Результат: `public/nox/poses/*.png` + `manifest.json`, проверка — `public/nox/poses/_preview.png` на ночном фоне фильма.
