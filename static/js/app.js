document.addEventListener("DOMContentLoaded", () => {
    const tickerInput = document.getElementById("tickerInput");
    const addBtn = document.getElementById("addBtn");
    const clearAllBtn = document.getElementById("clearAllBtn");
    const tickerList = document.getElementById("tickerList");
    const tickerCount = document.getElementById("tickerCount");
    const analyzeBtn = document.getElementById("analyzeBtn");
    const loadingSection = document.getElementById("loadingSection");
    const loadingText = document.getElementById("loadingText");
    const progressFill = document.getElementById("progressFill");
    const resultsSection = document.getElementById("resultsSection");
    const allStocksOverview = document.getElementById("allStocksOverview");
    const analysisResults = document.getElementById("analysisResults");
    const errorSection = document.getElementById("errorSection");
    const errorText = document.getElementById("errorText");

    // Settings elements
    const modelSelect = document.getElementById("modelSelect");
    const saveModelBtn = document.getElementById("saveModelBtn");
    const modelCustomInput = document.getElementById("modelCustomInput");
    const CUSTOM_MODEL_VALUE = "__custom__";
    let defaultModel = "gemini-3.8-flash";
    const settingsToggle = document.getElementById("settingsToggle");
    const settingsBody = document.getElementById("settingsBody");

    // Prompt editor elements
    const promptToggle = document.getElementById("promptToggle");
    const promptBody = document.getElementById("promptBody");
    const promptWithArticles = document.getElementById("promptWithArticles");
    const promptWithoutArticles = document.getElementById("promptWithoutArticles");
    const savePromptsBtn = document.getElementById("savePromptsBtn");
    const resetPromptsBtn = document.getElementById("resetPromptsBtn");

    // Email elements
    const emailInput = document.getElementById("emailInput");
    const addEmailBtn = document.getElementById("addEmailBtn");
    const emailToggle = document.getElementById("emailToggle");
    const emailBody = document.getElementById("emailBody");
    const sendEmailBtn = document.getElementById("sendEmailBtn");

    // Date element
    const analysisDate = document.getElementById("analysisDate");

    // CSV upload elements
    const csvUploadInput = document.getElementById("csvUploadInput");
    const csvUploadBtn = document.getElementById("csvUploadBtn");
    const resetDefaultsBtn = document.getElementById("resetDefaultsBtn");

    // Stop button
    const stopBtn = document.getElementById("stopBtn");

    // Ticker list toggle
    const tickerListToggle = document.getElementById("tickerListToggle");
    const tickerListBody = document.getElementById("tickerListBody");

    // Custom query elements


    // Threshold elements
    const thresholdInput = document.getElementById("thresholdInput");
    const saveThresholdBtn = document.getElementById("saveThresholdBtn");
    let currentThreshold = 5.0;

    // Category elements
    const categoryInput = document.getElementById("categoryInput");
    const categoryList = document.getElementById("categoryList");
    const categoryStats = document.getElementById("categoryStats");

    // Market indices elements
    const marketIndicesSection = document.getElementById("marketIndicesSection");
    const marketIndicesGrid = document.getElementById("marketIndicesGrid");
    const marketIndicesAnalysis = document.getElementById("marketIndicesAnalysis");

    // Saved-results / date-search elements
    const saveAsDefaultBtn = document.getElementById("saveAsDefaultBtn");
    const downloadExcelBtn = document.getElementById("downloadExcelBtn");
    const resultsDateBadge = document.getElementById("resultsDateBadge");
    const historicalDateInput = document.getElementById("historicalDateInput");
    const historicalLoadBtn = document.getElementById("historicalLoadBtn");
    const historicalDateSelect = document.getElementById("historicalDateSelect");
    const historicalStatus = document.getElementById("historicalStatus");
    const backToDefaultBtn = document.getElementById("backToDefaultBtn");
    const dateSearchSection = document.getElementById("dateSearchSection");

    // 종목별 결과 조회 elements
    const tickerSearchStartDate = document.getElementById("tickerSearchStartDate");
    const tickerSearchEndDate = document.getElementById("tickerSearchEndDate");
    const tickerSearchSelect = document.getElementById("tickerSearchSelect");
    const tickerSearchBtn = document.getElementById("tickerSearchBtn");
    const tickerSearchStatus = document.getElementById("tickerSearchStatus");
    const tickerSearchResultContainer = document.getElementById("tickerSearchResultContainer");
    const tickerSearchTableBody = document.getElementById("tickerSearchTableBody");

    // Settings panel toggle
    const openSettingsBtn = document.getElementById("openSettingsBtn");
    const settingsPanel = document.getElementById("settingsPanel");

    // Email copy / fundamentals table sections
    const emailCopySection = document.getElementById("emailCopySection");
    const fundamentalsTableSection = document.getElementById("fundamentalsTableSection");
    const fundamentalsTableToggle = document.getElementById("fundamentalsTableToggle");
    const fundamentalsTableBodyWrap = document.getElementById("fundamentalsTableBodyWrap");
    const fundamentalsTable = document.getElementById("fundamentalsTable");
    const fundamentalsTableBody = document.getElementById("fundamentalsTableBody");
    const fundamentalsUploadInput = document.getElementById("fundamentalsUploadInput");
    const uploadExcelBtn = document.getElementById("uploadExcelBtn");
    const uploadExcelStatus = document.getElementById("uploadExcelStatus");

    // Store analysis results for email sending
    let currentResults = [];
    // Store market indices data for email
    let currentMarketData = null;
    // Store all-stocks / category-stats / fundamentals for the currently displayed result set
    let currentAllStocks = {};
    let currentCategoryStats = {};
    let currentFundamentals = {};
    // Date currently displayed in resultsSection (default / manual run / historical browse)
    let currentDisplayDate = null;
    // True only for a fresh manual run's results, before they've been saved as default
    let isLiveManualResult = false;
    // Store default prompts for reset
    let defaultPrompts = { with_articles: "", without_articles: "" };
    // Active EventSource (for stop functionality)
    let currentEventSource = null;
    let currentTickers = [];
    let analysisRunId = 0;
    // 이메일 복붙 양식(미리보기 + 클립보드)의 글꼴 크기 — 전부 이 값으로 통일
    const EMAIL_COPY_FONT_SIZE = "10pt";
    // 종목별 엑셀표 사용 여부 — /api/settings의 fundamentals_enabled로 갱신 (기본 꺼짐)
    let fundamentalsEnabled = false;

    const CLIENT_ANALYSIS_BATCH_SIZE = 25;

    // ─── Init ─────────────────────────────────────────────────────────────

    // Default to the previous KST trading weekday. Users can still select an
    // earlier or current date for a historical/intraday analysis.
    if (analysisDate) {
        analysisDate.value = getKstYesterdayString();
    }

    loadTickers();
    loadSettings();
    loadScheduleStatus();
    loadEmailRecipients();
    loadWebhookInfo();
    loadDefaultResults();
    loadHistoricalDates();

    // ─── Event Listeners ─────────────────────────────────────────────────

    addBtn.addEventListener("click", addTicker);
    tickerInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") addTicker();
    });

    if (clearAllBtn) {
        clearAllBtn.addEventListener("click", clearAllTickers);
    }

    analyzeBtn.addEventListener("click", runAnalysis);

    // Settings panel toggle (Ticker 등록 / 등록된 Tickers / 분석 설정 / 이메일 수신자 / GCS 동기화)
    if (openSettingsBtn && settingsPanel) {
        openSettingsBtn.addEventListener("click", () => {
            const collapsed = settingsPanel.style.display === "none";
            settingsPanel.style.display = collapsed ? "block" : "none";
            openSettingsBtn.textContent = collapsed ? "⚙ 설정 닫기" : "⚙ 설정";
        });
    }

    // Ticker list toggle
    if (tickerListToggle && tickerListBody) {
        tickerListToggle.addEventListener("click", () => {
            const collapsed = tickerListBody.style.display === "none";
            tickerListBody.style.display = collapsed ? "block" : "none";
            tickerListToggle.textContent = collapsed ? "접기 ▲" : "펼치기 ▼";
        });
    }

    // Settings toggle
    settingsToggle.addEventListener("click", () => {
        const collapsed = settingsBody.style.display === "none";
        settingsBody.style.display = collapsed ? "block" : "none";
        settingsToggle.textContent = collapsed ? "접기 ▲" : "펼치기 ▼";
    });

    // Save model
    saveModelBtn.addEventListener("click", saveModel);
    if (modelSelect) {
        modelSelect.addEventListener("change", () => {
            toggleCustomModelInput(modelSelect.value === CUSTOM_MODEL_VALUE);
        });
    }

    // 종목별 엑셀표 toggle (기본 접힘)
    if (fundamentalsTableToggle && fundamentalsTableBodyWrap) {
        fundamentalsTableToggle.addEventListener("click", () => {
            const collapsed = fundamentalsTableBodyWrap.style.display === "none";
            fundamentalsTableBodyWrap.style.display = collapsed ? "block" : "none";
            fundamentalsTableToggle.textContent = collapsed ? "접기 ▲" : "펼치기 ▼";
        });
    }

    // Prompt toggle
    if (promptToggle) {
        promptToggle.addEventListener("click", () => {
            const collapsed = promptBody.style.display === "none";
            promptBody.style.display = collapsed ? "block" : "none";
            promptToggle.textContent = collapsed ? "접기 ▲" : "펼치기 ▼";
        });
    }

    // Save prompts
    if (savePromptsBtn) {
        savePromptsBtn.addEventListener("click", savePrompts);
    }

    // Reset prompts to defaults
    if (resetPromptsBtn) {
        resetPromptsBtn.addEventListener("click", () => {
            if (promptWithArticles) promptWithArticles.value = defaultPrompts.with_articles;
            if (promptWithoutArticles) promptWithoutArticles.value = defaultPrompts.without_articles;
            showSuccess("프롬프트를 기본값으로 복원했습니다. 저장 버튼을 눌러 적용하세요.");
        });
    }

    // Email toggle
    emailToggle.addEventListener("click", () => {
        const collapsed = emailBody.style.display === "none";
        emailBody.style.display = collapsed ? "block" : "none";
        emailToggle.textContent = collapsed ? "접기 ▲" : "펼치기 ▼";
    });

    // Add email recipient
    addEmailBtn.addEventListener("click", addEmailRecipient);
    emailInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") addEmailRecipient();
    });

    // Send email
    if (sendEmailBtn) {
        sendEmailBtn.addEventListener("click", sendEmailReport);
    }

    // CSV upload
    if (csvUploadBtn && csvUploadInput) {
        csvUploadBtn.addEventListener("click", () => csvUploadInput.click());
        csvUploadInput.addEventListener("change", uploadCsvFile);
    }

    // Reset to default tickers
    if (resetDefaultsBtn) {
        resetDefaultsBtn.addEventListener("click", resetToDefaultTickers);
    }

    // Stop analysis
    if (stopBtn) {
        stopBtn.addEventListener("click", stopAnalysis);
    }

    // Source query templates toggle
    const sourceQueryToggle = document.getElementById("sourceQueryToggle");
    const sourceQueryBody = document.getElementById("sourceQueryBody");
    if (sourceQueryToggle) {
        sourceQueryToggle.addEventListener("click", () => {
            const isOpen = sourceQueryBody.style.display !== "none";
            sourceQueryBody.style.display = isOpen ? "none" : "block";
            sourceQueryToggle.textContent = isOpen ? "펼치기 ▼" : "접기 ▲";
        });
    }

    // Source query save buttons
    document.querySelectorAll(".btn-save-source-query").forEach(btn => {
        btn.addEventListener("click", () => {
            const source = btn.dataset.source;
            const inputMap = {
                "yahoo": "queryYahoo",
                "newsapi": "queryNewsapi",
                "google": "queryGoogle",
                "naver": "queryNaver",
                "gemini": "queryGemini",
                "market_us": "queryMarketUs",
                "market_korea": "queryMarketKorea",
                "market_china": "queryMarketChina",
                "market_hongkong": "queryMarketHongkong",
                "market_japan": "queryMarketJapan",
                "market_europe": "queryMarketEurope",
            };
            const keyMap = {
                "yahoo": "query_yahoo",
                "newsapi": "query_newsapi",
                "google": "query_google",
                "naver": "query_naver",
                "gemini": "query_gemini",
                "market_us": "query_market_us",
                "market_korea": "query_market_korea",
                "market_china": "query_market_china",
                "market_hongkong": "query_market_hongkong",
                "market_japan": "query_market_japan",
                "market_europe": "query_market_europe",
            };
            const inputId = inputMap[source];
            const key = keyMap[source];
            const input = document.getElementById(inputId);
            if (!input || !key) return;
            
            const value = input.value.trim();
            saveSourceQuery(key, value, btn);
        });
    });

    // Save threshold
    if (saveThresholdBtn) {
        saveThresholdBtn.addEventListener("click", saveThreshold);
    }

    // Save Gmail read settings
    const saveGmailReadBtn = document.getElementById("saveGmailReadBtn");
    if (saveGmailReadBtn) {
        saveGmailReadBtn.addEventListener("click", saveGmailReadSettings);
    }

    const testGmailReadBtn = document.getElementById("testGmailReadBtn");
    if (testGmailReadBtn) {
        testGmailReadBtn.addEventListener("click", testGmailRead);
    }

    const saveAutoScheduleBtn = document.getElementById("saveAutoScheduleBtn");
    if (saveAutoScheduleBtn) {
        saveAutoScheduleBtn.addEventListener("click", saveAutoSchedule);
    }

    // News source toggles — auto-save on change
    [
        ["yahooFinanceEnabled", "yahoo_finance_enabled"],
        ["newsApiEnabled", "newsapi_enabled"],
        ["googleCseEnabled", "google_cse_enabled"],
        ["naverEnabled", "naver_enabled"],
        ["geminiSearchEnabled", "gemini_search_enabled"],
        ["marketNewsEnabled", "market_news_enabled"],
    ].forEach(([id, key]) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener("change", () => saveNewsSourceEnabled(key, el.checked));
        }
    });

    // ─── Date Utility ─────────────────────────────────────────────────────

    function getKstDateString() {
        // KST = UTC + 9h
        const now = new Date();
        const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
        return kst.toISOString().slice(0, 10);
    }

    function getKstYesterdayString() {
        // Last trading weekday in KST (skip Sunday=0, Saturday=6)
        const now = new Date();
        const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
        kst.setUTCDate(kst.getUTCDate() - 1); // go to yesterday
        const dow = kst.getUTCDay();
        if (dow === 0) {       // Sunday → go back to Friday
            kst.setUTCDate(kst.getUTCDate() - 2);
        } else if (dow === 6) { // Saturday → go back to Friday
            kst.setUTCDate(kst.getUTCDate() - 1);
        }
        return kst.toISOString().slice(0, 10);
    }

    // ─── Settings Functions ───────────────────────────────────────────────

    async function loadSettings() {
        try {
            const resp = await fetch("/api/settings");
            const data = await resp.json();

            // Set selected model
            await loadModelOptions();
            if (modelSelect) {
                setSelectedModel(data.gemini_model || defaultModel);
            }

            // 종목별 엑셀표 — 켜져 있으면 설정 로드 전에 그려진 결과도 다시 표시
            const wasFundamentalsEnabled = fundamentalsEnabled;
            fundamentalsEnabled = data.fundamentals_enabled === true;
            if (fundamentalsEnabled && !wasFundamentalsEnabled) {
                renderFundamentalsTable(currentFundamentals);
            }

            // 글로벌 지수 뉴스 검색 — 기본 꺼짐 (명시적으로 켠 경우만 체크)
            const marketNewsCb = document.getElementById("marketNewsEnabled");
            if (marketNewsCb) {
                marketNewsCb.checked = data.market_news_enabled === true;
            }

            // Update news source checkboxes
            if (data.news_sources) {
                // Yahoo Finance — always available, just respects user toggle
                const yahooCb = document.getElementById("yahooFinanceEnabled");
                if (yahooCb) {
                    yahooCb.checked = data.yahoo_finance_enabled !== false;
                }

                // NewsAPI
                const newsApiCb = document.getElementById("newsApiEnabled");
                const newsApiStatusEl = document.getElementById("newsApiStatus");
                if (newsApiCb) {
                    const available = !!data.news_sources.newsapi;
                    newsApiCb.disabled = !available;
                    newsApiCb.checked = available && data.newsapi_enabled !== false;
                    if (newsApiStatusEl) newsApiStatusEl.textContent = available ? "" : "(API 키 없음)";
                }

                // Google CSE
                const googleCseCb = document.getElementById("googleCseEnabled");
                const googleCseStatusEl = document.getElementById("googleCseStatus");
                if (googleCseCb) {
                    const available = !!data.news_sources.google_cse;
                    googleCseCb.disabled = !available;
                    googleCseCb.checked = available && data.google_cse_enabled !== false;
                    if (googleCseStatusEl) googleCseStatusEl.textContent = available ? "" : "(API 키 없음)";
                }

                // Naver
                const naverCb = document.getElementById("naverEnabled");
                const naverStatusEl = document.getElementById("naverStatus");
                if (naverCb) {
                    const available = !!data.news_sources.naver;
                    naverCb.disabled = !available;
                    naverCb.checked = available && data.naver_enabled !== false;
                    if (naverStatusEl) naverStatusEl.textContent = available ? "" : "(API 키 없음)";
                }

                // Gemini 자체 Google 검색 — 기본 꺼짐 (명시적으로 켠 경우만 체크)
                const geminiSearchCb = document.getElementById("geminiSearchEnabled");
                const geminiSearchStatusEl = document.getElementById("geminiSearchStatus");
                if (geminiSearchCb) {
                    const available = !!data.news_sources.gemini_search;
                    geminiSearchCb.disabled = !available;
                    geminiSearchCb.checked = available && data.gemini_search_enabled === true;
                    if (geminiSearchStatusEl) geminiSearchStatusEl.textContent = available ? "" : "(Gemini API 키 없음)";
                }

                // Gmail memo status badge
                const gmailReadEl = document.getElementById("gmailReadStatus");
                if (gmailReadEl) {
                    if (data.news_sources.gmail_read) {
                        gmailReadEl.textContent = "Gmail 메모 ✓";
                        gmailReadEl.className = "status-badge status-active";
                    } else {
                        gmailReadEl.textContent = "Gmail 메모 ✗ (비활성)";
                        gmailReadEl.className = "status-badge status-inactive";
                    }
                }
            }

            // Load Gmail read settings
            const gmailEnabledEl = document.getElementById("gmailReadEnabled");
            const gmailSubjectEl = document.getElementById("gmailSubjectFilter");
            const gmailMaxEl = document.getElementById("gmailMaxEmails");
            if (gmailEnabledEl) gmailEnabledEl.checked = !!data.gmail_read_enabled;
            if (gmailSubjectEl) gmailSubjectEl.value = data.gmail_subject_filter || "";
            if (gmailMaxEl) gmailMaxEl.value = data.gmail_max_emails || 3;

            // Load prompt templates
            if (data.default_prompt_with_articles) {
                defaultPrompts.with_articles = data.default_prompt_with_articles;
            }
            if (data.default_prompt_without_articles) {
                defaultPrompts.without_articles = data.default_prompt_without_articles;
            }
            if (promptWithArticles) {
                promptWithArticles.value = data.prompt_with_articles || data.default_prompt_with_articles || "";
            }
            if (promptWithoutArticles) {
                promptWithoutArticles.value = data.prompt_without_articles || data.default_prompt_without_articles || "";
            }

            // Load source-specific query templates
            const queryInputs = {
                "queryYahoo": data.query_yahoo,
                "queryNewsapi": data.query_newsapi,
                "queryGoogle": data.query_google,
                "queryNaver": data.query_naver,
                "queryGemini": data.query_gemini,
                "queryMarketUs": data.query_market_us,
                "queryMarketKorea": data.query_market_korea,
                "queryMarketChina": data.query_market_china,
                "queryMarketHongkong": data.query_market_hongkong,
                "queryMarketJapan": data.query_market_japan,
                "queryMarketEurope": data.query_market_europe,
            };
            Object.entries(queryInputs).forEach(([id, value]) => {
                const el = document.getElementById(id);
                if (el) el.value = value || "";
            });

            // Load change threshold
            if (data.change_threshold !== undefined) {
                currentThreshold = parseFloat(data.change_threshold) || 5.0;
                if (thresholdInput) thresholdInput.value = currentThreshold;
            }

            // Load auto-schedule settings
            const autoScheduleEnabledEl = document.getElementById("autoScheduleEnabled");
            const autoScheduleTimeEl = document.getElementById("autoScheduleTime");
            if (autoScheduleEnabledEl) autoScheduleEnabledEl.checked = !!data.auto_schedule_enabled;
            if (autoScheduleTimeEl && data.auto_schedule_time) autoScheduleTimeEl.value = data.auto_schedule_time;
            loadScheduleStatus();

        } catch (err) {
            console.error("Failed to load settings:", err);
        }
    }

    // ─── Model dropdown (select from list or type a model ID) ────────────

    async function loadModelOptions() {
        if (!modelSelect) return;
        try {
            const resp = await fetch("/api/models");
            if (!resp.ok) return;
            const data = await resp.json();
            if (data.default) defaultModel = data.default;
            const models = Array.isArray(data.models) ? data.models : [];
            if (!models.length) return;
            modelSelect.innerHTML = "";
            for (const m of models) {
                const opt = document.createElement("option");
                opt.value = m.id;
                opt.textContent = m.label || m.id;
                modelSelect.appendChild(opt);
            }
            const custom = document.createElement("option");
            custom.value = CUSTOM_MODEL_VALUE;
            custom.textContent = "✏ 직접 입력…";
            modelSelect.appendChild(custom);
        } catch (err) {
            console.warn("모델 목록 조회 실패", err);
        }
    }

    function toggleCustomModelInput(show) {
        if (!modelCustomInput) return;
        modelCustomInput.style.display = show ? "" : "none";
        if (show) modelCustomInput.focus();
    }

    function setSelectedModel(model) {
        const exists = Array.from(modelSelect.options).some(o => o.value === model);
        if (exists && model !== CUSTOM_MODEL_VALUE) {
            modelSelect.value = model;
            toggleCustomModelInput(false);
        } else {
            // Saved model is not in the list: show it in the custom input
            modelSelect.value = CUSTOM_MODEL_VALUE;
            if (modelCustomInput) {
                modelCustomInput.value = model;
                modelCustomInput.style.display = "";
            }
        }
    }

    function getSelectedModel() {
        if (!modelSelect) return "";
        if (modelSelect.value === CUSTOM_MODEL_VALUE) {
            return modelCustomInput ? modelCustomInput.value.trim() : "";
        }
        return (modelSelect.value || "").trim();
    }

    async function saveModel() {
        const model = getSelectedModel();
        if (!model) { showError("모델명을 입력해주세요."); return; }
        try {
            const resp = await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ gemini_model: model }),
            });
            if (resp.ok) {
                showSuccess(`모델 저장됨: ${model}`);
            }
        } catch (err) {
            showError("모델 저장 실패");
        }
    }

    async function savePrompts() {
        const body = {};
        if (promptWithArticles) body.prompt_with_articles = promptWithArticles.value;
        if (promptWithoutArticles) body.prompt_without_articles = promptWithoutArticles.value;

        try {
            const resp = await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            if (resp.ok) {
                showSuccess("프롬프트 저장됨");
            } else {
                showError("프롬프트 저장 실패");
            }
        } catch (err) {
            showError("저장 오류");
        }
    }

    async function saveThreshold() {
        const val = thresholdInput ? parseFloat(thresholdInput.value) : NaN;
        if (isNaN(val) || val <= 0 || val > 100) {
            showError("변동률은 0 초과 100 이하 숫자로 입력해주세요.");
            return;
        }
        try {
            const resp = await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ change_threshold: val }),
            });
            if (resp.ok) {
                currentThreshold = val;
                showSuccess(`기준 변동률 저장됨: ${val}%`);
            } else {
                showError("저장 실패");
            }
        } catch (err) {
            showError("저장 오류");
        }
    }

    async function saveCustomQuery() {
        // deprecated - custom query is now per-source
    }

    async function saveSourceQuery(key, value, btn) {
        try {
            const resp = await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ [key]: value }),
            });
            if (resp.ok) {
                const label = key.replace("query_", "").replace("market_", "market ");
                showSuccess(value ? `${label} 검색어 저장됨` : "기본값으로 초기화됨");
            } else {
                showError("저장 실패");
            }
        } catch (err) {
            showError("저장 오류");
        }
    }

    async function saveGmailReadSettings() {
        const enabled = document.getElementById("gmailReadEnabled")?.checked || false;
        const subject = document.getElementById("gmailSubjectFilter")?.value.trim() || "";
        const maxEmails = parseInt(document.getElementById("gmailMaxEmails")?.value || "3", 10);
        try {
            const resp = await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    gmail_read_enabled: enabled,
                    gmail_subject_filter: subject,
                    gmail_max_emails: maxEmails,
                }),
            });
            if (resp.ok) {
                const data = await resp.json();
                showSuccess(enabled && subject ? `Gmail 메모 읽기 활성화: "${subject}"` : "Gmail 메모 읽기 비활성화됨");
                // Update status badge
                const gmailReadEl = document.getElementById("gmailReadStatus");
                if (gmailReadEl) {
                    if (data.news_sources?.gmail_read) {
                        gmailReadEl.textContent = "Gmail 메모 ✓";
                        gmailReadEl.className = "status-badge status-active";
                    } else {
                        gmailReadEl.textContent = "Gmail 메모 ✗ (비활성)";
                        gmailReadEl.className = "status-badge status-inactive";
                    }
                }
            } else {
                showError("저장 실패");
            }
        } catch (err) {
            showError("저장 오류");
        }
    }

    async function saveAutoSchedule() {
        const enabled = document.getElementById("autoScheduleEnabled")?.checked || false;
        const time = document.getElementById("autoScheduleTime")?.value || "09:00";
        try {
            const resp = await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    auto_schedule_enabled: enabled,
                    auto_schedule_time: time,
                }),
            });
            if (resp.ok) {
                showSuccess(enabled ? `자동 분석 예약됨: 매일 ${time} KST` : "자동 분석 비활성화됨");
                loadScheduleStatus();
            } else {
                showError("저장 실패");
            }
        } catch (err) {
            showError("저장 오류");
        }
    }

    async function loadScheduleStatus() {
        const statusEl = document.getElementById("autoScheduleStatus");
        if (!statusEl) return;
        try {
            const resp = await fetch("/api/schedule/status");
            const data = await resp.json();
            if (!data.scheduler_available) {
                statusEl.textContent = "스케줄러 미설치";
                statusEl.className = "status-badge status-inactive";
                statusEl.style.display = "";
                return;
            }
            if (data.enabled && data.next_run) {
                statusEl.textContent = `다음 실행: ${data.next_run}`;
                statusEl.className = "status-badge status-active";
                statusEl.style.display = "";
            } else if (data.enabled) {
                statusEl.textContent = "활성화됨";
                statusEl.className = "status-badge status-active";
                statusEl.style.display = "";
            } else {
                statusEl.style.display = "none";
            }
        } catch {
            // silently ignore
        }
    }

    async function saveNewsSourceEnabled(key, value) {
        try {
            await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ [key]: value }),
            });
        } catch (err) {
            console.error("Failed to save news source setting:", err);
        }
    }

    async function testGmailRead() {
        const subject = document.getElementById("gmailSubjectFilter")?.value.trim() || "";
        const max = document.getElementById("gmailMaxEmails")?.value || 5;
        const resultEl = document.getElementById("gmailTestResult");
        if (!resultEl) return;

        resultEl.style.display = "block";
        resultEl.innerHTML = "<span style='color:#aaa'>IMAP 연결 중...</span>";

        try {
            const params = new URLSearchParams({ max });
            if (subject) params.set("subject", subject);
            const resp = await fetch(`/api/gmail/test?${params}`);
            const data = await resp.json();

            if (!data.ok) {
                resultEl.innerHTML = `<span style='color:#e74c3c'>❌ 오류: ${data.error}</span>`;
                return;
            }

            if (data.count === 0) {
                resultEl.innerHTML = `<span style='color:#f39c12'>⚠ <b>${data.account}</b> 받은편지함에서 "<b>${data.subject_filter}</b>" 제목의 이메일을 찾지 못했습니다.</span>`;
                return;
            }

            let html = `<div style='color:#2ecc71;margin-bottom:8px'>✓ <b>${data.account}</b>에서 "<b>${data.subject_filter}</b>" 이메일 <b>${data.count}개</b> 읽기 성공</div>`;
            data.articles.forEach((a, i) => {
                html += `
                <div style='border:1px solid #444;border-radius:4px;padding:8px;margin-bottom:8px;background:#252535'>
                    <div style='display:flex;justify-content:space-between;margin-bottom:4px'>
                        <span style='color:#7ec8e3;font-weight:bold'>[${i + 1}] ${escHtml(a.title)}</span>
                        <span style='color:#888;font-size:0.9em'>${a.date || "날짜 없음"}</span>
                    </div>
                    <div style='color:#ccc;white-space:pre-wrap;word-break:break-all'>${escHtml(a.body || a.snippet || "(본문 없음)")}</div>
                </div>`;
            });
            resultEl.innerHTML = html;
        } catch (err) {
            resultEl.innerHTML = `<span style='color:#e74c3c'>❌ 요청 오류: ${err.message}</span>`;
        }
    }

    function escHtml(str) {
        return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function stopAnalysis() {
        analysisRunId += 1;
        if (currentEventSource) {
            currentEventSource.close();
            currentEventSource = null;
        }
        loadingSection.style.display = "none";
        progressFill.style.width = "0%";
        analyzeBtn.disabled = false;
        if (stopBtn) stopBtn.style.display = "none";
        showSuccess("분석이 중지되었습니다. 지금까지의 결과는 유지됩니다.");
    }

    // ─── Webhook Functions ────────────────────────────────────────────────

    async function loadWebhookInfo() {
        try {
            const resp = await fetch("/api/webhook/info");
            const data = await resp.json();
            updateWebhookDisplay(data.token);
        } catch (err) {
            console.error("Failed to load webhook info:", err);
        }
    }

    function updateWebhookDisplay(token) {
        const urlEl = document.getElementById("webhookUrl");
        if (urlEl) {
            const base = window.location.origin;
            urlEl.textContent = `${base}/api/webhook/run-analysis?token=${token}`;
        }
    }

    const copyWebhookBtn = document.getElementById("copyWebhookBtn");
    if (copyWebhookBtn) {
        copyWebhookBtn.addEventListener("click", () => {
            const urlEl = document.getElementById("webhookUrl");
            if (urlEl) {
                navigator.clipboard.writeText(urlEl.textContent).then(() => {
                    showSuccess("웹훅 URL이 복사되었습니다.");
                });
            }
        });
    }

    const regenTokenBtn = document.getElementById("regenTokenBtn");
    if (regenTokenBtn) {
        regenTokenBtn.addEventListener("click", async () => {
            if (!confirm("토큰을 재생성하면 기존 스케줄러 설정을 업데이트해야 합니다. 계속하시겠습니까?")) return;
            try {
                const resp = await fetch("/api/webhook/token/regenerate", { method: "POST" });
                const data = await resp.json();
                updateWebhookDisplay(data.token);
                showSuccess("토큰이 재생성되었습니다. 스케줄러 URL을 업데이트해주세요.");
            } catch (err) {
                showError("토큰 재생성 실패");
            }
        });
    }

    // ─── Email Recipient Functions ────────────────────────────────────────

    async function loadEmailRecipients() {
        try {
            const resp = await fetch("/api/email/recipients");
            const data = await resp.json();

            // Default recipients
            const defaultSection = document.getElementById("defaultRecipientsSection");
            const defaultList = document.getElementById("defaultRecipientsList");
            if (defaultSection && defaultList) {
                if (data.default_recipients && data.default_recipients.length > 0) {
                    defaultSection.style.display = "block";
                    defaultList.innerHTML = data.default_recipients.map(email =>
                        `<span class="recipient-tag default-tag">${escapeHtml(email)} <small>(기본)</small></span>`
                    ).join("");
                } else {
                    defaultSection.style.display = "none";
                }
            }

            // Extra recipients
            renderExtraRecipients(data.extra_recipients || []);

        } catch (err) {
            console.error("Failed to load email recipients:", err);
        }
    }

    function renderExtraRecipients(recipients) {
        const list = document.getElementById("extraRecipientsList");
        if (!list) return;

        if (recipients.length === 0) {
            list.innerHTML = '<p class="empty-message">추가 수신자가 없습니다.</p>';
            return;
        }

        list.innerHTML = recipients.map(email => `
            <span class="recipient-tag">
                ${escapeHtml(email)}
                <button class="remove-btn" data-email="${escapeHtml(email)}" title="삭제">&times;</button>
            </span>
        `).join("");

        list.querySelectorAll(".remove-btn").forEach(btn => {
            btn.addEventListener("click", () => removeEmailRecipient(btn.dataset.email));
        });
    }

    async function addEmailRecipient() {
        const email = emailInput.value.trim();
        if (!email) return;

        try {
            const resp = await fetch("/api/email/recipients", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });
            const data = await resp.json();
            if (resp.ok) {
                renderExtraRecipients(data.extra_recipients);
                emailInput.value = "";
                emailInput.focus();
                showSuccess(`${email} 추가됨`);
            } else {
                showError(data.error || "추가 실패");
            }
        } catch (err) {
            showError("서버 오류");
        }
    }

    async function removeEmailRecipient(email) {
        try {
            const resp = await fetch(`/api/email/recipients/${encodeURIComponent(email)}`, {
                method: "DELETE",
            });
            const data = await resp.json();
            if (resp.ok) {
                renderExtraRecipients(data.extra_recipients);
            }
        } catch (err) {
            showError("삭제 실패");
        }
    }

    async function sendEmailReport() {
        if (currentResults.length === 0) {
            showError("전송할 분석 결과가 없습니다. 먼저 분석을 실행해주세요.");
            return;
        }

        sendEmailBtn.disabled = true;
        sendEmailBtn.textContent = "전송 중...";

        try {
            const resp = await fetch("/api/send-email", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ date: currentDisplayDate }),
            });
            const data = await resp.json();
            if (resp.ok) {
                showSuccess(`이메일 전송 완료 (${data.count}명)`);
            } else {
                showError(data.error || "이메일 전송 실패");
            }
        } catch (err) {
            showError("이메일 전송 오류");
        } finally {
            sendEmailBtn.disabled = false;
            sendEmailBtn.textContent = "✉ 이메일 전송";
        }
    }

    // HTML 이스케이프 (XSS 방지)
    function escapeHtml(str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    /**
     * Remove English summary sentences and REFS:[...] tag from Gemini analysis text.
     * English sentences are identified as lines/segments with only ASCII Latin letters.
     */
    function stripEnglishAndRefs(text) {
        if (!text) return "";
        // Remove REFS:[...] tag
        let cleaned = text.replace(/REFS:\[[^\]]*\]/g, "").trim();
        // Split by newlines, keep only Korean/Chinese/Japanese lines (non-ASCII dominant)
        const lines = cleaned.split(/\n/);
        const koreanLines = [];
        for (const line of lines) {
            // Skip empty lines
            if (!line.trim()) continue;
            // Count ASCII Latin letters
            const asciiCount = (line.match(/[A-Za-z]/g) || []).length;
            const totalChars = line.replace(/\s/g, "").length;
            // If more than 30% ASCII, treat as English and skip
            if (totalChars > 0 && asciiCount / totalChars > 0.3) continue;
            koreanLines.push(line);
        }
        return koreanLines.join(" ").replace(/\s+/g, " ").trim();
    }

    // HTML 색상 적용된 이메일본문 생성 (innerHTML용)
    function buildEmailTextPreviewHTML() {
        if (currentResults.length === 0) return "";

        const MARKET_INDICES_MAP = {
            "^DJI":       { name: "Dow",       region: "미국" },
            "^IXIC":      { name: "Nasdaq",    region: "미국" },
            "^GSPC":      { name: "S&P 500",   region: "미국" },
            "^KS11":      { name: "코스피", region: "한국" },
            "^KQ11":      { name: "코스닥",    region: "한국" },
            "000001.SS":  { name: "中상해",    region: "중국" },
            "^HSI":       { name: "홍콩항셍",  region: "홍콩" },
            "^N225":      { name: "日니케이",   region: "일본" },
            "^FTSE":      { name: "英FTSE",     region: "영국" },
            "^FCHI":      { name: "CAC",        region: "프랑스" },
            "^GDAXI":     { name: "獨DAX",      region: "독일" },
        };
        const REGION_GROUPS = [
            ["미\u00a0\u00a0국", ["미국"]],
            ["아시아",           ["한국", "중국", "홍콩", "일본"]],
            ["유\u00a0\u00a0럽", ["영국", "프랑스", "독일"]],
        ];

        // 현재 화면에 표시 중인 결과의 날짜를 써야 한다 — "분석 실행" 폼의
        // 날짜 입력칸은 과거 결과를 조회 중일 때도 그대로 남아있어 어긋난다.
        const dateStr = currentDisplayDate || document.getElementById("analysisDate")?.value || getKstYesterdayString();
        let dateLabel = dateStr;
        try {
            const [y, m, d] = dateStr.split("-");
            dateLabel = `${m}/${d}`;
        } catch (e) {}

        // 양수 1.23% (파랑 0,0,255), 음수 △1.23% (빨강 255,0,0)
        const fmtChgHtml = (v) => {
            const absVal = Math.abs(v).toFixed(2);
            const label = v < 0 ? `△${absVal}%` : `${absVal}%`;
            if (v < 0) {
                return `<span style="color:rgb(255,0,0)">${escapeHtml(label)}</span>`;
            } else {
                return `<span style="color:rgb(0,0,255)">${escapeHtml(label)}</span>`;
            }
        };

        const sortedResults = sortResultsForEmail(currentResults);

        const lines = [];
        lines.push(escapeHtml("안녕하십니까,"));
        lines.push(escapeHtml(`${dateLabel}일 종가기준 모니터링 업체 현황 송부드립니다.`));
        lines.push("");

        // 시장 section
        if (currentMarketData && currentMarketData.indices) {
            const indexByTicker = {};
            for (const m of currentMarketData.indices) {
                if (!m.error) indexByTicker[m.ticker] = m;
            }
            const marketParts = [];
            for (const [regionLabel, regions] of REGION_GROUPS) {
                const tickers = Object.keys(MARKET_INDICES_MAP).filter(t =>
                    MARKET_INDICES_MAP[t] && regions.includes(MARKET_INDICES_MAP[t].region)
                );
                const items = [];
                for (const ticker of tickers) {
                    // market data not received yet - skip (don't show wrong 휴장)
                    if (!indexByTicker[ticker]) continue;
                    const m = indexByTicker[ticker];
                    const display = escapeHtml(MARKET_INDICES_MAP[ticker]?.name || m.name || ticker);
                    // If is_closed but we have valid change_pct, market was actually trading
                    const isReallyClosed = m.is_closed && (m.change_pct === 0 || m.change_pct == null);
                    if (isReallyClosed) {
                        items.push(`${display} (휴장)`);
                    } else {
                        items.push(`${display} (${fmtChgHtml(m.change_pct)})`);
                    }
                }
                if (items.length > 0) {
                    marketParts.push(`  - ${escapeHtml(regionLabel)} :  ${items.join(", ")}`);
                }
            }
            if (marketParts.length > 0) {
                lines.push("<b><u>시&nbsp;&nbsp;장</u></b>");
                lines.push(...marketParts);
                lines.push("");
            }
        }

        // 개별회사 section
        if (sortedResults.length > 0) {
            lines.push("<b><u>개별회사</u></b>");
            const tableRows = [];
            for (const r of sortedResults) {
                const analysis = escapeHtml(stripEnglishAndRefs(r.analysis || ""));
                const chgVal = r.change_pct < 0 ? `△${Math.abs(r.change_pct).toFixed(1)}%` : `${r.change_pct.toFixed(1)}%`;
                const chgHtml = r.change_pct < 0
                    ? `<span style="color:rgb(255,0,0)">${chgVal}</span>`
                    : `<span style="color:rgb(0,0,255)">${chgVal}</span>`;
                // 붙여넣는 곳(Outlook 등)이 표 안에서 글꼴 크기를 상속하지 않는 경우가 있어 칸마다 10pt 지정
                tableRows.push(`<tr><td style="border:none; vertical-align:top; white-space:nowrap; padding:2px 8px 2px 0; color:#333; font-size:${EMAIL_COPY_FONT_SIZE};">- ${escapeHtml(r.name)} (${chgHtml}) :</td><td style="border:none; vertical-align:top; padding:2px 0; color:#333; font-size:${EMAIL_COPY_FONT_SIZE};">${analysis}</td></tr>`);
            }
            lines.push(`<table style="border-collapse:collapse; border:none; font-family:'맑은고딕',Malgun Gothic,Arial,sans-serif; font-size:${EMAIL_COPY_FONT_SIZE}; width:100%;">` + tableRows.join("") + "</table>");
        }

        return lines.join("<br>");
    }

    // 클립보드 복사용 plain text (HTML 태그 없음)
    function buildEmailTextPreviewPlain() {
        if (currentResults.length === 0) return "";

        const MARKET_INDICES_MAP = {
            "^DJI":       { name: "Dow",       region: "미국" },
            "^IXIC":      { name: "Nasdaq",    region: "미국" },
            "^GSPC":      { name: "S&P 500",   region: "미국" },
            "^KS11":      { name: "코스피", region: "한국" },
            "^KQ11":      { name: "코스닥",    region: "한국" },
            "000001.SS":  { name: "中상해",    region: "중국" },
            "^HSI":       { name: "홍콩항셍",  region: "홍콩" },
            "^N225":      { name: "日니케이",   region: "일본" },
            "^FTSE":      { name: "英FTSE",     region: "영국" },
            "^FCHI":      { name: "CAC",        region: "프랑스" },
            "^GDAXI":     { name: "獨DAX",      region: "독일" },
        };
        const REGION_GROUPS = [
            ["미\u00a0\u00a0국", ["미국"]],
            ["아시아",           ["한국", "중국", "홍콩", "일본"]],
            ["유\u00a0\u00a0럽", ["영국", "프랑스", "독일"]],
        ];

        const dateStr = currentDisplayDate || document.getElementById("analysisDate")?.value || getKstYesterdayString();
        let dateLabel = dateStr;
        try {
            const [y, m, d] = dateStr.split("-");
            dateLabel = `${m}/${d}`;
        } catch (e) {}

        const fmtChg = (v) => v < 0 ? `△${Math.abs(v).toFixed(2)}%` : `${v.toFixed(2)}%`;

        const sortedResults = sortResultsForEmail(currentResults);

        const lines = [];
        lines.push("안녕하십니까,");
        lines.push(`${dateLabel}일 종가기준 모니터링 업체 현황 송부드립니다.`);
        lines.push("");

        // 시장 section
        if (currentMarketData && currentMarketData.indices) {
            const indexByTicker = {};
            for (const m of currentMarketData.indices) {
                if (!m.error) indexByTicker[m.ticker] = m;
            }
            const marketParts = [];
            for (const [regionLabel, regions] of REGION_GROUPS) {
                const tickers = Object.keys(MARKET_INDICES_MAP).filter(t =>
                    MARKET_INDICES_MAP[t] && regions.includes(MARKET_INDICES_MAP[t].region)
                );
                const items = [];
                for (const ticker of tickers) {
                    // market data not received yet - skip (don't show wrong 휴장)
                    if (!indexByTicker[ticker]) continue;
                    const m = indexByTicker[ticker];
                    const display = MARKET_INDICES_MAP[ticker]?.name || m.name || ticker;
                    // If is_closed but we have valid change_pct, market was actually trading
                    const isReallyClosed = m.is_closed && (m.change_pct === 0 || m.change_pct == null);
                    if (isReallyClosed) {
                        items.push(`${display} (휴장)`);
                    } else {
                        items.push(`${display} (${fmtChg(m.change_pct)})`);
                    }
                }
                if (items.length > 0) {
                    marketParts.push(`  - ${regionLabel} :  ${items.join(", ")}`);
                }
            }
            if (marketParts.length > 0) {
                lines.push("[시  장]");
                lines.push(...marketParts);
                lines.push("");
            }
        }

        // 개별회사 section
        if (sortedResults.length > 0) {
            lines.push("[개별회사]");
            for (const r of sortedResults) {
                const analysis = stripEnglishAndRefs(r.analysis || "");
                // 개별회사 등락률은 소수점 1자리
                const chg1 = r.change_pct < 0 ? `△${Math.abs(r.change_pct).toFixed(1)}%` : `${r.change_pct.toFixed(1)}%`;
                lines.push(`- ${r.name} (${chg1}): ${analysis}`);
            }
        }

        return lines.join("\n");
    }

    function updateEmailCopyPreview() {
        const html = buildEmailTextPreviewHTML();
        if (!html) return;
        const section = document.getElementById("emailCopySection");
        const preview = document.getElementById("emailCopyPreview");
        if (section && preview) {
            preview.innerHTML = html;
            // 클립보드 복사용 plain text 저장
            preview.dataset.plainText = buildEmailTextPreviewPlain();
            section.style.display = "block";
        }
    }

    function sortResultsForEmail(results) {
        const categoryOrder = new Map();
        const tickerOrder = new Map();
        const tickerCategory = new Map();

        currentTickers.forEach((item, idx) => {
            const ticker = (item.ticker || "").trim().toUpperCase();
            const category = (item.category || "").trim() || "기타";
            if (!ticker) return;
            tickerOrder.set(ticker, idx);
            tickerCategory.set(ticker, category);
            if (!categoryOrder.has(category)) {
                categoryOrder.set(category, categoryOrder.size);
            }
        });

        return [...results].sort((a, b) => {
            const tickerA = (a.ticker || "").trim().toUpperCase();
            const tickerB = (b.ticker || "").trim().toUpperCase();
            const categoryA = (a.category || tickerCategory.get(tickerA) || "").trim() || "기타";
            const categoryB = (b.category || tickerCategory.get(tickerB) || "").trim() || "기타";
            const catCmp = (categoryOrder.get(categoryA) ?? 9999) - (categoryOrder.get(categoryB) ?? 9999);
            if (catCmp !== 0) return catCmp;
            const tickCmp = (tickerOrder.get(tickerA) ?? 9999) - (tickerOrder.get(tickerB) ?? 9999);
            if (tickCmp !== 0) return tickCmp;
            return (a.name || tickerA).localeCompare(b.name || tickerB);
        });
    }

    // Copy email text to clipboard (HTML rich text + plain fallback)
    document.addEventListener("click", async (e) => {
        if (e.target && e.target.id === "copyEmailBtn") {
            const preview = document.getElementById("emailCopyPreview");
            if (!preview) return;
            const btn = e.target;
            const originalText = btn.textContent;

            // Build rich HTML clipboard content
            const innerHtml = preview.innerHTML;
            const clipboardHtml = `<div style="font-family:'맑은고딕',Malgun Gothic,Arial,sans-serif;font-size:${EMAIL_COPY_FONT_SIZE};background:transparent;color:#000000;">${innerHtml}</div>`;
            const plainText = preview.dataset.plainText || preview.textContent || "";

            try {
                const item = new ClipboardItem({
                    "text/html": new Blob([clipboardHtml], { type: "text/html" }),
                    "text/plain": new Blob([plainText], { type: "text/plain" }),
                });
                await navigator.clipboard.write([item]);
                btn.textContent = "복사 완료!";
                btn.style.background = "#10b981";
                setTimeout(() => {
                    btn.textContent = originalText;
                    btn.style.background = "";
                }, 2000);
            } catch (err) {
                // Fallback to plain text
                try {
                    await navigator.clipboard.writeText(plainText);
                    btn.textContent = "복사 완료!";
                    btn.style.background = "#10b981";
                    setTimeout(() => {
                        btn.textContent = originalText;
                        btn.style.background = "";
                    }, 2000);
                } catch (fallbackErr) {
                    showError("복사에 실패했습니다.");
                }
            }
        }
    });

    // ─── Ticker Functions ─────────────────────────────────────────────────

    async function loadTickers() {
        try {
            const resp = await fetch("/api/tickers");
            const data = await resp.json();
            renderTickers(data.tickers);
        } catch (err) {
            console.error("Failed to load tickers:", err);
        }
    }

    async function addTicker() {
        const raw = tickerInput.value.trim();
        if (!raw) return;

        const category = categoryInput ? categoryInput.value.trim() : "";
        // Support comma-separated, space-separated, or newline-separated input
        const symbols = raw.split(/[,\s\n]+/).map(t => t.trim()).filter(Boolean);

        if (symbols.length > 1) {
            // Bulk add (assign same category to all)
            const tickers = symbols.map(s => ({ ticker: s, category, name: "" }));
            try {
                const resp = await fetch("/api/tickers/bulk", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ tickers }),
                });
                const data = await resp.json();
                if (resp.ok) {
                    renderTickers(data.tickers);
                    if (data.added_count > 0) {
                        showSuccess(`${data.added_count}개 종목 추가됨`);
                    }
                } else {
                    showError(data.error || "Failed to add tickers");
                }
            } catch (err) {
                showError("Server error while adding tickers");
            }
        } else if (symbols.length === 1) {
            // Single add
            try {
                const resp = await fetch("/api/tickers", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ ticker: symbols[0], category }),
                });
                const data = await resp.json();
                if (resp.ok) {
                    renderTickers(data.tickers);
                } else {
                    showError(data.error || "Failed to add ticker");
                }
            } catch (err) {
                showError("Server error while adding ticker");
            }
        }

        tickerInput.value = "";
        tickerInput.focus();
    }

    async function removeTicker(ticker) {
        try {
            const resp = await fetch(`/api/tickers/${ticker}`, { method: "DELETE" });
            const data = await resp.json();
            renderTickers(data.tickers);
        } catch (err) {
            showError("Failed to remove ticker");
        }
    }

    async function clearAllTickers() {
        if (!confirm("모든 종목을 삭제하시겠습니까?")) return;

        try {
            const resp = await fetch("/api/tickers/clear", { method: "DELETE" });
            const data = await resp.json();
            renderTickers(data.tickers);
            showSuccess("모든 종목이 삭제되었습니다.");
        } catch (err) {
            showError("Failed to clear tickers");
        }
    }

    async function resetToDefaultTickers() {
        if (!confirm("현재 종목 목록을 디폴트 종목으로 교체하시겠습니까?")) return;
        try {
            const resp = await fetch("/api/tickers/reset-defaults", { method: "POST" });
            const data = await resp.json();
            if (resp.ok) {
                renderTickers(data.tickers);
                showSuccess(`디폴트 종목 ${data.count}개로 초기화됨`);
            } else {
                showError(data.error || "초기화 실패");
            }
        } catch (err) {
            showError("서버 오류");
        }
    }

    async function uploadCsvFile(e) {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("file", file);

        try {
            const resp = await fetch("/api/tickers/upload", {
                method: "POST",
                body: formData,
            });
            const data = await resp.json();
            if (resp.ok) {
                renderTickers(data.tickers);
                showSuccess(`CSV에서 ${data.added_count}개 종목 추가됨 (총 ${data.tickers.length}개)`);
            } else {
                showError(data.error || "CSV 업로드 실패");
            }
        } catch (err) {
            showError("CSV 업로드 오류");
        } finally {
            csvUploadInput.value = "";
        }
    }

    function renderTickers(tickers) {
        currentTickers = Array.isArray(tickers) ? tickers.slice() : [];
        populateTickerSearchSelect();
        tickerCount.textContent = tickers.length;
        analyzeBtn.disabled = tickers.length === 0;

        if (tickers.length === 0) {
            tickerList.innerHTML = '<p class="empty-message">등록된 Ticker가 없습니다. 위에서 추가해주세요.</p>';
            updateCategoryDatalist(tickers);
            return;
        }

        // Group by category
        const groups = {};
        const noCat = [];
        for (const t of tickers) {
            const cat = t.category || "";
            if (cat) {
                if (!groups[cat]) groups[cat] = [];
                groups[cat].push(t);
            } else {
                noCat.push(t);
            }
        }

        const makeTag = (t) => `
            <span class="ticker-tag" title="${escapeHtml(t.name || t.ticker)}">
                ${escapeHtml(t.ticker)}${t.name ? `<span class="ticker-name">${escapeHtml(t.name)}</span>` : ""}
                <button class="remove-btn" data-ticker="${escapeHtml(t.ticker)}" title="Remove">&times;</button>
            </span>`;

        let html = "";
        for (const [cat, items] of Object.entries(groups)) {
            html += `<div class="ticker-category-group">
                <span class="ticker-category-label">${escapeHtml(cat)}</span>
                <div class="ticker-category-items">${items.map(makeTag).join("")}</div>
            </div>`;
        }
        if (noCat.length) {
            html += `<div class="ticker-category-group">
                <span class="ticker-category-label" style="color:#5a6a7a;">미분류</span>
                <div class="ticker-category-items">${noCat.map(makeTag).join("")}</div>
            </div>`;
        }

        tickerList.innerHTML = html;

        tickerList.querySelectorAll(".remove-btn").forEach(btn => {
            btn.addEventListener("click", () => removeTicker(btn.dataset.ticker));
        });

        updateCategoryDatalist(tickers);
    }

    function updateCategoryDatalist(tickers) {
        if (!categoryList) return;
        const cats = [...new Set(tickers.map(t => t.category).filter(Boolean))];
        categoryList.innerHTML = cats.map(c => `<option value="${escapeHtml(c)}">`).join("");
    }

    // ─── Analysis Functions ───────────────────────────────────────────────

    async function runAnalysis() {
        hideError();
        resultsSection.style.display = "none";
        loadingSection.style.display = "block";
        analyzeBtn.disabled = true;
        if (stopBtn) stopBtn.style.display = "inline-block";

        // Reset results
        allStocksOverview.innerHTML = "";
        analysisResults.innerHTML = "";
        currentResults = [];
        currentMarketData = null;
        currentAllStocks = {};
        currentCategoryStats = {};
        currentFundamentals = {};
        isLiveManualResult = true;
        if (saveAsDefaultBtn) saveAsDefaultBtn.style.display = "none";
        if (downloadExcelBtn) downloadExcelBtn.style.display = "none";
        if (resultsDateBadge) resultsDateBadge.style.display = "none";
        if (categoryStats) { categoryStats.innerHTML = ""; categoryStats.style.display = "none"; }
        if (marketIndicesSection) { marketIndicesSection.style.display = "none"; marketIndicesGrid.innerHTML = ""; marketIndicesAnalysis.style.display = "none"; }
        if (fundamentalsTableSection) { fundamentalsTableSection.style.display = "none"; if (fundamentalsTableBody) fundamentalsTableBody.innerHTML = ""; }
        if (emailCopySection) emailCopySection.style.display = "none";

        const selectedModel = getSelectedModel() || defaultModel;
        // 날짜 입력칸이 비어 있으면 오늘(KST)로 분석
        const dateStr = (analysisDate && analysisDate.value) || getKstDateString();
        const customQuery = "";
        currentDisplayDate = dateStr;
        const runId = ++analysisRunId;
        const tickers = currentTickers.map(item => item.ticker).filter(Boolean);
        const tickerBatches = chunkTickers(tickers, CLIENT_ANALYSIS_BATCH_SIZE);
        const allStocksAggregate = {};
        let lastDoneMessage = "";

        try {
            for (let batchIndex = 0; batchIndex < tickerBatches.length; batchIndex += 1) {
                if (analysisRunId !== runId) return;

                const batchTickers = tickerBatches[batchIndex];
                const skipMarket = batchIndex > 0;
                const batchDoneMessage = await streamAnalysisBatch({
                    batchTickers,
                    batchIndex,
                    totalBatches: tickerBatches.length,
                    selectedModel,
                    dateStr,
                    customQuery,
                    skipMarket,
                    onMessage: (data) => {
                        if (analysisRunId !== runId) return;

                        switch (data.type) {
                            case "progress":
                                loadingText.textContent = data.message;
                                progressFill.style.width = `${computeOverallProgress(data.message, batchIndex, tickerBatches.length)}%`;
                                break;

                            case "market_indices":
                                currentMarketData = { indices: data.indices, analysis: data.analysis, date: data.date };
                                renderMarketIndices(data);
                                break;

                            case "stocks":
                                resultsSection.style.display = "block";
                                Object.assign(allStocksAggregate, data.all_stocks || {});
                                currentAllStocks = allStocksAggregate;
                                currentCategoryStats = computeCategoryStats(allStocksAggregate);
                                renderCategoryStats(currentCategoryStats);
                                renderAllStocksOverview(allStocksAggregate);
                                break;

                            case "fundamentals":
                                Object.assign(currentFundamentals, data.fundamentals || {});
                                renderFundamentalsTable(currentFundamentals);
                                break;

                            case "results":
                                currentResults = currentResults.concat(data.results || []);
                                appendAnalysisResults(data.results || []);
                                break;

                            case "done":
                                lastDoneMessage = data.message || lastDoneMessage;
                                break;
                        }
                    },
                });

                if (batchDoneMessage) {
                    lastDoneMessage = batchDoneMessage;
                }
            }

            if (analysisRunId !== runId) return;

            progressFill.style.width = "100%";
            loadingText.textContent = "완료!";

            setTimeout(() => {
                if (analysisRunId !== runId) return;

                loadingSection.style.display = "none";
                progressFill.style.width = "0%";
                analyzeBtn.disabled = false;
                if (stopBtn) stopBtn.style.display = "none";

                if (sendEmailBtn && currentResults.length > 0) {
                    sendEmailBtn.style.display = "inline-flex";
                }

                // A fresh manual run — offer to save it as the new default, and
                // allow excel download of its fundamentals data.
                if (Object.keys(currentAllStocks).length > 0) {
                    if (saveAsDefaultBtn) saveAsDefaultBtn.style.display = "inline-flex";
                    if (downloadExcelBtn) downloadExcelBtn.style.display = "inline-flex";
                    if (resultsDateBadge) {
                        resultsDateBadge.textContent = `${currentDisplayDate} (미저장)`;
                        resultsDateBadge.style.display = "inline-flex";
                    }
                }

                updateEmailCopyPreview();

                if (currentResults.length === 0 && lastDoneMessage) {
                    analysisResults.innerHTML = `
                        <div class="no-filter-message">
                            <p>${escapeHtml(lastDoneMessage)}</p>
                            <p style="margin-top:8px"><strong>Tip:</strong> 변동성이 큰 종목을 추가하거나 날짜를 변경해보세요.</p>
                        </div>
                    `;
                }
            }, 500);
        } catch (err) {
            if (analysisRunId !== runId) return;

            console.error("SSE error:", err);
            if (currentEventSource) {
                currentEventSource.close();
                currentEventSource = null;
            }
            loadingSection.style.display = "none";
            analyzeBtn.disabled = false;
            if (stopBtn) stopBtn.style.display = "none";
            showError("분석 중 오류가 발생했습니다. 다시 시도해주세요.");
        }
    }

    function chunkTickers(tickers, batchSize) {
        const chunks = [];
        for (let i = 0; i < tickers.length; i += batchSize) {
            chunks.push(tickers.slice(i, i + batchSize));
        }
        return chunks;
    }

    function streamAnalysisBatch({ batchTickers, batchIndex, totalBatches, selectedModel, dateStr, customQuery, skipMarket, onMessage }) {
        return new Promise((resolve, reject) => {
            const params = new URLSearchParams({
                model: selectedModel,
                date: dateStr,
                tickers: batchTickers.join(","),
            });
            if (customQuery) params.set("custom_query", customQuery);
            if (skipMarket) params.set("skip_market", "1");

            const eventSource = new EventSource(`/api/analyze/stream?${params.toString()}`);
            currentEventSource = eventSource;
            let resolved = false;

            eventSource.onmessage = function(event) {
                try {
                    const data = JSON.parse(event.data);
                    onMessage(data);

                    if (data.type === "done") {
                        resolved = true;
                        eventSource.close();
                        if (currentEventSource === eventSource) {
                            currentEventSource = null;
                        }
                        progressFill.style.width = `${((batchIndex + 1) / totalBatches) * 100}%`;
                        resolve(data.message || "");
                    }
                } catch (err) {
                    console.error("Error parsing SSE data:", err);
                }
            };

            eventSource.onerror = function(err) {
                eventSource.close();
                if (currentEventSource === eventSource) {
                    currentEventSource = null;
                }
                if (!resolved) {
                    reject(err);
                }
            };
        });
    }

    function computeOverallProgress(message, batchIndex, totalBatches) {
        let batchProgress = 0.1;

        if (message.includes("글로벌 지수 수집")) {
            batchProgress = 0.08;
        } else if (message.includes("글로벌 지수 뉴스 검색")) {
            batchProgress = 0.12;
        } else if (message.includes("글로벌 지수 Gemini 분석")) {
            batchProgress = 0.18;
        } else if (message.includes("주가 수집")) {
            const match = message.match(/\((\d+)\/(\d+)\)/);
            if (match) {
                batchProgress = 0.2 + (parseInt(match[1], 10) / parseInt(match[2], 10)) * 0.2;
            } else {
                batchProgress = 0.3;
            }
        } else if (message.includes("분석 시작")) {
            batchProgress = 0.45;
        } else if (message.includes("뉴스 기사 검색")) {
            batchProgress = 0.65;
        } else if (message.includes("Gemini 분석")) {
            batchProgress = 0.8;
        } else if (message.includes("분석 중")) {
            const match = message.match(/\((\d+)\/(\d+)\)/);
            if (match) {
                batchProgress = 0.45 + (parseInt(match[1], 10) / parseInt(match[2], 10)) * 0.5;
            } else {
                batchProgress = 0.7;
            }
        }

        return Math.min(99, ((batchIndex + batchProgress) / totalBatches) * 100);
    }

    function computeCategoryStats(allStocks) {
        const stats = {};

        Object.values(allStocks || {}).forEach((info) => {
            const category = info.category || "기타";
            if (!stats[category]) {
                stats[category] = { total: 0, count: 0 };
            }
            if (!info.error) {
                stats[category].total += info.change_pct || 0;
                stats[category].count += 1;
            }
        });

        Object.keys(stats).forEach((category) => {
            const entry = stats[category];
            entry.avg = entry.count ? entry.total / entry.count : 0;
            delete entry.total;
        });

        return stats;
    }

    // ─── 종목별 엑셀표 (on-page fundamentals table) ───────────────────────
    // Mirrors fundamentals.py's EXCEL_COLUMNS order/keys exactly.
    const FUNDAMENTALS_COLUMNS = [
        { key: "ticker", label: "Ticker", fmt: "text" },
        { key: "name", label: "회사명", fmt: "text" },
        { key: "market_cap_usd", label: "시총", fmt: "usd" },
        { key: "net_debt_usd", label: "순차입", fmt: "usd" },
        { key: "change_pct_1d", label: "전일비 등락율", fmt: "pct" },
        { key: "change_pct_2d", label: "2일전등락율", fmt: "pct" },
        { key: "change_pct_3d", label: "3일전등락율", fmt: "pct" },
        { key: "mktcap_52w_low_usd", label: "52주최저 시총", fmt: "usd" },
        { key: "mktcap_52w_high_usd", label: "52주 최고시총", fmt: "usd" },
        { key: "mktcap_52w_trend", label: "52주 시총추이", fmt: "text" },
        { key: "pct_of_52w_high", label: "52주 최고시총비현재가", fmt: "pct" },
        { key: "ev_ebitda_fy25", label: "EV/EBITDA(현재EV/25년말 EBITDA)", fmt: "ratio" },
        { key: "ev_ebitda_fy26", label: "EV/EBITDA(현재/26년말 EBITDA)", fmt: "ratio" },
        { key: "price_local", label: "주가(현지통화)", fmt: "num" },
        { key: "revenue_fy25_usd", label: "매출(FY25)", fmt: "usd" },
        { key: "revenue_fy26_usd", label: "매출(FY26)", fmt: "usd" },
        { key: "operating_margin_fy25", label: "영업이익율(FY25)", fmt: "pct" },
        { key: "operating_margin_fy26", label: "영업이익율(FY26)", fmt: "pct" },
        { key: "ebitda_fy25_usd", label: "EBITDA(FY25)", fmt: "usd" },
        { key: "ebitda_fy26_usd", label: "EBITDA(FY26)", fmt: "usd" },
        { key: "ev_usd", label: "EV", fmt: "usd" },
    ];

    function formatFundamentalCell(value, fmt) {
        if (value === null || value === undefined || value === "") return "-";
        if (fmt === "usd" || fmt === "num") {
            const num = Number(value);
            if (Number.isNaN(num)) return "-";
            return num.toLocaleString(undefined, { maximumFractionDigits: fmt === "usd" ? 0 : 2 });
        }
        if (fmt === "pct") {
            const num = Number(value);
            if (Number.isNaN(num)) return "-";
            return `${num.toFixed(2)}%`;
        }
        if (fmt === "ratio") {
            const num = Number(value);
            if (Number.isNaN(num)) return "-";
            return num.toFixed(2);
        }
        return String(value);
    }

    function renderFundamentalsTable(fundamentals) {
        if (!fundamentalsTableSection || !fundamentalsTable || !fundamentalsTableBody) return;
        const tickers = Object.keys(fundamentals || {});
        // 종목별 엑셀표 비활성(서버 FUNDAMENTALS_ENABLED=false)이면 저장된 과거 결과에 데이터가 있어도 숨김
        if (!fundamentalsEnabled || tickers.length === 0) {
            fundamentalsTableSection.style.display = "none";
            return;
        }

        const order = new Map(currentTickers.map((t, i) => [t.ticker, i]));
        tickers.sort((a, b) => (order.get(a) ?? 9999) - (order.get(b) ?? 9999));

        const thead = fundamentalsTable.querySelector("thead");
        if (thead) {
            thead.innerHTML = `<tr>${FUNDAMENTALS_COLUMNS.map(col => `<th>${escapeHtml(col.label)}</th>`).join("")}</tr>`;
        }

        fundamentalsTableBody.innerHTML = tickers.map(ticker => {
            const rec = fundamentals[ticker] || {};
            const cells = FUNDAMENTALS_COLUMNS.map(col => {
                const value = col.key === "ticker" ? ticker : rec[col.key];
                return `<td>${escapeHtml(formatFundamentalCell(value, col.fmt))}</td>`;
            }).join("");
            return `<tr>${cells}</tr>`;
        }).join("");

        fundamentalsTableSection.style.display = "block";
    }

    // ─── 엑셀/CSV 업로드로 종목별 값 보정 ──────────────────────────────────
    // 파일은 브라우저에서만 파싱하고, 실제 네트워크로는 작은 JSON 청크만
    // 보낸다 (파일 바이너리를 그대로 POST하면 사내 네트워크의 큰 요청 차단에
    // 걸릴 수 있어 이 구조를 택했다).

    const FUNDAMENTALS_UPLOAD_CHUNK_SIZE = 20;

    function parseFundamentalValue(raw, fmt) {
        if (raw === null || raw === undefined) return undefined;
        const str = String(raw).trim();
        if (str === "" || str === "-") return undefined;
        if (fmt === "text") return str;
        const cleaned = str.replace(/,/g, "").replace(/%/g, "").trim();
        const num = Number(cleaned);
        if (Number.isNaN(num)) return undefined;
        return num;
    }

    function rowsToFundamentalsOverrides(rows) {
        const overrides = {};
        for (const row of rows) {
            const tickerRaw = row["Ticker"] ?? row["ticker"] ?? row["TICKER"] ?? "";
            const ticker = String(tickerRaw).trim();
            if (!ticker) continue;
            const fields = {};
            for (const col of FUNDAMENTALS_COLUMNS) {
                if (col.key === "ticker") continue;
                const value = parseFundamentalValue(row[col.label], col.fmt);
                if (value !== undefined) fields[col.key] = value;
            }
            if (Object.keys(fields).length > 0) {
                overrides[ticker] = fields;
            }
        }
        return overrides;
    }

    // 가벼운 CSV 파서 (따옴표로 감싼 콤마/따옴표만 지원 — 라이브러리 없이 폴백 경로용)
    function parseCsvText(text) {
        const lines = text.split(/\r\n|\n|\r/).filter(l => l.length > 0);
        if (lines.length === 0) return [];
        const parseLine = (line) => {
            const fields = [];
            let cur = "";
            let inQuotes = false;
            for (let i = 0; i < line.length; i++) {
                const ch = line[i];
                if (inQuotes) {
                    if (ch === '"') {
                        if (line[i + 1] === '"') { cur += '"'; i++; }
                        else inQuotes = false;
                    } else {
                        cur += ch;
                    }
                } else if (ch === '"') {
                    inQuotes = true;
                } else if (ch === ",") {
                    fields.push(cur);
                    cur = "";
                } else {
                    cur += ch;
                }
            }
            fields.push(cur);
            return fields;
        };
        const headers = parseLine(lines[0]).map(h => h.trim());
        const rows = [];
        for (let i = 1; i < lines.length; i++) {
            const fields = parseLine(lines[i]);
            const row = {};
            headers.forEach((h, idx) => { row[h] = fields[idx] !== undefined ? fields[idx] : ""; });
            rows.push(row);
        }
        return rows;
    }

    function handleFundamentalsFileSelected(file) {
        if (!file) return;
        const name = file.name.toLowerCase();
        const reader = new FileReader();
        reader.onerror = () => {
            if (uploadExcelStatus) uploadExcelStatus.textContent = "파일을 읽는 중 오류가 발생했습니다.";
        };

        if (name.endsWith(".csv")) {
            reader.onload = (e) => {
                try {
                    const rows = parseCsvText(e.target.result);
                    uploadFundamentalsOverrides(rowsToFundamentalsOverrides(rows));
                } catch (err) {
                    if (uploadExcelStatus) uploadExcelStatus.textContent = "CSV 파싱 중 오류가 발생했습니다.";
                }
            };
            reader.readAsText(file, "utf-8");
        } else {
            if (typeof XLSX === "undefined") {
                if (uploadExcelStatus) uploadExcelStatus.textContent = "엑셀 파싱 라이브러리를 불러오지 못했습니다. CSV로 저장 후 다시 시도해주세요.";
                return;
            }
            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const wb = XLSX.read(data, { type: "array" });
                    const sheet = wb.Sheets[wb.SheetNames[0]];
                    const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
                    uploadFundamentalsOverrides(rowsToFundamentalsOverrides(rows));
                } catch (err) {
                    if (uploadExcelStatus) uploadExcelStatus.textContent = "엑셀 파싱 중 오류가 발생했습니다.";
                }
            };
            reader.readAsArrayBuffer(file);
        }
    }

    async function uploadFundamentalsOverrides(overrides) {
        const tickers = Object.keys(overrides);
        if (tickers.length === 0) {
            if (uploadExcelStatus) uploadExcelStatus.textContent = "인식할 수 있는 값이 없습니다 (Ticker 열을 확인해주세요).";
            return;
        }
        if (!currentDisplayDate) {
            if (uploadExcelStatus) uploadExcelStatus.textContent = "먼저 결과를 불러오거나 분석을 실행해주세요.";
            return;
        }

        const chunks = [];
        for (let i = 0; i < tickers.length; i += FUNDAMENTALS_UPLOAD_CHUNK_SIZE) {
            chunks.push(tickers.slice(i, i + FUNDAMENTALS_UPLOAD_CHUNK_SIZE));
        }

        if (uploadExcelBtn) uploadExcelBtn.disabled = true;
        let successCount = 0;
        let failCount = 0;

        for (let i = 0; i < chunks.length; i++) {
            if (uploadExcelStatus) uploadExcelStatus.textContent = `업로드 중... (${i + 1}/${chunks.length})`;
            const chunkOverrides = {};
            for (const t of chunks[i]) chunkOverrides[t] = overrides[t];
            try {
                const resp = await fetch("/api/results/fundamentals-override", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ date: currentDisplayDate, overrides: chunkOverrides }),
                });
                const data = await resp.json();
                if (resp.ok && data.success) {
                    for (const t of chunks[i]) {
                        currentFundamentals[t] = Object.assign({}, currentFundamentals[t] || {}, chunkOverrides[t]);
                    }
                    successCount += chunks[i].length;
                } else {
                    failCount += chunks[i].length;
                }
            } catch (e) {
                failCount += chunks[i].length;
            }
        }

        renderFundamentalsTable(currentFundamentals);
        if (uploadExcelBtn) uploadExcelBtn.disabled = false;
        if (uploadExcelStatus) {
            uploadExcelStatus.textContent = failCount > 0
                ? `완료: ${successCount}개 반영, ${failCount}개 실패`
                : `✓ ${successCount}개 종목 반영 완료`;
            setTimeout(() => { uploadExcelStatus.textContent = ""; }, 6000);
        }
    }

    if (uploadExcelBtn && fundamentalsUploadInput) {
        uploadExcelBtn.addEventListener("click", () => fundamentalsUploadInput.click());
        fundamentalsUploadInput.addEventListener("change", () => {
            const file = fundamentalsUploadInput.files && fundamentalsUploadInput.files[0];
            handleFundamentalsFileSelected(file);
            fundamentalsUploadInput.value = "";
        });
    }

    function renderMarketIndices(data) {
        if (!marketIndicesSection || !data || !data.indices) return;

        // Render index tiles
        const indices = data.indices || [];
        marketIndicesGrid.innerHTML = indices.map(idx => {
            const chg = idx.change_pct || 0;
            const cls = idx.error ? "error" : idx.is_closed ? "neutral" : chg > 0 ? "positive" : chg < 0 ? "negative" : "neutral";
            const sign = chg > 0 ? "+" : "";
            let changeText;
            if (idx.error) {
                changeText = "오류";
            } else if (idx.is_closed) {
                changeText = "휴장";
            } else {
                changeText = `${sign}${chg.toFixed(2)}%`;
            }
            return `<div class="market-index-item ${cls}">
                <span class="idx-region">${escapeHtml(idx.region)}</span>
                <span class="idx-name">${escapeHtml(idx.name)}</span>
                <span class="idx-change">${changeText}</span>
            </div>`;
        }).join("");

        // Render Gemini analysis
        if (data.analysis) {
            marketIndicesAnalysis.textContent = data.analysis;
            marketIndicesAnalysis.style.display = "block";
        }

        marketIndicesSection.style.display = "block";
    }

    function renderCategoryStats(stats) {
        if (!categoryStats || !stats || Object.keys(stats).length === 0) return;

        const entries = Object.entries(stats).sort((a, b) => Math.abs(b[1].avg) - Math.abs(a[1].avg));
        let html = '<h3 style="margin-bottom:10px;">카테고리별 평균 등락</h3><div class="category-stats-grid">';
        for (const [cat, s] of entries) {
            const cls = s.avg > 0 ? "positive" : s.avg < 0 ? "negative" : "neutral";
            const sign = s.avg > 0 ? "+" : "";
            html += `<div class="category-stat-item ${cls}">
                <span class="cat-name">${escapeHtml(cat)}</span>
                <span class="cat-avg">${sign}${s.avg.toFixed(2)}%</span>
                <span class="cat-count">${s.count}종목</span>
            </div>`;
        }
        html += "</div>";
        categoryStats.innerHTML = html;
        categoryStats.style.display = "block";
    }

    function renderAllStocksOverview(allStocks) {
        if (!allStocks || Object.keys(allStocks).length === 0) {
            allStocksOverview.innerHTML = "";
            return;
        }

        // Group by category
        const catGroups = {};
        for (const [ticker, info] of Object.entries(allStocks)) {
            const cat = info.category || "미분류";
            if (!catGroups[cat]) catGroups[cat] = [];
            catGroups[cat].push([ticker, info]);
        }
        // Sort items within each group
        for (const cat of Object.keys(catGroups)) {
            catGroups[cat].sort((a, b) => Math.abs(b[1].change_pct) - Math.abs(a[1].change_pct));
        }

        const makeItem = ([ticker, info]) => {
            if (info.error && info.change_pct === 0) {
                return `<div class="overview-item neutral" title="${escapeHtml(info.error)}">${escapeHtml(info.name || ticker)} (오류)</div>`;
            }
            const cls = info.change_pct > 0 ? "positive" : info.change_pct < 0 ? "negative" : "neutral";
            const filtered = Math.abs(info.change_pct) >= currentThreshold ? " filtered" : "";
            const sign = info.change_pct > 0 ? "+" : "";
            return `<div class="overview-item ${cls}${filtered}">${escapeHtml(info.name || ticker)} ${sign}${info.change_pct.toFixed(1)}%</div>`;
        };

        let overviewHtml = '<h3>전체 종목 변동률</h3>';
        const hasCats = Object.keys(catGroups).some(c => c !== "미분류");
        if (hasCats) {
            for (const [cat, items] of Object.entries(catGroups)) {
                overviewHtml += `<div class="overview-category-group">
                    <span class="overview-category-label">${escapeHtml(cat)}</span>
                    <div class="overview-grid">${items.map(makeItem).join("")}</div>
                </div>`;
            }
        } else {
            overviewHtml += `<div class="overview-grid">${Object.entries(catGroups["미분류"] || {}).map(makeItem).join("")}</div>`;
        }

        allStocksOverview.innerHTML = overviewHtml;
    }

    function appendAnalysisResults(results) {
        if (!results || results.length === 0) return;

        let html = "";
        for (const result of results) {
            const cls = result.change_pct > 0 ? "positive" : "negative";
            const sign = result.change_pct > 0 ? "+" : "";
            const analysisHtml = formatAnalysis(result.analysis);
            const modelLabel = result.model_used || "Gemini";

            // News badge
            let newsBadge = "";
            if (result.articles_found) {
                const sources = (result.articles_sources || []).join(", ");
                const srcLabel = sources ? ` (${sources})` : "";
                newsBadge = `<span class="news-badge">📰 뉴스 ${result.articles_count}건${srcLabel}</span>`;
            } else {
                newsBadge = `<span class="news-badge news-badge-none">Gemini 자체 분석</span>`;
            }

            // Article links (숨김: 개별이슈 미발견인 경우)
            const isNoIssue = (result.analysis || "").trim().startsWith("개별이슈 미발견");
            let articlesHtml = "";
            if (!isNoIssue && result.articles && result.articles.length > 0) {
                const articleItems = result.articles.map(a => {
                    const datePart = a.date
                        ? `<span class="article-date">${escapeHtml(a.date)}</span>`
                        : "";
                    const sourcePart = a.source
                        ? ` <small style="color:#5a6a7a;">(${escapeHtml(a.source)})</small>`
                        : "";
                    let titleHtml;
                    if (a.source === "Gmail 메모" && a.snippet) {
                        // Gmail: show email body (snippet) as the main content
                        titleHtml = `<span style="color:#c8d0da;font-weight:500;">${escapeHtml(a.title)}</span>`
                            + `<div style="margin-top:4px;padding:6px 8px;background:#1a1a2e;border-left:2px solid #555;font-size:0.83em;color:#a0aab8;white-space:pre-wrap;max-height:120px;overflow-y:auto;">${escapeHtml(a.snippet)}</div>`;
                    } else {
                        titleHtml = a.link
                            ? `<a href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(a.title)}</a>`
                            : escapeHtml(a.title);
                    }
                    return `<li>${datePart}${titleHtml}${sourcePart}</li>`;
                }).join("");

                articlesHtml = `
                    <div class="result-articles">
                        <h4>📰 근거 기사</h4>
                        <ul>${articleItems}</ul>
                    </div>
                `;
            }

            html += `
                <div class="result-card ${cls}">
                    <div class="result-header">
                        <span class="result-name">${escapeHtml(result.name)}</span>
                        <span class="result-change ${cls}">${sign}${result.change_pct.toFixed(1)}%</span>
                        ${newsBadge}
                        <span class="result-meta">${escapeHtml(modelLabel)}</span>
                    </div>
                    <div class="result-analysis">${analysisHtml}</div>
                    ${articlesHtml}
                </div>
            `;
        }
        analysisResults.insertAdjacentHTML("beforeend", html);
    }

    function formatAnalysis(text) {
        if (!text) return "<p>분석 결과 없음</p>";
        const paragraphs = text.split(/\n{2,}/).filter(Boolean);
        if (paragraphs.length <= 1) {
            const lines = text.split(/\n/).filter(Boolean);
            return lines.map(l => `<p>${escapeHtml(l)}</p>`).join("");
        }
        return paragraphs.map(p => `<p>${escapeHtml(p.trim())}</p>`).join("");
    }

    // ─── Utility Functions ────────────────────────────────────────────────

    function showError(msg) {
        errorSection.style.display = "block";
        errorText.textContent = msg;
        errorSection.className = "card error-section";
        setTimeout(() => { errorSection.style.display = "none"; }, 5000);
    }

    function showSuccess(msg) {
        errorSection.style.display = "block";
        errorText.textContent = msg;
        errorSection.className = "card error-section success";
        setTimeout(() => { errorSection.style.display = "none"; }, 3000);
    }

    function hideError() {
        errorSection.style.display = "none";
    }

    function escapeHtml(str) {
        const div = document.createElement("div");
        div.textContent = str;
        return div.innerHTML;
    }

    // ─── GCS 동기화 ───────────────────────────────────────────────────

    async function loadGcsStatus() {
        try {
            const resp = await fetch("/api/gcs/status");
            const data = await resp.json();
            const section = document.getElementById("gcsSyncSection");
            if (data.configured && section) {
                section.style.display = "";
                const badge = document.getElementById("gcsBucketBadge");
                if (badge) badge.textContent = data.bucket;
            }
        } catch (e) {
            // GCS not available – section stays hidden
        }
    }

    async function saveToGcs() {
        const btn = document.getElementById("gcsSaveBtn");
        const status = document.getElementById("gcsSyncStatus");
        if (!btn || !status) return;
        btn.disabled = true;
        status.textContent = "저장 중...";
        status.style.color = "";
        try {
            const resp = await fetch("/api/gcs/save", { method: "POST" });
            const data = await resp.json();
            if (data.success) {
                status.textContent = "✓ GCS 저장 완료";
                status.style.color = "var(--success, #10b981)";
            } else {
                const failed = Object.entries(data.uploaded || {}).filter(([, v]) => !v).map(([k]) => k).join(", ");
                status.textContent = `✗ 저장 실패 (${failed || "알 수 없음"})`;
                status.style.color = "#ef4444";
            }
        } catch (e) {
            status.textContent = "✗ 오류 발생";
            status.style.color = "#ef4444";
        } finally {
            btn.disabled = false;
            setTimeout(() => { status.textContent = ""; }, 5000);
        }
    }

    const gcsSaveBtn = document.getElementById("gcsSaveBtn");
    if (gcsSaveBtn) gcsSaveBtn.addEventListener("click", saveToGcs);

    loadGcsStatus();

    // ─── 저장된 결과 (홈페이지 기본값 / 날짜별 조회) ──────────────────────

    function renderFullResults(data) {
        resultsSection.style.display = "block";
        allStocksOverview.innerHTML = "";
        analysisResults.innerHTML = "";
        if (categoryStats) { categoryStats.innerHTML = ""; categoryStats.style.display = "none"; }
        if (marketIndicesSection) { marketIndicesSection.style.display = "none"; marketIndicesGrid.innerHTML = ""; marketIndicesAnalysis.style.display = "none"; }
        if (fundamentalsTableSection) fundamentalsTableSection.style.display = "none";
        if (emailCopySection) emailCopySection.style.display = "none";

        currentMarketData = data.market_data || null;
        currentAllStocks = data.all_stocks || {};
        currentCategoryStats = data.category_stats || {};
        currentResults = data.results || [];
        currentFundamentals = data.fundamentals || {};
        currentDisplayDate = data.date;

        if (data.market_data) renderMarketIndices(data.market_data);
        if (data.category_stats) renderCategoryStats(data.category_stats);
        renderAllStocksOverview(currentAllStocks);
        appendAnalysisResults(currentResults);
        renderFundamentalsTable(currentFundamentals);
        updateEmailCopyPreview();
    }

    async function loadDefaultResults() {
        try {
            const resp = await fetch("/api/results/latest");
            const data = await resp.json();
            if (!data.available) return;
            isLiveManualResult = false;
            renderFullResults(data);
            if (resultsDateBadge) {
                const sourceLabel = data.source === "scheduled" ? "자동" : "수동";
                resultsDateBadge.textContent = `${data.date} (기본값 · ${sourceLabel} 저장)`;
                resultsDateBadge.style.display = "inline-flex";
            }
            if (saveAsDefaultBtn) saveAsDefaultBtn.style.display = "none";
            if (downloadExcelBtn) downloadExcelBtn.style.display = "inline-flex";
        } catch (e) {
            // 아직 저장된 기본값이 없거나 GCS 미설정 — 빈 화면 유지
        }
    }

    async function saveCurrentAsDefault() {
        if (!saveAsDefaultBtn) return;
        saveAsDefaultBtn.disabled = true;
        try {
            const resp = await fetch("/api/results/save", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ date: currentDisplayDate }),
            });
            const data = await resp.json();
            if (data.success) {
                isLiveManualResult = false;
                saveAsDefaultBtn.style.display = "none";
                if (resultsDateBadge) resultsDateBadge.textContent = `${data.date} (기본값 · 수동 저장)`;
                showSuccess("이 결과가 홈페이지 기본값으로 저장되었습니다.");
                loadHistoricalDates();
            } else {
                showError(data.error || "저장에 실패했습니다.");
            }
        } catch (e) {
            showError("저장 중 오류가 발생했습니다.");
        } finally {
            saveAsDefaultBtn.disabled = false;
        }
    }

    async function loadHistoricalDates() {
        if (!historicalDateSelect) return;
        try {
            const resp = await fetch("/api/results/dates");
            const data = await resp.json();
            const options = (data.dates || []).map(d => `<option value="${d}">${d}</option>`).join("");
            historicalDateSelect.innerHTML = '<option value="">저장된 날짜 목록...</option>' + options;
        } catch (e) {
            // GCS 미설정 등 — 드롭다운은 빈 상태로 유지
        }
    }

    async function loadHistoricalResult(dateStr) {
        if (!dateStr) return;
        if (historicalStatus) historicalStatus.textContent = "불러오는 중...";
        try {
            const resp = await fetch(`/api/results/${encodeURIComponent(dateStr)}`);
            const data = await resp.json();
            if (!resp.ok) {
                if (historicalStatus) historicalStatus.textContent = data.error || "조회 실패";
                return;
            }
            isLiveManualResult = false;
            renderFullResults(data);
            if (resultsDateBadge) {
                resultsDateBadge.textContent = `${data.date} (조회 중 · 기본값 아님)`;
                resultsDateBadge.style.display = "inline-flex";
            }
            if (saveAsDefaultBtn) saveAsDefaultBtn.style.display = "none";
            if (downloadExcelBtn) downloadExcelBtn.style.display = "inline-flex";
            if (backToDefaultBtn) backToDefaultBtn.style.display = "inline-flex";
            if (historicalStatus) historicalStatus.textContent = "";
            if (dateSearchSection) dateSearchSection.scrollIntoView({ behavior: "smooth", block: "start" });
        } catch (e) {
            if (historicalStatus) historicalStatus.textContent = "조회 중 오류가 발생했습니다.";
        }
    }

    function downloadExcel() {
        const d = currentDisplayDate || "";
        window.location.href = `/api/export/excel?date=${encodeURIComponent(d)}`;
    }

    if (saveAsDefaultBtn) saveAsDefaultBtn.addEventListener("click", saveCurrentAsDefault);
    if (downloadExcelBtn) downloadExcelBtn.addEventListener("click", downloadExcel);
    if (historicalLoadBtn) {
        historicalLoadBtn.addEventListener("click", () => {
            loadHistoricalResult(historicalDateInput ? historicalDateInput.value : "");
        });
    }
    if (historicalDateSelect) {
        historicalDateSelect.addEventListener("change", () => {
            if (historicalDateSelect.value) loadHistoricalResult(historicalDateSelect.value);
        });
    }
    if (backToDefaultBtn) {
        backToDefaultBtn.addEventListener("click", () => {
            backToDefaultBtn.style.display = "none";
            loadDefaultResults();
        });
    }

    // ─── 종목별 결과 조회 ────────────────────────────────────────────────

    function populateTickerSearchSelect() {
        if (!tickerSearchSelect) return;
        const prevValue = tickerSearchSelect.value;
        const options = currentTickers.map(t =>
            `<option value="${escapeHtml(t.ticker)}">${escapeHtml(t.ticker)}${t.name ? ` · ${escapeHtml(t.name)}` : ""}</option>`
        ).join("");
        tickerSearchSelect.innerHTML = '<option value="">종목 선택...</option>' + options;
        if (prevValue && currentTickers.some(t => t.ticker === prevValue)) {
            tickerSearchSelect.value = prevValue;
        }
    }

    // 기간 기본값: 최근 30일 (제한은 없음 — 사용자가 자유롭게 변경 가능)
    if (tickerSearchEndDate && !tickerSearchEndDate.value) {
        tickerSearchEndDate.value = getKstDateString();
    }
    if (tickerSearchStartDate && !tickerSearchStartDate.value) {
        const now = new Date();
        const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
        kst.setUTCDate(kst.getUTCDate() - 30);
        tickerSearchStartDate.value = kst.toISOString().slice(0, 10);
    }

    async function runTickerSearch() {
        const ticker = tickerSearchSelect ? tickerSearchSelect.value : "";
        const start = tickerSearchStartDate ? tickerSearchStartDate.value : "";
        const end = tickerSearchEndDate ? tickerSearchEndDate.value : "";

        if (!ticker) {
            if (tickerSearchStatus) tickerSearchStatus.textContent = "종목을 선택해주세요.";
            return;
        }
        if (!start || !end) {
            if (tickerSearchStatus) tickerSearchStatus.textContent = "기간을 선택해주세요.";
            return;
        }

        if (tickerSearchStatus) tickerSearchStatus.textContent = "조회 중...";
        if (tickerSearchBtn) tickerSearchBtn.disabled = true;

        try {
            const params = new URLSearchParams({ ticker, start, end });
            const resp = await fetch(`/api/results/ticker-history?${params.toString()}`);
            const data = await resp.json();
            if (!resp.ok) {
                if (tickerSearchStatus) tickerSearchStatus.textContent = data.error || "조회 실패";
                if (tickerSearchResultContainer) tickerSearchResultContainer.style.display = "none";
                return;
            }
            renderTickerSearchResults(data.rows || []);
            if (tickerSearchStatus) {
                tickerSearchStatus.textContent = data.rows && data.rows.length > 0
                    ? ""
                    : "해당 기간에 저장된 결과가 없습니다.";
            }
        } catch (e) {
            if (tickerSearchStatus) tickerSearchStatus.textContent = "조회 중 오류가 발생했습니다.";
        } finally {
            if (tickerSearchBtn) tickerSearchBtn.disabled = false;
        }
    }

    function renderTickerSearchResults(rows) {
        if (!tickerSearchTableBody || !tickerSearchResultContainer) return;
        if (rows.length === 0) {
            tickerSearchResultContainer.style.display = "none";
            tickerSearchTableBody.innerHTML = "";
            return;
        }

        tickerSearchTableBody.innerHTML = rows.map(row => {
            let changeHtml = "-";
            if (typeof row.change_pct === "number") {
                const cls = row.change_pct > 0 ? "positive" : row.change_pct < 0 ? "negative" : "neutral";
                const sign = row.change_pct > 0 ? "+" : "";
                changeHtml = `<span class="result-change ${cls}">${sign}${row.change_pct.toFixed(1)}%</span>`;
            }

            let reasonText;
            if (row.error) {
                reasonText = "데이터 오류";
            } else if (row.analyzed) {
                reasonText = row.analysis || "-";
            } else {
                reasonText = "임계값 미만 (분석 안함)";
            }

            return `<tr>
                <td>${escapeHtml(row.date)}</td>
                <td>${changeHtml}</td>
                <td style="white-space:pre-wrap;text-align:left;">${escapeHtml(reasonText)}</td>
            </tr>`;
        }).join("");

        tickerSearchResultContainer.style.display = "block";
    }

    if (tickerSearchBtn) tickerSearchBtn.addEventListener("click", runTickerSearch);
});
