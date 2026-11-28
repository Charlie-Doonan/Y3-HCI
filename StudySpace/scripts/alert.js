// Stores hours data, alert tracking sets, and audio state
let hoursData = {},
    dismissed = new Set(),
    sounded = new Set(),
    pendingAudio = false;

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const getEl = (id) => document.getElementById(id);

// Plays a two-tone chime (or queues it until the user clicks/taps if blocked by browser)
const playChime = () => {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    if (ctx.state === "suspended") {
        pendingAudio = true;
        return;
    }
    [587.33, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator(),
            gain = ctx.createGain();
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.14);
        osc.stop(ctx.currentTime + i * 0.14 + 0.36);
    });
};

// Unlocks queued audio on first user interaction
["click", "keydown", "touchstart"].forEach((e) =>
    document.addEventListener(e, () => {
        if (pendingAudio) {
            pendingAudio = false;
            playChime();
        }
    }, { passive: true })
);

// Converts "HH:MM" into minutes since midnight
const toMins = (t) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
};

// Returns formatted hours text and closing-soon minutes for a location
const getHoursInfo = (name) => {
    const now = new Date(),
        nowMins = now.getHours() * 60 + now.getMinutes(),
        today = DAYS[now.getDay()],
        yesterday = DAYS[(now.getDay() + 6) % 7],
        sched = hoursData[name]?.[today],
        ySched = hoursData[name]?.[yesterday];

    if (!sched) return { text: `${today}: Hours unavailable`, minsLeft: null };
    if (sched.open === "24/7") return { text: `${today}: Open 24/7`, minsLeft: null };
    if (sched.open === "Closed") return { text: `${today}: Closed today`, minsLeft: null };

    // Check if still open from yesterday's past-midnight shift (e.g. 12:00 - 01:00)
    if (ySched && ySched.open !== "24/7" && ySched.open !== "Closed") {
        const yOpen = toMins(ySched.open),
            yClose = toMins(ySched.close);
        if (yClose <= yOpen && nowMins < yClose) {
            const left = yClose - nowMins;
            return { text: `${today}: ${sched.open} - ${sched.close}`, minsLeft: left <= 30 ? left : null };
        }
    }

    // Check today's schedule
    const open = toMins(sched.open);
    let close = toMins(sched.close);
    if (close <= open) close += 1440;

    if (nowMins < open || nowMins >= close) {
        return { text: `${today}: ${sched.open} - ${sched.close} • Closed`, minsLeft: null };
    }

    const left = close - nowMins;
    return { text: `${today}: ${sched.open} - ${sched.close}`, minsLeft: left <= 30 ? left : null };
};

// Injects and updates hours on cards, modal, and the closing-soon banner
const updateHoursUI = () => {
    const active = new Set(),
        closing = [];
    let hasNew = false;

    // 1. Update hours under area & distance on each visible location card
    document.querySelectorAll("#grid .card").forEach((card) => {
        const name = card.querySelector("h3")?.textContent.trim(),
            sub = card.querySelector(".sub");
        if (!name || !sub) return;

        const { text, minsLeft } = getHoursInfo(name);
        let hoursEl = card.querySelector(".card-hours");
        if (!hoursEl) {
            hoursEl = document.createElement("p");
            hoursEl.className = "sub card-hours";
            sub.insertAdjacentElement("afterend", hoursEl);
        }
        if (hoursEl.textContent !== text) hoursEl.textContent = text;

        if (minsLeft !== null) {
            active.add(name);
            if (!sounded.has(name)) {
                sounded.add(name);
                hasNew = true;
            }
            if (!dismissed.has(name)) closing.push(`${name} (${minsLeft}${minsLeft === 1 ? "min" : "mins"})`);
        }
    });

    // 2. Update hours under area & distance inside the location modal
    const mTitle = getEl("mTitle")?.textContent.trim(),
        mLoc = getEl("mLoc");
    if (mTitle && mLoc && !getEl("backdrop")?.classList.contains("hidden")) {
        let mHours = getEl("mHours");
        if (!mHours) {
            mHours = document.createElement("p");
            mHours.id = "mHours";
            mHours.className = "sub";
            mLoc.insertAdjacentElement("afterend", mHours);
        }
        const { text } = getHoursInfo(mTitle);
        if (mHours.textContent !== text) mHours.textContent = text;
    }

    // 3. Reset tracking once a venue closes and update the alert banner
    dismissed.forEach((n) => !active.has(n) && dismissed.delete(n));
    sounded.forEach((n) => !active.has(n) && sounded.delete(n));
    if (hasNew) playChime();

    const grid = getEl("grid"),
        isMap = !getEl("mapView")?.classList.contains("hidden");
    let banner = getEl("closingBanner");

    if (!closing.length || isMap || !grid) return banner?.classList.add("hidden");

    if (!banner) {
        banner = document.createElement("div");
        banner.id = "closingBanner";
        banner.className = "closing-banner";
        grid.parentNode.insertBefore(banner, grid);
    }

    banner.innerHTML = `<div><strong>Closing Soon:</strong> ${closing.join(", ")}</div>
        <button type="button" id="closeBannerBtn">&times;</button>`;
    banner.classList.remove("hidden");
    getEl("closeBannerBtn").onclick = () => {
        active.forEach((n) => dismissed.add(n));
        banner.classList.add("hidden");
    };
};

// Syncs updates to the exact start of every minute without refreshing
const startLiveTimer = () => {
    const tick = () => {
        updateHoursUI();
        setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    };
    setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    document.addEventListener("visibilitychange", () => !document.hidden && updateHoursUI());
    window.addEventListener("focus", updateHoursUI);
};

// Loads hours.json, watches card/modal renders, and starts live updates
fetch("data/hours.json")
    .then((r) => r.json())
    .then((data) => {
        hoursData = data;
        updateHoursUI();
        startLiveTimer();

        const obs = new MutationObserver(updateHoursUI);
        if (getEl("grid")) obs.observe(getEl("grid"), { childList: true });
        if (getEl("backdrop")) obs.observe(getEl("backdrop"), { attributes: true, attributeFilter: ["class"] });
    })
    .catch(() => {});