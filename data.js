/* ============ SETTINGS: edit this part ============ */
const CONFIG = {
  whatsapp: "918978954154",
  leadUrl: "",       // Google Apps Script URL for saving chatbot/form leads (optional)
  supabaseUrl: "https://arzblfpwwpjdkowcskxd.supabase.co",
  supabaseKey: "sb_publishable_mElDxBt2Faj-xO9raQvtDQ_kBgGQOUl"
};
/* ================================================== */
const VIZAG_AREAS = ["Adavivaram", "Akkayyapalem", "Allipuram", "Anakapalle", "Anandapuram", "Arilova", "Asilmetta", "Atchutapuram", "Bheemili", "Bhogapuram", "Chinagadili", "Chinna Mushidiwada", "Chinna Waltair", "Daba Gardens", "Dondaparthy", "Duvvada", "Dwaraka Nagar", "Gajuwaka", "Gambheeram", "Gidijala", "Gopalapatnam", "Hanumanthawaka", "Isukathota", "Jagadamba", "Kailasapuram", "Kancharapalem", "Kapuluppada", "Kommadi", "Kothavalasa", "Kurmannapalem", "Lankelapalem", "Lawsons Bay Colony", "MVP Colony", "Maddilapalem", "Madhavadhara", "Madhurawada", "Malkapuram", "Marikavalasa", "Marripalem", "NAD Junction", "Narava", "PM Palem", "Parawada", "Peda Waltair", "Pedagantyada", "Pendurthi", "Ramnagar", "Resapuvanipalem", "Rushikonda", "Sabbavaram", "Sagar Nagar", "Seethammadhara", "Seethammapeta", "Sheela Nagar", "Simhachalam", "Siripuram", "Sontyam", "Sujatha Nagar", "Tagarapuvalasa", "Thatichetlapalem", "Vadlapudi", "Vepagunta", "Vizianagaram Road", "Yendada"];
const LIVE = !!(CONFIG.supabaseUrl && CONFIG.supabaseKey);

// Sample data, used only in demo mode (when Supabase is not set up)
const SAMPLE_PROJECTS = [
  { id: "p1", name: "Project name 1", area: "Madhurawada", type: "Plots", size: "150–300 sq. yds", price: "Price on request", tag: "RERA approved", description: "Open plots in a fast-growing area with clear titles." },
  { id: "p2", name: "Project name 2", area: "Bheemili", type: "Villas", size: "3 BHK villas", price: "Price on request", tag: "Near beach", description: "Gated villas close to the coast." },
  { id: "p3", name: "Project name 3", area: "Anandapuram", type: "Plots", size: "200–400 sq. yds", price: "Price on request", tag: "Clear title", description: "Wide roads and verified documents." },
  { id: "p4", name: "Project name 4", area: "Pendurthi", type: "Apartments", size: "2 & 3 BHK", price: "Price on request", tag: "Bank loan", description: "Apartments with bank loan support." }
];
const SAMPLE_VIDEOS = typeof DEMO_CLIP !== "undefined" ? [
  { id: "v1", title: "Layout walkthrough", project: "Project name 1", video_url: DEMO_CLIP },
  { id: "v2", title: "Villa site tour", project: "Project name 2", video_url: DEMO_CLIP }
] : [];

/* Data layer: Supabase when configured, otherwise browser storage (demo) */
const store = (() => {
  let session = null;
  try { session = JSON.parse(localStorage.getItem("ae_session")); if (session && session.exp < Date.now() && !session.refresh) session = null; } catch (e) {}
  const seeds = { projects: SAMPLE_PROJECTS, videos: SAMPLE_VIDEOS };
  const ls = (t) => { try { const v = JSON.parse(localStorage.getItem("ae_" + t)); if (Array.isArray(v)) return v.filter(x => !String(x.video_url || "").startsWith("blob:")); } catch (e) {} return seeds[t].slice(); };
  const put = (t, v) => { try { localStorage.setItem("ae_" + t, JSON.stringify(v)); } catch (e) { throw new Error("Browser storage is full. Use a smaller photo."); } };
  const keep = d => {
    session = { token: d.access_token, refresh: d.refresh_token, exp: Date.now() + d.expires_in * 1000 - 60000 };
    try { localStorage.setItem("ae_session", JSON.stringify(session)); } catch (e) {}
  };
  const renew = async () => {
    const r = await fetch(CONFIG.supabaseUrl + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: CONFIG.supabaseKey, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: session.refresh }) });
    if (r.ok) return keep(await r.json());
    session = null; try { localStorage.removeItem("ae_session"); } catch (e) {}
    throw new Error("Your login expired. Refresh the page and log in again.");
  };
  const api = async (path, opt = {}) => {
    if (session && session.exp < Date.now() && !path.startsWith("/auth/")) {
      if (session.refresh) await renew();
      else { session = null; try { localStorage.removeItem("ae_session"); } catch (e) {} throw new Error("Your login expired. Refresh the page and log in again."); }
    }
    const h = { apikey: CONFIG.supabaseKey, ...(opt.headers || {}) };
    if (session) h.Authorization = "Bearer " + session.token;
    else if (!CONFIG.supabaseKey.startsWith("sb_")) h.Authorization = "Bearer " + CONFIG.supabaseKey;
    const r = await fetch(CONFIG.supabaseUrl + path, { ...opt, headers: h });
    const t = await r.text(); if (!r.ok) throw new Error(t || r.status); return t ? JSON.parse(t) : null;
  };
  return {
    isAdmin: () => !!session,
    async list(t) { return LIVE ? api(`/rest/v1/${t}?select=*&order=created_at.desc`) : ls(t); },
    async save(t, o) {
      if (LIVE) {
        const H = { "Content-Type": "application/json", Prefer: "return=minimal" };
        if (o.id) { const { id, ...rest } = o; return api(`/rest/v1/${t}?id=eq.${id}`, { method: "PATCH", headers: H, body: JSON.stringify(rest) }); }
        return api(`/rest/v1/${t}`, { method: "POST", headers: H, body: JSON.stringify(o) });
      }
      const all = ls(t);
      if (o.id) { const i = all.findIndex(x => x.id === o.id); all[i] = { ...all[i], ...o }; } else all.unshift({ ...o, id: "l" + Date.now() });
      put(t, all);
    },
    api,
    async addLead(d) {
      const row = { name: d.name, phone: d.phone, type: d.type, details: Object.entries(d).filter(([k]) => !["name", "phone", "type", "page", "time"].includes(k)).map(([k, v]) => `${k}: ${v}`).join(", ") };
      await api("/rest/v1/leads", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(row) });
    },
    async remove(t, id) { if (LIVE) return api(`/rest/v1/${t}?id=eq.${id}`, { method: "DELETE" }); put(t, ls(t).filter(x => x.id !== id)); },
    async upload(file, kind) {
      if (LIVE) {
        const path = `${kind}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`;
        await api(`/storage/v1/object/media/${path}`, { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream" }, body: file });
        return `${CONFIG.supabaseUrl}/storage/v1/object/public/media/${path}`;
      }
      if (kind === "video") return URL.createObjectURL(file);
      return new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
    },
    async login(email, pw) {
      if (LIVE) {
        const d = await api("/auth/v1/token?grant_type=password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: pw }) });
        keep(d); return;
      } else { if (pw !== "admin123") throw new Error("Wrong password."); session = { token: "demo", exp: Date.now() + 36e5 }; }
      try { localStorage.setItem("ae_session", JSON.stringify(session)); } catch (e) {}
    },
    logout() { session = null; try { localStorage.removeItem("ae_session"); } catch (e) {} }
  };
})();
