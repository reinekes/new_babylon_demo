# Babylon и сетки дальних жителей

Сайт использует готовые файлы в репозитории. GitHub Pages может отдавать их напрямую.

После изменения списка модулей или обновления исходных моделей:

```sh
npm ci --prefix scripts/babylon-runtime
npm run build --prefix scripts/babylon-runtime
npm run build:resident-lod --prefix scripts/babylon-runtime
```

`entry.mjs` задаёт API Babylon для города, квартала, двора и студий. В комплект входит загрузчик glTF 2.0. Лицензия Babylon лежит рядом с результатом в `assets/vendor/BABYLON-LICENSE.txt`. Полные vendor-файлы используются тестовыми сценами и как дополнение для окружений с уже подключённым движком без загрузчика GLB.

Генератор LOD берёт треугольники из пяти существующих моделей и сохраняет только новые индексы. Он записывает отпечаток исходного GLB, чтобы другая версия модели продолжала использовать полную геометрию. Цвет, веса костей и прочие атрибуты вершин берутся из исходного меша.

## Runtime preprocessing

The build applies two local source transformations to Babylon 9.31.0 in memory.
Clone property enumeration preserves insertion order with a Set. Shader variants
can reuse expanded includes and scanned lines. The include cache checks nested
file contents, referenced index limits and uniform buffer mode. Both caches are
bounded to 16 entries. Conditional defines, shadow maps and final GPU programs
remain under Babylon's control.

After rebuilding, run `node scripts/babylon-runtime/build.mjs --check` and
`node --test scripts/babylon-runtime/optimize.test.mjs` from the repository root.
Update the runtime content hash in the vendor loader and crop studio. Check the
game import map and compare emitted shader sources in the WebGL city test.
