# MU3NDO AI Video — character replacement starter

A self-hostable web interface for submitting a source video and a character reference image to a ComfyUI server.

## What works now
- Responsive upload interface
- Video and image file validation
- Express backend
- ComfyUI connection check
- Uploads files to ComfyUI and queues an API workflow when configured

## Important limitation
This repository is **not a one-click, fully working AI model**. It does not bundle model weights or a ready-made character-replacement workflow. You must install a compatible ComfyUI workflow/model and export its API JSON to `workflows/character_replace_api.json`. AI video generation requires substantial GPU compute; GitHub Pages only hosts static files and cannot run the model. A free host is not guaranteed to have enough GPU resources.

## Run the website locally
1. Install Node.js 20 or newer.
2. Download/clone this repository.
3. In the project folder run `npm install`.
4. Start a compatible ComfyUI server and note its address.
5. Add your ComfyUI API workflow as described in `workflows/README.txt`.
6. Run `COMFY_URL=http://127.0.0.1:8188 npm start` (PowerShell: `$env:COMFY_URL="http://127.0.0.1:8188"; npm start`).
7. Open `http://localhost:3000`.

## GitHub
Create a repository named `muendo-ai-video`, upload the project files, and commit. Do not upload model weights, private keys, or personal videos to a public repository.

## Safety and rights
Only process source videos and character images you own or are authorised to use. Do not create deceptive impersonations or intimate imagery. Disclose synthetic media where required.
