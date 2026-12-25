# Autonomous practice media

The provenance file records the authorized source fingerprint, complete native-frame privacy review, and six observed release intervals. No private source location is included. The caption is supported by six distinct releases during the continuous 24.645-second video and the owner's explicit confirmation that this is autonomous.

`encode.py` accepts the approved source and FFmpeg executables as arguments. It checks the source fingerprint, removes audio and source metadata, retains the full frame and full run, and produces a 1280 × 720, 30 fps H.264 MP4 with front-loaded metadata. A VP9 candidate is retained only when at least 15% smaller. The WebP poster comes from the same approved clip. `media-checks.json` records codecs, dimensions, timing, sizes, hashes, and the MP4 atom-order check.

`check-browser.cjs` uses Playwright and Chrome against its own loopback server. Make Playwright resolvable through `NODE_PATH`, then run `node tools/ftc-20270102/video/check-browser.cjs`. Set `FTC_BUSY_FILE` to the active performance lock path when coordinating concurrent work. The encoder accepts the equivalent `--busy-file` argument. Both refuse to start heavy work while that file exists.

Browser checks cover lazy requests, reserved dimensions, half-visible muted autoplay, a single automatic start, offscreen pause, keyboard controls, replay, rejected-autoplay recovery, reduced motion, data saver, and the mobile layout. Reports and desktop/mobile captures are written into `FTC_REPORT` or, when unset, into this folder.

The completed run passed all 19 browser checks with no page errors. Loading the video changed the reserved figure height by 0 pixels. The published MP4 is 2,707,269 bytes; the poster is 91,850 bytes. The 9,127,881-byte VP9 candidate was larger and was discarded. `visual-review.json` records the final six encoded-frame samples, poster, and desktop/mobile visual inspection.
