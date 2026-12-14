ULTRON BUILD 0.7 — SAFER PAGE SCRIPT LOADING

WHAT CHANGED
- Main interface code now runs as a regular browser script, not a module script.
- The 3D libraries are still loaded separately using dynamic imports. If the 3D CDN fails, the chat, voice, image studio, memory, and research controls can still initialize.
- The worker.js backend from Build 0.6 is retained.

INSTALL
1. Replace index.html in your GitHub repository with this index.html and commit.
2. If you already deployed the Build 0.6 Cloudflare Worker and configured OPENAI_API_KEY, you do not need to redeploy worker.js just for this page-only fix.
3. Open https://k29330134-lgtm.github.io/Ultron/ in Safari and refresh. If an old version remains cached, open a Private Browsing tab or clear website data for github.io.
4. To use AI chat, the AI brain connection field must contain your Cloudflare Worker URL ending /api/chat. The Worker must be deployed and have the OPENAI_API_KEY secret.
5. For image generation, Image Studio needs the same Worker URL ending /api/generate.

IMPORTANT
- This page-only change can restore local interface controls if module loading was the cause. It cannot repair an undeployed Worker, missing API key, invalid billing setup, or network outage.
- API usage is billed separately from ChatGPT. Never put your API key in this HTML file or GitHub.
- The 3D workshop still needs internet access to download Three.js.

TEST STATUS
- JavaScript syntax checked locally.
- Not deployed or tested on your iPhone or in your GitHub/Cloudflare accounts.
