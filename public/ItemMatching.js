document.addEventListener("DOMContentLoaded", () => {
    const lostGrid = document.getElementById("lost-items-grid");
    const candidatesList = document.getElementById("candidates-list");
    if (!lostGrid || !candidatesList) return;

    // 1. Load ONLY real items submitted by users from localStorage. 
    // If no reports have been submitted yet, it starts empty.
    const items = JSON.parse(localStorage.getItem("campus_finder_items")) || [];
    const stopWords = new Set(["a", "an", "the", "with", "on", "in", "near", "and", "to", "of", "for", "left", "found", "lost"]);

    let selectedLostId = null;
    let pendingClaim = null;

    // 2. Handle empty state gracefully if no items are reported yet
    const lostItems = items.filter((i) => i.type === "lost");
    if (items.length === 0 || lostItems.length === 0) {
        lostGrid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 30px; color: #8b98b0; font-size: 0.9rem;">
                No lost items reported yet. <a href="ReportItem.html" style="color: #818cf8; text-decoration: underline;">Report a lost item</a> to start matching!
            </div>
        `;
        document.getElementById("candidate-count").textContent = "0 items evaluated";
        return;
    }

    function tokenize(text) {
        return text
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, "")
            .split(/\s+/)
            .filter((t) => t.length > 2 && !stopWords.has(t));
    }

    function computeSimilarity(lostItem, foundItem, allDocs) {
        const lostTokens = tokenize(`${lostItem.title} ${lostItem.description}`);
        const foundTokens = tokenize(`${foundItem.title} ${foundItem.description}`);
        const vocab = Array.from(new Set([...lostTokens, ...foundTokens]));

        if (vocab.length === 0) return { score: 0, matchedTokens: [], locationBoost: false };

        const N = allDocs.length;
        const idf = {};
        vocab.forEach((term) => {
            const df = allDocs.filter((doc) => doc.includes(term)).length || 1;
            idf[term] = Math.log((N + 1) / (df + 1)) + 1;
        });

        let dot = 0, magA = 0, magB = 0;
        const matchedTokens = [];

        vocab.forEach((term) => {
            const tfA = lostTokens.filter((t) => t === term).length / (lostTokens.length || 1);
            const tfB = foundTokens.filter((t) => t === term).length / (foundTokens.length || 1);
            const wA = tfA * idf[term];
            const wB = tfB * idf[term];
            dot += wA * wB;
            magA += wA * wA;
            magB += wB * wB;
            if (tfA > 0 && tfB > 0) matchedTokens.push(term);
        });

        let cosine = magA && magB ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0;
        const sameLocation =
            lostItem.location.trim().toLowerCase() === foundItem.location.trim().toLowerCase();

        if (sameLocation && cosine > 0) {
            cosine = Math.min(1, cosine + 0.15);
        }

        return {
            score: Math.round(cosine * 100),
            matchedTokens,
            locationBoost: sameLocation && cosine > 0
        };
    }

    function renderLostSelectors() {
        const lostItems = items.filter((i) => i.type === "lost");
        if (!selectedLostId && lostItems.length) selectedLostId = lostItems[0].id;

        lostGrid.innerHTML = lostItems
            .map((item) => {
                const isActive = item.id === selectedLostId;
                const isResolved = item.status === "resolved";
                return `
          <div class="lost-card ${isActive ? "active" : ""}" data-id="${item.id}">
            <div class="lost-card-top">
              <strong>${item.title}</strong>
              <span class="rep-badge">${item.id}</span>
            </div>
            <p class="lost-loc">📍 ${item.location}</p>
            <div class="lost-card-bottom">
              <span>Category: ${item.category}</span>
              <span class="run-link">${isResolved ? "Resolved ✓" : "Check Matches →"}</span>
            </div>
          </div>
        `;
            })
            .join("");

        lostGrid.querySelectorAll(".lost-card").forEach((card) => {
            card.addEventListener("click", () => {
                selectedLostId = card.dataset.id;
                renderLostSelectors();
                renderCandidates();
            });
        });
    }

    function renderCandidates() {
        const lostItem = items.find((i) => i.id === selectedLostId);
        const foundItems = items.filter((i) => i.type === "found");
        const hideZero = document.getElementById("hide-zero-toggle")?.checked;

        if (!lostItem) return;

        document.getElementById("match-heading").textContent = `Potential Matches for: "${lostItem.title}"`;

        const allDocs = items.map((i) => tokenize(`${i.title} ${i.description}`));
        let ranked = foundItems
            .map((found) => ({
                found,
                ...computeSimilarity(lostItem, found, allDocs)
            }))
            .sort((a, b) => b.score - a.score);

        if (hideZero) {
            ranked = ranked.filter((r) => r.score > 0);
        }

        document.getElementById("candidate-count").textContent =
            `${ranked.length} Found item(s) evaluated`;

        candidatesList.innerHTML = ranked
            .map(({ found, score, matchedTokens, locationBoost }) => {
                const isResolved = found.status === "resolved" || lostItem.status === "resolved";
                const cardClass = score >= 45 ? "high-confidence" : score === 0 ? "low-confidence" : "";
                const barColor = score >= 45 ? "#f59e0b" : score > 0 ? "#6366f1" : "#334155";
                const tokenPills = matchedTokens.length
                    ? matchedTokens.map((t) => `<span class="token-pill">${t}</span>`).join("")
                    : `<span class="muted-italic">No overlapping keywords</span>`;

                return `
          <article class="candidate-card ${cardClass}">
            <div class="candidate-left">
              <img src="${found.image}" alt="${found.title}" class="candidate-thumb" />
              <div>
                <div class="candidate-title-row">
                  <span class="rep-badge">${found.id}</span>
                  <h4>${found.title}</h4>
                  ${locationBoost ? `<span class="boost-badge">+15% Same Location</span>` : ""}
                </div>
                <p class="candidate-desc">${found.description}</p>
                <div class="candidate-meta">
                  <span>📍 ${found.location}</span>
                  <span>🏷️ ${found.category}</span>
                </div>
              </div>
            </div>

            <div class="candidate-right">
              <div class="confidence-header">
                <span>Match Confidence</span>
                <strong style="color:${score >= 45 ? "#fbbf24" : "#cbd5e1"}">${score}%</strong>
              </div>
              <div class="confidence-bar-bg">
                <div class="confidence-bar-fill" style="width:${score}%; background:${barColor};"></div>
              </div>
              <small class="token-label">MATCHING KEYWORDS:</small>
              <div class="token-list">${tokenPills}</div>
              <button
                type="button"
                class="verify-btn"
                data-found-id="${found.id}"
                ${isResolved ? "disabled" : ""}
              >
                ${isResolved ? "✓ Match Resolved" : "🛡️ Verify & Claim Match"}
              </button>
            </div>
          </article>
        `;
            })
            .join("");

        candidatesList.querySelectorAll(".verify-btn").forEach((btn) => {
            btn.addEventListener("click", () => openClaimModal(lostItem, btn.dataset.foundId));
        });
    }

    function openClaimModal(lostItem, foundId) {
        const foundItem = items.find((i) => i.id === foundId);
        if (!foundItem) return;

        pendingClaim = { lostId: lostItem.id, foundId: foundItem.id };
        document.getElementById("claim-compare-body").innerHTML = `
      <div class="claim-box">
        <small style="color:#818cf8;">LOST REPORT (${lostItem.id})</small>
        <p style="margin:6px 0;"><strong>${lostItem.title}</strong></p>
        <p style="color:#94a3b8;">📍 ${lostItem.location}</p>
      </div>
      <div class="claim-box">
        <small style="color:#34d399;">FOUND REPORT (${foundItem.id})</small>
        <p style="margin:6px 0;"><strong>${foundItem.title}</strong></p>
        <p style="color:#94a3b8;">📍 ${foundItem.location}</p>
      </div>
    `;
        document.getElementById("claim-modal-backdrop").classList.add("open");
    }

    document.getElementById("cancel-claim-btn")?.addEventListener("click", () => {
        document.getElementById("claim-modal-backdrop").classList.remove("open");
        pendingClaim = null;
    });

    document.getElementById("confirm-claim-btn")?.addEventListener("click", () => {
        if (!pendingClaim) return;
        items.forEach((item) => {
            if (item.id === pendingClaim.lostId || item.id === pendingClaim.foundId) {
                item.status = "resolved";
            }
        });
        localStorage.setItem("campus_finder_items", JSON.stringify(items));
        document.getElementById("claim-modal-backdrop").classList.remove("open");
        pendingClaim = null;
        renderLostSelectors();
        renderCandidates();
    });

    document.getElementById("hide-zero-toggle")?.addEventListener("change", renderCandidates);

    renderLostSelectors();
    renderCandidates();
});