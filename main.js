const characters = [
  {
    id: "shizuku",
    name: "雫",
    url: "https://cdn.jsdelivr.net/npm/live2d-widget-model-shizuku@1.0.5/assets/shizuku.model.json",
    idleMotion: "idle",
    speakMotion: "tap_body",
    speakInterval: 2400,
  },
  {
    id: "koharu",
    name: "小春",
    url: "https://cdn.jsdelivr.net/npm/live2d-widget-model-koharu@1.0.5/assets/koharu.model.json",
    idleMotion: "idle",
    speakMotion: "tap_body",
    speakInterval: 2200,
  },
  {
    id: "hijiki",
    name: "ひじき",
    url: "https://cdn.jsdelivr.net/npm/live2d-widget-model-hijiki@1.0.5/assets/hijiki.model.json",
    idleMotion: "idle",
    speakMotion: "tap_body",
    speakInterval: 2000,
  },
];

const modeCopy = {
  idle: {
    title: "静止",
    desc: "微笑、眨眼与轻微呼吸。",
  },
  speaking: {
    title: "发言",
    desc: "嘴部持续模拟说话节奏。",
  },
};

const page = document.body;
const modeTitle = document.querySelector("[data-mode-title]");
const modeDesc = document.querySelector("[data-mode-desc]");
const toast = document.querySelector("[data-toast]");
const charNameEl = document.querySelector("[data-char-name]");

let currentMode = page.dataset.mode in modeCopy ? page.dataset.mode : "idle";
let currentCharIdx = 0;
let toastTimerId = 0;
let live2dModel = null;
let pixiApp = null;
let speakInterval = null;

function currentChar() {
  return characters[currentCharIdx];
}

function showToast(message) {
  toast.textContent = message;
  page.classList.add("show-toast");
  window.clearTimeout(toastTimerId);
  toastTimerId = window.setTimeout(() => {
    page.classList.remove("show-toast");
  }, 1700);
}

function updateCharUI() {
  document.querySelectorAll("[data-char-btn]").forEach((btn, i) => {
    btn.classList.toggle("active", i === currentCharIdx);
    btn.setAttribute("aria-pressed", i === currentCharIdx);
  });
  if (charNameEl) charNameEl.textContent = currentChar().name;
}

function applyLive2DMode(mode) {
  if (!live2dModel) return;
  clearInterval(speakInterval);
  speakInterval = null;

  if (mode === "idle") {
    live2dModel.motion(currentChar().idleMotion);
  } else if (mode === "speaking") {
    const ch = currentChar();
    const playSpeak = () => {
      if (live2dModel && currentMode === "speaking") {
        live2dModel.motion(ch.speakMotion);
      }
    };
    playSpeak();
    speakInterval = setInterval(playSpeak, ch.speakInterval);
  }
}

function setMode(mode, options = {}) {
  const { silent = false } = options;
  if (!modeCopy[mode]) return;

  currentMode = mode;
  page.dataset.mode = mode;
  modeTitle.textContent = modeCopy[mode].title;
  modeDesc.textContent = modeCopy[mode].desc;

  applyLive2DMode(mode);
}

async function toggleFullscreen() {
  if (!document.fullscreenEnabled) {
    showToast("当前浏览器不支持全屏");
    return;
  }
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    await document.documentElement.requestFullscreen();
  } catch (error) {
    console.error("切换全屏失败", error);
    showToast("全屏切换失败");
  }
}

function syncFullscreenUi() {
  const isFullscreen = Boolean(document.fullscreenElement);
  page.classList.toggle("is-fullscreen", isFullscreen);
  if (isFullscreen) {
    showToast("已进入全屏，按 1 / 2 / Space 切换状态");
    return;
  }
  showToast("已退出全屏");
}

function toggleMode() {
  setMode(currentMode === "idle" ? "speaking" : "idle");
}

async function switchCharacter(idx) {
  if (idx === currentCharIdx) return;
  if (idx < 0 || idx >= characters.length) return;
  currentCharIdx = idx;
  updateCharUI();

  if (pixiApp && live2dModel) {
    const oldModel = live2dModel;
    live2dModel = null;
    clearInterval(speakInterval);
    speakInterval = null;
    pixiApp.stage.removeChild(oldModel);
    oldModel.destroy();
  }

  if (pixiApp) {
    await loadCurrentModel();
  }
}

async function loadCurrentModel() {
  const ch = currentChar();
  const wrap = document.querySelector(".avatar-wrap");
  const W = wrap.offsetWidth || 460;
  const H = wrap.offsetHeight || 520;

  try {
    const model = await PIXI.live2d.Live2DModel.from(ch.url, {
      autoInteract: false,
    });
    live2dModel = model;
    pixiApp.stage.addChild(model);
    fitModel(model, W, H);
    applyLive2DMode(currentMode);
    showToast("已切换为「" + ch.name + "」");
  } catch (err) {
    console.error("角色模型加载失败:", err);
    showToast("角色「" + ch.name + "」加载失败");
  }
}

document.querySelector("[data-char-list]").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-char-btn]");
  if (!btn) return;
  const idx = Number(btn.dataset.charBtn);
  switchCharacter(idx);
});

document.addEventListener("keydown", async (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  let handled = true;

  switch (event.code) {
    case "Digit1":
    case "Numpad1":
    case "KeyI":
      setMode("idle");
      break;
    case "Digit2":
    case "Numpad2":
    case "KeyS":
      setMode("speaking");
      break;
    case "Space":
      toggleMode();
      break;
    case "KeyF":
      await toggleFullscreen();
      break;
    case "ArrowLeft":
    case "KeyA":
      switchCharacter((currentCharIdx - 1 + characters.length) % characters.length);
      break;
    case "ArrowRight":
    case "KeyD":
      switchCharacter((currentCharIdx + 1) % characters.length);
      break;
    default:
      handled = false;
      break;
  }

  if (handled) event.preventDefault();
});

document.addEventListener("fullscreenchange", syncFullscreenUi);

document.addEventListener("fullscreenerror", () => {
  showToast("浏览器拒绝进入全屏");
});

// ── Live2D 依赖动态加载 ───────────────────────────────────────────────────────

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error("脚本加载失败: " + src));
    document.head.appendChild(s);
  });
}

// CDN 镜像列表：jsDelivr（国内常被封）/ unpkg（Cloudflare）/ npmmirror（国内淘宝镜像）
const CDN_CUBISM2_CORE = [
  "https://cdn.jsdelivr.net/npm/live2d-widget@3.1.4/src/lib/live2d.core.js",
  "https://unpkg.com/live2d-widget@3.1.4/src/lib/live2d.core.js",
  "https://cdn.npmmirror.com/packages/live2d-widget/3.1.4/files/src/lib/live2d.core.js",
];
const CDN_PIXI = [
  "https://cdn.jsdelivr.net/npm/pixi.js@6/dist/browser/pixi.min.js",
  "https://unpkg.com/pixi.js@6/dist/browser/pixi.min.js",
  "https://cdn.npmmirror.com/packages/pixi.js/6.5.10/files/dist/browser/pixi.min.js",
];
const CDN_CUBISM2_PLUGIN = [
  "https://cdn.jsdelivr.net/npm/pixi-live2d-display@0.4.0/dist/cubism2.js",
  "https://unpkg.com/pixi-live2d-display@0.4.0/dist/cubism2.js",
  "https://cdn.npmmirror.com/packages/pixi-live2d-display/0.4.0/files/dist/cubism2.js",
];

/** 并发请求多个 URL，取最快成功的那个的文本（Promise.any 竞速） */
async function fetchAny(urls) {
  try {
    return await Promise.any(
      urls.map(url =>
        fetch(url).then(r => {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.text();
        })
      )
    );
  } catch {
    throw new Error("所有镜像均不可达（jsDelivr / unpkg / npmmirror）");
  }
}

/** 依次尝试多个 URL 加载 <script>，第一个成功即返回 */
async function loadScriptAny(urls) {
  let lastErr;
  for (const url of urls) {
    try {
      await loadScript(url);
      return;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr ?? new Error("所有镜像均加载失败");
}

async function loadLive2DDeps() {
  // file:// 协议下浏览器阻止跨域 fetch，必须用 HTTP 服务器
  if (location.protocol === "file:") {
    throw new Error(
      "当前通过 file:// 打开，浏览器阻止跨域请求。请用 VS Code Live Server 等 HTTP 服务器打开页面。"
    );
  }

  // ── Cubism 2 核心（live2d.core.js 是 ES Module，需 fetch 修补后再执行）──────
  console.log("[Live2D] 下载 Cubism 2 核心（并发竞速 3 个镜像）...");
  let code;
  try {
    code = await fetchAny(CDN_CUBISM2_CORE);
  } catch (e) {
    throw new Error("Cubism2 核心下载失败：" + e.message);
  }

  // 截掉末尾的 ES module export 块，追加 window.* 赋值
  const exportIdx = code.lastIndexOf("\nexport");
  if (exportIdx !== -1) code = code.slice(0, exportIdx);
  code +=
    "\nwindow.Live2D=Q;" +
    "window.Live2DModelWebGL=l;" +
    "window.Live2DModelJS=v;" +
    "window.Live2DMotion=ao;" +
    "window.MotionQueueManager=V;" +
    "window.PhysicsHair=u;" +
    "window.AMotion=ah;" +
    "window.PartsDataID=i;";

  // 优先 Blob URL 执行；被 CSP 拦截时回退间接 eval（全局作用域）
  const blob = new Blob([code], { type: "application/javascript" });
  const blobUrl = URL.createObjectURL(blob);
  let blobOk = false;
  try {
    await loadScript(blobUrl);
    blobOk = true;
  } catch {
    /* noop */
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
  if (!blobOk) {
    try {
      // eslint-disable-next-line no-eval
      (0, eval)(code); // 间接 eval：在全局作用域运行，var 声明成为 window 属性
    } catch (e) {
      throw new Error("Cubism2 核心执行失败：" + e.message);
    }
  }
  if (!window.Live2D) throw new Error("window.Live2D 未定义——Cubism2 核心注入失败");
  console.log("[Live2D] Cubism 2 核心 OK");

  // ── PIXI.js ───────────────────────────────────────────────────────────────
  console.log("[Live2D] 加载 PIXI.js...");
  try {
    await loadScriptAny(CDN_PIXI);
  } catch (e) {
    throw new Error("PIXI.js 加载失败：" + e.message);
  }
  if (!window.PIXI) throw new Error("PIXI.js 加载后 window.PIXI 未定义");

  // ── pixi-live2d-display ───────────────────────────────────────────────────
  console.log("[Live2D] 加载 pixi-live2d-display...");
  try {
    await loadScriptAny(CDN_CUBISM2_PLUGIN);
  } catch (e) {
    throw new Error("pixi-live2d-display 加载失败：" + e.message);
  }
  if (!window.PIXI?.live2d) throw new Error("PIXI.live2d 未定义");

  console.log("[Live2D] 所有依赖加载完毕 ✓");
}

// ── Live2D ───────────────────────────────────────────────────────────────────

async function initLive2D() {
  const canvas = document.getElementById("l2d-canvas");
  const loadingEl = document.querySelector(".l2d-loading");
  if (!canvas) return;

  if (typeof PIXI === "undefined" || !PIXI.live2d) {
    if (loadingEl) {
      loadingEl.querySelector(".l2d-msg").textContent =
        "依赖库加载失败，请检查网络连接后刷新页面。";
    }
    return;
  }

  const wrap = canvas.parentElement;
  const W = wrap.offsetWidth || 460;
  const H = wrap.offsetHeight || 520;

  const app = new PIXI.Application({
    view: canvas,
    backgroundAlpha: 0,
    width: W,
    height: H,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
    antialias: true,
  });

  pixiApp = app;

  try {
    await loadCurrentModel();
    if (loadingEl) loadingEl.dataset.done = "";

    window.addEventListener("resize", () => {
      const nW = wrap.offsetWidth;
      const nH = wrap.offsetHeight;
      app.renderer.resize(nW, nH);
      if (live2dModel) fitModel(live2dModel, nW, nH);
    });
  } catch (err) {
    console.error("Live2D 模型加载失败:", err);
    if (loadingEl) {
      loadingEl.querySelector(".l2d-msg").textContent =
        "模型加载失败。若通过 file:// 直接打开，请改用 VS Code Live Server 或其他本地 HTTP 服务器。";
      loadingEl.dataset.error = "";
    }
    showToast("模型加载失败，请用 Live Server 打开");
  }

  updateCharUI();
}

function fitModel(model, W, H) {
  const mW = model.internalModel.originalWidth || 512;
  const mH = model.internalModel.originalHeight || 512;
  const scale = Math.min(W / mW, H / mH) * 0.84;
  model.scale.set(scale);
  model.anchor.set(0.5, 0.5);
  model.position.set(W / 2, H * 0.58);
}

window.addEventListener("load", async () => {
  setMode(currentMode, { silent: true });
  updateCharUI();
  showToast("按 1/2 切换状态，←/→ 切换角色，F 全屏");

  const loadingEl = document.querySelector(".l2d-loading");
  try {
    await loadLive2DDeps();
  } catch (err) {
    console.error("Live2D 依赖加载失败:", err);
    if (loadingEl) {
      loadingEl.querySelector(".l2d-msg").textContent =
        "依赖加载失败：" + err.message;
      loadingEl.dataset.error = "";
    }
    return;
  }

  initLive2D();
});