const $ = (id) => document.getElementById(id);
const MODEL_KEY = "clover-v3-test-chat";
let webllm = null;
let engine = null;
let selectedModel = "";
let messages = [];

function status(message) { $("engine-status").textContent = message; }
function setProgress(value) { $("progress-bar").style.width = `${Math.max(0, Math.min(100, value * 100))}%`; }
function addMessage(role, content) {
  const empty = $("chat-log").querySelector(".empty");
  if (empty) empty.remove();
  const item = document.createElement("div");
  item.className = `msg ${role}`;
  const label = document.createElement("b");
  label.textContent = role === "user" ? "YOU" : $("character-name").value.trim() || "CHARACTER";
  const body = document.createElement("div");
  body.textContent = content;
  item.append(label, body);
  $("chat-log").append(item);
  $("chat-log").scrollTop = $("chat-log").scrollHeight;
}
function saveMessages() {
  try { localStorage.setItem(MODEL_KEY, JSON.stringify(messages)); } catch (e) { status(`Chat save warning: ${e.message}`); }
}
function restoreMessages() {
  try {
    messages = JSON.parse(localStorage.getItem(MODEL_KEY) || "[]");
    for (const m of messages) addMessage(m.role, m.content);
  } catch { messages = []; }
}
async function initialize() {
  const gpu = !!navigator.gpu;
  $("gpu-pill").textContent = gpu ? "WEBGPU DETECTED" : "NO WEBGPU";
  $("gpu-pill").classList.add(gpu ? "good" : "warn");
  if (!gpu) {
    status("WebGPU is unavailable in this browser context. Local WebLLM inference cannot start here.");
    return;
  }
  status("Loading WebLLM catalogue from its official package CDN… Internet is required for setup.");
  try {
    webllm = await import("https://esm.run/@mlc-ai/web-llm");
    const all = webllm.prebuiltAppConfig.model_list || [];
    const small = all.filter(x => /360M|0\.5B|1B/i.test(x.model_id) && /Instruct|Chat/i.test(x.model_id));
    const choices = small.length ? small : all.filter(x => /Instruct|Chat/i.test(x.model_id)).slice(0, 8);
    $("model-select").replaceChildren();
    for (const record of choices) {
      const option = document.createElement("option");
      option.value = record.model_id;
      option.textContent = record.model_id;
      $("model-select").append(option);
    }
    if (!choices.length) throw new Error("The package did not return any suitable model records.");
    selectedModel = choices[0].model_id;
    $("model-select").disabled = false;
    $("load-btn").disabled = false;
    status(`WebLLM loaded. Found ${choices.length} small chat/instruct model option(s). Start with the first listed model.`);
  } catch (error) {
    status(`Could not load WebLLM catalogue: ${error.message}. Check your internet connection and reload this page.`);
  }
}
async function loadModel() {
  if (!webllm) return;
  selectedModel = $("model-select").value;
  $("load-btn").disabled = true;
  $("model-select").disabled = true;
  status(`Preparing ${selectedModel}. The first download may be large and take a while. Keep Safari open on Wi‑Fi.`);
  setProgress(0);
  try {
    engine = await webllm.CreateMLCEngine(selectedModel, {
      initProgressCallback: (report) => {
        if (typeof report.progress === "number") setProgress(report.progress);
        status(report.text || "Downloading and initializing model…");
      }
    });
    $("model-pill").textContent = "MODEL READY";
    $("model-pill").classList.add("good");
    $("user-input").disabled = false;
    $("send-btn").disabled = false;
    $("unload-btn").disabled = false;
    status("Model initialized. Send a short test message. This confirms inference, not yet reliable offline persistence.");
  } catch (error) {
    status(`Model failed to load: ${error.message || error}. No changes were made to V2. Try a smaller model or reload.`);
    $("model-select").disabled = false;
    $("load-btn").disabled = false;
  }
}
async function sendMessage(event) {
  event.preventDefault();
  const text = $("user-input").value.trim();
  if (!text || !engine) return;
  $("user-input").value = "";
  messages.push({ role: "user", content: text });
  addMessage("user", text);
  saveMessages();
  $("send-btn").disabled = true;
  try {
    const system = `${$("character-prompt").value}\nYou are roleplaying as ${$("character-name").value.trim() || "the character"}.`;
    const history = messages.slice(-12).map(m => ({ role: m.role, content: m.content }));
    const response = await engine.chat.completions.create({
      messages: [{ role: "system", content: system }, ...history],
      temperature: 0.8,
      max_tokens: 220
    });
    const answer = response.choices?.[0]?.message?.content?.trim() || "(The model returned an empty response.)";
    messages.push({ role: "assistant", content: answer });
    addMessage("assistant", answer);
    saveMessages();
  } catch (error) {
    status(`Generation error: ${error.message || error}`);
  } finally {
    $("send-btn").disabled = false;
  }
}
async function unloadModel() {
  if (engine?.unload) await engine.unload();
  engine = null;
  $("model-pill").textContent = "NO MODEL";
  $("model-pill").classList.remove("good");
  $("user-input").disabled = true;
  $("send-btn").disabled = true;
  $("unload-btn").disabled = true;
  $("model-select").disabled = false;
  $("load-btn").disabled = false;
  status("Model unloaded from active memory. Cached model files may remain in browser storage.");
}
$("load-btn").addEventListener("click", loadModel);
$("unload-btn").addEventListener("click", unloadModel);
$("chat-form").addEventListener("submit", sendMessage);
$("export-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ app: "Project Clover V3 test", exportedAt: new Date().toISOString(), messages }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = "clover-v3-test-chat.json"; a.click();
  URL.revokeObjectURL(url);
});
restoreMessages();
initialize();
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
