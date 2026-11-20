const $ = (id) => document.getElementById(id);
let signup = true;

const getUser = () => JSON.parse(localStorage.getItem("ss_session"));
const saveUser = (u) => {
    localStorage.setItem("ss_session", JSON.stringify(u));
    localStorage.setItem("ss_account", JSON.stringify(u));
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
    const box = $("selectedTags");
    box.innerHTML = `<p class="placeholder-txt">None selected (tap to choose)</p>`;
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

$("form").onsubmit = (e) => {
    e.preventDefault();
    const email = $("email").value.trim(), pass = $("pass").value;
    if (signup) {
    saveUser({ name: $("name").value.trim(), email, pass, prefs: [] });
    render();
    } else {
    const acc = JSON.parse(localStorage.getItem("ss_account"));
    if (!acc || (acc.email === email && acc.pass === pass)) {
        const u = acc || { name: email.split("@"), email, pass, prefs: [] };
        localStorage.setItem("ss_session", JSON.stringify(u));
        render();
    } else {
        $("err").textContent = "Incorrect email or password.";
        $("err").classList.remove("hidden");
    }
    }
};

$("outBtn").onclick = () => { localStorage.removeItem("ss_session"); $("form").reset(); setMode(false); render(); };
render();