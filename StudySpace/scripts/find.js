const $ = (id) => document.getElementById(id);
let TAGS = [],
    LOCATIONS = [],
    filters = [],
    query = "";

const renderPills = () => {
    $("filterPills").innerHTML = TAGS.map(
        (t) => `<button type="button" class="pill ${filters.includes(t) ? "active" : ""}" data-tag="${t}">${t}</button>`
    ).join("");
    $("filterPills")
        .querySelectorAll(".pill")
        .forEach((btn) => {
            btn.onclick = () => {
                const t = btn.dataset.tag;
                filters = filters.includes(t) ? filters.filter((x) => x !== t) : [...filters, t];
                renderPills();
                renderList();
            };
        });
    $("filterCount").textContent = filters.length ? `(${filters.length})` : "";
    $("filterToggle").classList.toggle("has-filters", filters.length > 0);
};

const renderList = () => {
    const q = query.toLowerCase();
    const list = LOCATIONS.filter(
        (loc) =>
            (!q || [loc.name, loc.area, ...loc.tags].some((s) => s.toLowerCase().includes(q))) &&
            filters.every((f) => loc.tags.includes(f))
    );
    $("emptyMsg").classList.toggle("hidden", list.length > 0);
    $("grid").classList.toggle("hidden", list.length === 0);
    $("grid").innerHTML = list
        .map(
            (loc, i) =>
                `<div class="card" data-i="${i}"><div class="thumb" style="background-image: url('${loc.img}')"></div><div class="card-body"><h3>${loc.name}</h3><p class="sub">${loc.area}</p><div class="tags">${loc.tags
                    .slice(0, 2)
                    .map((t) => `<span>${t}</span>`)
                    .join("")}</div></div><span class="arrow">&rsaquo;</span></div>`
        )
        .join("");
    $("grid")
        .querySelectorAll(".card")
        .forEach((card) => {
            card.onclick = () => {
                const loc = list[card.dataset.i];
                document.querySelector(".modal-img").style.backgroundImage = `url('${loc.img}')`;
                $("mTitle").textContent = loc.name;
                $("mLoc").textContent = loc.area;
                $("mTags").innerHTML = loc.tags.map((t) => `<span>${t}</span>`).join("");
                $("mDesc").textContent = loc.desc;
                $("backdrop").classList.remove("hidden");
            };
        });
};

$("filterToggle").onclick = () => $("filterPanel").classList.toggle("hidden");
$("searchInput").oninput = (e) => {
    query = e.target.value.trim();
    renderList();
};
const closeModal = () => $("backdrop").classList.add("hidden");
$("closeModal").onclick = closeModal;
$("backdrop").onclick = (e) => {
    if (e.target === $("backdrop")) closeModal();
};
document.onkeydown = (e) => {
    if (e.key === "Escape") closeModal();
};

async function initFindPage() {
    const data = await (await fetch("data/locations.json")).json();
    TAGS = data.tags;
    LOCATIONS = data.locations;
    const user = JSON.parse(localStorage.getItem("ss_session"));
    if (user && Array.isArray(user.prefs) && user.prefs.length > 0) {
        $("usePrefsBtn").classList.remove("hidden");
        $("usePrefsBtn").onclick = () => {
            filters = user.prefs.filter((t) => TAGS.includes(t));
            renderPills();
            renderList();
        };
    }
    renderPills();
    renderList();
}

initFindPage();
