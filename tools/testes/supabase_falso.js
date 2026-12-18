/* Supabase falso para testar permissões sem tocar na nuvem real. */
(function () {
  var role = localStorage.getItem("__fake_role") || "admin";
  var users = { admin: { id: "u-admin", email: "andre@exemplo.com" }, rafa: { id: "u-rafa", email: "rafaella@exemplo.com" } };
  var me = users[role];
  var profiles = [
    { id: "u-admin", email: "andre@exemplo.com", approved: true, is_admin: true, store_id: "u-admin", created_at: "2026-01-10T10:00:00Z" },
    { id: "u-rafa", email: "rafaella@exemplo.com", approved: true, is_admin: false, store_id: "u-admin", created_at: "2026-02-05T10:00:00Z" }
  ];
  function getStore() { try { return JSON.parse(localStorage.getItem("__fake_store")); } catch (e) { return null; } }
  function q(table) {
    var st = { table: table, op: "select", filters: {}, single: false, payload: null };
    var b = {
      select: function () { return b; }, eq: function (k, v) { st.filters[k] = v; return b; }, order: function () { return b; },
      maybeSingle: function () { st.single = true; return b; }, single: function () { st.single = true; return b; },
      update: function (p) { st.op = "update"; st.payload = p; return b; },
      upsert: function (p) { st.op = "upsert"; st.payload = p; return b; },
      insert: function (p) { st.op = "upsert"; st.payload = p; return b; },
      then: function (res, rej) { return Promise.resolve(run()).then(res, rej); }
    };
    function run() {
      if (table === "profiles") {
        if (st.op === "update") { profiles.forEach(function (p) { if (p.id === st.filters.id) Object.assign(p, st.payload); }); return { data: null, error: null }; }
        var rows = st.filters.id ? profiles.filter(function (p) { return p.id === st.filters.id; }) : (role === "admin" ? profiles : profiles.filter(function (p) { return p.id === me.id; }));
        return { data: st.single ? (rows[0] || null) : rows, error: null };
      }
      if (table === "stores") {
        if (st.op === "upsert") { localStorage.setItem("__fake_store", JSON.stringify({ data: st.payload.data, updated_at: st.payload.updated_at })); return { data: null, error: null }; }
        var s = getStore(); return { data: st.single ? s : (s ? [s] : []), error: null };
      }
      return { data: st.single ? null : [], error: null };
    }
    return b;
  }
  var session = { user: me, access_token: "x" };
  window.supabase = { createClient: function () { return {
    auth: {
      getSession: function () { return Promise.resolve({ data: { session: session }, error: null }); },
      onAuthStateChange: function (cb) { setTimeout(function () { cb("SIGNED_IN", session); }, 0); return { data: { subscription: { unsubscribe: function () {} } } }; },
      signOut: function () { return Promise.resolve({ error: null }); },
      signInWithPassword: function () { return Promise.resolve({ data: { session: session }, error: null }); },
      signUp: function () { return Promise.resolve({ data: {}, error: null }); },
      updateUser: function () { return Promise.resolve({ data: {}, error: null }); },
      resetPasswordForEmail: function () { return Promise.resolve({ data: {}, error: null }); }
    },
    from: q,
    /* v5.29: guarda os arquivos em memória (window.__fakeFiles) para testar Arquivos de impressão */
    storage: { from: function () { var F = window.__fakeFiles = window.__fakeFiles || {}; return {
      list: function () { return Promise.resolve({ data: [], error: null }); },
      upload: function (k, blob) { F[k] = blob; return Promise.resolve({ data: {}, error: null }); },
      download: function (k) { return Promise.resolve(F[k] ? { data: F[k], error: null } : { data: null, error: { message: "x" } }); },
      remove: function (ks) { (ks || []).forEach(function (k) { delete F[k]; }); return Promise.resolve({ data: [], error: null }); } }; } }
  }; } };
})();
