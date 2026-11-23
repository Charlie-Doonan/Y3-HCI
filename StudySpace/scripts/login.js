const $ = (id) => document.getElementById(id);

// Stores signup vs login info, users, and available preferences
let signup = true,
    USERS = [],
    TAGS = [];

// LocalStorage reading and writing the user session and saved accounts
const getUser = () => JSON.parse(localStorage.getItem("ss_session"));
const getAccounts = () => JSON.parse(localStorage.getItem("ss_accounts")) || {};
const saveUser = (u) => {
    localStorage.setItem("ss_session", JSON.stringify(u));
    const a = getAccounts();
    a[u.email] = u;
    localStorage.setItem("ss_accounts", JSON.stringify(a));
};

// Switches between Sign up and Login mode for the Profile page
function setMode(s) {
    signup = s;
    $("err").classList.add("hidden");
    $("tSign").classList.toggle("active", s);
    $("tLog").classList.toggle("active", !s);
    
    // Shows and requires only the name field during sign up
    $("name").classList.toggle("hidden", !s);
    $("name").required = s;

    // Updates the password placeholder and the submit button text when switching
    $("pass").placeholder = s ? "Create a password" : "Enter your password";
    $("sub").textContent = s ? "Sign up" : "Login";
}

// Renders users selected preferences and dropdown menu to toggle them
function renderPrefs() {
    const u = getUser(),
        prefs = (u && u.prefs) || [];

    // Displays currently chosen preferences, placeholder text if none selected
    $("selectedTags").innerHTML = prefs.length
        ? prefs.map((t) => `<span>${t}</span>`).join("")
        : `<p class="placeholder-txt">None selected (tap to choose)</p>`;
    
    // Dropdown option buttons, highlights active preferences
    $("prefMenu").innerHTML = TAGS.map(
        (t) =>
            `<button type="button" class="pref-opt ${prefs.includes(t) ? "active" : ""}" data-tag="${t}">${t}</button>`
    ).join("");
    
    // Click events to toggle preferences on or off and save changes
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

// Toggle between logged out view and logged in view
function render() {
    const u = getUser();
    $("outView").classList.toggle("hidden", !!u);
    $("inView").classList.toggle("hidden", !u);

    // Populates the profile page with details if user is logged in
    if (u) {
        $("uName").textContent = u.name;
        $("uEmail").textContent = u.email;
        renderPrefs();
    }
}

// Buttons to switch between Signup and Login mode
$("tSign").onclick = () => setMode(true);
$("tLog").onclick = () => setMode(false);

// Toggle the visibility of the preference dropdown menu
$("prefTrigger").onclick = () => $("prefMenu").classList.toggle("hidden");

// Handles the submission for both creating a new account and logging in
$("form").onsubmit = (e) => {
    e.preventDefault();
    const email = $("email").value.trim(),
        pass = $("pass").value;

    // Create and save the user if in signup mode    
    if (signup) {
        saveUser({ name: $("name").value.trim(), email, pass, prefs: [] });
        render();
        return;
    }

    // Looks user in LocalStorage or the users JSON file to verify account
    const u = getAccounts()[email] || USERS.find((x) => x.email === email);
    if (u && u.pass === pass) {
        saveUser(u);
        render();
    } else {
        $("err").textContent = "Incorrect email or password.";
        $("err").classList.remove("hidden");
    }
};

// Logs the user out, and clears the session, resets to the login form
$("outBtn").onclick = () => {
    $("prefMenu").classList.add("hidden");
    localStorage.removeItem("ss_session");
    $("form").reset();
    setMode(false);
    render();
};

// Show / Hide saved password for the user during signup / login
$("togglePass").onclick = () => {
    const isHidden = $("pass").type === "password";
    $("pass").type = isHidden ? "text" : "password";
    $("togglePass").textContent = isHidden ? "Hide" : "Show";
};

// Show / Hide saved password for the user when logged in
$("toggleDashPass").onclick = () => {
    const u = getUser();
    if (!u) return;
    const savedPass = u.pass || (getAccounts()[u.email] && getAccounts()[u.email].pass) || "(No password saved)";
    const isHidden = $("uPass").textContent === "********";
    $("uPass").textContent = isHidden ? savedPass : "********";
    $("toggleDashPass").textContent = isHidden ? "Hide" : "Show";
};

// Clears all saved preferences for the current user
$("clrBtn").onclick = () => {
    const u = getUser();
    if (!u) return;
    u.prefs = [];
    saveUser(u);
    $("prefMenu").classList.add("hidden");
    renderPrefs();
};

// Confirms a deletion of a users account from LocalStorage
$("delBtn").onclick = () => {
    const u = getUser();
    if (!u || !confirm("Are you sure you want to delete your account?")) return;
    const accounts = getAccounts();
    delete accounts[u.email];
    localStorage.setItem("ss_accounts", JSON.stringify(accounts));
    localStorage.removeItem("ss_session");
    $("prefMenu").classList.add("hidden");
    $("form").reset();
    setMode(true);
    render();
};

// Loads user and their stored preferences and location info from JSON files, then renders the page
async function init() {
    const [uRes, lRes] = await Promise.all([fetch("data/users.json"), fetch("data/locations.json")]);
    USERS = (await uRes.json()).users;
    TAGS = (await lRes.json()).tags;
    render();
}

init();