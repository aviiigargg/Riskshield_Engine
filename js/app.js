import {
  initSession,
  handleLogin,
  handleLogout,
  getActiveRules,
  updateRuleSetting,
  resetRulesToDefault,
  loadSampleData,
  runEvaluation,
  fetchEvaluationHistory,
  submitOfficerOverride,
  resetOfficerDecision,
  fetchMyApplications,
} from "./controller.js";

let activePopupCloseCallback = null;

function showPopup(title, message, isError = false, onClose = null) {
  let overlay = document.getElementById("rs-popup-overlay");

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "rs-popup-overlay";
    overlay.className = "popup-overlay";
    overlay.innerHTML =
      '<div class="popup-box" role="dialog" aria-modal="true">' +
      '<h3 id="rs-popup-title" class="popup-title"></h3>' +
      '<p id="rs-popup-message" class="popup-message"></p>' +
      '<button type="button" id="rs-popup-ok" class="primary-button popup-ok-btn">OK</button>' +
      "</div>";
    document.body.appendChild(overlay);

    const closeModal = () => {
      overlay.classList.remove("open");
      const callback = activePopupCloseCallback;
      activePopupCloseCallback = null;
      if (callback) {
        callback();
      }
    };

    document.getElementById("rs-popup-ok").addEventListener("click", closeModal);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) {
        closeModal();
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && overlay.classList.contains("open")) {
        closeModal();
      }
    });
  }

  const titleEl = document.getElementById("rs-popup-title");
  const messageEl = document.getElementById("rs-popup-message");
  const okBtn = document.getElementById("rs-popup-ok");

  titleEl.textContent = title;
  titleEl.className = isError ? "popup-title error" : "popup-title";
  messageEl.textContent = message;
  activePopupCloseCallback = onClose;

  overlay.classList.add("open");
  okBtn.focus();
}

function redirectByRole(role) {
    if (role === "risk_analyst") {
        window.location.href = "risk_analyst.html";
    } else if (role === "loan_officer") {
        window.location.href = "loan_officer.html";
    } else if (role === "client") {
        window.location.href = "user_page.html";
    } else {
        showPopup("Error", "Invalid account role.", true);
    }
}


function setupNavbarAndRoles(user, permissions) {
  const menuSummary = document.querySelector(".page-menu summary");
  const menuLinks = document.querySelector(".menu-links");

  if (menuSummary) {
    menuSummary.textContent = user.displayName + " (" + user.accountId + ")";
  }

  if (menuLinks && menuLinks.dataset.initialized !== "true") {
    menuLinks.dataset.initialized = "true";
    const loginLink = menuLinks.querySelector('a[href="login.html"], a[href="index.html"]');
    if (loginLink) {
      loginLink.href = "index.html";
      loginLink.textContent = "Logout";
      loginLink.addEventListener("click", async (event) => {
        event.preventDefault();
        await handleLogout();
        window.location.href = "index.html";
      });
    }

    
    if (user.role === "client") {
      const analystLink = menuLinks.querySelector('a[href="risk_analyst.html"]');
      const officerLink = menuLinks.querySelector('a[href="loan_officer.html"]');
      if (analystLink) analystLink.style.display = "none";
      if (officerLink) officerLink.style.display = "none";
    }
  }

  const currentPage = window.location.pathname.split("/").pop();
  if (
    user.role === "client" &&
    (currentPage === "risk_analyst.html" ||
      currentPage === "risk_analyst" ||
      currentPage === "loan_officer.html" ||
      currentPage === "loan_officer")
  ) {
    window.location.href = "user_page.html";
    return false;
  }

  return true;
}

function initLoginPage() {
  const loginForm = document.querySelector(".login-form");
  if (!loginForm || loginForm.dataset.initialized === "true") return;
  loginForm.dataset.initialized = "true";

  const passwordInput = document.getElementById("password");
  const toggleBtn = document.getElementById("toggle-password");
  const eyeIcon = document.getElementById("eye-icon");

  if (toggleBtn && passwordInput && eyeIcon) {
    toggleBtn.addEventListener("click", () => {
      if (passwordInput.type === "password") {
        passwordInput.type = "text";
        toggleBtn.setAttribute("aria-label", "Hide password");
        eyeIcon.innerHTML =
          '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"></path>' +
          '<path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path>' +
          '<line x1="1" y1="1" x2="23" y2="23"></line>';
      } else {
        passwordInput.type = "password";
        toggleBtn.setAttribute("aria-label", "Show password");
        eyeIcon.innerHTML =
          '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>' +
          '<circle cx="12" cy="12" r="3"></circle>';
      }
    });
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const userId = document.getElementById("user-id").value;
    const password = passwordInput.value;
    const res = await handleLogin(userId, password);

    if (!res.success) {
      showPopup("Sign In Failed", res.errorMessage, true);
      return;
    }

    showPopup(
      "Signed In",
      "Welcome back, " + res.user.displayName + ".",
      false,
      () => redirectByRole(res.user.role)
    );
  });
}

function getDecisionMeta(decision) {
  if (decision === "Approve" || decision === "Approved") {
    return { badgeClass: "approve", label: "Approved" };
  }
  if (decision === "Review" || decision === "Keep under review" || decision === "Under Review") {
    return { badgeClass: "review", label: "Under Review" };
  }
  return { badgeClass: "decline", label: "Rejected" };
}

function formatDecisionBadge(decision) {
  const meta = getDecisionMeta(decision);
  return '<span class="badge ' + meta.badgeClass + '">' + meta.label + "</span>";
}

function formatDecisionText(decision) {
  return getDecisionMeta(decision).label;
}

function renderMyApplications() {
    const section = document.getElementById("my-applications");
    const history = document.getElementById("application-history");

    if (!section || !history) return;

    const applications = fetchMyApplications();

    if (applications === null) {
        section.style.display = "none";
        return;
    }

    const summaryEl = section.querySelector("summary");
    if (summaryEl) {
        summaryEl.textContent = "My applications (" + applications.length + ")";
    }

    section.style.display = "block";
    history.innerHTML = "";

    if (applications.length === 0) {
        history.textContent = "No applications submitted yet.";
        return;
    }

    for (const app of applications) {
        const heading = document.createElement("h3");
        heading.textContent = app.applicationId;

        const summary = document.createElement("p");
        summary.textContent =
            "Loan Amount: ₹" + app.inputs.requestedAmount.toLocaleString("en-IN") +
            " · Risk Score: " + app.riskScore + "/100" +
            " · Suggested: " + formatDecisionText(app.decision);

        const status = document.createElement("p");

        if (app.officerOverride) {
            status.textContent = "Officer decision: " + formatDecisionText(app.officerOverride.action);
        } else {
            status.textContent = "Officer decision: Not recorded";
        }

        const finalStatus = document.createElement("p");
        finalStatus.textContent =
            "Final decision: " +
            (app.officerOverride
                ? formatDecisionText(app.officerOverride.action)
                : formatDecisionText(app.decision));

        history.appendChild(heading);
        history.appendChild(summary);
        history.appendChild(status);
        history.appendChild(finalStatus);

        if (app.officerOverride &&
            app.officerOverride.action === "Rejected") {

            const reason = document.createElement("p");

            reason.textContent = "Rejection reason: " +
                (app.officerOverride.rejectionReason || "Not recorded");

            history.appendChild(reason);
        }

        history.appendChild(document.createElement("hr"));
    }
}

function initUserPage() {
  const form = document.getElementById("application-form");
  if (!form || form.dataset.initialized === "true") return;
  form.dataset.initialized = "true";

  const header = form.querySelector(".card-header");
  const sampleBar = document.createElement("div");
  sampleBar.style.display = "flex";
  sampleBar.style.gap = "10px";
  sampleBar.style.flexWrap = "wrap";
  sampleBar.style.marginTop = "14px";
  sampleBar.innerHTML =
    '<button type="button" data-sample="approveCase">Load Approve Sample</button>' +
    '<button type="button" data-sample="reviewCase">Load Under Review Sample</button>' +
    '<button type="button" data-sample="declineCase">Load Decline Sample</button>';
  header.appendChild(sampleBar);

  sampleBar.addEventListener("click", (event) => {
    const key = event.target.getAttribute("data-sample");
    if (!key) return;
    const sample = loadSampleData(key);
    if (!sample) return;

    document.getElementById("loan-amount").value = sample.requestedAmount;
    document.getElementById("loan-tenure").value = String(sample.loanTenure);
    document.getElementById("annual-income").value = sample.annualIncome;
    document.getElementById("employment-duration").value = sample.employmentMonths;
    document.getElementById("credit-score").value = sample.creditScore;
    document.getElementById("credit-history").value = sample.creditHistoryMonths;
    document.getElementById("missed-payments").value = sample.missedPayments12m;
    document.getElementById("monthly-debt").value = sample.monthlyDebt;
    document.getElementById("monthly-expenses").value = sample.monthlyExpenses;
  });

  const resultCard = document.createElement("section");
  resultCard.className = "card";
  resultCard.style.display = "none";
  form.parentNode.appendChild(resultCard);

  form.addEventListener("reset", () => {
    resultCard.style.display = "none";
  });

  const submitBtn = document.getElementById("submit-application");
  submitBtn.addEventListener("click", () => {
    const rawInput = {
      requestedAmount: document.getElementById("loan-amount").value,
      loanTenure: document.getElementById("loan-tenure").value,
      annualIncome: document.getElementById("annual-income").value,
      employmentMonths: document.getElementById("employment-duration").value,
      creditScore: document.getElementById("credit-score").value,
      creditHistoryMonths: document.getElementById("credit-history").value,
      missedPayments12m: document.getElementById("missed-payments").value,
      monthlyDebt: document.getElementById("monthly-debt").value,
      monthlyExpenses: document.getElementById("monthly-expenses").value
    };

    const evaluation = runEvaluation(rawInput);
    if (!evaluation.success) {
      const errorMsg = evaluation.configError
        ? evaluation.configError
        : Object.values(evaluation.fieldErrors).join(" ");
      resultCard.style.display = "none";
      showPopup("Invalid Application", errorMsg, true);
      return;
    }

    const res = evaluation.result;
    const { badgeClass, label: badgeLabel } = getDecisionMeta(res.decision);

    let rowsHtml = "";
    for (let i = 0; i < res.ruleBreakdown.length; i++) {
      const item = res.ruleBreakdown[i];
      let statusClass = "pass";
      if (!item.enabled) statusClass = "muted";
      else if (item.triggered) statusClass = "fail";

      rowsHtml +=
        "<tr>" +
        "<td>" + item.label + "</td>" +
        "<td>" + item.applicantDisplay + "</td>" +
        "<td>" + item.limitDisplay + "</td>" +
        '<td class="' + statusClass + '">' + item.explanation + "</td>" +
        "</tr>";
    }

    resultCard.innerHTML =
      '<div class="card-header">' +
      "<h2>Evaluation Result (" + res.applicationId + ")</h2>" +
      '<p class="muted">0–34: Approved · 35–64: Under Review · 65–100: Rejected</p>' +
      "</div>" +
      '<div class="card-body">' +
      '<div class="result-summary">' +
      '<div><p class="muted">Calculated risk score</p><p class="score">' + res.riskScore + " <span>/ 100</span></p></div>" +
      '<div><p class="muted">Engine suggestion</p><span class="badge ' + badgeClass + '">' + badgeLabel + "</span></div>" +
      '<div><p class="muted">Net disposable income</p><p>₹' + res.derivedMetrics.netDisposableIncome.toLocaleString("en-IN") + " / month</p></div>" +
      "</div>" +
      '<div class="table-wrap"><table class="rules-table">' +
      "<thead><tr><th>Parameter</th><th>Your value</th><th>Analyst limit</th><th>Explanation</th></tr></thead>" +
      "<tbody>" + rowsHtml + "</tbody></table></div>" +
      "</div>";

    resultCard.style.display = "block";
    renderMyApplications();

    showPopup(
      "Application Submitted",
      "Application " + res.applicationId + " evaluated. Risk Score: " + res.riskScore + "/100 (" + badgeLabel + ").",
      false,
      () => resultCard.scrollIntoView({ behavior: "smooth" })
    );
  });
}

function initAnalystPage(permissions) {
  const form = document.querySelector(".analyst-page form.card");
  if (!form || form.dataset.initialized === "true") return;
  form.dataset.initialized = "true";

  const fieldMap = [
    { id: "R1_CREDIT_SCORE", checkId: "use-credit", inputId: "credit-limit", isMultiple: false },
    { id: "R5_CREDIT_HISTORY", checkId: "use-history", inputId: "history-limit", isMultiple: false },
    { id: "R3_MISSED_PAYMENTS", checkId: "use-missed", inputId: "missed-limit", isMultiple: false },
    { id: "R2_DTI", checkId: "use-debt", inputId: "debt-limit", isMultiple: false },
    { id: "R4_LTI", checkId: "use-loan", inputId: "loan-limit", isMultiple: true },
    { id: "R6_DISPOSABLE_INCOME", checkId: "use-disposable", inputId: "disposable-limit", isMultiple: false }
  ];

  function renderRulesIntoForm(rules) {
    for (let i = 0; i < fieldMap.length; i++) {
      const mapItem = fieldMap[i];
      const rule = rules.find((r) => r.id === mapItem.id);
      if (!rule) continue;

      const checkbox = document.getElementById(mapItem.checkId);
      const input = document.getElementById(mapItem.inputId);
      checkbox.checked = rule.enabled;
      input.value = mapItem.isMultiple ? (rule.threshold / 100) : rule.threshold;

      if (!permissions.canEditParameters) {
        checkbox.disabled = true;
        input.disabled = true;
      }
    }
  }

  renderRulesIntoForm(getActiveRules());

  const saveBtn = form.querySelector(".save-button");
  const resetBtn = form.querySelector('button[type="reset"]');

  if (!permissions.canEditParameters) {
    saveBtn.style.display = "none";
    resetBtn.style.display = "none";
    const statusMsg = document.createElement("p");
    statusMsg.style.marginTop = "14px";
    statusMsg.className = "muted";
    statusMsg.textContent = "Read-only mode: only Risk Analysts can modify parameters.";
    form.querySelector(".card-body").appendChild(statusMsg);
    return;
  }

  saveBtn.addEventListener("click", () => {
    const activeRules = getActiveRules();
    let checkedCount = 0;

    for (let i = 0; i < fieldMap.length; i++) {
      const mapItem = fieldMap[i];
      const enabled = document.getElementById(mapItem.checkId).checked;
      if (!enabled) continue;

      checkedCount++;
      const rule = activeRules.find((r) => r.id === mapItem.id);
      if (!rule) continue;

      const rawText = document.getElementById(mapItem.inputId).value.trim();
      const rawVal = Number(rawText);
      const storedThreshold = mapItem.isMultiple ? Math.round(rawVal * 100) : rawVal;

      if (rawText === "" || isNaN(storedThreshold) || storedThreshold < rule.minThreshold || storedThreshold > rule.maxThreshold) {
        const minDisplay = mapItem.isMultiple ? (rule.minThreshold / 100) + "×" : rule.minThreshold;
        const maxDisplay = mapItem.isMultiple ? (rule.maxThreshold / 100) + "×" : rule.maxThreshold;
        showPopup("Validation Error", rule.label + " limit must be between " + minDisplay + " and " + maxDisplay + ".", true);
        return;
      }
    }

    if (checkedCount === 0) {
      showPopup("Validation Error", "Please enable at least one parameter before saving.", true);
      return;
    }

    for (let i = 0; i < fieldMap.length; i++) {
      const mapItem = fieldMap[i];
      const enabled = document.getElementById(mapItem.checkId).checked;
      if (enabled) {
        const rawVal = Number(document.getElementById(mapItem.inputId).value.trim());
        const storedThreshold = mapItem.isMultiple ? Math.round(rawVal * 100) : rawVal;
        updateRuleSetting(mapItem.id, true, storedThreshold);
      } else {
        updateRuleSetting(mapItem.id, false);
      }
    }

    renderRulesIntoForm(getActiveRules());
    showPopup("Parameters Saved", "Parameters saved successfully.");
  });

  resetBtn.addEventListener("click", (event) => {
    event.preventDefault();
    const defaults = resetRulesToDefault();
    renderRulesIntoForm(defaults);
    showPopup("Parameters Reset", "Parameters reset to defaults.");
  });
}

function initOfficerPage(permissions) {
  const officerMain = document.querySelector(".officer-page");
  if (!officerMain || officerMain.dataset.initialized === "true") return;
  officerMain.dataset.initialized = "true";

  const cards = officerMain.querySelectorAll("section.card");
  const listCard = cards[0];
  const detailCard = cards[1];
  const countText = listCard.querySelector(".card-header .muted");
  const filterSelect = document.getElementById("outcome-filter");
  const tableBody = listCard.querySelector(".application-table tbody");

  let selectedId = null;

  function renderDetail(app) {
    if (!app) {
      detailCard.style.display = "none";
      return;
    }
    detailCard.style.display = "block";

    detailCard.querySelector(".card-header h2").textContent = "Application " + app.applicationId;
    detailCard.querySelector(".card-header .muted").textContent = app.officerOverride
      ? "Final decision: " + formatDecisionText(app.officerOverride.action) + " (" + app.officerOverride.officerId + ")"
      : "Officer decision: not recorded · Final decision: " + formatDecisionText(app.decision);

    const enabledRules = app.ruleBreakdown.filter((r) => r.enabled);
    const failedCount = enabledRules.filter((r) => r.triggered).length;

    const summary = detailCard.querySelector(".result-summary");
    summary.innerHTML =
      '<div><p class="muted">Calculated risk score</p><p class="score">' + app.riskScore + " <span>/ 100</span></p></div>" +
      '<div><p class="muted">Engine suggestion</p>' + formatDecisionBadge(app.decision) + "</div>" +
      '<div><p class="muted">Rule results</p><p>' + failedCount + " of " + enabledRules.length + " enabled checks failed</p></div>";

    const finGrid = detailCard.querySelector(".financial-grid");
    finGrid.innerHTML =
      '<div><p class="muted">Requested loan</p><p>₹' + app.inputs.requestedAmount.toLocaleString("en-IN") + "</p></div>" +
      '<div><p class="muted">Loan tenure</p><p>' + app.inputs.loanTenure + " months</p></div>" +
      '<div><p class="muted">Annual income</p><p>₹' + app.inputs.annualIncome.toLocaleString("en-IN") + "</p></div>" +
      '<div><p class="muted">Employment duration</p><p>' + app.inputs.employmentMonths + " months</p></div>" +
      '<div><p class="muted">Credit score</p><p>' + app.inputs.creditScore + "</p></div>" +
      '<div><p class="muted">Credit history</p><p>' + app.inputs.creditHistoryMonths + " months</p></div>" +
      '<div><p class="muted">Missed payments</p><p>' + app.inputs.missedPayments12m + " in the last 12 months</p></div>" +
      '<div><p class="muted">Monthly debt</p><p>₹' + app.inputs.monthlyDebt.toLocaleString("en-IN") + "</p></div>" +
      '<div><p class="muted">Monthly expenses</p><p>₹' + app.inputs.monthlyExpenses.toLocaleString("en-IN") + "</p></div>";

    const rulesTbody = detailCard.querySelector(".rules-table tbody");
    let rulesHtml = "";
    for (let i = 0; i < app.ruleBreakdown.length; i++) {
      const r = app.ruleBreakdown[i];
      let cls = "pass";
      if (!r.enabled) cls = "muted";
      else if (r.triggered) cls = "fail";

      rulesHtml +=
        "<tr>" +
        "<td>" + r.label + "</td>" +
        "<td>" + r.applicantDisplay + "</td>" +
        "<td>" + r.limitDisplay + "</td>" +
        '<td class="' + cls + '">' + r.explanation + "</td>" +
        "</tr>";
    }
    rulesTbody.innerHTML = rulesHtml;

    const decisionForm = detailCard.querySelector(".decision-form");
    if (!permissions.canOverrideReview) {
      decisionForm.style.display = "none";
    } else {
      decisionForm.style.display = "block";
      const decisionSelect = document.getElementById("officer-decision");
      const notesInput = document.getElementById("officer-notes");
      const reasonInput = document.getElementById("rejection-reason");
      const rejectionDetails = detailCard.querySelector(".rejection-details");

      if (app.officerOverride) {
        if (app.officerOverride.action === "Approved") decisionSelect.value = "approve";
        else if (app.officerOverride.action === "Keep under review") decisionSelect.value = "review";
        else if (app.officerOverride.action === "Rejected") decisionSelect.value = "decline";
        notesInput.value = app.officerOverride.notes || "";
        reasonInput.value = app.officerOverride.rejectionReason || "";
        if (rejectionDetails) {
          rejectionDetails.open = app.officerOverride.action === "Rejected";
        }
      } else {
        decisionSelect.value = "";
        notesInput.value = "";
        reasonInput.value = "";
        if (rejectionDetails) {
          rejectionDetails.open = false;
        }
      }
    }
  }

  function renderTable() {
    const history = fetchEvaluationHistory();
    const allRecords = history.records;
    const filterValue = filterSelect.value;

    const filtered = allRecords.filter((item) => {
      if (filterValue === "All outcomes") return true;
      if (filterValue === "Approved" && item.decision === "Approve") return true;
      if ((filterValue === "Review" || filterValue === "Under Review") && item.decision === "Review") return true;
      if (filterValue === "Rejected" && item.decision === "Decline") return true;
      return false;
    });

    countText.textContent = filtered.length + " applications";

    if (filtered.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="7" class="muted">No evaluated applications found.</td></tr>';
      renderDetail(null);
      return;
    }

    if (!selectedId || !filtered.some((item) => item.applicationId === selectedId)) {
      selectedId = filtered[0].applicationId;
    }

    let rowsHtml = "";
    for (let i = 0; i < filtered.length; i++) {
      const item = filtered[i];
      const isSelected = item.applicationId === selectedId;

      const officerBadgeCell = item.officerOverride
        ? "<td>" + formatDecisionBadge(item.officerOverride.action) + "</td>"
        : '<td class="muted">Not recorded</td>';

      const finalBadgeCell = item.officerOverride
        ? "<td>" + formatDecisionBadge(item.officerOverride.action) + "</td>"
        : "<td>" + formatDecisionBadge(item.decision) + "</td>";

      rowsHtml +=
        '<tr class="' + (isSelected ? "selected-row" : "") + '">' +
        "<td>" + item.applicationId + "</td>" +
        "<td>₹" + item.inputs.requestedAmount.toLocaleString("en-IN") + "</td>" +
        "<td>" + item.riskScore + " / 100</td>" +
        "<td>" + formatDecisionBadge(item.decision) + "</td>" +
        officerBadgeCell +
        '<td><button type="button" class="view-button" data-appid="' + item.applicationId + '">' +
        (isSelected ? "Viewing" : "View details") +
        "</button></td>" +
        finalBadgeCell +
        "</tr>";
    }
    tableBody.innerHTML = rowsHtml;

    const activeApp = filtered.find((item) => item.applicationId === selectedId);
    renderDetail(activeApp);
  }

  tableBody.addEventListener("click", (event) => {
    const appId = event.target.getAttribute("data-appid");
    if (!appId) return;
    selectedId = appId;
    renderTable();
  });

  filterSelect.addEventListener("change", () => {
    renderTable();
  });

  const decisionSelect = document.getElementById("officer-decision");
  const rejectionDetails = detailCard.querySelector(".rejection-details");
  if (decisionSelect && rejectionDetails) {
    decisionSelect.addEventListener("change", () => {
      if (decisionSelect.value === "decline") {
        rejectionDetails.open = true;
      }
    });
  }

  const saveDecisionBtn = detailCard.querySelector(".save-button");

  saveDecisionBtn.addEventListener("click", () => {
    if (!selectedId) return;
    const rawDecision = document.getElementById("officer-decision").value;
    let actionLabel = "";
    if (rawDecision === "approve") actionLabel = "Approved";
    else if (rawDecision === "review") actionLabel = "Keep under review";
    else if (rawDecision === "decline") actionLabel = "Rejected";

    if (!actionLabel) {
      showPopup("Selection Required", "Please select a decision first.", true);
      return;
    }

    const notes = document.getElementById("officer-notes").value;
    const rejectionReason = document.getElementById("rejection-reason").value;

    const res = submitOfficerOverride(selectedId, actionLabel, notes, rejectionReason);
    if (!res.success) {
      if (actionLabel === "Rejected" && rejectionDetails) {
        rejectionDetails.open = true;
      }
      showPopup("Error", res.errorMessage, true, () => {
        if (actionLabel === "Rejected") {
          document.getElementById("rejection-reason").focus();
        }
      });
      return;
    }

    renderTable();
    showPopup("Decision Saved", "Decision saved as " + formatDecisionText(actionLabel) + ".");
  });

  const resetDecisionBtn = document.getElementById("reset-decision-btn");
  if (resetDecisionBtn) {
    resetDecisionBtn.addEventListener("click", () => {
      if (!selectedId) return;

      const res = resetOfficerDecision(selectedId);
      if (!res.success) {
        showPopup("Error", res.errorMessage, true);
        return;
      }

      renderTable();
      showPopup("Decision Reset", "This decision has been reset to default.");
    });
  }

  renderTable();
}

const isLoginPage = Boolean(document.querySelector(".login-form"));

if (isLoginPage) {
  initLoginPage();
} else {
  initSession((user, permissions) => {
    if (!user) {
      window.location.href = "index.html";
      return;
    }

    const allowed = setupNavbarAndRoles(user, permissions);
    if (!allowed) return;

    initUserPage();
    renderMyApplications();
    initAnalystPage(permissions);
    initOfficerPage(permissions);
    document.body.style.visibility = "visible";
  });
}