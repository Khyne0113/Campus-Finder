document.addEventListener("DOMContentLoaded", async () => {
    const feedEl = document.getElementById("archive-feed");
    if (!feedEl) return;

    const supabase = window.supabaseClient;
    const userSession = JSON.parse(localStorage.getItem("campus_finder_user") || "null");
    const currentLoginEmail = userSession?.email || "student@csucc.edu.ph";

    let isSelectionMode = false;
    let selectedItemIds = new Set();
    let archivedReports = [];

    async function fetchArchivedReports() {
        let dbData = [];
        if (supabase) {
            const { data, error } = await supabase
                .from("items")
                .select("*")
                .eq("user_email", currentLoginEmail)
                .in("status", ["returned", "resolved"])
                .order("created_at", { ascending: false });

            if (!error && data) dbData = data;
        }

        const resolvedOverrides = JSON.parse(localStorage.getItem('campus_finder_resolved_overrides')) || {};
        dbData = dbData.map(item => {
            const override = resolvedOverrides[item.id.toUpperCase()];
            return override ? { ...item, ...override } : item;
        });

        const stored = JSON.parse(localStorage.getItem('campus_finder_items')) || [];
        const storedArchived = stored.filter(i => {
            const st = (i.status || "").toLowerCase();
            return (st === "returned" || st === "resolved") && (i.user_email === currentLoginEmail);
        });

        const combined = [...dbData, ...storedArchived];
        const filteredArchived = combined.filter(i => {
            const st = (i.status || "").toLowerCase();
            return st === "returned" || st === "resolved";
        });

        const uniqueMap = new Map();
        filteredArchived.forEach(i => uniqueMap.set(i.id.toUpperCase(), i));
        return Array.from(uniqueMap.values());
    }

    async function loadAndRenderArchive() {
        archivedReports = await fetchArchivedReports();
        applySortingAndRender();
    }

    function applySortingAndRender() {
        const sortValue = document.getElementById("archive-sort-select")?.value || "newest";

        const sorted = [...archivedReports].sort((a, b) => {
            const timeA = new Date(a.created_at || 0).getTime();
            const timeB = new Date(b.created_at || 0).getTime();
            const titleA = (a.title || "").toLowerCase();
            const titleB = (b.title || "").toLowerCase();

            if (sortValue === "newest") return timeB - timeA;
            if (sortValue === "oldest") return timeA - timeB;
            if (sortValue === "title") return titleA.localeCompare(titleB);
            return 0;
        });

        renderArchive(sorted);
    }

    function renderArchive(reportsToRender) {
        if (!reportsToRender.length) {
            feedEl.innerHTML = `<div class="empty-box">No archived items found. Items marked as returned will appear here automatically.</div>`;
            return;
        }

        let htmlContent = "";
        reportsToRender.forEach((item) => {
            const createdDate = item.created_at ? new Date(item.created_at).toLocaleDateString() : "Recently";
            const isChecked = selectedItemIds.has(item.id);

            htmlContent += `
                <div class="archive-card-wrapper ${isSelectionMode ? 'selection-active' : ''}" data-wrapper-id="${item.id}">
                    <div class="checkbox-slot">
                        <input type="checkbox" class="archive-checkbox" data-id="${item.id}" ${isChecked ? 'checked' : ''} />
                    </div>
                    
                    <article class="report-card" data-view-id="${item.id}" data-item-id="${item.id}">
                        <div class="report-card-top">
                            <div class="report-title-group">
                                <span class="rep-code">${item.id}</span>
                                <h2>${item.title} (${item.type ? item.type.toUpperCase() : 'ITEM'})</h2>
                            </div>
                            <span class="status-badge badge-resolved" style="background: rgba(52, 211, 153, 0.15); color: #34d399; border: 1px solid rgba(52, 211, 153, 0.3);">Archived (Returned)</span>
                        </div>

                        <div class="report-meta">
                            <span>📍 ${item.location || "Campus Grounds"}</span>
                            <span class="dot-sep">&bull;</span>
                            <span>Category: ${item.category || "General"}</span>
                            <span class="dot-sep">&bull;</span>
                            <span style="color: #34d399;">Submitted: ${createdDate}</span>
                        </div>

                        <div class="status-note resolved-note" style="margin-top: 12px;">
                            ✓ ${item.resolvedNote || item.resolved_note || "Item successfully handed over to verified owner and securely archived."}
                        </div>
                    </article>
                </div>
            `;
        });

        feedEl.innerHTML = htmlContent;

        if (isSelectionMode) {
            feedEl.querySelectorAll(".archive-checkbox").forEach((chk) => {
                chk.addEventListener("change", (e) => {
                    const id = e.target.dataset.id;
                    if (e.target.checked) {
                        selectedItemIds.add(id);
                    } else {
                        selectedItemIds.delete(id);
                    }
                    updateDeleteButtonState();
                });
            });
        }

        // Card click behavior: toggle checkbox if in selection mode, else open view modal
        feedEl.querySelectorAll(".report-card").forEach((card) => {
            card.addEventListener("click", (e) => {
                const itemId = card.dataset.itemId;
                if (isSelectionMode) {
                    const checkbox = card.closest(".archive-card-wrapper").querySelector(".archive-checkbox");
                    if (checkbox) {
                        checkbox.checked = !checkbox.checked;
                        if (checkbox.checked) {
                            selectedItemIds.add(itemId);
                        } else {
                            selectedItemIds.delete(itemId);
                        }
                        updateDeleteButtonState();
                    }
                } else {
                    openViewItemModal(card.dataset.viewId);
                }
            });
        });
    }

    function updateDeleteButtonState() {
        const deleteBtn = document.getElementById("delete-selected-btn");
        const countSpan = document.getElementById("selected-count");
        if (deleteBtn && countSpan) {
            countSpan.textContent = selectedItemIds.size;
            deleteBtn.style.display = selectedItemIds.size > 0 ? "inline-flex" : "none";
        }
    }

    const toggleSelectBtn = document.getElementById("toggle-select-mode-btn");
    if (toggleSelectBtn) {
        toggleSelectBtn.onclick = () => {
            isSelectionMode = !isSelectionMode;
            selectedItemIds.clear();
            toggleSelectBtn.textContent = isSelectionMode ? "Cancel Selection" : "Select Items";
            toggleSelectBtn.style.background = isSelectionMode ? "rgba(99, 102, 241, 0.2)" : "rgba(255,255,255,0.06)";
            toggleSelectBtn.style.borderColor = isSelectionMode ? "rgba(99, 102, 241, 0.4)" : "rgba(255,255,255,0.12)";
            toggleSelectBtn.style.color = isSelectionMode ? "#818cf8" : "#e2e8f0";

            updateDeleteButtonState();
            applySortingAndRender();
        };
    }

    const deleteSelectedBtn = document.getElementById("delete-selected-btn");
    if (deleteSelectedBtn) {
        deleteSelectedBtn.onclick = () => {
            if (selectedItemIds.size === 0) return;

            showUiConfirmation(
                "Delete Archived Items?",
                `Are you sure you want to permanently delete ${selectedItemIds.size} selected item(s) from the archive? This action cannot be undone.`,
                async () => {
                    await executeBatchDeletion(Array.from(selectedItemIds));
                }
            );
        };
    }

    async function executeBatchDeletion(idsToDelete) {
        const targetCards = [];
        idsToDelete.forEach(id => {
            const wrapper = document.querySelector(`.archive-card-wrapper[data-wrapper-id="${id}"]`);
            if (wrapper) {
                const card = wrapper.querySelector(".report-card");
                if (card) targetCards.push(card);
            }
        });

        targetCards.forEach(card => void card.offsetWidth);
        targetCards.forEach(card => card.classList.add("deleting-slide-right"));

        await new Promise(resolve => setTimeout(resolve, 350));

        if (supabase) {
            await supabase.from("items").delete().in("id", idsToDelete);
        }

        let stored = JSON.parse(localStorage.getItem('campus_finder_items')) || [];
        stored = stored.filter(i => !idsToDelete.includes(i.id.toUpperCase()));
        localStorage.setItem('campus_finder_items', JSON.stringify(stored));

        const resolvedOverrides = JSON.parse(localStorage.getItem('campus_finder_resolved_overrides')) || {};
        idsToDelete.forEach(id => delete resolvedOverrides[id.toUpperCase()]);
        localStorage.setItem('campus_finder_resolved_overrides', JSON.stringify(resolvedOverrides));

        selectedItemIds.clear();
        isSelectionMode = false;
        const toggleSelectBtn = document.getElementById("toggle-select-mode-btn");
        if (toggleSelectBtn) {
            toggleSelectBtn.textContent = "Select Items";
            toggleSelectBtn.style.background = "rgba(255,255,255,0.06)";
            toggleSelectBtn.style.borderColor = "rgba(255,255,255,0.12)";
            toggleSelectBtn.style.color = "#e2e8f0";
        }
        updateDeleteButtonState();
        await loadAndRenderArchive();
    }

    document.getElementById("archive-sort-select")?.addEventListener("change", applySortingAndRender);

    function openViewItemModal(reportId) {
        const item = archivedReports.find((r) => r.id === reportId);
        if (!item) return;

        document.getElementById("view-modal-title").textContent = item.title;
        document.getElementById("view-modal-code").textContent = `Report ID: ${item.id} • Archived Record`;

        const imgSrc = item.image || "directory/home.png";
        const createdDate = item.created_at ? new Date(item.created_at).toLocaleString() : "Recently";

        document.getElementById("view-modal-body").innerHTML = `
            <div class="modal-img-frame">
                <img src="${imgSrc}" alt="${item.title}" class="item-detail-img" onerror="this.src='directory/home.png';" />
            </div>
            <div class="item-detail-row"><span>Category:</span><strong>${item.category || "General"}</strong></div>
            <div class="item-detail-row"><span>Location:</span><strong>📍 ${item.location || "Campus Grounds"}</strong></div>
            <div class="item-detail-row"><span>Status:</span><strong style="color: #34d399;">Archived / Returned</strong></div>
            <div class="item-detail-row"><span>Submitted On:</span><strong>${createdDate}</strong></div>
            <div style="margin-top: 6px;">
                <span style="font-size: 0.78rem; text-transform: uppercase; font-weight: 700; color: #94a3b8; display: block; margin-bottom: 4px;">Archived Note:</span>
                <p style="font-size: 0.86rem; color: #e2e8f0; background: #0b101d; padding: 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.06); line-height: 1.5;">
                    ${item.resolvedNote || item.resolved_note || "Successfully returned to verified owner."}
                </p>
            </div>
        `;

        document.getElementById("view-item-modal").classList.add("open");
    }

    const closeViewModal = () => document.getElementById("view-item-modal").classList.remove("open");
    document.getElementById("close-view-modal-btn")?.addEventListener("click", closeViewModal);
    document.getElementById("close-view-btn")?.addEventListener("click", closeViewModal);

    function showUiConfirmation(title, message, onConfirm) {
        let existing = document.getElementById("customUiConfirmModal");
        if (existing) existing.remove();

        const modal = document.createElement("div");
        modal.id = "customUiConfirmModal";
        modal.style.cssText = "position:fixed; inset:0; background:rgba(5,8,17,0.85); backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center; z-index:9999; padding:20px;";

        modal.innerHTML = `
            <div style="background:#111827; border:1px solid rgba(255,255,255,0.12); border-radius:16px; max-width:390px; width:100%; padding:24px; box-shadow:0 24px 48px rgba(0,0,0,0.55); font-family:Inter,sans-serif;">
                <h3 style="font-size:1.05rem; font-weight:800; color:#ffffff; margin:0 0 8px;">${title}</h3>
                <p style="font-size:0.84rem; color:#cbd5e1; line-height:1.5; margin:0 0 20px;">${message}</p>
                <div style="display:flex; justify-content:flex-end; gap:10px;">
                    <button type="button" id="uiCancelBtn" style="padding:9px 16px; border-radius:10px; background:#1e293b; border:1px solid rgba(255,255,255,0.1); color:#e2e8f0; font-weight:600; cursor:pointer;">Cancel</button>
                    <button type="button" id="uiConfirmBtn" style="padding:9px 16px; border-radius:10px; background:#f43f5e; border:1px solid rgba(244,63,94,0.4); color:#ffffff; font-weight:700; cursor:pointer;">Delete</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector("#uiCancelBtn").onclick = () => modal.remove();
        modal.querySelector("#uiConfirmBtn").onclick = () => {
            modal.remove();
            if (typeof onConfirm === "function") onConfirm();
        };
        modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    }

    await loadAndRenderArchive();
});