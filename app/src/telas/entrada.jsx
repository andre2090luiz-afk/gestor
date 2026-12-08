/* Tela entrada
   Parte do Gestor PrintAR 3D. Gerado a partir do arquivo unico (v5.9) por app/tools/dividir.js. */
import { LOGO_S } from "../base/cores-kits.jsx";
import { sb, useState } from "../base/ordenacao-icones-nuvem.jsx";
import { useApp } from "../contexto.jsx";
import { Btn, In, L } from "../ui/janelas-campos.jsx";

export function Login() {
  const { setOfflineMode } = useApp();
  const [mode, setMode] = useState("in");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [msgOk, setMsgOk] = useState(false);
  const submit = async () => {
    setBusy(true); setMsg(""); setMsgOk(false);
    try {
      if (mode === "in") { const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: pass }); if (error) throw error; }
      else if (mode === "recover") {
        const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.href.split("#")[0].split("?")[0] });
        if (error) throw error;
        setMsgOk(true); setMsg("Enviamos um link para redefinir sua senha. Confira seu e-mail (e o spam).");
      }
      else { const { data, error } = await sb.auth.signUp({ email: email.trim(), password: pass }); if (error) throw error; if (!data.session) setMsg("Conta criada! Se pedir confirmação por e-mail, confirme e depois entre. Seu acesso pode precisar de aprovação do administrador."); }
    } catch (e) { setMsg((e && e.message) || "Não foi possível concluir."); }
    setBusy(false);
  };
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--t1)", padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 380, background: "var(--t28)", border: "1px solid var(--t5)", borderRadius: 16, padding: 26, boxShadow: "0 18px 50px var(--t291)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <img src={LOGO_S} alt="" style={{ width: 40, height: 40, borderRadius: "50%" }} />
          <div style={{ font: "700 20px 'Space Grotesk',sans-serif", color: "var(--t36)" }}>Print<span style={{ color: "#14A6A4" }}>AR</span> <span style={{ color: "var(--t292)" }}>3D</span></div>
        </div>
        <div style={{ font: "400 13px Inter,sans-serif", color: "var(--t4)", marginBottom: 16 }}>
          {mode === "in" ? "Entre para acessar e sincronizar seus dados." : mode === "up" ? "Crie sua conta para sincronizar entre aparelhos." : "Informe seu e-mail para redefinir a senha."}
        </div>
        <L>E-mail</L><In type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" />
        {mode !== "recover" && (<>
          <div style={{ height: 10 }} />
          <L>Senha</L><In type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="mínimo 6 caracteres" onKeyDown={(e) => { if (e.key === "Enter") submit(); }} />
        </>)}
        {msg && <div style={{ font: "400 12.5px Inter,sans-serif", color: msgOk ? "var(--t7)" : "var(--t251)", marginTop: 10 }}>{msg}</div>}
        <div style={{ marginTop: 18 }}>
          <Btn onClick={submit} disabled={busy || !email || (mode !== "recover" && !pass)} style={{ width: "100%", justifyContent: "center" }}>
            {busy ? "Aguarde…" : mode === "in" ? "Entrar" : mode === "up" ? "Criar conta" : "Enviar link de redefinição"}
          </Btn>
        </div>
        <div style={{ textAlign: "center", marginTop: 12, font: "400 12.5px Inter,sans-serif", color: "var(--t4)", display: "flex", flexDirection: "column", gap: 6 }}>
          {mode === "in" && <span>Não tem conta? <a onClick={() => { setMode("up"); setMsg(""); }} style={{ color: "#14A6A4", cursor: "pointer", fontWeight: 600 }}>Criar agora</a></span>}
          {mode === "up" && <span>Já tem conta? <a onClick={() => { setMode("in"); setMsg(""); }} style={{ color: "#14A6A4", cursor: "pointer", fontWeight: 600 }}>Entrar</a></span>}
          {mode === "in" && <a onClick={() => { setMode("recover"); setMsg(""); }} style={{ color: "var(--t53)", cursor: "pointer" }}>Esqueci minha senha</a>}
          {mode === "recover" && <a onClick={() => { setMode("in"); setMsg(""); }} style={{ color: "#14A6A4", cursor: "pointer", fontWeight: 600 }}>Voltar para entrar</a>}
        </div>
        <div style={{ textAlign: "center", marginTop: 16, borderTop: "1px solid var(--t85)", paddingTop: 14 }}>
          <a onClick={() => setOfflineMode(true)} style={{ color: "var(--t53)", cursor: "pointer", font: "400 12px Inter,sans-serif" }}>Usar offline neste aparelho (sem sincronizar)</a>
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordScreen() {
  const { notify, setRecoveryMode } = useApp();
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const submit = async () => {
    if (pass.length < 6) { setMsg("A senha precisa ter pelo menos 6 caracteres."); return; }
    if (pass !== pass2) { setMsg("As senhas não coincidem."); return; }
    setBusy(true); setMsg("");
    try {
      const { error } = await sb.auth.updateUser({ password: pass });
      if (error) throw error;
      setRecoveryMode(false);
      notify("Senha atualizada! Você já está conectado.");
    } catch (e) { setMsg((e && e.message) || "Não foi possível atualizar a senha."); }
    setBusy(false);
  };
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--t1)", padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 380, background: "var(--t28)", border: "1px solid var(--t5)", borderRadius: 16, padding: 26, boxShadow: "0 18px 50px var(--t291)" }}>
        <div style={{ font: "700 18px 'Space Grotesk',sans-serif", color: "var(--t36)", marginBottom: 6 }}>Defina sua nova senha</div>
        <div style={{ font: "400 13px Inter,sans-serif", color: "var(--t4)", marginBottom: 16 }}>Crie uma nova senha para sua conta.</div>
        <L>Nova senha</L><In type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="mínimo 6 caracteres" />
        <div style={{ height: 10 }} />
        <L>Confirmar nova senha</L><In type="password" value={pass2} onChange={(e) => setPass2(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") submit(); }} />
        {msg && <div style={{ font: "400 12.5px Inter,sans-serif", color: "var(--t251)", marginTop: 10 }}>{msg}</div>}
        <div style={{ marginTop: 18 }}><Btn onClick={submit} disabled={busy || !pass || !pass2} style={{ width: "100%", justifyContent: "center" }}>{busy ? "Aguarde…" : "Salvar nova senha"}</Btn></div>
      </div>
    </div>
  );
}

export function PendingApprovalScreen() {
  const { notify, session, setProfile } = useApp();
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--t1)", padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 380, background: "var(--t28)", border: "1px solid var(--t5)", borderRadius: 16, padding: 26, textAlign: "center" }}>
        <img src={LOGO_S} alt="" style={{ width: 44, height: 44, borderRadius: "50%", marginBottom: 12 }} />
        <div style={{ font: "700 18px 'Space Grotesk',sans-serif", color: "var(--t36)", marginBottom: 8 }}>Acesso aguardando aprovação</div>
        <div style={{ font: "400 13.5px Inter,sans-serif", color: "var(--t4)", marginBottom: 18 }}>Sua conta ({session && session.user.email}) foi criada, mas ainda precisa ser aprovada pelo administrador para acessar os dados.</div>
        <Btn onClick={async () => { try { const { data: prof } = await sb.from("profiles").select("id, email, approved, is_admin, store_id").eq("id", session.user.id).maybeSingle(); if (prof && prof.approved) setProfile(prof); else notify("Ainda aguardando a aprovação."); } catch (e) { notify("Sem conexão — tente de novo."); } }} style={{ width: "100%", justifyContent: "center", marginBottom: 8 }}>Já fui aprovado(a) — entrar</Btn>
        <Btn kind="ghost" onClick={async () => { await sb.auth.signOut(); }} style={{ width: "100%", justifyContent: "center" }}>Sair</Btn>
      </div>
    </div>
  );
}
