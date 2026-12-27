# DoRaay

A shared phone for two accounts of a job. Built for the Sarvam Year-End Hackathon, Open Initiative.

A customer thinks ₹45,000 includes plywood. The carpenter means labour alone. Can they catch that difference before work starts?

[Open DoRaay](https://doraay-ukai.o-aay.workers.dev/) · [Watch a silent change-order walkthrough](https://doraay-ukai.o-aay.workers.dev/day3.mp4)

## Review a changed job

Try **Two extra drawers**. The original wardrobe cost ₹45,000. One side still expects that total and the other expects ₹48,000. Open Price and independently enter the revised amount and unit. Both people must confirm the new terms. Expand a previous version to check it. After confirmation, choose **Change this job** and give two complete revised accounts, including unchanged terms. Discarding a revision restores the last confirmed version. History stays in this tab only and resets on refresh. Save each card separately.

**Start your own job** supports Hindi, Telugu, Marathi, Tamil, Kannada, Bengali and English for participant input, guided clarification and card playback. Navigation and comparison labels are in English. Language quality still needs field testing.

Under **Use a written quotation**, choose a cropped JPEG or PNG up to 3 MB to replace one person's note. Remove personal details and get consent before uploading. Sarvam Document AI processes the image remotely. Check the editable text carefully, particularly table columns and handwriting. The other person can then record or type their own account. Images are not included in the exported card.

## Run locally

Use Node.js 22.13+ or 24, a modern browser and a [Sarvam API key](https://indus.sarvam.ai/). No npm dependencies.

1. Clone this repo and open its directory.
2. Copy .env.example to .env and set SARVAM_API_KEY in that local file. Never publish it.
3. Run `node --env-file=.env server.mjs`.
4. Open http://127.0.0.1:4177 and click **Try the wardrobe demo**. The demo generates and transcribes both samples. For individual inputs, choose **Start your own job**. English is also available.

## Comparing a job

- Use a short microphone recording (up to 25 seconds in the UI) or generate a fictional example with Sarvam Bulbul v4 Flash.
- Sarvam Saaras v4 transcribes each clip. Edit the text before handing over the phone.
- Sarvam 105B extracts five terms separately for each note. We check excerpts against the original, normalize explicit quantities, amounts, units and dates, then compare. Review the original words and use Listen & answer to resolve one topic at a time. Both people can confirm only after all five rows match. Editing resets both confirmations.

Without a microphone or API key, select **Start your own job**, then **Type a note** for each participant. The typed path works locally for note entry. AI comparison needs a configured key. If speech recognition fails, listen to the available recording and enter the words yourself. Changing the language keeps the draft intact.

Only use consenting speakers. Audio goes to Sarvam for transcription and both notes go to Sarvam for comparison. The local server caches fictional sample audio in memory and does not write recordings to disk. Reset or refresh to discard the notes. The handoff provides no authentication. The local server listens on loopback. The hosted Worker uses basic per-instance demo limits, not a hard billing cap.

## Live integration check

Run `node --env-file=.env smoke.mjs` with port 4189 free. This starts a temporary local server, generates three fictional samples and checks transcription in Hindi, Telugu and English. It consumes Sarvam credits. Inspect the printed text for meaning and amounts. Script checks alone cannot establish transcription accuracy.

## Comparison checks

Start the server with PORT=4196 and run `node scenarios.mjs` in another terminal. This spends credits on 22 model calls. Eleven transcript pairs check equivalent prices, different amounts, unit mismatch, Hindi/Telugu material responsibility, quantities, missing advance, different deadlines, relative dates, self-correction, an inaudible transcript marker and one-sided omission. The twelfth is a local state check that edits invalidate confirmations. All 12 passed on the revised December 25 build. The audio marker is simulated. These are focused regression checks, not an accuracy benchmark.

Results are suggestions. The comparison uses English labels and retains original excerpts. It may miss differences in scope, material specifications, negations and complex payments. No identity verification or automated legal conclusions. Both people should check the details themselves.

## Spoken clarification

[Open DoRaay on Cloudflare Workers](https://doraay-ukai.o-aay.workers.dev). Choose **Try the wardrobe demo** and select **Listen & answer** on the materials row. Play the Hindi question, select an answer, then pass the phone for the Telugu turn. Different selections keep the topic open. A new answer replaces the working value for that topic and invalidates earlier confirmations. Original notes remain visible. Editing the underlying notes clears all resolved topics.

Sarvam Translate localizes English prompts for Hindi and Telugu. Bulbul synthesizes each question, including English. The server caches these fixed prompts and generated samples in memory. Work descriptions go to Sarvam Translate for English comparison. Numeric, date and choice answers stay in the browser. The app compares the translated work descriptions conservatively by exact normalized text. Answer by typing or selecting a value. A shared device cannot verify identity.

Run `node --test guide.test.mjs` offline. With PORT=4206 run `node audio-check.mjs` for all 18 live question variants. Set DORAAY_URL to the hosted origin to run either live suite remotely. Run the suites at least a minute apart to respect per-instance demo limits.

## Cloudflare hosting

Use Wrangler 4 with your own Worker name in wrangler.jsonc. Run `node build-worker.mjs`, then `wrangler deploy --secrets-file .env` from this directory with only SARVAM_API_KEY in the private .env file. The generated Worker embeds the web assets. Never commit the key. Cloudflare hosting and Sarvam API credits are separate.

## Bilingual agreement card

After all five topics match, read the card or expand the large-text version. If both people use one language, the second column is English (Hindi for two English speakers). Sarvam translates the agreed work description and nonstandard rate units. Amounts, percentages and dates are formatted locally. A translation failure blocks confirmation. Both people confirm on the same device before PNG export, text copy or native file sharing where supported. These are personal summaries with no identity check. The demo is labeled SAMPLE. Revisions clear both confirmations and invalidate the current export, but do not retract copies already shared.

Run all offline tests with node --test. The illustration is an original SVG shipped with the Worker.

## Day 2 walkthrough

[Watch the 15-second live recording](https://doraay-ukai.o-aay.workers.dev/day2.mp4) or [open the app](https://doraay-ukai.o-aay.workers.dev/). Select **Hear both sides** to play Bulbul’s fictional Hindi and Telugu clips, see the Saaras transcripts and compare the terms with Sarvam 105B. Audio waveforms are derived from decoded samples. The two English examples show a rate mismatch and a missing advance.

- A ₹500 flat quote and ₹500 per foot can differ by ₹4,500 over ten feet. The calculator changes only the example, never the terms.
- Each participant can record, type or choose a short saved WAV, M4A, WebM or OGG up to 4 MB. Codec support depends on the browser and transcription service. Only use audio you have permission to share with Sarvam.
- Resolve the open rows, inspect **What changed?** and listen to each column before confirming. The read-back sends the displayed column to Bulbul on demand. A missed final check reopens that topic for both. A new agreement can be printed or saved as PDF from the browser.
- For the wardrobe example, try excluding plywood, setting a ₹5,000 advance and choosing 15 January 2027. Both must independently select the same terms and recall the materials decision. This is a comprehension aid, not identity verification.
- Run node --test *.test.mjs for offline coverage. Include public/day2.mp4 when deploying with Wrangler. Only fictional audio is used in the public clip.
