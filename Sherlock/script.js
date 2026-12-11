
      // --- DOM Elements ---

      const searchInput = document.getElementById("directorySearch");

      const directoryList = document.getElementById("directoryList");

      const categoriesContainer = document.getElementById(
        "categoriesContainer",
      );

      const informantsContainer = document.getElementById(
        "informantsContainer",
      );

      const noResults = document.getElementById("noResults");

      const loadingMsg = document.getElementById("loadingMsg");

      // --- Global State ---

      let masterDirectoryData = [];

      // --- TAB SWITCHING LOGIC ---

      const tabBtns = document.querySelectorAll(".tab-btn");

      const tabContents = document.querySelectorAll(".tab-content");

      tabBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          tabBtns.forEach((b) => b.classList.remove("active"));

          tabContents.forEach((c) => c.classList.remove("active"));

          btn.classList.add("active");

          document.getElementById(btn.dataset.tab).classList.add("active");
        });
      });

      // --- FETCH & INITIALIZE ---

      async function loadArchives() {
        try {
          // Fetch all three JSON files concurrently for speed

          const [dirRes, catRes, infoRes] = await Promise.all([
            fetch("directory.json"),

            fetch("categories.json"),

            fetch("informants.json"),
          ]);

          // Catch local file:// protocol errors

          if (!dirRes.ok || !catRes.ok || !infoRes.ok) {
            throw new Error(
              "Network response was not ok. Are you running a local server?",
            );
          }

          masterDirectoryData = await dirRes.json();

          const categoriesData = await catRes.json();

          const informantsData = await infoRes.json();

          // Clear loading message

          loadingMsg.style.display = "none";

          // Initialize Views

          renderDirectory(masterDirectoryData);
          renderScrubber(masterDirectoryData);

          renderCategories(categoriesData);

          renderInformants(informantsData);
        } catch (error) {
          console.error("Initialization Failed:", error);

          loadingMsg.innerHTML = `<span style="color: darkred;">Error reading archives. If you are opening this file directly, you must use a local server (like VS Code Live Server) to fetch JSON files.</span>`;
        }
      }

      // --- RENDER FUNCTIONS ---

      function renderDirectory(data) {
        directoryList.innerHTML = "";

        if (data.length === 0) {
          noResults.style.display = "block";

          return;
        }

        noResults.style.display = "none";

        let currentLetter = "";

        let html = "";

        data.forEach((item) => {
          const firstLetter = item.name.charAt(0).toUpperCase();

          if (firstLetter !== currentLetter) {
            html += `<div class="letter-header">${firstLetter}</div>`;

            currentLetter = firstLetter;
          }

          html += `

<div class="directory-item">

<span class="dir-name">${item.name}</span>

<span class="dir-dots"></span>

<span class="dir-location">${item.location}</span>

</div>

`;
        });

        directoryList.innerHTML = html;
      }

      function renderCategories(data) {
        let html = "";

        for (const [categoryName, items] of Object.entries(data)) {
          html += `<div class="category-header">${categoryName}</div>`;

          html += items
            .map(
              (item) => `

<div class="directory-item">

<span class="dir-name">${item.name}</span>

<span class="dir-dots"></span>

<span class="dir-location">${item.location}</span>

</div>

`,
            )
            .join("");
        }

        categoriesContainer.innerHTML = html;
      }

function renderInformants(data) {
        informantsContainer.innerHTML = data
          .map(
            (info) => `
<div class="informant-card">
  <img src="images/${info.image}" alt="${info.name.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()}" class="informant-img" loading="lazy" />
  <div class="informant-content">
    <div class="informant-header">
      <h3 class="informant-name">${info.name}</h3>
      <span class="informant-location">${info.location}</span>
    </div>
    <p class="informant-desc">${info.description}</p>
  </div>
</div>
`
          )
          .join("");
      }
      
      // --- VERTICAL SCRUBBER LOGIC ---
      // renderScrubber() only redraws the letters; the drag listeners are attached once (setupScrubber),
      // otherwise every search keystroke would stack another set of listeners.
      function renderScrubber(data) {
        const scrubber = document.getElementById("scrubber");
        if (!scrubber) return;
        const uniqueLetters = [...new Set(data.map((item) => item.name.charAt(0).toUpperCase()))].sort();
        scrubber.innerHTML = uniqueLetters
          .map((letter) => `<div class="scrub-letter" data-letter="${letter}">${letter}</div>`)
          .join("");
        scrubber.style.display = uniqueLetters.length ? "" : "none";
      }

      function setupScrubber() {
        const scrubber = document.getElementById("scrubber");
        const indicator = document.getElementById("scrubIndicator");
        if (!scrubber) return;
        let isDragging = false;
        let lastLetter = null;

        // Pick the letter level with the finger, even if it drifts sideways off the strip
        const letterAtY = (clientY) => {
          const letters = scrubber.querySelectorAll(".scrub-letter");
          if (!letters.length) return null;
          for (const el of letters) {
            const r = el.getBoundingClientRect();
            if (clientY < r.bottom) return el;
          }
          return letters[letters.length - 1];
        };

        const handleScrub = (e) => {
          e.preventDefault();
          const clientY = e.touches ? e.touches[0].clientY : e.clientY;
          const target = letterAtY(clientY);
          if (!target) return;
          const letter = target.dataset.letter;

          scrubber.querySelectorAll(".active-scrub").forEach((el) => el.classList.remove("active-scrub"));
          target.classList.add("active-scrub");
          if (indicator) {
            indicator.textContent = letter;
            indicator.style.top = `${clientY}px`;
            indicator.classList.add("visible");
          }
          if (letter === lastLetter) return;
          lastLetter = letter;
          for (const header of document.querySelectorAll("#directoryList .letter-header")) {
            if (header.textContent === letter) {
              header.scrollIntoView({ behavior: "auto", block: "start" });
              break;
            }
          }
        };

        const stopScrubbing = () => {
          if (!isDragging) return;
          isDragging = false;
          lastLetter = null;
          if (indicator) indicator.classList.remove("visible");
          scrubber.querySelectorAll(".active-scrub").forEach((el) => el.classList.remove("active-scrub"));
        };

        scrubber.addEventListener("mousedown", (e) => { isDragging = true; handleScrub(e); });
        window.addEventListener("mousemove", (e) => { if (isDragging) handleScrub(e); });
        window.addEventListener("mouseup", stopScrubbing);

        scrubber.addEventListener("touchstart", (e) => { isDragging = true; handleScrub(e); }, { passive: false });
        scrubber.addEventListener("touchmove", (e) => { if (isDragging) handleScrub(e); }, { passive: false });
        window.addEventListener("touchend", stopScrubbing);
        window.addEventListener("touchcancel", stopScrubbing);
      }
      setupScrubber();

      // --- LIVE SEARCH ---
      // lower-case, strip accents (Crédit -> credit) and squash extra spaces
      const normalise = (str) =>
        String(str).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();


      searchInput.addEventListener("input", (e) => {
        const searchTerm = normalise(e.target.value);

        const filteredData = searchTerm
          ? masterDirectoryData.filter(
              (item) => normalise(item.name).includes(searchTerm) || normalise(item.location).includes(searchTerm),
            )
          : masterDirectoryData;

        renderDirectory(filteredData);
        renderScrubber(filteredData);
      });

      // Boot the app

      loadArchives();
