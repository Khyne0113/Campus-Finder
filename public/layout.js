document.addEventListener('DOMContentLoaded', async () => {
    // Enforce @csucc.edu.ph institutional session on all protected portal pages
    const userSession = JSON.parse(localStorage.getItem('campus_finder_user') || 'null');
    if (!userSession || !userSession.email || !userSession.email.endsWith('@csucc.edu.ph')) {
        window.location.href = 'login.html';
        return;
    }

    const slot = document.getElementById('navbar-slot');
    if (slot) {
        try {
            const response = await fetch('./navbar.html');
            if (response.ok) {
                slot.innerHTML = await response.text();
            } else {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
        } catch (err) {
            console.warn("Fetch failed (likely due to file:// protocol). Using inline navbar fallback.");
            slot.innerHTML = `
            <header class="app-shell">
                <div class="navbar">
                    <div class="nav-container">
                        <a href="index.html" class="brand">
                            <div class="brand-logo" aria-hidden="true">
                                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0b101d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
                                    <path d="M20 3v4" /><path d="M22 5h-4" />
                                </svg>
                            </div>
                            <div class="brand-text">
                                <div class="brand-title-row">
                                    <h1>Campus Finder</h1>
                                    <span class="ml-badge">ML Powered</span>
                                </div>
                                <p>NLP Item Classification &amp; Similarity Engine</p>
                            </div>
                        </a>
                        <nav class="nav-menu" aria-label="Primary Navigation">
                            <a href="index.html" class="nav-btn"><span>Item Portal</span></a>
                            <a href="reportItem.html" class="nav-btn"><span>Report Item</span></a>
                            <a href="myreports.html" class="nav-btn muted-btn"><span>My Report</span></a>
                            <button type="button" id="openNotificationsBtn" class="nav-btn muted-btn" title="In-System Notifications">
                                <span>Notifications</span>
                                <span id="nav-notif-badge" style="display:none; background:#f43f5e; color:#fff; font-size:0.68rem; font-weight:800; padding:1px 6px; border-radius:999px; margin-left:4px;">0</span>
                            </button>
                            <button type="button" id="logoutBtn" class="nav-btn muted-btn">
                                <span id="navUserEmail">Sign Out</span>
                            </button>
                        </nav>
                    </div>
                </div>
                <section class="stats-grid" aria-label="System Metrics">
                    <div class="stat-card">
                        <div class="stat-info">
                            <span class="stat-label">TOTAL RECORDS</span>
                            <div class="stat-value-row"><span class="stat-num white">0</span><span class="stat-sub">(0 Lost / 0 Found)</span></div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-info">
                            <span class="stat-label">UNCLAIMED FOUND</span>
                            <div class="stat-value-row"><span class="stat-num emerald">0</span><span class="stat-sub">Ready to Claim</span></div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-info">
                            <span class="stat-label">ACTIVE MATCHES</span>
                            <div class="stat-value-row"><span class="stat-num amber">0</span><span class="stat-sub">Candidates</span></div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-info">
                            <span class="stat-label">RECOVERY RATE</span>
                            <div class="stat-value-row"><span class="stat-num blue">0%</span><span class="stat-sub">Active Portal</span></div>
                        </div>
                    </div>
                </section>
            </header>`;
        }
    }

    // Auto-inject Notifications button into .nav-menu if navbar.html doesn't include it yet
    const navMenuContainer = document.querySelector('.nav-menu');
    if (navMenuContainer && !document.getElementById('openNotificationsBtn')) {
        const notifBtn = document.createElement('button');
        notifBtn.type = 'button';
        notifBtn.id = 'openNotificationsBtn';
        notifBtn.className = 'nav-btn muted-btn';
        notifBtn.title = 'In-System Notifications';
        notifBtn.innerHTML = `
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
            <span>Notifications</span>
            <span id="nav-notif-badge" style="display:none; background:#f43f5e; color:#fff; font-size:0.68rem; font-weight:800; padding:1px 6px; border-radius:999px; margin-left:4px;">0</span>
        `;
        const logoutEl = navMenuContainer.querySelector('#logoutBtn');
        if (logoutEl) {
            navMenuContainer.insertBefore(notifBtn, logoutEl);
        } else {
            navMenuContainer.appendChild(notifBtn);
        }
    }

    const navUserLabel = slot ? slot.querySelector('#navUserEmail') : document.querySelector('#navUserEmail');
    if (navUserLabel && userSession) {
        navUserLabel.textContent = `Sign Out (${userSession.email.split('@')[0]})`;
    }

    const logoutBtn = slot ? slot.querySelector('#logoutBtn') : document.querySelector('#logoutBtn');
    if (logoutBtn && !document.getElementById('logoutConfirmModal')) {
        const logoutModal = document.createElement('div');
        logoutModal.id = 'logoutConfirmModal';
        logoutModal.setAttribute('aria-hidden', 'true');
        logoutModal.style.cssText =
            'position:fixed; inset:0; background:rgba(5,8,17,0.82); backdrop-filter:blur(4px); display:none; align-items:center; justify-content:center; z-index:2000; padding:20px;';

        logoutModal.innerHTML = `
            <div role="dialog" aria-modal="true" aria-labelledby="logoutModalTitle" style="background:#111827; border:1px solid rgba(255,255,255,0.12); border-radius:16px; max-width:390px; width:100%; padding:24px; box-shadow:0 24px 48px rgba(0,0,0,0.55); font-family:inherit;">
                <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px;">
                    <div style="width:38px; height:38px; border-radius:10px; background:rgba(244,63,94,0.14); border:1px solid rgba(244,63,94,0.3); color:#fb7185; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                            <polyline points="16 17 21 12 16 7"/>
                            <line x1="21" x2="9" y1="12" y2="12"/>
                        </svg>
                    </div>
                    <div>
                        <h3 id="logoutModalTitle" style="font-size:1.05rem; font-weight:800; color:#ffffff; margin:0;">Sign Out of Campus Finder?</h3>
                        <span style="font-size:0.75rem; color:#94a3b8;">${userSession.email}</span>
                    </div>
                </div>
                <p style="font-size:0.83rem; color:#cbd5e1; line-height:1.5; margin:0 0 20px;">
                    You will need to verify a new 6-digit PIN via your <strong>@csucc.edu.ph</strong> email to sign back in.
                </p>
                <div style="display:flex; justify-content:flex-end; gap:10px;">
                    <button type="button" id="cancelLogoutBtn" style="padding:9px 16px; border-radius:10px; background:#1e293b; border:1px solid rgba(255,255,255,0.1); color:#e2e8f0; font-family:inherit; font-size:0.82rem; font-weight:600; cursor:pointer;">
                        Cancel
                    </button>
                    <button type="button" id="confirmLogoutBtn" style="padding:9px 16px; border-radius:10px; background:#e11d48; border:1px solid rgba(251,113,133,0.4); color:#ffffff; font-family:inherit; font-size:0.82rem; font-weight:700; cursor:pointer;">
                        Yes, Sign Out
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(logoutModal);

        const openLogoutModal = () => {
            logoutModal.style.display = 'flex';
            logoutModal.setAttribute('aria-hidden', 'false');
        };

        const closeLogoutModal = () => {
            logoutModal.style.display = 'none';
            logoutModal.setAttribute('aria-hidden', 'true');
        };

        logoutBtn.addEventListener('click', openLogoutModal);
        logoutModal.querySelector('#cancelLogoutBtn').addEventListener('click', closeLogoutModal);
        logoutModal.addEventListener('click', (e) => {
            if (e.target === logoutModal) closeLogoutModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && logoutModal.style.display === 'flex') {
                closeLogoutModal();
            }
        });

        logoutModal.querySelector('#confirmLogoutBtn').addEventListener('click', () => {
            localStorage.removeItem('campus_finder_user');
            window.location.href = 'login.html';
        });
    }

    initSystemNotificationView(userSession);

    const currentPage = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();

    if (currentPage !== 'index.html') {
        const statsGrid = slot ? slot.querySelector('.stats-grid') : document.querySelector('.stats-grid');
        if (statsGrid) statsGrid.remove();
    } else {
        if (typeof window.syncCampusMetrics === 'function') {
            window.syncCampusMetrics();
        }
    }

    const slotEl = slot || document;
    if (slotEl.dataset && slotEl.dataset.hideMetrics === 'true') {
        const statsGrid = document.querySelector('.stats-grid');
        if (statsGrid) statsGrid.remove();
    }

    // Fixed-width navbar buttons + sliding blue indicator
    if (navMenuContainer) {
        navMenuContainer.style.position = 'relative';
        navMenuContainer.style.display = 'flex';
        navMenuContainer.style.alignItems = 'center';
        navMenuContainer.style.gap = '8px';
        navMenuContainer.style.paddingBottom = '5px';

        let activeNavEl = null;
        const navItems = Array.from(navMenuContainer.querySelectorAll('.nav-btn'));

        navItems.forEach((link) => {
            const isLogout = link.id === 'logoutBtn';

            if (isLogout) {
                link.style.flex = '0 0 auto';
                link.style.width = 'auto';
                link.style.minWidth = '0';
                link.style.maxWidth = 'none';
                link.style.padding = '0 14px';
                link.style.overflow = 'visible';
                link.style.textOverflow = 'clip';
            } else {
                const fixedWidth = '134px';
                link.style.flex = `0 0 ${fixedWidth}`;
                link.style.width = fixedWidth;
                link.style.minWidth = fixedWidth;
                link.style.maxWidth = fixedWidth;
                link.style.padding = '0 10px';
                link.style.overflow = 'hidden';
                link.style.textOverflow = 'ellipsis';
            }

            link.style.height = '38px';
            link.style.display = 'inline-flex';
            link.style.alignItems = 'center';
            link.style.justifyContent = 'center';
            link.style.gap = '6px';
            link.style.whiteSpace = 'nowrap';
            link.style.boxSizing = 'border-box';
            link.style.position = 'relative';
            link.style.zIndex = '1';

            const href = (link.getAttribute('href') || '').toLowerCase();
            if (href === currentPage) {
                link.classList.add('active');
                link.classList.remove('muted-btn');
                activeNavEl = link;
            }
        });

        let indicator = navMenuContainer.querySelector('.nav-slide-indicator');
        if (!indicator) {
            indicator = document.createElement('span');
            indicator.className = 'nav-slide-indicator';
            indicator.setAttribute('aria-hidden', 'true');
            indicator.style.cssText =
                'position:absolute; bottom:0; left:0; height:3px; width:0px; border-radius:999px; background:#3b82f6; box-shadow:0 0 10px rgba(59,130,246,0.75); pointer-events:none; transition:transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), width 0.28s cubic-bezier(0.22, 1, 0.36, 1); z-index:2;';
            navMenuContainer.appendChild(indicator);
        }

        const moveIndicatorTo = (targetEl, instant = false) => {
            if (!targetEl || !indicator) return;
            const menuRect = navMenuContainer.getBoundingClientRect();
            const targetRect = targetEl.getBoundingClientRect();
            const offsetLeft = targetRect.left - menuRect.left + navMenuContainer.scrollLeft;
            const barWidth = Math.max(24, targetRect.width - 18);
            const centeredLeft = offsetLeft + (targetRect.width - barWidth) / 2;

            if (instant) {
                indicator.style.transition = 'none';
            }
            indicator.style.width = `${barWidth}px`;
            indicator.style.transform = `translateX(${centeredLeft}px)`;

            if (instant) {
                indicator.getBoundingClientRect();
                indicator.style.transition =
                    'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), width 0.28s cubic-bezier(0.22, 1, 0.36, 1)';
            }
        };

        requestAnimationFrame(() => {
            moveIndicatorTo(activeNavEl || navItems[0], true);
        });

        navItems.forEach((btn) => {
            btn.addEventListener('mouseenter', () => moveIndicatorTo(btn, false));
            btn.addEventListener('focus', () => moveIndicatorTo(btn, false));

            if (btn.tagName === 'A' && btn.getAttribute('href')) {
                btn.addEventListener('click', (e) => {
                    const href = btn.getAttribute('href');
                    if (
                        e.metaKey || e.ctrlKey || e.shiftKey || e.altKey ||
                        href.startsWith('#') || btn.target === '_blank'
                    ) {
                        return;
                    }

                    const targetPage = href.split('/').pop().toLowerCase();
                    if (targetPage === currentPage) return;

                    e.preventDefault();
                    activeNavEl = btn;
                    navItems.forEach((el) => el.classList.remove('active'));
                    btn.classList.add('active');
                    moveIndicatorTo(btn, false);

                    setTimeout(() => {
                        window.location.href = href;
                    }, 180);
                });
            }
        });

        navMenuContainer.addEventListener('mouseleave', () => {
            moveIndicatorTo(activeNavEl || navItems[0], false);
        });

        window.addEventListener('resize', () => {
            moveIndicatorTo(activeNavEl || navItems[0], true);
        });
    }

    // Sync notifications and 10-hour timers across all views and browser tabs
    window.addEventListener('storage', () => {
        if (typeof window.refreshSystemNotifications === 'function') {
            window.refreshSystemNotifications();
        }
        if (typeof window.checkOwnerUnreturnedNotifications === 'function') {
            window.checkOwnerUnreturnedNotifications();
        }
    });

    if (typeof window.checkOwnerUnreturnedNotifications === 'function') {
        setTimeout(() => window.checkOwnerUnreturnedNotifications(), 200);
        setInterval(() => {
            window.checkOwnerUnreturnedNotifications();
            if (typeof window.refreshSystemNotifications === 'function') {
                window.refreshSystemNotifications();
            }
        }, 5000);
    }
});

// --- Per-User Storage Helpers (Isolated per individual @csucc.edu.ph account) ---
const REMINDER_CYCLE_MS = 10 * 60 * 60 * 1000; // 10 hours

function getUserCyclesKey(email) {
    return `campus_finder_owner_cycles_${(email || '').toLowerCase()}`;
}

function getUserReadNotifsKey(email) {
    return `campus_finder_read_notifications_${(email || '').toLowerCase()}`;
}

function getUserCycles(email) {
    if (!email) return {};
    return JSON.parse(localStorage.getItem(getUserCyclesKey(email))) || {};
}

function saveUserCycles(email, cycles) {
    if (!email) return;
    localStorage.setItem(getUserCyclesKey(email), JSON.stringify(cycles));
}

function getUserReadIds(email) {
    if (!email) return new Set();
    return new Set(JSON.parse(localStorage.getItem(getUserReadNotifsKey(email))) || []);
}

function saveUserReadIds(email, readSet) {
    if (!email) return;
    localStorage.setItem(getUserReadNotifsKey(email), JSON.stringify(Array.from(readSet)));
}

function formatRemainingTime(ms) {
    const clamped = Math.max(0, ms);
    const totalMinutes = Math.ceil(clamped / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours > 0) return `${hours}h ${minutes}m left`;
    return `${minutes}m left`;
}

function formatNotifTime(ts) {
    const d = ts ? new Date(ts) : new Date();
    if (isNaN(d.getTime())) return 'Just now';
    return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

async function markItemAsReturnedInSystem(item, upperKey, currentEmail) {
    const timestamp = new Date().toISOString();
    const updatePayload = {
        status: "returned",
        returned_at: timestamp,
        resolved_note: "Marked as returned via in-system 10-hour notification."
    };

    if (window.supabaseClient && item?.id) {
        try {
            await window.supabaseClient.from("items").update(updatePayload).eq("id", item.id);
        } catch (e) {
            console.warn("Supabase return update failed:", e);
        }
    }

    const resolvedOverrides = JSON.parse(localStorage.getItem("campus_finder_resolved_overrides")) || {};
    resolvedOverrides[upperKey] = updatePayload;
    localStorage.setItem("campus_finder_resolved_overrides", JSON.stringify(resolvedOverrides));

    const cycles = getUserCycles(currentEmail);
    delete cycles[upperKey];
    saveUserCycles(currentEmail, cycles);

    location.reload();
}

function resetItemTenHourCycleInSystem(item, upperKey, currentEmail) {
    const cycles = getUserCycles(currentEmail);
    cycles[upperKey] = {
        itemId: item.id,
        title: item.title || "Reported Item",
        ownerEmail: item.user_email,
        cycleStartMs: Date.now()
    };
    saveUserCycles(currentEmail, cycles);

    if (typeof window.refreshSystemNotifications === "function") {
        window.refreshSystemNotifications();
    }
}

// --- Individual User In-System Notification Collector ---
async function collectAllNotifications(userSession) {
    const notifications = [];
    if (!userSession || !userSession.email) return notifications;

    const currentEmail = userSession.email.toLowerCase();
    const supabase = window.supabaseClient;
    const overrides = JSON.parse(localStorage.getItem('campus_finder_resolved_overrides')) || {};
    const cycles = getUserCycles(currentEmail);
    const readIds = getUserReadIds(currentEmail);

    let allItems = [];
    if (supabase) {
        try {
            const { data, error } = await supabase
                .from('items')
                .select('*')
                .order('created_at', { ascending: false });
            if (!error && data) allItems = [...data];
        } catch (err) {
            console.warn('Notification items lookup offline:', err);
        }
    }

    const localItems = JSON.parse(localStorage.getItem('campus_finder_items')) || [];
    const itemMap = new Map();
    [...allItems, ...localItems].forEach((item) => {
        if (!item || !item.id) return;
        const key = item.id.toUpperCase();
        const merged = overrides[key] ? { ...item, ...overrides[key] } : item;
        itemMap.set(key, merged);
    });

    const now = Date.now();

    // 1. Individual User's Own Reported Items (10-Hour Unreturned Check + Return Confirmation)
    itemMap.forEach((item, key) => {
        if ((item.user_email || '').toLowerCase() !== currentEmail) return;
        const st = (item.status || '').toLowerCase();
        const isClosed = st === 'resolved' || st === 'returned' || st === 'handed_over';

        if (isClosed) {
            const id = `NOTIF_CLOSED_${currentEmail}_${key}_${st}`;
            const ts = item.returned_at
                ? new Date(item.returned_at).getTime()
                : (item.created_at ? new Date(item.created_at).getTime() : now);
            notifications.push({
                id,
                filterGroup: 'returned',
                key,
                item,
                isDue: false,
                unread: !readIds.has(id),
                badge: 'Returned',
                badgeColor: '#10b981',
                title: `Returned: "${item.title}" (${item.id})`,
                message: item.resolved_note || 'Marked as returned and removed from your active 10-hour reminder cycle.',
                timestamp: isNaN(ts) ? now : ts,
                actionType: 'myreports',
                actionLabel: 'My Reports →'
            });
            return;
        }

        const cycle = cycles[key];
        const baseMs = cycle?.cycleStartMs || (item.created_at ? new Date(item.created_at).getTime() : now);
        const startMs = isNaN(baseMs) ? now : baseMs;
        const elapsed = now - startMs;
        const isDue = elapsed >= REMINDER_CYCLE_MS;
        const id = `NOTIF_10H_${currentEmail}_${key}_${isDue ? 'DUE' : 'TIMER'}`;

        notifications.push({
            id,
            filterGroup: isDue ? 'due' : 'active',
            key,
            item,
            isDue,
            unread: isDue && !readIds.has(id),
            badge: isDue ? '10h Unreturned Alert' : formatRemainingTime(REMINDER_CYCLE_MS - elapsed),
            badgeColor: isDue ? '#fbbf24' : '#818cf8',
            title: isDue
                ? `10-Hour Unreturned Alert: "${item.title}" (${item.id})`
                : `10-Hour Tracker: "${item.title}" (${item.id})`,
            message: isDue
                ? 'Your reported item has been unreturned for 10 hours. Is it returned or not?'
                : `Active unreturned item tracker. Next 10-hour confirmation check in ${formatRemainingTime(REMINDER_CYCLE_MS - elapsed)}.`,
            timestamp: startMs,
            actionType: isDue ? 'return_choice' : 'myreports',
            actionLabel: isDue ? 'Return Choice' : 'My Reports →'
        });
    });

    // 2. Claim / Verification Item Requests Involving ONLY This Logged-In User
    let dbRequests = [];
    if (supabase) {
        try {
            const { data, error } = await supabase
                .from('verification_requests')
                .select('*')
                .order('created_at', { ascending: false });
            if (!error && data) dbRequests = data;
        } catch (err) {
            console.warn('Claim requests lookup offline:', err);
        }
    }

    const storedRequests = JSON.parse(localStorage.getItem('campus_finder_requests')) || [];
    const reqMap = new Map();
    [...dbRequests, ...storedRequests].forEach((req, idx) => {
        if (!req) return;
        const reqKey = req.id || `${req.item_id}_${req.sender_email}_${idx}`;
        reqMap.set(reqKey, req);
    });

    reqMap.forEach((req, reqKey) => {
        const upperItemId = (req.item_id || '').toUpperCase();
        const targetItem = itemMap.get(upperItemId);
        const isOwner = targetItem && (targetItem.user_email || '').toLowerCase() === currentEmail;
        const isSender = (req.sender_email || '').toLowerCase() === currentEmail;

        if (!isOwner && !isSender) return;

        const reqStatus = (req.status || 'pending').toLowerCase();
        const ts = req.created_at ? new Date(req.created_at).getTime() : now;
        const id = `NOTIF_CLAIM_${currentEmail}_${reqKey}_${reqStatus}`;
        const itemLabel = req.item_title || targetItem?.title || req.item_id;

        if (isOwner) {
            const isPending = reqStatus === 'pending';
            notifications.push({
                id,
                filterGroup: 'requests',
                key: upperItemId,
                item: targetItem,
                isDue: false,
                unread: isPending && !readIds.has(id),
                badge: isPending
                    ? 'Claim Request'
                    : (reqStatus === 'approved' ? 'Approved' : 'Declined'),
                badgeColor: isPending
                    ? '#34d399'
                    : (reqStatus === 'approved' ? '#10b981' : '#fb7185'),
                title: `Claim Request: "${itemLabel}" (${req.item_id})`,
                message: `${req.sender_name || req.sender_email} submitted proof: "${req.proof_text || 'See details in My Reports'}".`,
                timestamp: isNaN(ts) ? now : ts,
                actionType: 'myreports',
                actionLabel: isPending ? 'Review Request →' : 'View in My Reports →'
            });
        } else if (isSender) {
            const isResolvedUpdate = reqStatus === 'approved' || reqStatus === 'rejected';
            notifications.push({
                id,
                filterGroup: 'requests',
                key: upperItemId,
                item: targetItem,
                isDue: false,
                unread: isResolvedUpdate && !readIds.has(id),
                badge: reqStatus === 'approved'
                    ? 'Claim Approved'
                    : reqStatus === 'rejected'
                        ? 'Claim Declined'
                        : 'Request Sent',
                badgeColor: reqStatus === 'approved'
                    ? '#34d399'
                    : reqStatus === 'rejected'
                        ? '#fb7185'
                        : '#38bdf8',
                title: `Your Claim Request: "${itemLabel}" (${req.item_id})`,
                message: reqStatus === 'approved'
                    ? 'Your claim/verification request was approved! Open the item in the portal to view unlocked contact details.'
                    : reqStatus === 'rejected'
                        ? 'Your claim/verification request was declined by the reporter.'
                        : 'Your claim/verification request is awaiting review by the reporter.',
                timestamp: isNaN(ts) ? now : ts,
                actionType: 'portal',
                actionLabel: 'Open Portal →'
            });
        }
    });

    return notifications.sort((a, b) => {
        if (a.unread !== b.unread) return a.unread ? -1 : 1;
        return (b.timestamp || 0) - (a.timestamp || 0);
    });
}

function initSystemNotificationView(userSession) {
    const currentEmail = (userSession?.email || '').toLowerCase();
    let notifModal = document.getElementById('systemNotificationModal');
    if (!notifModal) {
        notifModal = document.createElement('div');
        notifModal.id = 'systemNotificationModal';
        notifModal.setAttribute('aria-hidden', 'true');
        document.body.appendChild(notifModal);
    }

    notifModal.style.cssText =
        'display:none; position:fixed; inset:0; width:100vw; height:100vh; background:rgba(5,8,17,0.86); backdrop-filter:blur(6px); align-items:center; justify-content:center; z-index:10050; padding:20px;';

    notifModal.innerHTML = `
        <div role="dialog" aria-modal="true" aria-labelledby="notifViewTitle" style="background:#111827; border:1px solid rgba(255,255,255,0.12); border-radius:18px; max-width:560px; width:100%; max-height:85vh; display:flex; flex-direction:column; padding:22px; box-shadow:0 24px 60px rgba(0,0,0,0.75); position:relative; z-index:10051; font-family:Inter,sans-serif; color:#fff;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:14px;">
                <div>
                    <h2 id="notifViewTitle" style="font-size:1.12rem; font-weight:800; color:#fff; margin:0;">🔔 System Notifications</h2>
                    <p style="font-size:0.78rem; color:#94a3b8; margin:4px 0 0;">Account: <strong style="color:#cbd5e1;">${userSession.email}</strong> • Personal 10-hour alerts &amp; claim requests.</p>
                </div>
                <button type="button" id="closeNotificationsModalBtn" aria-label="Close notifications" style="background:transparent; border:none; color:#94a3b8; font-size:1.5rem; cursor:pointer; line-height:1; padding:2px 6px;">&times;</button>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:14px; padding-bottom:10px; border-bottom:1px solid rgba(255,255,255,0.08);">
                <div id="notifFilterTabs" style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button type="button" data-notif-filter="all" style="background:#4f46e5; color:#fff; border:none; border-radius:8px; padding:6px 11px; font-size:0.76rem; font-weight:700; cursor:pointer;">All</button>
                    <button type="button" data-notif-filter="requests" style="background:#1e293b; color:#cbd5e1; border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:6px 11px; font-size:0.76rem; font-weight:600; cursor:pointer;">Claim Requests</button>
                    <button type="button" data-notif-filter="due" style="background:#1e293b; color:#cbd5e1; border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:6px 11px; font-size:0.76rem; font-weight:600; cursor:pointer;">10h Due</button>
                    <button type="button" data-notif-filter="active" style="background:#1e293b; color:#cbd5e1; border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:6px 11px; font-size:0.76rem; font-weight:600; cursor:pointer;">Active Timers</button>
                    <button type="button" data-notif-filter="returned" style="background:#1e293b; color:#cbd5e1; border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:6px 11px; font-size:0.76rem; font-weight:600; cursor:pointer;">Returned</button>
                </div>
                <button type="button" id="markAllNotifsReadBtn" style="background:transparent; border:1px solid rgba(129,140,248,0.35); color:#a5b4fc; border-radius:8px; padding:5px 10px; font-size:0.74rem; font-weight:600; cursor:pointer;">Mark all read</button>
            </div>

            <div id="systemNotifListContainer" style="display:flex; flex-direction:column; gap:10px; overflow-y:auto; padding-right:4px; flex:1;">
                <!-- Notifications rendered here -->
            </div>
        </div>
    `;

    const listContainer = document.getElementById('systemNotifListContainer');
    const markAllReadBtn = document.getElementById('markAllNotifsReadBtn');
    const filterButtons = notifModal.querySelectorAll('[data-notif-filter]');

    let activeFilter = 'all';
    let cachedNotifications = [];

    function renderNotificationView() {
        if (!listContainer) return;

        const filtered = activeFilter === 'all'
            ? cachedNotifications
            : cachedNotifications.filter((n) => n.filterGroup === activeFilter);

        if (filtered.length === 0) {
            listContainer.innerHTML = `
                <div style="background:#0b101d; border:1px dashed rgba(255,255,255,0.12); border-radius:12px; padding:24px; text-align:center; color:#94a3b8; font-size:0.84rem;">
                    No notifications for your account in this filter.
                </div>
            `;
            return;
        }

        listContainer.innerHTML = filtered.map((n) => `
            <div style="background:#0b101d; border:1px solid ${n.unread ? 'rgba(251,191,36,0.45)' : 'rgba(255,255,255,0.08)'}; border-left:3px solid ${n.badgeColor}; border-radius:12px; padding:13px 15px;">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:5px;">
                    <strong style="font-size:0.87rem; color:#f8fafc;">${n.title}</strong>
                    <span style="font-size:0.7rem; font-weight:700; color:${n.badgeColor}; background:rgba(255,255,255,0.04); padding:2px 8px; border-radius:999px; white-space:nowrap;">${n.badge}</span>
                </div>
                <p style="font-size:0.8rem; color:#cbd5e1; margin:0 0 10px; line-height:1.45;">${n.message}</p>
                <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                    <span style="font-size:0.72rem; color:#64748b;">${formatNotifTime(n.timestamp)}</span>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        ${n.actionType === 'return_choice' ? `
                            <button type="button" data-mark-returned="${n.id}" style="background:#10b981; border:none; color:#fff; border-radius:8px; padding:5px 11px; font-size:0.75rem; font-weight:700; cursor:pointer;">✓ Mark as Returned</button>
                            <button type="button" data-mark-not-returned="${n.id}" style="background:#1e293b; border:1px solid rgba(255,255,255,0.16); color:#e2e8f0; border-radius:8px; padding:5px 11px; font-size:0.75rem; font-weight:600; cursor:pointer;">✕ Not Returned</button>
                        ` : `
                            <button type="button" data-notif-nav="${n.id}" style="background:#1e293b; border:1px solid rgba(129,140,248,0.35); color:#a5b4fc; border-radius:8px; padding:5px 11px; font-size:0.75rem; font-weight:600; cursor:pointer;">${n.actionLabel}</button>
                        `}
                    </div>
                </div>
            </div>
        `).join('');

        listContainer.querySelectorAll('[data-mark-returned]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const chosen = cachedNotifications.find((item) => item.id === btn.dataset.markReturned);
                if (!chosen) return;
                markNotificationRead(chosen.id);
                closeNotificationsView();
                await markItemAsReturnedInSystem(chosen.item, chosen.key, currentEmail);
            });
        });

        listContainer.querySelectorAll('[data-mark-not-returned]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const chosen = cachedNotifications.find((item) => item.id === btn.dataset.markNotReturned);
                if (!chosen) return;
                markNotificationRead(chosen.id);
                resetItemTenHourCycleInSystem(chosen.item, chosen.key, currentEmail);
            });
        });

        listContainer.querySelectorAll('[data-notif-nav]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const chosen = cachedNotifications.find((item) => item.id === btn.dataset.notifNav);
                if (chosen) markNotificationRead(chosen.id);
                if (chosen?.actionType === 'portal') {
                    window.location.href = 'index.html';
                } else {
                    window.location.href = 'myreports.html';
                }
            });
        });
    }

    function markNotificationRead(id) {
        const readIds = getUserReadIds(currentEmail);
        readIds.add(id);
        saveUserReadIds(currentEmail, readIds);
    }

    async function refreshNotificationsView() {
        cachedNotifications = await collectAllNotifications(userSession);
        const unreadCount = cachedNotifications.filter((n) => n.unread).length;
        const badgeEl = document.getElementById('nav-notif-badge');

        if (badgeEl) {
            badgeEl.textContent = unreadCount;
            badgeEl.style.display = unreadCount > 0 ? 'inline-block' : 'none';
        }

        renderNotificationView();
    }

    filterButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            activeFilter = btn.dataset.notifFilter;
            filterButtons.forEach((b) => {
                const isSelected = b.dataset.notifFilter === activeFilter;
                b.style.background = isSelected ? '#4f46e5' : '#1e293b';
                b.style.color = isSelected ? '#fff' : '#cbd5e1';
                b.style.border = isSelected ? 'none' : '1px solid rgba(255,255,255,0.08)';
            });
            renderNotificationView();
        });
    });

    if (markAllReadBtn) {
        markAllReadBtn.addEventListener('click', () => {
            const readIds = getUserReadIds(currentEmail);
            cachedNotifications.forEach((n) => readIds.add(n.id));
            saveUserReadIds(currentEmail, readIds);
            refreshNotificationsView();
        });
    }

    function openNotificationsView() {
        refreshNotificationsView();
        notifModal.style.setProperty('display', 'flex', 'important');
        notifModal.style.setProperty('visibility', 'visible', 'important');
        notifModal.style.setProperty('opacity', '1', 'important');
        notifModal.setAttribute('aria-hidden', 'false');
    }

    function closeNotificationsView() {
        notifModal.style.setProperty('display', 'none', 'important');
        notifModal.setAttribute('aria-hidden', 'true');
    }

    // Delegated click handler ensures opening works on myreports.html and all other pages
    document.addEventListener('click', (e) => {
        const trigger = e.target.closest('#openNotificationsBtn, [data-open-notifications]');
        if (trigger) {
            e.preventDefault();
            e.stopPropagation();
            openNotificationsView();
            return;
        }

        if (e.target.closest('#closeNotificationsModalBtn') || e.target === notifModal) {
            closeNotificationsView();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && notifModal.style.display === 'flex') {
            closeNotificationsView();
        }
    });

    window.openNotificationsView = openNotificationsView;
    window.refreshSystemNotifications = refreshNotificationsView;
    refreshNotificationsView();
}

// --- Dynamic Metrics Synchronization Function ---
window.syncCampusMetrics = async function (records) {
    let allItems = null;

    let supabaseData = [];
    const supabase = window.supabaseClient;
    if (supabase) {
        try {
            const { data, error } = await supabase.from("items").select("*");
            if (!error && data) supabaseData = data;
        } catch (e) {
            console.warn("Metrics sync offline:", e);
        }
    }
    const stored = JSON.parse(localStorage.getItem('campus_finder_items')) || [];
    const resolvedOverrides = JSON.parse(localStorage.getItem('campus_finder_resolved_overrides')) || {};

    const combined = [...supabaseData, ...stored].map(item => {
        const override = item?.id ? resolvedOverrides[item.id.toUpperCase()] : null;
        return override ? { ...item, ...override } : item;
    });

    const uniqueMap = new Map();
    combined.forEach(item => {
        if (item && item.id) uniqueMap.set(item.id.toUpperCase(), item);
    });
    allItems = Array.from(uniqueMap.values());

    const activePortalItems = allItems.filter(i => {
        const st = (i.status || "").toLowerCase();
        return st !== "resolved" && st !== "returned" && st !== "handed_over";
    });

    const displayItems = records || activePortalItems;
    const totalCount = displayItems.length;

    const lostCount = displayItems.filter(i => (i.type || "").toLowerCase() === "lost").length;
    const foundCount = displayItems.filter(i => (i.type || "").toLowerCase() === "found").length;

    const unclaimedFoundCount = displayItems.filter(i => (i.type || "").toLowerCase() === "found").length;
    const activeCount = displayItems.filter(i => (i.status || "").toLowerCase() !== "resolved" && (i.status || "").toLowerCase() !== "returned").length;

    let statsGrid = document.querySelector('.stats-grid');
    if (!statsGrid) {
        await new Promise(resolve => setTimeout(resolve, 50));
        statsGrid = document.querySelector('.stats-grid');
    }
    if (!statsGrid) return;

    const totalNum = statsGrid.querySelector('.stat-card:nth-child(1) .stat-num');
    const totalSub = statsGrid.querySelector('.stat-card:nth-child(1) .stat-sub');
    if (totalNum) totalNum.textContent = totalCount;
    if (totalSub) totalSub.textContent = `(${lostCount} Lost / ${foundCount} Found)`;

    const foundNum = statsGrid.querySelector('.stat-card:nth-child(2) .stat-num');
    if (foundNum) foundNum.textContent = unclaimedFoundCount;

    const matchNum = statsGrid.querySelector('.stat-card:nth-child(3) .stat-num');
    if (matchNum) matchNum.textContent = activeCount;

    const rateNum = statsGrid.querySelector('.stat-card:nth-child(4) .stat-num');
    const rateSub = statsGrid.querySelector('.stat-card:nth-child(4) .stat-sub');
    if (rateNum) rateNum.textContent = `${totalCount > 0 ? 100 : 0}%`;
    if (rateSub) rateSub.textContent = `Active Portal`;
};

// --- Per-User 10-Hour Unreturned Item Notification Cycle ---
window.registerOwnerReportCycle = function (item) {
    const userSession = JSON.parse(localStorage.getItem("campus_finder_user") || "null");
    const currentEmail = (userSession?.email || "").toLowerCase();
    if (!item || !item.id || !currentEmail) return;

    if ((item.user_email || "").toLowerCase() !== currentEmail) return;

    const st = (item.status || "").toLowerCase();
    if (st === "resolved" || st === "returned" || st === "handed_over") return;

    const cycles = getUserCycles(currentEmail);
    const key = item.id.toUpperCase();

    if (!cycles[key]) {
        const baseMs = item.created_at ? new Date(item.created_at).getTime() : Date.now();
        cycles[key] = {
            itemId: item.id,
            title: item.title || "Reported Item",
            ownerEmail: item.user_email,
            cycleStartMs: isNaN(baseMs) ? Date.now() : baseMs
        };
        saveUserCycles(currentEmail, cycles);
    }

    if (typeof window.refreshSystemNotifications === "function") {
        window.refreshSystemNotifications();
    }
};

window.checkOwnerUnreturnedNotifications = async function () {
    const userSession = JSON.parse(localStorage.getItem("campus_finder_user") || "null");
    if (!userSession || !userSession.email || !userSession.email.endsWith("@csucc.edu.ph")) return;
    if (document.getElementById("ownerReturnPromptModal")) return;

    const currentEmail = userSession.email.toLowerCase();
    const supabase = window.supabaseClient;
    const resolvedOverrides = JSON.parse(localStorage.getItem("campus_finder_resolved_overrides")) || {};
    const cycles = getUserCycles(currentEmail);

    let ownerItems = [];

    if (supabase) {
        try {
            const { data, error } = await supabase
                .from("items")
                .select("*")
                .eq("user_email", userSession.email);
            if (!error && data) {
                ownerItems = [...data];
            }
        } catch (err) {
            console.warn("Owner notification Supabase lookup offline:", err);
        }
    }

    const localItems = JSON.parse(localStorage.getItem("campus_finder_items")) || [];
    localItems.forEach((item) => {
        if ((item.user_email || "").toLowerCase() === currentEmail) {
            ownerItems.push(item);
        }
    });

    const uniqueOwnerMap = new Map();
    ownerItems.forEach((item) => {
        if (item && item.id && (item.user_email || "").toLowerCase() === currentEmail) {
            uniqueOwnerMap.set(item.id.toUpperCase(), item);
        }
    });

    const now = Date.now();

    for (const [key, rawItem] of uniqueOwnerMap.entries()) {
        const override = resolvedOverrides[key];
        const item = override ? { ...rawItem, ...override } : rawItem;
        const st = (item.status || "").toLowerCase();

        if (st === "resolved" || st === "returned" || st === "handed_over") {
            delete cycles[key];
            continue;
        }

        if (!cycles[key]) {
            const baseMs = item.created_at ? new Date(item.created_at).getTime() : now;
            cycles[key] = {
                itemId: item.id,
                title: item.title || "Reported Item",
                ownerEmail: item.user_email,
                cycleStartMs: isNaN(baseMs) ? now : baseMs
            };
        }

        const elapsed = now - cycles[key].cycleStartMs;
        if (elapsed >= REMINDER_CYCLE_MS) {
            saveUserCycles(currentEmail, cycles);
            showOwnerReturnNotificationModal(item, key);
            return;
        }
    }

    saveUserCycles(currentEmail, cycles);
};

function showOwnerReturnNotificationModal(item, upperKey) {
    if (document.getElementById("ownerReturnPromptModal")) return;

    const userSession = JSON.parse(localStorage.getItem("campus_finder_user") || "null");
    const currentEmail = (userSession?.email || "").toLowerCase();

    if (!currentEmail || (item.user_email || "").toLowerCase() !== currentEmail) return;

    const modal = document.createElement("div");
    modal.id = "ownerReturnPromptModal";
    modal.style.cssText =
        "position:fixed; inset:0; width:100vw; height:100vh; background:rgba(5,8,17,0.92); backdrop-filter:blur(8px); display:flex; align-items:center; justify-content:center; z-index:10100; padding:20px;";

    modal.innerHTML = `
        <div role="dialog" aria-modal="true" aria-labelledby="ownerReturnTitle" style="background:#111827; border:1px solid rgba(129,140,248,0.45); border-radius:18px; max-width:440px; width:100%; padding:26px; box-shadow:0 24px 60px rgba(0,0,0,0.85); font-family:Inter,sans-serif; color:#fff;">
            <div style="display:flex; align-items:center; gap:12px; margin-bottom:14px;">
                <div style="width:42px; height:42px; border-radius:12px; background:rgba(99,102,241,0.16); border:1px solid rgba(129,140,248,0.35); color:#818cf8; display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size:1.2rem;">
                    🔔
                </div>
                <div>
                    <span style="font-size:0.72rem; font-weight:800; color:#818cf8; text-transform:uppercase; letter-spacing:0.05em;">10-Hour Status Check • ${item.id}</span>
                    <h3 id="ownerReturnTitle" style="font-size:1.08rem; font-weight:800; color:#fff; margin:2px 0 0;">Is "${item.title}" Returned?</h3>
                </div>
            </div>
            <p style="font-size:0.84rem; color:#cbd5e1; line-height:1.55; margin:0 0 20px;">
                Your reported item <strong>${item.title}</strong> (<strong>${item.id}</strong>) has not been marked as returned after 10 hours. Please confirm its status:
            </p>
            <div style="display:flex; flex-direction:column; gap:10px;">
                <button type="button" id="confirmItemReturnedBtn" style="width:100%; padding:11px 16px; border-radius:10px; background:#10b981; border:none; color:#fff; font-size:0.86rem; font-weight:700; cursor:pointer;">
                    ✓ Mark as Returned
                </button>
                <button type="button" id="confirmItemNotReturnedBtn" style="width:100%; padding:11px 16px; border-radius:10px; background:#1e293b; border:1px solid rgba(255,255,255,0.14); color:#e2e8f0; font-size:0.84rem; font-weight:600; cursor:pointer;">
                    ✕ Not Returned
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector("#confirmItemReturnedBtn").onclick = async () => {
        modal.remove();
        await markItemAsReturnedInSystem(item, upperKey, currentEmail);
    };

    modal.querySelector("#confirmItemNotReturnedBtn").onclick = () => {
        resetItemTenHourCycleInSystem(item, upperKey, currentEmail);
        modal.remove();
    };
}