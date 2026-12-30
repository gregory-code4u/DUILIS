# Промпт-дизайн: работа с Kimi и Claude

Идея, концепция и все решения в проекте — мои. Я придумал синтезатор, где
оркестр лежит под стеклом, а электроника расположена поверх него. Я же выбрал
девиз, нео-швейцарский стиль, монохромную страницу и анимацию при прокрутке.
Рефборд и прототип в Figma — тоже мои. Код я не писал руками: его написали
Kimi и Claude Code по моим описаниям, а я был арт-директором и тестировщиком.

Поэтому главной работой был **промпт-дизайн**: нужно было объяснить нейросети
задачу так, чтобы получить именно мой инструмент, а не типичный синтезатор.

## 1. Сначала концепция, потом код

Первым промптом я не просил «сделай веб-синтезатор». Я описал идею: оркестр
и электроника как два слоя, стекло как граница, а каждый звук должен звучать
живьём — микс собирается в браузере через Web Audio API, а не включается
готовой записью.

> *"I don't want a typical web synth. The concept: the orchestra of the album
> lives under glass, and the electronics sit on top of it. Two tracks — 'u' and
> 'i' by Kendrick Lamar — are mirrors of each other. A ten-line spiral holds
> every stem of both songs at once; the listener composes by touching the
> lines. All sound is mixed live in the browser with the Web Audio API —
> never a static playback."*

## 2. Ограничения как часть промпта

Я задал жёсткие рамки: десять линий спирали, у каждой — не больше трёх
вариаций (u, i, u+i), подписи короткие и строчные, как на старых аппаратах.
Если нейросеть предлагала добавить функцию, я отказывался — минимализм был
частью концепции.

> *"Hard constraints: exactly ten spiral lines — drums, bass, percussion, keys,
> piano, guitars, winds, vocals, textures, and one master-effects line. Each
> line splits into at most three segments: u, i, or both layered. Labels stay
> short and lowercase. Do not add features beyond this — the minimalism IS
> the design."*

## 3. Референсы вместо общих слов

Я не писал «сделай красиво». Я описывал отсылки: струнные машины 1970-х,
грувбоксы, нео-швейцарская типографика, монохром — и прикладывал рефборд
из Figma. Так нейросеть понимала настроение, а не гадала.

> *"Mood references, not adjectives: 1970s string machines, grooveboxes,
> neo-Swiss typography, a strict monochrome page with one red accent. Attaching
> my Figma refboard — match its spacing and type, don't invent your own style."*

## 4. Маленькие итерации

Я двигался по шагам: сначала звук, потом спираль, потом сегменты, потом
стекло и физика движения. После каждого шага я слушал и смотрел результат.
Если звук был хрипящим или заливка кривой, я описывал, что именно вижу
и слышу, а не как это исправить в коде. Так появились лимитер на выходе,
сайдчейн-«дыхание» под бочку и адаптивные переходы, подстроенные под темп.

> *"The mix sounds harsh when five or more layers play — I hear clipping on
> the kick hits. Don't rewrite the mixer: describe what you would change,
> then make the master bus breathe with the kick like a club sidechain."*

> *"The segment fill is crooked — it overflows the line's contour. The pour
> must follow the arc band exactly: same radii, same gaps, no offsets."*

## 5. Я принимал решения, а не нейросеть

Нейросеть предлагала варианты, но выбирал я: какой баланс между оркестром
и электроникой, как шарики разлетаются по сегментам и собираются обратно
«губкой», насколько сильной должна быть виньетка. Мерилом было одно:
усиливает ли решение идею «музыка начинается там, где кончается оркестр».

> *"Give me three options for the return gesture after a full-song mode:
> how should the swarm of dots collect the colour back off the screen?
> I'll pick one — don't decide for me."*

## Вывод

Нейросеть быстро пишет код, но не знает, зачем он нужен. Проектом его делает
идея, а промпт-дизайн — это способ передать её точно и не потерять по дороге.
