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
    $("#tabReviews").hidden = b.dataset.tab !== "reviews";
    if (b.dataset.tab === "leads") { showLeads(); showTeam(); }
    if (b.dataset.tab === "reviews") showReviews();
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
    showReviews(true);
  }


  /* ===== Customer reviews: approve, edit, hide, delete ===== */
  async function showReviews(quiet) {
    const box = $("#rvList"); if (!quiet) box.textContent = "Loading…";
    try {
      const R = await store.api("/rest/v1/reviews?select=*&order=approved.asc,created_at.desc&limit=500");
      const n = R.filter(r => !r.approved).length;
      $("#rvChip").textContent = n ? `Reviews (${n} new)` : "Reviews";
      if (quiet && document.querySelector("#rvList [data-rv-dirty]")) return;
      box.innerHTML = R.map(r => `<div class="card form lead-row" data-rid="${esc(r.id)}">
        <div><b>${r.approved ? "Published" : "Waiting for approval"}</b> · <small>${new Date(r.created_at).toLocaleString("en-IN")}</small>${r.phone ? ` · <small>Verify: <a href="tel:${esc(r.phone)}">${esc(r.phone)}</a></small>` : ""}</div>
        <label>Name (shown on the site)<input data-f="name" value="${esc(r.name || "")}" maxlength="60"></label>
        <div class="row2"><label>Area<input data-f="area" value="${esc(r.area || "")}" maxlength="60"></label><label>Project<input data-f="project" value="${esc(r.project || "")}" maxlength="80"></label></div>
        <label>Stars<select data-f="stars">${[5, 4, 3, 2, 1].map(s => `<option value="${s}" ${+r.stars === s ? "selected" : ""}>${s}</option>`).join("")}</select></label>
        <label>Review<textarea data-f="text" rows="3" maxlength="600">${esc(r.text || "")}</textarea></label>
        <div class="aact"><button type="button" class="btn btn-navy" data-rv="${r.approved ? "save" : "approve"}">${r.approved ? "Save changes" : "Approve and publish"}</button>${r.approved ? `<button type="button" class="btn btn-line" data-rv="hide">Unpublish</button>` : `<button type="button" class="btn btn-line" data-rv="save">Save edits</button>`}<button type="button" class="btn btn-del" data-rv="del">Delete</button></div>
      </div>`).join("") || "No reviews yet. When customers submit one, it will appear here.";
    } catch (err) { box.textContent = "Could not load reviews: " + err.message + " (If this is the first time, run reviews-setup.sql in Supabase, and log in with the owner email.)"; }
  }
  $("#rvList").addEventListener("input", e => { const c = e.target.closest(".lead-row"); if (c) c.dataset.rvDirty = "1"; });
  $("#rvList").addEventListener("click", async e => {
    const b = e.target.closest("[data-rv]"); if (!b) return;
    const row = b.closest("[data-rid]"), id = row.dataset.rid, act = b.dataset.rv;
    if (act === "del") {
      if (!b.dataset.arm) { b.dataset.arm = "1"; b.textContent = "Tap again to delete"; setTimeout(() => { b.dataset.arm = ""; b.textContent = "Delete"; }, 3000); return; }
    }
    try {
      let res;
      if (act === "del") res = await store.api(`/rest/v1/reviews?id=eq.${id}`, { method: "DELETE", headers: { Prefer: "return=representation" } });
      else {
        const get = k => row.querySelector(`[data-f=${k}]`).value.trim();
        const body = { name: get("name"), area: get("area") || null, project: get("project") || null, stars: +get("stars"), text: get("text") };
        if (body.name.length < 2 || body.text.length < 10) throw new Error("Name and review text are too short.");
        if (act === "approve") body.approved = true;
        if (act === "hide") body.approved = false;
        res = await store.api(`/rest/v1/reviews?id=eq.${id}`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify(body) });
      }
      if (!res || !res.length) throw new Error("No permission. Log in with the owner email.");
      flash("#rvAdminMsg", act === "approve" ? "Approved. It is now live on your website." : act === "hide" ? "Unpublished." : act === "del" ? "Deleted." : "Saved.", true);
      await showReviews(false);
    } catch (err) { flash("#rvAdminMsg", "Could not update: " + err.message, false); }
  });

  async function showLeads(quiet) {
    const box = $("#lList"); if (!quiet) box.textContent = "Loading…";
    try {
      const L = await store.list("leads");
      box.innerHTML = L.map(l => `<div class="card lead-row"><b>${esc(l.name || "")}</b> · <a href="tel:${esc(l.phone || "")}">${esc(l.phone || "")}</a><br><small>${esc(l.type || "")} · ${new Date(l.created_at).toLocaleString("en-IN")}</small><br>${esc(l.details || "")}<br><button class="btn btn-del" data-drop="leads:${esc(l.id)}">Delete</button></div>`).join("") || "No leads yet.";
    } catch (err) { box.textContent = "Could not load leads: " + err.message; }
  }

  async function showTeam() {
    try {
      const M = await store.api("/rest/v1/lead_members?select=*&order=slot");
      const names = Object.fromEntries(M.map(m => [m.email, m.name]));
      $("#uList").innerHTML = M.map(m => `<div class="card lead-row"><b>${esc(m.name)}</b><br>${esc(m.email)} <button class="btn btn-del" data-member="${m.slot}">Remove</button></div>`).join("");
      const T = await store.api("/rest/v1/staff_leads?select=*&order=created_at.desc&limit=1000");
      $("#tList").innerHTML = `<p><b>Showing ${T.length}</b></p>` + T.map(l => `<div class="card lead-row"><b>${esc(l.name)}</b> · <a href="tel:${esc(l.phone)}">${esc(l.phone)}</a><br>${esc(l.remarks || "")}<br><small>${new Date(l.created_at).toLocaleString("en-IN")} · ${esc(names[l.uploaded_by] || l.uploaded_by)}</small><br><button class="btn btn-del" data-drop="staff_leads:${esc(l.id)}">Delete</button></div>`).join("");
    } catch (err) { $("#tList").textContent = "Could not load team data: " + err.message; }
  }
  $("#uForm").onsubmit = async e => {
    e.preventDefault();
    const name = $("#uName").value.trim(), email = $("#uEmail").value.trim().toLowerCase();
    try {
      const used = (await store.api("/rest/v1/lead_members?select=slot,email"));
      if (used.some(m => m.email === email)) throw new Error("This member is already added.");
      const slot = [1, 2, 3, 4, 5].find(n => !used.some(m => m.slot === n));
      if (!slot) throw new Error("All 5 places are used. Remove a member first.");
      const r = await fetch(CONFIG.supabaseUrl + "/auth/v1/signup", { method: "POST", headers: { apikey: CONFIG.supabaseKey, "Content-Type": "application/json" }, body: JSON.stringify({ email, password: $("#uPass").value }) });
      const d = await r.json(), exists = /already/i.test(JSON.stringify(d));
      if (!r.ok && !exists) throw new Error(d.msg || d.message || "Could not create the login.");
      await store.api("/rest/v1/lead_members", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ slot, email, name }) });
      $("#uForm").reset(); await showTeam();
      flash("#uMsg", exists ? "Member added. This email already had a login, so its old password still applies." : "Login created.", true);
    } catch (err) { flash("#uMsg", err.message, false); }
  };
  $("#uList").onclick = async e => {
    const b = e.target.closest("[data-member]"); if (!b) return;
    if (!b.dataset.arm) { b.dataset.arm = "1"; b.textContent = "Tap again to remove"; return; }
    try { await store.api("/rest/v1/lead_members?slot=eq." + b.dataset.member, { method: "DELETE" }); await showTeam(); }
    catch (err) { flash("#uMsg", err.message, false); }
  };

  $("#tabLeads").addEventListener("click", async e => {
    const b = e.target.closest("[data-drop]"); if (!b) return;
    if (!b.dataset.arm) { b.dataset.arm = "1"; b.textContent = "Tap again to delete"; return; }
    const [table, id] = b.dataset.drop.split(":");
    try {
      const gone = await store.api(`/rest/v1/${table}?id=eq.${id}`, { method: "DELETE", headers: { Prefer: "return=representation" } });
      if (!gone.length) throw new Error("No permission to delete.");
      b.closest(".lead-row").remove();
    } catch (err) { b.textContent = "Could not delete"; alert(err.message); }
  });
  setInterval(() => {
    if (location.hash === "#admin" && !document.hidden && !$("#tabLeads").hidden && store.isAdmin() && !document.querySelector("#tabLeads [data-arm]")) { showLeads(true); showTeam(); }
  }, 30000);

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
