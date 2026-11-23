const $ = (id) => document.getElementById(id);

// Stores Location Info, Active Filters, Search Text, Coordinates, Map View
let TAGS = [],
    LOCATIONS = [],
    filters = [],
    query = "";
    userPos = null;
    isMapView = false;

// Calculates distance in minutes from user's location and set location info coordinates
// Uses straight line distance then estimates walking distance
const getWalkMins = (lat1, lng1, lat2, lng2) => {
    const r = (d) => (d * Math.PI) / 180;
    const a =
        Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
    const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const mins = Math.max(1, Math.round(km * 14.4));
    return `${mins} min away`;
};

// Renders the filter tag buttons and updates the active filter count
// Includes HTML info and on click events for buttons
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

// Filters locations based on search text, preferences, and renders location spots below
// Keeps locations that match both search text and preferences
const renderList = () => {
    const q = query.toLowerCase();
    const list = LOCATIONS.filter(
        (loc) =>
            (!q || [loc.name, loc.area, ...loc.tags].some((s) => s.toLowerCase().includes(q))) &&
            filters.every((f) => loc.tags.includes(f))
    );
    
    // Shows an empty message if no locations match preferences (stays hidden in Map view)
    $("emptyMsg").classList.toggle("hidden", isMapView || list.length > 0);
    $("grid").classList.toggle("hidden", isMapView || list.length === 0);
    
    // Adds HTML for each matching location
    // Includes walking distance in minutes if location & user coordinates are available
    $("grid").innerHTML = list .map((loc, i) => { const away = userPos && loc.lat != null && loc.lng != null ? ` &bull;
    ${getWalkMins(userPos.lat, userPos.lng, loc.lat, loc.lng)}` : ""; return `
    <div class="card" data-i="${i}">
        <div class="thumb" style="background-image: url(&quot;${loc.img}&quot;)"></div>
        <div class="card-body">
            <h3>${loc.name}</h3>
            <p class="sub">${loc.area}${away}</p>
            <div class="tags">${loc.tags .slice(0, 2) .map((t) => `<span>${t}</span>`) .join("")}</div>
        </div>
        <span class="arrow">&rsaquo;</span>
    </div>
    `; }) .join("");

    // On Click Event for each Location card, Adds location info to the Modal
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

// Toggles filter panel visibility
$("filterToggle").onclick = () => $("filterPanel").classList.toggle("hidden");

// Updates search query and refreshes the location list whenever user types
$("searchInput").oninput = (e) => {
    query = e.target.value.trim();
    renderList();
};

// Toggles between List view and Google My Maps embed view
const setView = (showMap) => {
    isMapView = showMap;
    $("btnList").classList.toggle("active", !showMap);
    $("btnMap").classList.toggle("active", showMap);
    $("mapView").classList.toggle("hidden", !showMap);
    renderList();
};

$("btnList").onclick = () => setView(false);
$("btnMap").onclick = () => setView(true);

// Event Listeniser to close the modal using multiple methods (button, backdrop, escape key)
const closeModal = () => $("backdrop").classList.add("hidden");
$("closeModal").onclick = closeModal;
$("backdrop").onclick = (e) => {
    if (e.target === $("backdrop")) closeModal();
};
document.onkeydown = (e) => {
    if (e.key === "Escape") closeModal();
};

// Fetches data, estimates user location, renders the UI
async function initFindPage() {
    // Loads location and user data from the JSON files
    const data = await (await fetch("data/locations.json")).json();
    const uData = await fetch("data/users.json")
        .then((r) => r.json())
        .catch(() => ({ users: [] }));

    TAGS = data.tags;
    LOCATIONS = data.locations;

    // Checks LocalStored for a logged in user and checks whether they have coordinates
    // Includes a fallback if no coordinates are set or the device does not allow GPS tracking
    const user = JSON.parse(localStorage.getItem("ss_session"));
    const jsonUser = user && uData.users?.find((u) => u.email === user.email);
    const lat = user?.lat ?? jsonUser?.lat;
    const lng = user?.lng ?? jsonUser?.lng;

    if (lat != null && lng != null) {
        userPos = { lat, lng };
    } else {
        navigator.geolocation?.watchPosition(
            ({ coords }) => {
                userPos = { lat: coords.latitude, lng: coords.longitude };
                renderList();
            },
            () => {
                userPos = { lat: 52.6221, lng: 1.2408 };
                renderList();
            },
            { enableHighAccuracy: true }
        );
    }

    // Shows "Use Preferences" button for the find page filter if logged in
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
