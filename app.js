const $ = (id) => document.getElementById(id);
const MODEL_KEY = "clover-v3-test-chat";
let webllm = null;
let engine = null;
let selectedModel = "";
let messages = [];
let isGenerating = false;

function status(message) { $("engine-status").textContent = message; }
function setProgress(value) { $("progress-bar").style.width = `${Math.max(0, Math.min(100, value * 100))}%`; }

function addMessage(role, content, extraClass = "") {
  const empty = $("chat-log").querySelector(".empty");
  if (empty) empty.remove();
  const item = document.createElement("div");
  item.className = `msg ${role} ${extraClass}`.trim();
  const label = document.createElement("b");
  label.textContent = role === "user" ? "YOU" : role === "assistant" ? ($("character-name").value.trim() || "CHARACTER") : "CLOVER STATUS";
  const body = document.createElement("div");
  body.textContent = content;
  item.append(label, body);
  $("chat-log").append(item);
  $("chat-log").scrollTop = $("chat-log").scrollHeight;
  return item;
}

function saveMessages() {
  try { localStorage.setItem(MODEL_KEY, JSON.stringify(messages)); }
  catch (e) { status(`Chat save warning: ${e.message}`); }
}
function restoreMessages() {
  try {
    const saved = JSON.parse(localStorage.getItem(MODEL_KEY) || "[]");
    messages = Array.isArray(saved) ? saved.filter(m => m && ["user","assistant"].includes(m.role) && typeof m.content === "string") : [];
    for (const m of messages) addMessage(m.role, m.content);
  } catch { messages = []; }
}

async function initialize() {
  const gpu = !!navigator.gpu;
  $("gpu-pill").textContent = gpu ? "WEBGPU DETECTED" : "NO WEBGPU";
  $("gpu-pill").classList.add(gpu ? "good" : "warn");
  if (!gpu) { status("WebGPU is unavailable in this browser context."); return; }
  status("Loading WebLLM catalogue… Internet is required for initial setup.");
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
    if (!choices.length) throw new Error("No suitable chat/instruct models were returned.");
    selectedModel = choices[0].model_id;
    $("model-select").disabled = false;
    $("load-btn").disabled = false;
    status(`WebLLM ready. Found ${choices.length} model option(s).`);
  } catch (error) {
    status(`Catalogue error: ${error?.message || error}`);
  }
}

async function loadModel() {
  if (!webllm || engine) return;
  selectedModel = $("model-select").value;
  $("load-btn").disabled = true;
  $("model-select").disabled = true;
  $("unload-btn").disabled = true;
  status(`Loading ${selectedModel}. Keep Safari open on Wi-Fi.`);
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
    status("Model initialized. You can send a message.");
  } catch (error) {
    engine = null;
    $("model-select").disabled = false;
    $("load-btn").disabled = false;
    status(`Model load error: ${error?.message || error}`);
  }
}

async function sendMessage(event) {
  event.preventDefault();
  if (isGenerating) return;
  const userText = $("user-input").value.trim();
  if (!userText) return;
  if (!engine) { status("No active model. Load a model before sending a message."); return; }

  isGenerating = true;
  $("user-input").value = "";
  $("send-btn").disabled = true;
  $("user-input").disabled = true;
  const userMessage = { role: "user", content: userText };
  messages.push(userMessage);
  addMessage("user", userText);
  saveMessages();

  const thinking = addMessage("assistant", "Clover is thinking…", "thinking");
  status("Generating a response locally…");

  try {
    const characterName = $("character-name").value.trim() || "Clover";
    const instructions = $("character-prompt").value.trim();
    const system = `${instructions}\nYou are ${characterName}. Follow the user's latest request.`;
    const history = messages.slice(-12).map(m => ({ role: m.role, content: m.content }));
    const result = await engine.chat.completions.create({
      messages: [{ role: "system", content: system }, ...history],
      temperature: 0.7,
      max_tokens: 180
    });
    const answer = result?.choices?.[0]?.message?.content?.trim();
    thinking.remove();
    if (!answer) throw new Error("The model returned an empty response.");
    messages.push({ role: "assistant", content: answer });
    addMessage("assistant", answer);
    saveMessages();
    status("Response complete.");
  } catch (error) {
    thinking.remove();
    const detail = error?.message || String(error);
    addMessage("assistant", `Generation failed: ${detail}`, "error");
    status(`Generation error: ${detail}`);
  } finally {
    isGenerating = false;
    $("user-input").disabled = !engine;
    $("send-btn").disabled = !engine;
    $("user-input").focus();
  }
}

async function unloadModel() {
  if (isGenerating) { status("Wait for the current response to finish before unloading."); return; }
  try { if (engine?.unload) await engine.unload(); }
  catch (error) { status(`Unload warning: ${error?.message || error}`); }
  engine = null;
  $("model-pill").textContent = "NO MODEL";
  $("model-pill").classList.remove("good");
  $("user-input").disabled = true;
  $("send-btn").disabled = true;
  $("unload-btn").disabled = true;
  $("model-select").disabled = false;
  $("load-btn").disabled = false;
  status("Model unloaded from active memory. Cached files may remain in browser storage.");
}

$("load-btn").addEventListener("click", loadModel);
$("unload-btn").addEventListener("click", unloadModel);
$("chat-form").addEventListener("submit", sendMessage);
$("export-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ app: "Project Clover V3 test", exportedAt: new Date().toISOString(), messages }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "clover-v3-test-chat.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
restoreMessages();
initialize();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(error => status(`Offline shell registration warning: ${error?.message || error}`));
  });
}
