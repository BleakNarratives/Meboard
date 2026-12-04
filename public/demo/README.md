# public/demo — what these files are, and how to cut them again

Two different things live here. Do not mix them up in a PR description.

| File | In the repo? | What it is |
|---|---|---|
| `paving.mp4` | yes — 25,300 B | A **real** capture of the landing page: the scrawled heading being paved over, 800×500, 20 fps, 2.4 s. The only cut here that is actually the page. |
| `paving.gif` | no — 288,104 B | The same moment as a silent loop, for places that cannot autoplay video. |
| `storyboard.html` | no — 46,329 B | The engine for the conceptual reel: six time-driven panels, `?scene=1..6`, `window.seek(t)`. |
| `scenes/panel-01..06.mp4` | no — 52–133 kB each | The reel cut into its six pieces, 1280×720, 24 fps, H.264. |
| `scenes/list.txt` | yes — 120 B | The order `ffmpeg` concatenates them in. |
| `meboard-demo.mp4` | no — 584,358 B | The six pieces joined with `-c copy`, 39.50 s. |

## The reel is a dramatisation, not a screen recording

Say this plainly wherever the reel is shown. It is drawn, not captured, because
the real program cannot be driven in the cloud workspace: sign-in to the Convex
deployment fails with `[CONVEX A(auth:signIn)] Server Error … Missing
environment variable JWT_PRIVATE_KEY`, and the workspace browser never resolves
`getDisplayMedia()`, so `/live` cannot be screen-recorded there either.

Every panel is geometry and type, following one console: the screen that still
works carries the picture, the one that does not gets typed into.

| # | Panel | Length | Beat |
|---|---|---|---|
| 1 | plug in | 7.0 s | Busted tablet, BT dongle crosses the desk and seats in the port (click ring, three radio pulses), mouse press ripples. |
| 2 | boot | 7.0 s | Invented Meboard load screen: scrawled wordmark paved over by the heavy sans, progress rule, three status lines, join code `7K4M2P` types in. |
| 3 | tray + files | 7.0 s | App tray scrolls, cursor lifts a square tile; file list scrolls on its own, `render.log` is picked. |
| 4 | pull down | 5.5 s | Mouse drags from the top edge, dashed trail, settings sheet drops and settles, row 2 highlights. |
| 5 | type on glass | 8.0 s | Touch keyboard rises on the broken panel, keys depress for `ping 10.0.0.1`, the packet crosses, the text lands on the readable panel, "copied" chip. |
| 6 | close | 5.0 s | The two rectangles converge, cut to the end card. |

## How the pieces were made

`storyboard.html` is a pure function of time: `window.seek(t)` sets every
position and opacity, and each motion is a window in seconds through a
smoothstep (`win(t, a, b)`), so pacing is written down instead of inherited from
a scroll position. The panel durations are the `SCENES` array at the bottom of
the file — change those and the cut list has to match.

    # 1. serve it (the storyboard lives under public/, so the app server has it)
    bun run dev            # `vite`
    # open http://localhost:3000/demo/storyboard.html?scene=1
    #   ?play=0 or a fixed ?t= freezes the autoplay so a script can drive the clock

    # 2. frames — page.evaluate(t => window.seek(t)) at t = i / 24, screenshot each
    #    (the session used Playwright; 948 frames for 39.5 s at 24 fps)

    # 3. one piece per panel, then the join
    ffmpeg -framerate 24 -i frames/f%04d.jpg \
      -c:v libx264 -pix_fmt yuv420p -crf 23 -preset slow \
      -movflags +faststart scenes/panel-01.mp4
    ffmpeg -f concat -safe 0 -i scenes/list.txt \
      -c copy -movflags +faststart meboard-demo.mp4

## Status: the text is here, the video is not

`storyboard.html`, the seven mp4s and `paving.gif` were cut in a cloud chat and
never reached this repository. Binaries cannot go up through the commit API
used from that sandbox — it takes inline base64 only, and a payload past a few
tens of kB is dropped before it is sent — and the checkout had no git remote to
push from. `paving.mp4` is there because it is small enough to survive.

To land the rest, run from a machine with a real remote:

    git add public/demo && git commit -m "demo: the conceptual reel" && git push

If the reel has to sit in a PR, cut it smaller first and keep `paving.mp4` as
the "this is actually the page" receipt.
