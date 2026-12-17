let PROJECTS = [], VIDEOS = [], cur = 0;
const GRADS = ["linear-gradient(135deg,#14456f,#1d6f8a)","linear-gradient(135deg,#1d6f8a,#4aa3b5)","linear-gradient(135deg,#0b2a4a,#14456f)","linear-gradient(135deg,#8a6a35,#c8964b)"];
const bg = (p, i) => p.image_url ? `url('${esc(p.image_url)}')` : GRADS[i % GRADS.length];
// Add only genuine reviews from real customers, with their permission.
const REVIEWS = [
  { name: "Customer name", place: "Madhurawada", text: "Replace this with a real customer review.", stars: 5 },
  { name: "Customer name", place: "Bheemili",    text: "Replace this with a real customer review.", stars: 5 },
  { name: "Customer name", place: "Anandapuram", text: "Replace this with a real customer review.", stars: 5 }
];
/* ================================================== */

const $ = (s, r = document) => r.querySelector(s);
const wa = t => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t)}`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const validPhone = p => /^[6-9]\d{9}$/.test(p.replace(/\D/g, "").slice(-10)) && p.replace(/\D/g, "").length >= 10;

/* Send a lead to Google Sheets (if set up) */
function sendLead(data) {
  data.time = new Date().toLocaleString("en-IN");
  data.page = location.href;
  if (!CONFIG.leadUrl) return store.addLead(data).then(() => true).catch(() => false);
  return fetch(CONFIG.leadUrl, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(data) })
    .then(() => true).catch(() => false);
}

/* Mobile menu */
const burger = $("#burger"), menu = $("#menu");
burger.onclick = () => { const o = menu.classList.toggle("open"); burger.setAttribute("aria-expanded", o); };
menu.onclick = e => { if (e.target.tagName === "A") { menu.classList.remove("open"); burger.setAttribute("aria-expanded", false); } };

/* Projects */
const DEFAULT_AREAS = VIZAG_AREAS;
const areasOf = p => String(p.area || "").split(",").map(a => a.trim()).filter(Boolean);
const photosOf = p => String(p.image_url || "").split("|").filter(Boolean);
const allAreas = () => [...new Set([...DEFAULT_AREAS, ...PROJECTS.flatMap(areasOf)])];
const gallery = (p, i) => {
  const a = photosOf(p);
  return `<div class="proj-img" style="background-image:${a.length ? "none" : GRADS[i % GRADS.length]}">
    ${a.length ? `<div class="gal">${a.map(u => `<img src="${esc(u)}" alt="${esc(p.name)}" loading="lazy">`).join("")}</div>` : ""}
    ${p.tag ? `<span class="tag">${esc(p.tag)}</span>` : ""}
    ${a.length > 1 ? `<span class="tag count">Swipe · ${a.length} photos</span>` : ""}
  </div>`;
};
let filter = { area: "", type: "" };
function renderChips() {
  const types = ["All", ...new Set(PROJECTS.map(p => p.type))];
  $("#chips").innerHTML = types.map(t => `<button class="chip" aria-pressed="${(filter.type || "All") === t}" data-t="${t}">${t}</button>`).join("");
}
function renderProjects() {
  const list = PROJECTS.filter(p => (!filter.area || areasOf(p).includes(filter.area)) && (!filter.type || p.type === filter.type));
  $("#projectGrid").innerHTML = list.map((p, i) => `
    <article class="proj">
      ${gallery(p, i)}
      <div class="proj-body">
        <h3>${esc(p.name)}</h3>
        <p class="meta">${esc(p.type)} · ${esc(areasOf(p).join(", "))}, Visakhapatnam</p>
        <p class="meta">${esc(p.size || "")}</p>
        <p class="meta desc">${esc(p.description || "")}</p>
        <p class="price">${esc(p.price)}</p>
        <div class="proj-act">
          <button class="btn btn-navy" data-visit="${esc(p.name)}">Book visit</button>
          <button class="btn btn-line" data-lead="${esc(p.name)}">Get details</button>
          <button class="btn btn-gold" data-cart="${esc(p.name)}">${cart.includes(p.name) ? "✓ Selected" : "+ Select"}</button>
        </div>
      </div>
    </article>`).join("");
  $("#noProj").hidden = list.length > 0;
}
$("#chips").onclick = e => { const t = e.target.dataset.t; if (!t) return; filter.type = t === "All" ? "" : t; $("#fType").value = filter.type; renderChips(); renderProjects(); };
$("#searchForm").onsubmit = e => {
  e.preventDefault();
  filter = { area: $("#fArea").value, type: $("#fType").value };
  renderChips(); renderProjects();
    $("#projects").scrollIntoView();
};
document.addEventListener("click", e => {
  const v = e.target.closest("[data-visit]");
  if (v) { $("#visitProject").value = v.dataset.visit; $("#visit").scrollIntoView(); }
  const l = e.target.closest("[data-lead]");
  if (l) openChat("lead", l.dataset.lead);
});

/* Selected projects (cart) */
let cart = [];
try { cart = JSON.parse(localStorage.getItem("ae_cart")) || []; } catch (e) {}
function drawCart() {
  try { localStorage.setItem("ae_cart", JSON.stringify(cart)); } catch (e) {}
  $("#cartBar").hidden = !cart.length;
  $("#cartText").textContent = `${cart.length} selected: ${cart.join(", ")}`;
  document.querySelectorAll("[data-cart]").forEach(b => b.textContent = cart.includes(b.dataset.cart) ? "✓ Selected" : "+ Select");
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-cart]"); if (!b) return;
  const n = b.dataset.cart;
  cart = cart.includes(n) ? cart.filter(x => x !== n) : [...cart, n];
  drawCart();
});
$("#cartAsk").onclick = () => window.open(wa(`Hi Anil Estates, please send me details of: ${cart.join(", ")}.`), "_blank");
$("#cartVisit").onclick = () => {
  const s = $("#visitProject"), all = cart.join(", ");
  if (![...s.options].some(o => o.value === all)) s.add(new Option(all, all));
  s.value = all; $("#visit").scrollIntoView();
};
$("#cartClear").onclick = () => { cart = []; drawCart(); };

/* Auto-slide project photos; pauses while the visitor touches them */
const held = new WeakMap();
["pointerdown", "touchstart", "touchmove"].forEach(t => document.addEventListener(t, e => { const g = e.target.closest?.(".gal"); if (g) held.set(g, Date.now()); }, { passive: true }));
setInterval(() => document.querySelectorAll(".gal").forEach(g => {
  const n = g.children.length, w = g.clientWidth, r = g.getBoundingClientRect();
  if (n < 2 || !w || r.bottom < 0 || r.top > innerHeight || Date.now() - (held.get(g) || 0) < 6000) return;
  g.scrollTo({ left: ((Math.round(g.scrollLeft / w) + 1) % n) * w, behavior: "smooth" });
}), 3000);

/* Auto-scroll the video row */
let reelHeld = 0;
["pointerdown", "touchstart", "touchmove", "wheel"].forEach(t => $("#reelRow").addEventListener(t, () => reelHeld = Date.now(), { passive: true }));
setInterval(() => {
  const r = $("#reelRow"), c = r.firstElementChild;
  if (!c || Date.now() - reelHeld < 6000 || !$("#player").hidden) return;
  const end = r.scrollLeft + r.clientWidth >= r.scrollWidth - 5;
  r.scrollTo({ left: end ? 0 : r.scrollLeft + c.offsetWidth + 16, behavior: "smooth" });
}, 2500);

/* Reviews */
$("#reviewGrid").innerHTML = REVIEWS.map(r => `
  <figure class="review" style="margin:0">
    <div class="stars" aria-label="${r.stars} out of 5">${"★".repeat(r.stars)}${"☆".repeat(5 - r.stars)}</div>
    <p>${esc(r.text)}</p><small><b>${esc(r.name)}</b>, ${esc(r.place)}</small>
  </figure>`).join("");

/* Forms */
$("#visitForm [name=date]").min = new Date().toISOString().slice(0, 10);
function handleForm(formId, msgId, type, after) {
  const f = $(formId), msg = $(msgId);
  f.onsubmit = async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    f.querySelectorAll("input").forEach(i => i.classList.remove("bad"));
    if (!d.name || !d.name.trim()) { f.name.classList.add("bad"); msg.className = "msg err"; msg.textContent = "Please enter your name."; return; }
    if (!validPhone(d.phone || "")) { f.phone.classList.add("bad"); msg.className = "msg err"; msg.textContent = "Please enter a valid 10-digit mobile number."; return; }
    d.type = type; if (d.pickup) d.pickup = "Yes";
    if (after) after(d);
    if (!(await sendLead(d))) { msg.className = "msg err"; msg.textContent = "Sorry, we could not save this. Please call or WhatsApp 8978954154."; return; }
    msg.className = "msg ok";
    msg.textContent = type === "Site visit" ? "Thank you. We will confirm your visit on WhatsApp shortly." : "Thank you. Our team will call you soon.";
    f.reset();
  };
}
handleForm("#visitForm", "#visitMsg", "Site visit", d => {
  window.open(wa(`Hi Anil Estates, I want to visit ${d.project} on ${d.date} (${d.slot}). Name: ${d.name}, Mobile: ${d.phone}.${d.pickup ? " Pickup needed." : ""}`), "_blank");
});
handleForm("#contactForm", "#contactMsg", "Callback request");
handleForm("#careerForm", "#careerMsg", "Job application");

/* ============ Chatbot ============ */
const chat = $("#chat"), body = $("#chatBody"), input = $("#chatText");
let step = null, lead = {}, started = false;

const FAQ = {
  price: "Prices depend on the project, location and plot size. Tell us your area and budget and our team will share the latest price list.",
  rera: "Our layouts are RERA approved with clear titles. We show you all verified documents at the site before you decide.",
  loan: "Yes. We help with bank loan approvals for eligible projects. Our team will guide you with the documents needed.",
  reg: "We support you from site visit to registration, including documentation guidance and registration office formalities.",
  visit: "Site visits are free. Choose a date and time on the Plan your site visit form, and we confirm on WhatsApp. Pickup can be arranged."
};
const KEYS = [
  [/price|cost|rate|budget|sq|yard/, "price"], [/rera|legal|title|document|approved|dtcp/, "rera"],
  [/loan|bank|emi|finance/, "loan"], [/regist|sale deed|mutation/, "reg"], [/visit|see|pickup|tour/, "visit"]
];

function say(text, who = "bot") { const d = document.createElement("div"); d.className = "m " + who; d.textContent = text; body.appendChild(d); body.scrollTop = body.scrollHeight; return d; }
function options(list) {
  const w = document.createElement("div"); w.className = "opts";
  list.forEach(([label, fn]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.onclick = () => { w.remove(); say(label, "me"); fn(); }; w.appendChild(b); });
  body.appendChild(w); body.scrollTop = body.scrollHeight;
}
function mainMenu(intro) {
  step = null;
  say(intro || "What would you like to know?");
  options([
    ["Find a property", () => startLead()], ["Prices", () => faq("price")], ["RERA & legal", () => faq("rera")],
    ["Bank loans", () => faq("loan")], ["Registration", () => faq("reg")], ["Site visit", () => faq("visit")]
  ]);
}
function faq(k) {
  say(FAQ[k]);
  options([["Get details from the team", () => startLead()], ["Ask something else", () => mainMenu()]]);
}
function startLead(project) {
  lead = project ? { interest: project } : {};
  step = null;
  if (project) { say(`Great choice. I will take a few details so our team can share more about ${project}.`); return askArea(); }
  say("Sure. What are you looking for?");
  options(["Plots", "Villas", "Apartments", "Commercial"].map(t => [t, () => { lead.interest = t; askArea(); }]));
}
function askArea() {
  say("Which area do you prefer?");
  options(["Bheemili", "Anandapuram", "Madhurawada", "Pendurthi", "Gajuwaka", "Any area"].map(a => [a, () => { lead.area = a; askBudget(); }]));
}
function askBudget() {
  say("What is your approximate budget?");
  options(["Under ₹30 lakh", "₹30–60 lakh", "₹60 lakh–1 crore", "Above ₹1 crore"].map(b => [b, () => { lead.budget = b; step = "name"; say("May I have your name?"); input.focus(); }]));
}
async function finishLead() {
  lead.type = "Chatbot lead";
  say("Thank you! Our team will call you shortly. You can also message us now on WhatsApp.");
  const a = document.createElement("div"); a.className = "m bot";
  a.innerHTML = `<a class="btn" target="_blank" rel="noopener" href="${wa(`Hi, I am ${lead.name}. Looking for ${lead.interest} in ${lead.area}, budget ${lead.budget}.`)}">Chat on WhatsApp</a>`;
  body.appendChild(a); body.scrollTop = body.scrollHeight;
  step = null; sendLead({ ...lead });
  setTimeout(() => options([["Ask something else", () => mainMenu()]]), 400);
}

$("#chatForm").onsubmit = e => {
  e.preventDefault();
  const t = input.value.trim(); if (!t) return;
  input.value = ""; say(t, "me");
  if (step === "name") { lead.name = t; step = "phone"; return say(`Thanks ${t}. What is your 10-digit mobile number?`); }
  if (step === "phone") {
    if (!validPhone(t)) return say("That number does not look right. Please enter a 10-digit mobile number.");
    lead.phone = t.replace(/\D/g, "").slice(-10); return finishLead();
  }
  const low = t.toLowerCase();
  const hit = KEYS.find(([re]) => re.test(low));
  if (hit) return faq(hit[1]);
  if (/hi|hello|hey|namaste/.test(low)) return mainMenu("Hello! How can I help you today?");
  say("I am not sure about that one. I can connect you with our team.");
  options([["Get a callback", () => startLead()], ["Back to menu", () => mainMenu()]]);
};

function openChat(mode, project) {
  chat.hidden = false; $("#chatOpen").hidden = true;
  if (!started) { started = true; say("Hi! I am the Anil Estates assistant."); mainMenu(); }
  if (mode === "lead") startLead(project);
  input.focus();
}
$("#chatOpen").onclick = () => openChat();
$("#chatClose").onclick = () => { chat.hidden = true; $("#chatOpen").hidden = false; };

/* ============ Videos (9:16) ============ */
const ytId = u => { const m = String(u).match(/(?:youtu\.be\/|shorts\/|v=|embed\/)([\w-]{11})/); return m ? m[1] : null; };
function renderReels() {
  $("#noReels").hidden = VIDEOS.length > 0;
  $("#reelRow").innerHTML = VIDEOS.map((v, i) => {
    const id = ytId(v.video_url);
    const media = id ? `<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy">` : `<video src="${esc(v.video_url)}" muted autoplay loop playsinline preload="metadata"></video>`;
    return `<button class="reel" data-reel="${i}" aria-label="Play ${esc(v.title)}">${media}<span class="play">▶</span><span class="rt">${esc(v.title)}</span></button>`;
  }).join("");
}
function openReel(i) {
  if (!VIDEOS.length) return;
  cur = (i + VIDEOS.length) % VIDEOS.length;
  const v = VIDEOS[cur], id = ytId(v.video_url);
  $("#pBox").innerHTML = id
    ? `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="${esc(v.title)}"></iframe>`
    : `<video src="${esc(v.video_url)}" controls autoplay playsinline loop></video>`;
  $("#pInfo").innerHTML = `<b>${esc(v.title)}</b>${v.project ? `<span>${esc(v.project)}</span>` : ""}`;
  $("#player").hidden = false; document.body.style.overflow = "hidden";
}
function closeReel() { $("#player").hidden = true; $("#pBox").innerHTML = ""; document.body.style.overflow = ""; }
document.addEventListener("click", e => {
  const r = e.target.closest("[data-reel]"); if (r) openReel(+r.dataset.reel);
});
$("#pClose").onclick = closeReel;
$("#pPrev").onclick = () => openReel(cur - 1);
$("#pNext").onclick = () => openReel(cur + 1);
$("#pVisit").onclick = () => { const v = VIDEOS[cur]; closeReel(); if (v && v.project) $("#visitProject").value = v.project; $("#visit").scrollIntoView(); };
document.addEventListener("keydown", e => { if ($("#player").hidden) return; if (e.key === "Escape") closeReel(); if (e.key === "ArrowLeft") openReel(cur - 1); if (e.key === "ArrowRight") openReel(cur + 1); });

/* ============ Load data ============ */
async function init() {
  try { PROJECTS = await store.list("projects"); VIDEOS = await store.list("videos"); } catch (e) { console.error(e); }
  $("#visitProject").innerHTML = PROJECTS.map(p => `<option>${esc(p.name)}</option>`).join("") + "<option>Not sure yet</option>";
  $("#fArea").innerHTML = `<option value="">All areas</option>` + allAreas().map(a => `<option>${esc(a)}</option>`).join("");
  $("#fArea").value = filter.area;
  renderChips(); renderProjects(); renderReels();
  cart = cart.filter(n => PROJECTS.some(p => p.name === n)); drawCart();
}
window.refreshSite = init; init();
