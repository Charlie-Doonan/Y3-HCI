const $ = (id) => document.getElementById(id);
const TAGS = ["Quiet", "Sockets", "Group Study", "Wi-Fi", "Natural Light", "24/7 Access"];
const LOCATIONS = [
  { name: "Library", area: "Central", tags: ["Quiet", "Sockets", "Wi-Fi", "24/7 Access"], desc: "Main campus silent and quiet study floors with individual desk power sockets and 24/7 card access." },
  { name: "Library", area: "Floor 2 Silent Zone", tags: ["Quiet", "Sockets", "Natural Light"], desc: "Strict silent study area overlooking campus greenery with abundant window desks and charging ports." },
  { name: "New Science Building", area: "East Campus", tags: ["Group Study", "Sockets", "Wi-Fi", "Natural Light"], desc: "Modern open atrium and bookable group booths with large screens and power outlets." },
  { name: "Congregation Hall", area: "Central", tags: ["Group Study", "Wi-Fi"], desc: "Spacious collaborative tables ideal for group projects and casual study sessions." },
  { name: "Enterprise Centre", area: "West Campus", tags: ["Quiet", "Natural Light", "Wi-Fi"], desc: "Bright, sustainable timber study mezzanine with peaceful individual seating." },
  { name: "Union House Hub", area: "Central", tags: ["Group Study", "Sockets", "Wi-Fi"], desc: "Lively social study booths near campus cafes with easy plug access." }
];

let filters = [], query = "";

const renderPills = () => {
  $("filterPills").innerHTML = TAGS.map((t) =>
    `<button type="button" class="pill ${filters.includes(t) ? "active" : ""}" data-tag="${t}">${t}</button>`
  ).join("");

  $("filterPills").querySelectorAll(".pill").forEach((btn) => {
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
  const list = LOCATIONS.filter((loc) =>
    (!q || [loc.name, loc.area, ...loc.tags].some((s) => s.toLowerCase().includes(q))) &&
    filters.every((f) => loc.tags.includes(f))
  );

  $("emptyMsg").classList.toggle("hidden", list.length > 0);
  $("grid").classList.toggle("hidden", list.length === 0);

  $("grid").innerHTML = list.map((loc, i) => `
    <div class="card" data-i="${i}">
      <div class="thumb"></div>
      <div class="card-body">
        <h3>${loc.name}</h3>
        <p class="sub">${loc.area}</p>
        <div class="tags">${loc.tags.slice(0, 2).map((t) => `<span>${t}</span>`).join("")}</div>
      </div>
      <span class="arrow">&rsaquo;</span>
    </div>
  `).join("");

  $("grid").querySelectorAll(".card").forEach((card) => {
    card.onclick = () => {
      const loc = list[card.dataset.i];
      $("mTitle").textContent = loc.name;
      $("mLoc").textContent = loc.area;
      $("mTags").innerHTML = loc.tags.map((t) => `<span>${t}</span>`).join("");
      $("mDesc").textContent = loc.desc;
      $("backdrop").classList.remove("hidden");
    };
  });
};

$("filterToggle").onclick = () => $("filterPanel").classList.toggle("hidden");
$("searchInput").oninput = (e) => { query = e.target.value.trim(); renderList(); };

const closeModal = () => $("backdrop").classList.add("hidden");
$("closeModal").onclick = closeModal;
$("backdrop").onclick = (e) => { if (e.target === $("backdrop")) closeModal(); };
document.onkeydown = (e) => { if (e.key === "Escape") closeModal(); };

renderPills();
renderList();