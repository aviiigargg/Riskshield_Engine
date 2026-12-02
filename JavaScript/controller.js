import { loginUser, logoutUser, watchAuthState } from "./auth.js";
import { DEFAULT_RULES_CONFIG } from "./config.js";
import { evaluateApplication } from "./engine.js";
import { SAMPLE_APPLICATIONS, getSampleByKey } from "./samples.js";
import {
  getHistory,
  saveEvaluation,
  clearHistory,
  overrideFlaggedApplication,
  resetOfficerOverride,
  getPermissionsForRole
} from "./storage.js";

const RULES_STORAGE_KEY = "riskshield_rules_config";
let currentUser = null;

function loadStoredRules() {
  try {
    const saved = localStorage.getItem(RULES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length === DEFAULT_RULES_CONFIG.length) {
        return parsed;
      }
    }
  } catch (error) {
  }
  return JSON.parse(JSON.stringify(DEFAULT_RULES_CONFIG));
}

function saveStoredRules(rules) {
  try {
    localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(rules));
  } catch (error) {
  }
}

let currentRules = loadStoredRules();

function initSession(onUserChange) {
  watchAuthState((user) => {
    currentUser = user;
    const permissions = user ? getPermissionsForRole(user.role) : null;
    onUserChange(user, permissions);
  });
}

async function handleLogin(accountId, password) {
  const response = await loginUser(accountId, password);
  if (response.success) {
    currentUser = response.user;
  }
  return response;
}

async function handleLogout() {
  const response = await logoutUser();
  if (response.success) {
    currentUser = null;
  }
  return response;
}

function getActiveRules() {
  currentRules = loadStoredRules();
  return currentRules;
}

function updateRuleSetting(ruleId, enabled, newThreshold) {
  if (!currentUser || !getPermissionsForRole(currentUser.role).canEditParameters) {
    return {
      success: false,
      errorMessage: "Only Risk Analysts can modify scoring parameters."
    };
  }

  for (let i = 0; i < currentRules.length; i++) {
    if (currentRules[i].id === ruleId) {
      currentRules[i].enabled = Boolean(enabled);
      if (newThreshold !== undefined && newThreshold !== null && newThreshold !== "") {
        currentRules[i].threshold = Number(newThreshold);
      }
      saveStoredRules(currentRules);
      return { success: true };
    }
  }

  return {
    success: false,
    errorMessage: "Rule not found."
  };
}

function resetRulesToDefault() {
  currentRules = JSON.parse(JSON.stringify(DEFAULT_RULES_CONFIG));
  saveStoredRules(currentRules);
  return currentRules;
}

function getSampleOptions() {
  return Object.keys(SAMPLE_APPLICATIONS).map((key) => ({
    key,
    label: SAMPLE_APPLICATIONS[key].label
  }));
}

function loadSampleData(sampleKey) {
  return getSampleByKey(sampleKey);
}

function runEvaluation(formInput) {
  currentRules = loadStoredRules();
  const submitterId = currentUser ? currentUser.accountId : "GUEST";
  const submitterName = currentUser ? currentUser.displayName : "Guest Applicant";
  const payload = {
    applicantName: submitterName,
    ...formInput
  };

  const evaluation = evaluateApplication(payload, currentRules, submitterId);

  if (!evaluation.success) {
    return evaluation;
  }

  const saveStatus = saveEvaluation(evaluation.result);

  return {
    success: true,
    fieldErrors: {},
    configError: null,
    result: evaluation.result,
    storageError: saveStatus.storageError
  };
}

function fetchMyApplications() {
    if (!currentUser || currentUser.role !== "client") {
        return null;
    }

    const history = getHistory();

    return history.records.filter(
        app => app.submittedBy === currentUser.accountId
    );
}

function fetchEvaluationHistory() {
  if (!currentUser || !getPermissionsForRole(currentUser.role).canViewHistory) {
    return {
      allowed: false,
      records: [],
      storageError: null
    };
  }

  const historyData = getHistory();
  return {
    allowed: true,
    records: historyData.records,
    storageError: historyData.storageError
  };
}

function submitOfficerOverride(applicationId, action, notes, rejectionReason) {
  if (!currentUser || !getPermissionsForRole(currentUser.role).canOverrideReview) {
    return {
      success: false,
      errorMessage: "Only Loan Officers can record decisions."
    };
  }

  return overrideFlaggedApplication(applicationId, action, currentUser.accountId, notes, rejectionReason);
}

function resetOfficerDecision(applicationId) {
  if (!currentUser || !getPermissionsForRole(currentUser.role).canOverrideReview) {
    return {
      success: false,
      errorMessage: "Only Loan Officers can reset decisions."
    };
  }

  return resetOfficerOverride(applicationId);
}

function wipeEvaluationHistory() {
  if (!currentUser || !getPermissionsForRole(currentUser.role).canViewHistory) {
    return {
      success: false,
      storageError: "Unauthorized action."
    };
  }

  return clearHistory();
}

export {
  initSession,
  handleLogin,
  handleLogout,
  getActiveRules,
  updateRuleSetting,
  resetRulesToDefault,
  getSampleOptions,
  loadSampleData,
  runEvaluation,
  fetchEvaluationHistory,
  submitOfficerOverride,
  resetOfficerDecision,
  wipeEvaluationHistory,
  fetchMyApplications,
};