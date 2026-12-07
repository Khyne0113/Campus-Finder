document.addEventListener("DOMContentLoaded", async () => {
    const searchInput = document.querySelector(".search-input-wrap input");
    const selects = document.querySelectorAll(".filter-dropdowns select");
    const portalGrid = document.querySelector(".portal-grid");

    const typeSelect = selects[0];
    const categorySelect = selects[1];
    const statusSelect = selects[2];

    const supabase = window.supabaseClient;

    function formatRealtimeDate(timestamp) {
        const d = timestamp ? new Date(timestamp) : new Date();
        return d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        });
    }

    function formatRealtimeClock(timestamp) {
        const d = timestamp ? new Date(timestamp) : new Date();
        const clock = d.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });

        const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
        if (diffSec < 60) return `${clock} (Just now)`;
        if (diffSec < 3600) return `${clock} (${Math.floor(diffSec / 60)}m ago)`;
        if (diffSec < 86400) return `${clock} (${Math.floor(diffSec / 3600)}h ago)`;
        return clock;
    }

    async function fetchPortalItems() {
        let supabaseData = [];
        if (supabase) {
            const { data, error } = await supabase
                .from("items")
                .select("*")
                .not("status", "in", '("resolved","returned","handed_over")')
                .order("created_at", { ascending: false });

            if (!error && data) {
                supabaseData = data;
            }
        }

        const resolvedOverrides = JSON.parse(localStorage.getItem('campus_finder_resolved_overrides')) || {};
        const stored = JSON.parse(localStorage.getItem('campus_finder_items')) || [];

        const combined = [...supabaseData, ...stored].map(item => {
            const override = item?.id ? resolvedOverrides[item.id.toUpperCase()] : null;
            return override ? { ...item, ...override } : item;
        });

        const activeItems = combined.filter(item => {
            const st = (item.status || "").toLowerCase();
            return st !== "resolved" && st !== "returned" && st !== "handed_over";
        });

        const uniqueMap = new Map();
        activeItems.forEach(item => {
            if (item && item.id) {
                if (!item.image || item.image.trim() === "") {
                    item.image = "directory/home.png";
                }
                uniqueMap.set(item.id.toUpperCase(), item);
            }
        });

        return Array.from(uniqueMap.values());
    }

    let items = await fetchPortalItems();

    const emptyState = document.createElement("div");
    emptyState.style.cssText =
        "grid-column: 1 / -1; text-align: center; padding: 48px 20px; color: #8b98b0; font-size: 0.92rem; background: #111827; border: 1px dashed rgba(255,255,255,0.1); border-radius: 14px; display: none;";
    emptyState.textContent = "No items match your search or filter criteria.";
    if (portalGrid) portalGrid.appendChild(emptyState);

    function updateMetrics(records) {
        if (typeof window.syncCampusMetrics === "function") {
            window.syncCampusMetrics(records);
        }
    }

    if (typeof window.syncCampusMetrics === 'function') {
        window.syncCampusMetrics(items);
    }

    function renderCards(records) {
        if (!portalGrid) return;

        portalGrid.innerHTML = "";
        portalGrid.appendChild(emptyState);

        if (records.length === 0) {
            emptyState.style.display = "block";
            updateMetrics([]);
            return;
        }

        emptyState.style.display = "none";

        const activeUser = JSON.parse(localStorage.getItem("campus_finder_user") || "null");
        const currentEmail = (activeUser?.email || "").toLowerCase();

        records.forEach((item, index) => {
            if (currentEmail && (item.user_email || "").toLowerCase() === currentEmail) {
                if (typeof window.registerOwnerReportCycle === "function") {
                    window.registerOwnerReportCycle(item);
                }
            }

            const isLost = (item.type || "").toLowerCase() === "lost";
            const statusLabel = (item.status || "").toLowerCase() === "resolved" ? "Resolved" : "Active";
            const createdTs = item.created_at ? new Date(item.created_at).getTime() : Date.now();
            const displayDate = formatRealtimeDate(createdTs);
            const displayTime = formatRealtimeClock(createdTs);
            const itemImage = (item.image && item.image.trim() !== "") ? item.image : "directory/home.png";

            const maskedLocation = "Hidden";

            const article = document.createElement("article");
            article.className = "item-card";
            article.style.animationDelay = `${index * 0.05}s`;
            article.dataset.id = item.id;
            article.dataset.createdAt = createdTs;
            article.innerHTML = `
                <div class="card-media">
                    <img src="${itemImage}" alt="${item.title}" onerror="this.src='directory/home.png';">
                    <div class="card-badges-left">
                        <span class="pill-type ${isLost ? "pill-lost" : "pill-found"}">${isLost ? "Lost" : "Found"}</span>
                        <span class="pill-id">${item.id}</span>
                    </div>
                    <span class="pill-status">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="pointer-events:none;">
                            <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                        </svg>
                        ${statusLabel}
                    </span>
                </div>
                <div class="card-body">
                    <h2 class="card-title">${item.title}</h2>
                    <div class="card-tags">
                        <span class="cat-tag">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="pointer-events:none;">
                                <path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/>
                            </svg>
                            ${item.category || "General"}
                        </span>
                        <span class="ai-score">AI Score: 95%</span>
                    </div>
                    <p class="card-desc">${item.description || ""}</p>
                    <div class="card-meta">
                        <div class="meta-line">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2" style="pointer-events:none;">
                                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>
                            </svg>
                            <span>${maskedLocation}</span>
                        </div>
                        <div class="meta-line-split">
                            <span class="meta-date">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#818cf8" stroke-width="2" style="pointer-events:none;">
                                    <rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>
                                </svg>
                                ${displayDate}
                            </span>
                            <span class="meta-time" data-timestamp="${createdTs}">${displayTime}</span>
                        </div>
                    </div>
                    <div class="card-actions">
                        <button type="button" class="btn-card-secondary ${isLost ? "" : "full-width"}">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="pointer-events:none;">
                                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>
                            </svg>
                            View Details
                        </button>
                        ${isLost ? `
                        <button type="button" class="btn-card-match">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="pointer-events:none;">
                                <rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/>
                            </svg>
                            Match
                        </button>` : ""}
                    </div>
                </div>
            `;
            portalGrid.appendChild(article);
        });

        updateMetrics(records);
        attachCardListeners();

        if (typeof window.checkOwnerUnreturnedNotifications === "function") {
            window.checkOwnerUnreturnedNotifications();
        }
    }

    setInterval(() => {
        if (!portalGrid) return;
        portalGrid.querySelectorAll(".meta-time[data-timestamp]").forEach((el) => {
            const ts = Number(el.dataset.timestamp);
            if (ts) el.textContent = formatRealtimeClock(ts);
        });
    }, 30000);

    function filterCards() {
        const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
        const selectedType = typeSelect ? typeSelect.value.toLowerCase() : "all";
        const selectedCat = categorySelect ? categorySelect.value.toLowerCase() : "all";
        const selectedStatus = statusSelect ? statusSelect.value.toLowerCase() : "all";

        const filtered = items.filter((item) => {
            const title = (item.title || "").toLowerCase();
            const desc = (item.description || "").toLowerCase();
            const loc = (item.location || "").toLowerCase();
            const id = (item.id || "").toLowerCase();
            const cat = (item.category || "").toLowerCase();
            const type = (item.type || "").toLowerCase();
            const status = (item.status || "").toLowerCase();

            const matchesQuery = !query || title.includes(query) || desc.includes(query) || loc.includes(query) || id.includes(query) || cat.includes(query);
            const matchesType = selectedType.startsWith("all") || (selectedType.includes("lost") && type === "lost") || (selectedType.includes("found") && type === "found");
            const matchesCategory = selectedCat.startsWith("all") || cat.includes(selectedCat);
            const matchesStatus = selectedStatus.startsWith("all") || status.includes(selectedStatus) || (selectedStatus.includes("active") && (status === "open" || status === "active" || !status));

            return matchesQuery && matchesType && matchesCategory && matchesStatus;
        });

        renderCards(filtered);
    }

    if (searchInput) searchInput.addEventListener("input", filterCards);
    if (typeSelect) typeSelect.addEventListener("change", filterCards);
    if (categorySelect) categorySelect.addEventListener("change", filterCards);
    if (statusSelect) statusSelect.addEventListener("change", filterCards);

    const detailModal = document.getElementById("itemDetailModal");
    const closeModalBtns = [
        document.getElementById("closeItemModalBtn"),
        document.getElementById("modalCloseFooterBtn")
    ];

    let currentActiveItem = null;

    async function openItemModal(itemData) {
        if (!detailModal || !itemData) return;
        currentActiveItem = itemData;

        try {
            const modalType = document.getElementById("modalItemType");
            const isLost = (itemData.type || "").toLowerCase() === "lost";
            if (modalType) {
                modalType.textContent = isLost ? "Lost" : "Found";
                modalType.className = `pill-type ${isLost ? "pill-lost" : "pill-found"}`;
            }

            const modalIdEl = document.getElementById("modalItemId");
            if (modalIdEl) modalIdEl.textContent = itemData.id;

            const modalTitleEl = document.getElementById("modalItemTitle");
            if (modalTitleEl) modalTitleEl.textContent = itemData.title;

            const modalCatEl = document.getElementById("modalItemCategory");
            if (modalCatEl) modalCatEl.textContent = itemData.category || "General";

            const modalScoreEl = document.getElementById("modalItemScore");
            if (modalScoreEl) modalScoreEl.textContent = "AI Score: 95%";

            const modalDescEl = document.getElementById("modalItemDesc");
            if (modalDescEl) modalDescEl.textContent = itemData.description || "";

            const modalLocEl = document.getElementById("modalItemLocation");
            if (modalLocEl) {
                modalLocEl.textContent = "Hidden (CSUCC Campus Area)";
            }

            const createdTs = itemData.created_at ? new Date(itemData.created_at).getTime() : Date.now();
            const modalTimeEl = document.getElementById("modalItemDateTime");
            if (modalTimeEl) modalTimeEl.textContent = `${formatRealtimeDate(createdTs)} • ${formatRealtimeClock(createdTs)}`;

            const verifyDrawer = document.getElementById("modalVerifyDrawer");
            const statusBanner = document.getElementById("modalHandshakeStatus");
            const primaryBtn = document.getElementById("modalPrimaryActionBtn");
            const copyBtn = document.getElementById("copyReportIdBtn");
            const cancelVerifyBtn = document.getElementById("cancelVerifyBtn");
            const submitVerifyBtn = document.getElementById("submitVerifyBtn");
            const proofInput = document.getElementById("modalProofInput");
            const senderFbInput = document.getElementById("modalSenderFbInput");
            const senderPhoneInput = document.getElementById("modalSenderPhoneInput");

            if (verifyDrawer && statusBanner && primaryBtn && copyBtn) {
                verifyDrawer.style.display = "none";
                statusBanner.style.display = "none";
                if (proofInput) proofInput.value = "";
                if (senderFbInput) senderFbInput.value = "";
                if (senderPhoneInput) senderPhoneInput.value = "";

                const userSession = JSON.parse(localStorage.getItem("campus_finder_user") || "null");
                const currentEmail = userSession?.email || "student@csucc.edu.ph";

                const itemOwnerEmail = (itemData.user_email || "").toLowerCase();
                const isItemOwner = itemOwnerEmail === currentEmail.toLowerCase();

                const localRequests = JSON.parse(localStorage.getItem("campus_finder_requests")) || [];
                const alreadyRequestedLocally = localRequests.some(
                    req => req.item_id === itemData.id && req.sender_email === currentEmail
                );

                let alreadyRequestedInDb = false;
                if (supabase) {
                    const { data: existingReqs } = await supabase
                        .from("verification_requests")
                        .select("id")
                        .eq("item_id", itemData.id)
                        .eq("sender_email", currentEmail);

                    if (existingReqs && existingReqs.length > 0) {
                        alreadyRequestedInDb = true;
                    }
                }

                const hasAlreadyRequested = alreadyRequestedLocally || alreadyRequestedInDb;
                const currentStatus = (itemData.status || "").toLowerCase();
                const isClaimedOrResolved = currentStatus === "resolved" || currentStatus === "returned" || currentStatus === "handed_over" || currentStatus === "claimed" || currentStatus === "expired";

                if (isClaimedOrResolved) {
                    primaryBtn.style.display = "none";
                    statusBanner.style.display = "block";
                    statusBanner.style.background = "rgba(52, 211, 153, 0.15)";
                    statusBanner.style.border = "1px solid rgba(52, 211, 153, 0.4)";
                    statusBanner.style.color = "#34d399";
                    statusBanner.innerHTML = "✓ This item has already been successfully claimed / returned or expired.";
                } else if (isItemOwner) {
                    primaryBtn.style.display = "none";
                    statusBanner.style.display = "block";
                    statusBanner.style.background = "rgba(99, 102, 241, 0.15)";
                    statusBanner.style.border = "1px solid rgba(99, 102, 241, 0.4)";
                    statusBanner.style.color = "#818cf8";
                    statusBanner.innerHTML = "ℹ This is your reported item. You cannot claim your own post.";
                } else if (hasAlreadyRequested) {
                    primaryBtn.style.display = "none";
                    statusBanner.style.display = "block";
                    statusBanner.style.background = "rgba(99, 102, 241, 0.15)";
                    statusBanner.style.border = "1px solid rgba(99, 102, 241, 0.4)";
                    statusBanner.style.color = "#818cf8";
                    statusBanner.innerHTML = "✓ You have already submitted a verification request for this item.";
                } else {
                    primaryBtn.style.display = "";
                    primaryBtn.textContent = isLost ? "I Found This Item" : "Claim This Item";
                    primaryBtn.onclick = () => {
                        verifyDrawer.style.display = "flex";
                        primaryBtn.style.display = "none";
                    };
                }

                copyBtn.onclick = () => {
                    navigator.clipboard?.writeText(itemData.id);
                    copyBtn.textContent = "Copied!";
                    setTimeout(() => (copyBtn.textContent = "Copy ID"), 1500);
                };

                if (cancelVerifyBtn) {
                    cancelVerifyBtn.onclick = () => {
                        verifyDrawer.style.display = "none";
                        primaryBtn.style.display = "";
                    };
                }

                if (submitVerifyBtn) {
                    submitVerifyBtn.onclick = async () => {
                        const proofText = proofInput ? proofInput.value.trim() : "";
                        const senderFb = senderFbInput ? senderFbInput.value.trim() : "";
                        const senderPhone = senderPhoneInput ? senderPhoneInput.value.trim() : "";

                        if (!proofText) {
                            alert("Please provide identifying details as proof.");
                            return;
                        }

                        const senderName = userSession?.name || currentEmail.split("@")[0];

                        const requestPayload = {
                            item_id: itemData.id,
                            item_title: itemData.title,
                            sender_name: senderName,
                            sender_email: currentEmail,
                            proof_text: proofText,
                            sender_fb: senderFb,
                            sender_phone: senderPhone,
                            status: "pending"
                        };

                        if (supabase) {
                            await supabase.from("verification_requests").insert([requestPayload]);
                        }

                        const existingReqs = JSON.parse(localStorage.getItem("campus_finder_requests")) || [];
                        existingReqs.unshift({ id: "REQ-" + Date.now(), ...requestPayload, created_at: new Date().toISOString() });
                        localStorage.setItem("campus_finder_requests", JSON.stringify(existingReqs));

                        verifyDrawer.style.display = "none";
                        statusBanner.style.display = "block";
                        statusBanner.style.background = "rgba(16, 185, 129, 0.15)";
                        statusBanner.style.border = "1px solid rgba(16, 185, 129, 0.4)";
                        statusBanner.style.color = "#34d399";
                        statusBanner.innerHTML = "✓ Verification request submitted successfully!";
                    };
                }
            }

            detailModal.classList.add("open");
            detailModal.setAttribute("aria-hidden", "false");
        } catch (err) {
            console.error("Error opening item modal:", err);
        }
    }

    function closeItemModal() {
        if (!detailModal) return;
        detailModal.classList.remove("open");
        detailModal.setAttribute("aria-hidden", "true");
    }

    closeModalBtns.forEach((btn) => btn?.addEventListener("click", closeItemModal));

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && detailModal?.classList.contains("open")) {
            closeItemModal();
        }
    });

    function attachCardListeners() {
        if (!portalGrid) return;
        portalGrid.querySelectorAll(".item-card").forEach((card) => {
            const detailsBtn = card.querySelector(".btn-card-secondary");
            const matchBtn = card.querySelector(".btn-card-match");
            const itemId = card.dataset.id;

            if (detailsBtn && !detailsBtn.dataset.bound) {
                detailsBtn.dataset.bound = "true";
                detailsBtn.addEventListener("click", (e) => {
                    e.preventDefault();
                    const fullItem = items.find(i => i.id === itemId);
                    if (fullItem) openItemModal(fullItem);
                });
            }

            if (matchBtn && !matchBtn.dataset.bound) {
                matchBtn.dataset.bound = "true";
                matchBtn.addEventListener("click", (e) => {
                    e.preventDefault();
                    window.location.href = "ItemMatching.html";
                });
            }
        });
    }

    renderCards(items);
});