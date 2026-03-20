import { Auth, setToken, clearToken, isLoggedIn } from "./api.js";
import { loadState } from "./state.js";

import { PHASES } from "./data.js";
window.PHASES = PHASES;

// Make toast available globally for state.js
window.__toast = (msg, icon) => toast(msg, icon);

let toastTimer;

function toast(message, icon = "ℹ️") {
  const toastEl = document.getElementById("toast");
  const iconEl = document.getElementById("ti");
  const messageEl = document.getElementById("tm");
  if (!toastEl || !iconEl || !messageEl) return;

  iconEl.textContent = icon;
  messageEl.textContent = message;
  toastEl.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove("show");
  }, 2200);
}

async function boot() {
  if (!isLoggedIn()) {
    showLoginScreen();
    return;
  }

  try {
    await Auth.me();
  } catch {
    clearToken();
    showLoginScreen();
    return;
  }

  try {
    await loadState();
  } catch (err) {
    console.error("loadState failed:", err);
  }

  // Rebuild the app shell before the router renders into it
  showAppShell();

  // Import actions and expose globally so HTML onclick handlers can call them
  const actions = await import("./actions.js");
  window.toggleTask = actions.toggleTask;
  window.completeDay = actions.completeDay;
  window.gotoDay = actions.gotoDay;
  window.saveDailyNote = actions.saveDailyNote;
  window.toggleWeek = actions.toggleWeek;
  window.toggleProject = actions.toggleProject;
  window.toggleCheckpoint = actions.toggleCheckpoint;
  window.newNote = actions.newNote;
  window.openNote = actions.openNote;
  window.saveNote = actions.saveNote;
  window.deleteNote = actions.deleteNote;
  window.startNoteEdit = actions.startNoteEdit;
  window.cancelNoteEdit = actions.cancelNoteEdit;
  window.handleNoteInput = actions.handleNoteInput;
  window.handleNoteEditorKeydown = actions.handleNoteEditorKeydown;
  window.handleNoteTitleInput = actions.handleNoteTitleInput;
  window.initNotesEditor = actions.initNotesEditor;

  try {
    const { nav } = await import("./router.js");
    window.nav = nav;
    nav(location.hash || "#/dashboard");
  } catch (err) {
    console.error("Router failed:", err);
    document.getElementById("app").innerHTML = `
      <div style="padding:40px;color:var(--a4);font-family:var(--mono)">
        Router error: ${err.message}
      </div>`;
  }
}

function showAppShell() {
  document.getElementById("app").innerHTML = `
    <aside id="sidebar"></aside>
    <div id="main">
      <div id="topbar"></div>
      <div id="view"></div>
    </div>
  `;
}

function showLoginScreen() {
  document.getElementById("app").innerHTML = `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg)">
      <div style="background:var(--bg2);border:1px solid var(--border);border-radius:12px;padding:40px;width:100%;max-width:400px">
        <div style="font-family:var(--sans);font-size:22px;font-weight:800;background:linear-gradient(135deg,var(--accent),var(--a3));-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:6px">DevPath 365</div>
        <div style="font-family:var(--mono);font-size:10px;color:var(--dim);margin-bottom:32px;letter-spacing:1.5px">YOUR FULLSTACK JOURNEY</div>

        <div id="auth-error" style="display:none;background:rgba(247,106,138,.1);border:1px solid var(--a4);border-radius:6px;padding:10px 14px;font-size:12px;color:var(--a4);margin-bottom:16px"></div>

        <div style="display:flex;gap:0;margin-bottom:24px;background:var(--bg3);border-radius:8px;padding:3px">
          <button id="tab-login" onclick="switchTab('login')" style="flex:1;padding:8px;border:none;border-radius:6px;font-family:var(--mono);font-size:11px;background:var(--accent);color:white;cursor:pointer">Login</button>
          <button id="tab-register" onclick="switchTab('register')" style="flex:1;padding:8px;border:none;border-radius:6px;font-family:var(--mono);font-size:11px;background:none;color:var(--muted);cursor:pointer">Register</button>
        </div>

        <div id="login-form">
          <input id="login-email" type="email" placeholder="Email" style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:10px 14px;color:var(--text);font-size:13px;margin-bottom:10px;outline:none">
          <input id="login-password" type="password" placeholder="Password" style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:10px 14px;color:var(--text);font-size:13px;margin-bottom:16px;outline:none">
          <button onclick="doLogin()" style="width:100%;background:linear-gradient(135deg,var(--accent),var(--a3));color:white;border:none;padding:12px;border-radius:8px;font-family:var(--sans);font-size:14px;font-weight:700;cursor:pointer">Login</button>
        </div>

        <div id="register-form" style="display:none">
          <input id="reg-email" type="email" placeholder="Email" style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:10px 14px;color:var(--text);font-size:13px;margin-bottom:10px;outline:none">
          <input id="reg-username" type="text" placeholder="Username" style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:10px 14px;color:var(--text);font-size:13px;margin-bottom:10px;outline:none">
          <input id="reg-password" type="password" placeholder="Password (min 6 chars)" style="width:100%;background:var(--bg3);border:1px solid var(--border);border-radius:6px;padding:10px 14px;color:var(--text);font-size:13px;margin-bottom:16px;outline:none">
          <button onclick="doRegister()" style="width:100%;background:linear-gradient(135deg,var(--accent),var(--a3));color:white;border:none;padding:12px;border-radius:8px;font-family:var(--sans);font-size:14px;font-weight:700;cursor:pointer">Create Account</button>
        </div>
      </div>
    </div>
  `;
}

window.switchTab = (tab) => {
  document.getElementById("login-form").style.display =
    tab === "login" ? "block" : "none";
  document.getElementById("register-form").style.display =
    tab === "register" ? "block" : "none";
  document.getElementById("tab-login").style.background =
    tab === "login" ? "var(--accent)" : "none";
  document.getElementById("tab-register").style.background =
    tab === "register" ? "var(--accent)" : "none";
  document.getElementById("tab-login").style.color =
    tab === "login" ? "white" : "var(--muted)";
  document.getElementById("tab-register").style.color =
    tab === "register" ? "white" : "var(--muted)";
  document.getElementById("auth-error").style.display = "none";
};

window.doLogin = async () => {
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;
  try {
    const { token } = await Auth.login(email, password);
    setToken(token);
    boot();
  } catch (err) {
    const el = document.getElementById("auth-error");
    el.style.display = "block";
    el.textContent = err.message;
  }
};

window.doRegister = async () => {
  const email = document.getElementById("reg-email").value;
  const username = document.getElementById("reg-username").value;
  const password = document.getElementById("reg-password").value;
  try {
    const { token } = await Auth.register(email, username, password);
    setToken(token);
    boot();
  } catch (err) {
    const el = document.getElementById("auth-error");
    el.style.display = "block";
    el.textContent = err.message;
  }
};

boot();
