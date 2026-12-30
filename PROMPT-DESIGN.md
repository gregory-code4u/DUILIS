# Промпт-дизайн: работа с Kimi и Claude

Идея, концепция и все решения в проекте — мои. Я придумал синтезатор-спираль
на двух треках-зеркалах Kendrick Lamar — «u» и «i». Я же выбрал девиз,
нео-швейцарский стиль, монохромную страницу и все анимации. Референс-видео
и прототип в Figma — тоже мои. Код я не писал руками: его написали Kimi
и Claude Code по моим описаниям, а я был арт-директором и тестировщиком.

Поэтому главной работой был **промпт-дизайн**: нужно было объяснить нейросети
задачу так, чтобы получить именно мой инструмент, а не типичный синтезатор.
Ниже — эталонные запросы из работы над этим проектом.

## 1. Сначала концепция, потом код

Первым промптом я не просил «сделай веб-синтезатор». Я описал идею: две песни —
зеркала друг друга, одна спираль держит обе, а слушатель собирает композицию
касанием. Из-за этого весь звук микшируется в браузере через Web Audio API —
живьём, без готовой записи.

> *"Two tracks from Kendrick Lamar's 'To Pimp a Butterfly' — 'u' and 'i' — are
> mirrors: harsh self-critique versus self-love. Build a browser instrument
> around that duality: ONE spiral of ten lines, each line is a stem family of
> both songs at once. Clicking a line splits it into segments — u, i, or both
> layered. Holding a segment sends a red dot gliding from the hub; on arrival
> the segment pours with the song's colour (u = black, i = white) and that stem
> enters the mix. All seventeen stems are mixed live with the Web Audio API —
> never a static bounce."*

## 2. Ограничения как часть промпта

Я задал жёсткие рамки: ровно десять линий, не больше трёх сегментов у линии,
один красный акцент на весь монохром, подписи короткие и строчные. Если
нейросеть предлагала добавить функцию, я отказывался — минимализм был частью
концепции.

> *"Hard constraints: exactly ten spiral lines — drums, bass, percussion, keys,
> piano, guitars, winds, vocals, textures, and one master-effects line (echo /
> filter / autopilot). At most three segments per line. The whole page is
> black-and-white monochrome with ONE red accent (the dot and the axis).
> Russian UI, short lowercase labels. If a feature is not in this spec,
> do not add it — the restraint IS the design."*

## 3. Референсы вместо общих слов

Я не писал «сделай красиво». Я приложил своё видео-референс и описывал
отсылки: нео-швейцарская типографика, готические буквы u и i, бабочка
в центре. Так нейросеть понимала настроение, а не гадала.

> *"Attaching my reference recording — match it, don't improvise: the spiral
> is ONE continuous form, not variations; each line splits into a fixed number
> of segments; the dot disappears while a line is split and reappears at the
> hub. Type is neo-Swiss; the u/i letters are gothic; a moth sits at the
> spiral's hub and flips the site between dark and light."*

## 4. Маленькие итерации

Я двигался по шагам: спираль → сегменты → точка → звук → заставка. После
каждого шага я слушал и смотрел результат. Если что-то было не так, я
описывал, что именно вижу и слышу, а не как это исправить в коде.

> *"The segment fill is crooked — it overflows the line's contour. The pour
> must grow from the dot outward and follow the arc band exactly: same radii,
> same gaps, no offsets."*

> *"While the dot glides toward the held segment, a vignette should close in
> from the screen edges toward THAT segment — soft and light at first, denser
> as the dot approaches, tinted the colour the dot will become. And the
> segment's stem should fade in quietly along the way, louder as it nears."*

> *"Switching between full 'u' and full 'i' must feel like a smart crossfade,
> but per layer: analyse the current mix and let each channel move at its own
> musical pace — textures and harmonies first, vocals later, drums and bass
> last, so the groove never breaks."*

## 5. Я принимал решения, а не нейросеть

Нейросеть предлагала варианты, но выбирал я: как летят шарики, собирающие
цвет обратно «губкой», как взрывается «Начать», насколько сильной должна
быть виньетка. Мерилом было одно: усиливает ли решение идею зеркала «u» и «i».

> *"The start button should not just fade. Choreography: first thin red cuts
> race past through the whole drawing and off-screen; the word 'начать' pours
> full of colour while they fly; then everything explodes — every object
> shatters into fine debris with real gravity and the dust is swept past the
> screen edges. Give me two timing options for the blast, I'll pick."*

> *"For the return gesture after a full-song mode, the swarm of dots should
> act like a sponge: gather the colour off the segments and fly back past the
> screen edge in the opposite direction. Show me your easing curve before
> you implement it."*

## Вывод

Нейросеть быстро пишет код, но не знает, зачем он нужен. Проектом его делает
идея, а промпт-дизайн — это способ передать её точно и не потерять по дороге.
