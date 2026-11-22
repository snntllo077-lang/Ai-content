# ref/

Положите сюда **nox_sheet.png** — референс-лист NOX (кепка с оранжевой эмблемой, тёмная куртка с оранжевыми молниями, наушник).

Затем:

```bash
npm run nox:cut -- --names arms_open,finger_up,front,pointing,hands_pockets
```

Позы вырезаются пиксель в пиксель (только фон удаляется) в `public/nox/poses/`. Проверьте `public/nox/poses/_preview.png`. NOX никогда не перерисовывается.
