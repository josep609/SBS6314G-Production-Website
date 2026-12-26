document.addEventListener("DOMContentLoaded", () => {
    const themeToggle = document.getElementById("theme-toggle");
    const savedTheme = localStorage.getItem("site-theme") || localStorage.getItem("theme");

    if (savedTheme === "dark") {
        document.body.classList.add("dark-mode");
        if (themeToggle) themeToggle.textContent = "Light Mode";
    }

    if (themeToggle) {
        themeToggle.addEventListener("click", () => {
            document.body.classList.toggle("dark-mode");
            const isDark = document.body.classList.contains("dark-mode");
            localStorage.setItem("site-theme", isDark ? "dark" : "light");
            themeToggle.textContent = isDark ? "Light Mode" : "Dark Mode";
        });
    }

    const currentPage = decodeURIComponent(window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    document.querySelectorAll(".navbar a, nav a").forEach(link => {
        const href = (link.getAttribute("href") || "").toLowerCase();
        if (href === currentPage) {
            link.classList.add("active");
        }
    });

    const tables = Array.from(document.querySelectorAll("table"));

    function getTableBody(table) {
        return table.querySelector("tbody") || table;
    }

    function getDataRows(table) {
        const tbody = table.querySelector("tbody");
        if (tbody) {
            return Array.from(tbody.querySelectorAll("tr")).filter(row => !row.closest("thead"));
        }
        const allRows = Array.from(table.querySelectorAll("tr"));
        return allRows.filter((row, idx) => !(idx === 0 && row.querySelector("th")));
    }

    tables.forEach(table => {
        getDataRows(table).forEach((row, index) => {
            row.dataset.originalIndex = index;
        });
    });

    function normalizeCategory(cat) {
        const c = (cat || "").toLowerCase().trim();
        if (!c || c === "all") return "all";
        if (["cpu", "cpus", "processor", "processors"].includes(c)) return "cpu";
        if (["gpu", "gpus", "graphics", "graphicscard"].includes(c)) return "gpu";
        if (["motherboard", "motherboards", "mobo", "mobos", "mainboard"].includes(c)) return "motherboard";
        if (["case", "cases", "pc-case", "pccase"].includes(c)) return "case";
        if (["cooling", "cooler", "coolers", "aio", "fan", "fans"].includes(c)) return "cooling";
        if (["case-cooling", "case-and-cooling", "case & cooling", "case-coolings", "pccase-cooling"].includes(c)) return "case-cooling";
        if (["ram", "memory"].includes(c)) return "ram";
        if (["storage", "ssd", "hdd", "nvme", "sata"].includes(c)) return "storage";
        if (["psu", "powersupply", "power-supply", "power supply"].includes(c)) return "psu";
        if (["openbve-train", "openbve-trains", "trains", "train"].includes(c)) return "trains";
        if (["openbve-route", "openbve-routes", "routes", "route"].includes(c)) return "routes";
        if (["ficitional", "fictional"].includes(c)) return "fictional";
        return c;
    }

    function categoryMatches(rowCat, targetCat) {
        if (targetCat === "all" || !rowCat) return true;
        if (rowCat === targetCat) return true;
        if (targetCat === "case-cooling" && (rowCat === "case" || rowCat === "cooling")) return true;
        if ((targetCat === "case" || targetCat === "cooling") && rowCat === "case-cooling") return true;
        return false;
    }

    const presetSubCategories = {
        "cpu": ["All", "Intel", "AMD"],
        "gpu": ["All", "NVIDIA", "AMD", "Intel"],
        "motherboard": ["All", "Intel", "AMD", "E-ATX", "ATX", "Micro-ATX", "Mini-ITX"],
        "case": ["All", "Mini-ITX", "Micro-ATX", "Mid Tower", "Full Tower", "Tempered Glass"],
        "cooling": ["All", "Air Cooler", "Liquid Cooler", "AIO"],
        "case-cooling": ["All", "Mini-ITX", "Micro-ATX", "Mid Tower", "Air Cooler", "Liquid Cooler"],
        "ram": ["All", "DDR5", "DDR4", "DDR3"],
        "storage": ["All", "NVMe", "SATA", "HDD"],
        "psu": ["All", "SFX", "Modular"],
        "trains": ["All", "KHI", "SIE", "KNS", "KSF", "Alstom", "POC"],
        "routes": ["All", "NEL", "NSL", "EWL", "CCL", "DTL", "TEL"],
        "real-mrt": ["All", "NSL", "EWL", "NEL", "CCL", "DTL", "TEL", "Changi"]
    };

    const subFiltersContainer = document.getElementById("sub-filters");

    function renderDynamicSubFilters(rawCategory) {
        if (!subFiltersContainer) return;
        const normKey = normalizeCategory(rawCategory);
        const subs = presetSubCategories[normKey];

        if (!subs || normKey === "all") {
            subFiltersContainer.style.display = "none";
            subFiltersContainer.innerHTML = "";
            return;
        }

        subFiltersContainer.style.display = "flex";
        subFiltersContainer.innerHTML = subs.map((sub, idx) => {
            const activeClass = idx === 0 ? "active" : "";
            return '<button type="button" class="filter-btn sub-btn ' + activeClass + '" data-subfilter="' + sub.toLowerCase() + '">' + sub + '</button>';
        }).join("");
    }

    let activeMainCategory = "all";
    let activeSubCategory = "all";

    const searchInput = document.querySelector(".search-bar, #search-input, input[type='search'], input[id*='Search'], input[id*='search'], #Ram");

    function applyAllFilters() {
        const query = searchInput ? searchInput.value.toLowerCase().trim() : "";

        tables.forEach(table => {
            const tableCatNorm = table.dataset.category ? normalizeCategory(table.dataset.category) : "";
            const rows = getDataRows(table);
            let visibleCount = 0;

            rows.forEach(row => {
                const rowText = row.textContent.toLowerCase();
                const rowCatNorm = row.dataset.category
                    ? normalizeCategory(row.dataset.category)
                    : tableCatNorm;

                const matchesMain = activeMainCategory === "all" ||
                    (rowCatNorm && categoryMatches(rowCatNorm, activeMainCategory)) ||
                    (tableCatNorm && categoryMatches(tableCatNorm, activeMainCategory));

                const rawRowTag = (
                    row.dataset.subfilter ||
                    row.dataset.sub ||
                    row.dataset.filter ||
                    row.dataset.gen ||
                    ""
                ).toLowerCase().trim();

                let matchesSub = false;
                if (["all", "all trains", "all routes", "all parts", "show all"].includes(activeSubCategory)) {
                    matchesSub = true;
                } else if (rawRowTag) {
                    const tags = rawRowTag.split(/[,|/]+/).map(t => t.trim());
                    matchesSub = tags.some(tag =>
                        tag === activeSubCategory ||
                        tag.startsWith(activeSubCategory)
                    );
                } else {
                    matchesSub = rowText.includes(activeSubCategory);
                }

                const matchesSearch = !query || rowText.includes(query);

                if (matchesMain && matchesSub && matchesSearch) {
                    row.style.display = "";
                    visibleCount++;
                } else {
                    row.style.display = "none";
                }
            });

            if (tables.length > 1) {
                table.style.display = visibleCount > 0 ? "" : "none";
            }
        });
    }

    document.addEventListener("click", (e) => {
        const mainBtn = e.target.closest(".main-btn");
        if (mainBtn) {
            document.querySelectorAll(".main-btn").forEach(b => b.classList.remove("active"));
            mainBtn.classList.add("active");

            const rawCat = mainBtn.dataset.category || "all";
            activeMainCategory = normalizeCategory(rawCat);
            activeSubCategory = "all";

            renderDynamicSubFilters(rawCat);
            applyAllFilters();
            return;
        }

        const subBtn = e.target.closest(".sub-btn");
        if (subBtn) {
            const parentGroup = subBtn.parentElement || document;
            parentGroup.querySelectorAll(".sub-btn").forEach(b => b.classList.remove("active"));
            subBtn.classList.add("active");

            activeSubCategory = (subBtn.dataset.subfilter || subBtn.textContent || "all").toLowerCase().trim();
            applyAllFilters();
            return;
        }

        const sortBtn = e.target.closest(".sort-btn, #sort-btn");
        if (sortBtn) {
            const sortVal = sortBtn.dataset.sort || (sortBtn.dataset.dir === "asc" ? "col0-desc" : "col0-asc");
            sortBtn.dataset.dir = sortVal.endsWith("asc") ? "asc" : "desc";
            runSort(sortVal);
        }
    });

    if (searchInput) {
        searchInput.addEventListener("input", applyAllFilters);
    }

    function runSort(sortVal) {
        tables.forEach(table => {
            const tbody = getTableBody(table);
            const rows = getDataRows(table);

            if (sortVal === "default") {
                rows.sort((a, b) => Number(a.dataset.originalIndex) - Number(b.dataset.originalIndex));
            } else {
                const match = sortVal.match(/^col(\d+)-(asc|desc)$/);
                if (match) {
                    const colIndex = parseInt(match[1], 10);
                    const direction = match[2] === "asc" ? 1 : -1;
                    rows.sort((a, b) => {
                        const cellA = (a.cells[colIndex]?.textContent || "").trim();
                        const cellB = (b.cells[colIndex]?.textContent || "").trim();
                        return cellA.localeCompare(cellB, undefined, { numeric: true, sensitivity: "base" }) * direction;
                    });
                }
            }
            rows.forEach(row => tbody.appendChild(row));
        });
    }

    const sortSelect = document.getElementById("sort-select");
    if (sortSelect) {
        sortSelect.addEventListener("change", () => {
            runSort(sortSelect.value);
        });
    }
});

let currentRobloxCategory = "all";
let currentCategory = "all";

function setRobloxCategory(category, btnElement) {
    currentRobloxCategory = category;
    currentCategory = category;

    const buttons = document.querySelectorAll(".roblox-filter-bar .filter-btn, .filter-btn");
    buttons.forEach(btn => btn.classList.remove("active"));
    if (btnElement) {
        btnElement.classList.add("active");
    }
    filterRobloxTable();
}

function filterRobloxTable() {
    const searchInput = document.getElementById("robloxSearch");
    const filterText = searchInput ? searchInput.value.toLowerCase() : "";
    const table = document.getElementById("robloxTable");
    if (!table) return;

    const rows = table.querySelectorAll("tbody tr");

    rows.forEach(row => {
        const rowType = row.getAttribute("data-type");
        const rowText = row.textContent.toLowerCase();

        const matchesCategory = (currentRobloxCategory === "all") || (rowType === currentRobloxCategory);
        const matchesSearch = rowText.includes(filterText);

        row.style.display = (matchesCategory && matchesSearch) ? "" : "none";
    });
}
