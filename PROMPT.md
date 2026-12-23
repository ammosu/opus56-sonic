I want you to build a high-speed 3D Sonic-style game in Three.js with an original character and world. Treat the attached image as a visual style and mood reference — vibrant turquoise ocean, twisting elevated tracks and loops, lush overgrown coastal structures, bright sunny atmosphere — do NOT copy the track or scene 1:1. I really like the character in the reference though, so keep that exact vibe: super cute, cool, expressive, and badass.

For now, keep the scope focused and go all-in on quality: nail this single bright sunny weather/atmosphere, one killer track, tight and fun Sonic-style mechanics, and the character. If it hits the mark, we'll expand it further later.

Push your 3D graphics and game-dev skills to the absolute limit:
- Tech & Performance: Use the best/latest Three.js and whatever stack/bundler you want (Vite, esbuild, etc.). Visual quality is the primary benchmark — push visuals as far as you can while holding a stable 30 FPS on my PC.
- CC0 Textures (Required, NOT optional): You must actually source and use real CC0 PBR textures where they elevate surface detail and realism. Do not skip this or settle for flat/plastic procedural materials.
- Audio: Find and integrate royalty-free / copyright-free sounds (Pixabay, etc.) for SFX and ambience so the speed, world, and character feel alive.
- Smart Baking & Optimization Tricks: Where appropriate, feel free to "cheat" smartly — like pre-baking lighting/AO/textures onto selected objects ahead of time. Check our past projects in E:\X_WORKS_ARTIFACTS (especially the Slytherin room, where that turned out really well) as a reference for the quality bar and technique. Don't force baking everywhere — treat it as a hint and a proven approach you can lean on wherever you don't have a better solution.
- Hard Rule: Do NOT even think about using static photos/images slapped onto the background. Build the world properly.

Workflow: Don't waste time testing random theories. Think through and calculate the architecture, physics, shaders, and performance budget upfront before building, and use other agents to continuously inspect, critique, and challenge your own work (both visuals and gameplay) until it's genuinely awesome. Go all out.

---
（以上是原題，以下是這台機器的環境與工作規則）

- 參考圖在 `ref/style.jpg`，先用 Read 打開看清楚。只當風格參考，ref/ 不可放進遊戲或 git。
- 原題提到的 E:\X_WORKS_ARTIFACTS 不存在，沒有過去作品可看；不要去讀這個專案以外的其他專案。
- 沒有人會回答問題，設計自己決定。你大約有 90 分鐘以上的工作時間，會分成很多輪接續；這是第一輪，請在約 40 分鐘內做出「從起點跑到終點、可以玩」的完整版本並 commit，之後各輪再專心提升品質。
- 環境：Linux、RTX 4090、node；專案根目錄已裝 three、vite、playwright-core。請用 WebGLRenderer（這台無頭瀏覽器拿不到 WebGPU）。目標 2560×1440 穩定，至少 30 fps，盡量 60。
- 3D 模型一律自己用程式產生，不下載模型。貼圖用真的 CC0 PBR（ambientCG、Poly Haven 等，1K～2K JPG 即可）；聲音找 CC0 或可自由使用的來源，真的抓不到才用程式合成並照實記錄。每個素材的來源網址與授權都寫進 `ASSETS.md`，素材總量控制在 150 MB 內。下載的檔案只當資料用，不執行。
- 無頭截圖：`chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',args:['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu']})`，要確認 renderer 是 NVIDIA 而不是 SwiftShader。
- 一開始就做好驗證介面：固定亂數種子、`?autoplay=1` 自動駕駛跑完全程、由外部給時間的逐格步進（截圖與之後錄影都靠它）、可直接跳到賽道任一位置與鏡頭。
- 也要用模擬按鍵真的玩過：加速、轉向、跳躍、衝刺、迴圈、撞到障礙、掉下去重來、到終點，並確認 console 沒有錯誤。
- 可以用 Agent 開子代理挑毛病（畫面、玩法各看各的），但要等它回報完才結束這一輪；子代理也只能動這個專案。
- 硬碟空間很少：截圖用 JPEG 放 `shots/`，舊的隨手刪，不要錄大量影片。同一台機器有別的工作在跑，不要動別人的程序，自己開的伺服器與瀏覽器用完要關。
- 每完成一項改進就 git commit（只在本機，絕不推送），並存一張四格總表 `shots/history/NN_簡述.jpg`（NN 遞增、寬 1920 以內、固定同四個賽道位置），留下各階段成果。
- 用 `NOTES.md` 記錄架構、現況、試過沒用的作法、目前最差的地方，給下一輪接續；最後要有 `README.md`（啟動方式、操作、作法、誠實列出不足）。
