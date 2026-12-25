# DoRaay

A shared phone for two accounts of a job. Built for the Sarvam Year-End Hackathon, Open Initiative.

A customer thinks ₹45,000 includes plywood. The carpenter means labour alone. Can they catch that difference before work starts?

## Run locally

Use Node.js 22.13+ or 24, a modern browser and a [Sarvam API key](https://indus.sarvam.ai/). No npm dependencies.

1. Clone this repo and open its directory.
2. Copy .env.example to .env and set SARVAM_API_KEY in that local file. Never publish it.
3. Run `node --env-file=.env server.mjs`.
4. Open http://127.0.0.1:4177 and click **Try a sample instead**. Check the Hindi transcript, pass the phone, try the Telugu sample and review both. English is also available.

## Day 1

- Use a short microphone recording (up to 25 seconds in the UI) or generate a fictional example with Sarvam Bulbul v4 Flash.
- Sarvam Saaras v4 transcribes each clip. Edit the text before handing over the phone.
- Review the two accounts manually. Automated comparison, translation and guided clarification are future work.

Without a microphone or API key, choose **Type a note** for each participant. The typed path works locally. If speech recognition fails, listen to the available recording and enter the words yourself. Changing the language keeps the draft intact.

Only use consenting speakers. Audio is sent to Sarvam for transcription. The local server caches fictional sample audio in memory and does not write recordings to disk. Reset or refresh to discard the notes. The handoff provides no authentication. This prototype is intended for local use only.

## Live integration check

Run `node --env-file=.env smoke.mjs` with port 4189 free. This starts a temporary local server, generates three fictional samples and checks transcription in Hindi, Telugu and English. It consumes Sarvam credits. Inspect the printed text for meaning and amounts. Script checks alone cannot establish transcription accuracy.
