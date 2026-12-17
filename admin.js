/* Admin panel: open your site with #admin at the end of the address */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const TYPES = ["Plots", "Villas", "Apartments", "Commercial"];
  const opts = a => a.map(x => `<option>${x}</option>`).join("");
  $("#pType").innerHTML = opts(TYPES);
  let P = [], V = [], photos = [];

  const picked = () => [...document.querySelectorAll("#pAreas input:checked")].map(x => x.value);
  function drawAreas(sel = picked()) {
    $("#pAreas").innerHTML = [...new Set([...allAreas(), ...P.flatMap(areasOf), ...sel])].map(a => `<label class="check"><input type="checkbox" value="${esc(a)}" ${sel.includes(a) ? "checked" : ""}> ${esc(a)}</label>`).join("");
  }
  function drawThumbs() {
    $("#pThumbs").innerHTML = photos.map((u, i) => `<div class="athumb" style="background-image:url('${esc(u)}')"><button type="button" data-photo="${i}" aria-label="Remove photo">×</button></div>`).join("");
  }
  $("#pThumbs").onclick = e => { const i = e.target.dataset.photo; if (i === undefined) return; photos.splice(+i, 1); drawThumbs(); };
  $("#pFind").oninput = e => { const q = e.target.value.toLowerCase(); document.querySelectorAll("#pAreas label").forEach(l => l.style.display = l.textContent.toLowerCase().includes(q) ? "" : "none"); };
  drawAreas([]);

  function route() {
    const a = location.hash === "#admin";
    document.body.classList.toggle("is-admin", a);
    $("#site").hidden = a; $("#adminApp").hidden = !a;
    if (a) { show(); window.scrollTo(0, 0); }
  }
  function show() {
    const on = store.isAdmin();
    $("#aLogin").hidden = on; $("#aPanel").hidden = !on; $("#aOut").hidden = !on;
    $("#aMode").textContent = LIVE ? "Live database" : "Demo mode: changes stay in this browser";
    $("#aEmailLbl").hidden = !LIVE; $("#aHint").hidden = LIVE;
    if (on) refreshAdmin();
  }
  const flash = (el, msg, ok) => { const m = $(el); m.className = "msg " + (ok ? "ok" : "err"); m.textContent = msg; };

  $("#aLogin").onsubmit = async e => {
    e.preventDefault(); flash("#aLoginMsg", "Signing in…", true);
    try { await store.login($("#aEmail").value.trim(), $("#aPass").value); $("#aPass").value = ""; flash("#aLoginMsg", "", true); show(); }
    catch (err) { flash("#aLoginMsg", LIVE ? "Wrong email or password." : err.message, false); }
  };
  $("#aOut").onclick = () => { store.logout(); show(); };
  document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => {
    document.querySelectorAll("[data-tab]").forEach(x => x.setAttribute("aria-pressed", x === b));
    $("#tabProjects").hidden = b.dataset.tab !== "projects"; $("#tabVideos").hidden = b.dataset.tab !== "videos";
    $("#tabLeads").hidden = b.dataset.tab !== "leads";
    if (b.dataset.tab === "leads") showLeads();
  });

  const row = (t, sub, img, tbl, id) => `<div class="arow"><div class="athumb" style="${img ? `background-image:url('${esc(img)}')` : ""}"></div><div><b>${esc(t)}</b><br><small>${esc(sub)}</small></div><div class="aact"><button class="btn btn-line" data-edit="${tbl}:${esc(id)}">Edit</button><button class="btn btn-del" data-del="${tbl}:${esc(id)}">Delete</button></div></div>`;
  async function refreshAdmin() {
    try { P = await store.list("projects"); V = await store.list("videos"); } catch (err) { return flash("#pMsg", "Could not load data: " + err.message, false); }
    $("#pList").innerHTML = P.map(p => row(p.name, [p.type, areasOf(p).join(", "), p.price].filter(Boolean).join(" · "), photosOf(p)[0], "projects", p.id)).join("") || `<p class="empty">No projects yet. Add your first one above.</p>`;
    $("#vList").innerHTML = V.map(v => row(v.title, v.project || "Not linked to a project", "", "videos", v.id)).join("") || `<p class="empty">No videos yet. Add your first one above.</p>`;
    drawAreas();
    const cur = $("#vProject").value;
    $("#vProject").innerHTML = `<option value="">Not linked to a project</option>` + P.map(p => `<option>${esc(p.name)}</option>`).join(""); $("#vProject").value = cur;
    if (window.refreshSite) window.refreshSite();
  }

  async function showLeads() {
    const box = $("#lList"); box.textContent = "Loading…";
    try {
      const L = await store.list("leads");
      box.innerHTML = L.map(l => `<div class="card lead-row"><b>${esc(l.name || "")}</b> · <a href="tel:${esc(l.phone || "")}">${esc(l.phone || "")}</a><br><small>${esc(l.type || "")} · ${new Date(l.created_at).toLocaleString("en-IN")}</small><br>${esc(l.details || "")}</div>`).join("") || "No leads yet.";
    } catch (err) { box.textContent = "Could not load leads: " + err.message; }
  }

  function shrink(file, max = 1000) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = () => rej(new Error("Could not read this image."));
      fr.onload = () => { const img = new Image(); img.onerror = () => rej(new Error("This file is not a valid image."));
        img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(b => res(new File([b], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" })), "image/jpeg", .82); };
        img.src = fr.result; };
      fr.readAsDataURL(file);
    });
  }

  const resetP = () => { $("#pForm").reset(); $("#pId").value = ""; $("#pTitle").textContent = "Add a project"; photos = []; drawThumbs(); drawAreas([]); };
  const resetV = () => { $("#vForm").reset(); $("#vId").value = ""; $("#vTitleH").textContent = "Add a video"; };
  $("#pCancel").onclick = resetP; $("#vCancel").onclick = resetV;

  $("#pForm").onsubmit = async e => {
    e.preventDefault(); const btn = $("#pBtn"); btn.disabled = true; flash("#pMsg", "Saving…", true);
    const o = { name: $("#pName").value.trim(), area: [...new Set([...picked(), ...$("#pNewArea").value.split(",").map(a => a.trim()).filter(Boolean)])].join(", "), type: $("#pType").value, size: $("#pSize").value.trim(), price: $("#pPrice").value.trim(), tag: $("#pTag").value.trim(), description: $("#pDesc").value.trim() };
    if ($("#pId").value) o.id = $("#pId").value;
    try {
      if (!o.area) throw new Error("Tick or type at least one area.");
      const files = [...$("#pImage").files], added = [];
      for (const [n, f] of files.entries()) {
        flash("#pMsg", `Uploading photo ${n + 1} of ${files.length}…`, true);
        added.push(await store.upload(await shrink(f), "image"));
      }
      o.image_url = [...photos, ...added].join("|");
      await store.save("projects", o); resetP(); await refreshAdmin(); flash("#pMsg", "Saved. It is now live on your website.", true);
    } catch (err) { flash("#pMsg", "Could not save: " + err.message, false); }
    btn.disabled = false;
  };

  $("#vForm").onsubmit = async e => {
    e.preventDefault(); const btn = $("#vBtn"); btn.disabled = true; flash("#vMsg", "Saving…", true);
    const o = { title: $("#vTitle").value.trim(), project: $("#vProject").value };
    if ($("#vId").value) o.id = $("#vId").value;
    try {
      const f = $("#vFile").files[0], link = $("#vUrl").value.trim();
      if (f) {
        if (LIVE && f.size > 50 * 1024 * 1024) throw new Error("This video is over 50 MB. Compress it, or paste a YouTube Shorts link instead.");
        flash("#vMsg", "Uploading video, please wait…", true); o.video_url = await store.upload(f, "video");
      } else if (link) o.video_url = link;
      else if (!o.id) throw new Error("Choose a video file or paste a video link.");
      await store.save("videos", o); resetV(); await refreshAdmin(); flash("#vMsg", "Saved. It is now live on your website.", true);
    } catch (err) { flash("#vMsg", "Could not save: " + err.message, false); }
    btn.disabled = false;
  };

  document.addEventListener("click", async e => {
    const d = e.target.closest("[data-del]");
    if (d) {
      if (!d.dataset.arm) { d.dataset.arm = "1"; d.textContent = "Tap again to delete"; setTimeout(() => { d.dataset.arm = ""; d.textContent = "Delete"; }, 3000); return; }
      const [t, id] = d.dataset.del.split(":");
      try { await store.remove(t, id); await refreshAdmin(); } catch (err) { flash(t === "projects" ? "#pMsg" : "#vMsg", "Could not delete: " + err.message, false); }
      return;
    }
    const ed = e.target.closest("[data-edit]");
    if (ed) {
      const [t, id] = ed.dataset.edit.split(":");
      if (t === "projects") { const p = P.find(x => x.id === id); if (!p) return;
        $("#pId").value = p.id; $("#pName").value = p.name || ""; drawAreas(areasOf(p)); $("#pNewArea").value = ""; $("#pImage").value = ""; photos = photosOf(p); drawThumbs(); $("#pType").value = p.type; $("#pSize").value = p.size || ""; $("#pPrice").value = p.price || ""; $("#pTag").value = p.tag || ""; $("#pDesc").value = p.description || "";
        $("#pTitle").textContent = "Edit project (new photos are added to the old ones)"; $("#pForm").scrollIntoView(); }
      else { const v = V.find(x => x.id === id); if (!v) return;
        $("#vId").value = v.id; $("#vTitle").value = v.title || ""; $("#vProject").value = v.project || "";
        $("#vTitleH").textContent = "Edit video (leave file and link empty to keep the current video)"; $("#vForm").scrollIntoView(); }
    }
  });

  addEventListener("hashchange", route); route();
})();
