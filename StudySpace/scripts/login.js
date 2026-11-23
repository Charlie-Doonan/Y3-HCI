const $ = (id) => document.getElementById(id);
let signup = true,
    USERS = [],
    TAGS = [];

const getUser = () => JSON.parse(localStorage.getItem("ss_session"));
const getAccounts = () => JSON.parse(localStorage.getItem("ss_accounts")) || {};
const saveUser = (u) => {
    localStorage.setItem("ss_session", JSON.stringify(u));
    const a = getAccounts();
    a[u.email] = u;
    localStorage.setItem("ss_accounts", JSON.stringify(a));
};

function setMode(s) {
    signup = s;
    $("err").classList.add("hidden");
    $("tSign").classList.toggle("active", s);
    $("tLog").classList.toggle("active", !s);
    $("name").classList.toggle("hidden", !s);
    $("name").required = s;
    $("pass").placeholder = s ? "Create a password" : "Enter your password";
    $("sub").textContent = s ? "Sign up" : "Login";
}

function renderPrefs() {
    const u = getUser(),
        prefs = (u && u.prefs) || [];
    $("selectedTags").innerHTML = prefs.length
        ? prefs.map((t) => `<span>${t}</span>`).join("")
        : `<p class="placeholder-txt">None selected (tap to choose)</p>`;
    $("prefMenu").innerHTML = TAGS.map(
        (t) =>
            `<button type="button" class="pref-opt ${prefs.includes(t) ? "active" : ""}" data-tag="${t}">${t}</button>`
    ).join("");
    $("prefMenu")
        .querySelectorAll(".pref-opt")
        .forEach((btn) => {
            btn.onclick = (e) => {
                e.stopPropagation();
                const c = getUser(),
                    t = btn.dataset.tag;
                c.prefs = (c.prefs || []).includes(t) ? c.prefs.filter((x) => x !== t) : [...(c.prefs || []), t];
                saveUser(c);
                renderPrefs();
            };
        });
}

function render() {
    const u = getUser();
    $("outView").classList.toggle("hidden", !!u);
    $("inView").classList.toggle("hidden", !u);
    if (u) {
        $("uName").textContent = u.name;
        $("uEmail").textContent = u.email;
        renderPrefs();
    }
}

$("tSign").onclick = () => setMode(true);
$("tLog").onclick = () => setMode(false);
$("prefTrigger").onclick = () => $("prefMenu").classList.toggle("hidden");

$("form").onsubmit = (e) => {
    e.preventDefault();
    const email = $("email").value.trim(),
        pass = $("pass").value;
    if (signup) {
        saveUser({ name: $("name").value.trim(), email, pass, prefs: [] });
        render();
        return;
    }
    const u = getAccounts()[email] || USERS.find((x) => x.email === email);
    if (u && u.pass === pass) {
        saveUser(u);
        render();
    } else {
        $("err").textContent = "Incorrect email or password.";
        $("err").classList.remove("hidden");
    }
};

$("outBtn").onclick = () => {
    $("prefMenu").classList.add("hidden");
    localStorage.removeItem("ss_session");
    $("form").reset();
    setMode(false);
    render();
};

async function init() {
    const [uRes, lRes] = await Promise.all([fetch("data/users.json"), fetch("data/locations.json")]);
    USERS = (await uRes.json()).users;
    TAGS = (await lRes.json()).tags;
    render();
}

init();
