import { ROLE_PERMISSIONS } from "./config.js";

const STORAGE_KEY = "riskshield_evaluation_history";
let memoryFallbackHistory = [];

function getHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        records: [],
        storageError: null
      };
    }
    const parsed = JSON.parse(raw);
    return {
      records: Array.isArray(parsed) ? parsed : [],
      storageError: null
    };
  } catch (error) {
    return {
      records: [...memoryFallbackHistory],
      storageError: "Browser storage unavailable. Showing session history only."
    };
  }
}

function saveEvaluation(evaluationResult) {
  const current = getHistory();
  const updatedList = [evaluationResult, ...current.records];

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
    memoryFallbackHistory = updatedList;
    return {
      success: true,
      storageError: null
    };
  } catch (error) {
    memoryFallbackHistory = updatedList;
    return {
      success: false,
      storageError: "Result evaluated, but history could not be saved to browser storage."
    };
  }
}

function clearHistory() {
  memoryFallbackHistory = [];
  try {
    localStorage.removeItem(STORAGE_KEY);
    return {
      success: true,
      storageError: null
    };
  } catch (error) {
    return {
      success: false,
      storageError: "Could not clear browser storage."
    };
  }
}

function overrideFlaggedApplication(applicationId, action, officerId, notes, rejectionReason) {
  if (action !== "Approved" && action !== "Keep under review" && action !== "Rejected") {
    return {
      success: false,
      errorMessage: "Please select a valid officer decision."
    };
  }
  if (action === "Rejected") {
    if (!rejectionReason || rejectionReason.trim() === "") {
        return {
            success: false,
            errorMessage: "Please provide a rejection reason."
        };
    }
}
  const current = getHistory();
  let found = false;

  const updatedList = current.records.map((item) => {
    if (item.applicationId === applicationId) {
      found = true;
      return {
        ...item,
        officerOverride: {
          action,
          officerId,
          notes: notes ? notes.trim() : "",
          rejectionReason: rejectionReason ? rejectionReason.trim() : "",
          updatedAt: new Date().toISOString()
        }
      };
    }
    return item;
  });

  if (!found) {
    return {
      success: false,
      errorMessage: "Application ID not found in history."
    };
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
    memoryFallbackHistory = updatedList;
    return {
      success: true,
      storageError: null
    };
  } catch (error) {
    memoryFallbackHistory = updatedList;
    return {
      success: true,
      storageError: "Decision updated in session, but could not persist to browser storage."
    };
  }
}

function resetOfficerOverride(applicationId) {
  const current = getHistory();
  let found = false;

  const updatedList = current.records.map((item) => {
    if (item.applicationId === applicationId) {
      found = true;
      return {
        ...item,
        officerOverride: null
      };
    }
    return item;
  });

  if (!found) {
    return {
      success: false,
      errorMessage: "Application ID not found in history."
    };
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
    memoryFallbackHistory = updatedList;
    return {
      success: true,
      storageError: null
    };
  } catch (error) {
    memoryFallbackHistory = updatedList;
    return {
      success: true,
      storageError: "Decision reset in session, but could not persist to browser storage."
    };
  }
}

function getPermissionsForRole(role) {
  if (ROLE_PERMISSIONS[role]) {
    return ROLE_PERMISSIONS[role];
  }
  return ROLE_PERMISSIONS.client;
}

export {
  getHistory,
  saveEvaluation,
  clearHistory,
  overrideFlaggedApplication,
  resetOfficerOverride,
  getPermissionsForRole
};