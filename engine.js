import { DECISION_THRESHOLDS, DEFAULT_RULES_CONFIG } from "./config.js";
import { validateApplication, validateRulesConfig } from "./validator.js";

function calculateDerivedMetrics(cleanInputs) {
  const monthlyIncome = cleanInputs.annualIncome / 12;
  const debtToIncomeRatio = Number(((cleanInputs.monthlyDebt / monthlyIncome) * 100).toFixed(1));
  const loanToIncomeRatio = Number(((cleanInputs.requestedAmount / cleanInputs.annualIncome) * 100).toFixed(1));
  const netDisposableIncome = Math.round(monthlyIncome - cleanInputs.monthlyDebt - cleanInputs.monthlyExpenses);

  return {
    debtToIncomeRatio,
    loanToIncomeRatio,
    netDisposableIncome
  };
}

function evaluateSingleRule(rule, cleanInputs, derivedMetrics) {
  const threshold = Number(rule.threshold);
  let pointsEarned = 0;
  let triggered = false;
  let applicantDisplay = "";
  let limitDisplay = "";
  let explanation = "";

  if (rule.id === "R1_CREDIT_SCORE") {
    applicantDisplay = String(cleanInputs.creditScore);
    limitDisplay = "Minimum " + threshold;
    if (!rule.enabled) {
      explanation = "Not evaluated";
    } else if (cleanInputs.creditScore < 580 && threshold >= 580) {
      pointsEarned = rule.maxPoints;
      triggered = true;
      explanation = "Below minimum";
    } else if (cleanInputs.creditScore < threshold) {
      pointsEarned = Math.round(rule.maxPoints / 2);
      triggered = true;
      explanation = "Below minimum";
    } else {
      explanation = "Meets minimum";
    }
  } else if (rule.id === "R5_CREDIT_HISTORY") {
    applicantDisplay = cleanInputs.creditHistoryMonths + " months";
    limitDisplay = "Minimum " + threshold + " months";
    if (!rule.enabled) {
      explanation = "Not evaluated";
    } else if (cleanInputs.creditHistoryMonths < threshold) {
      pointsEarned = rule.maxPoints;
      triggered = true;
      explanation = "Below minimum";
    } else {
      explanation = "Meets minimum";
    }
  } else if (rule.id === "R3_MISSED_PAYMENTS") {
    applicantDisplay = cleanInputs.missedPayments12m + " in last 12 months";
    limitDisplay = "Maximum " + threshold;
    if (!rule.enabled) {
      explanation = "Not evaluated";
    } else if (cleanInputs.missedPayments12m > threshold) {
      pointsEarned = rule.maxPoints;
      triggered = true;
      explanation = "Above maximum";
    } else {
      explanation = "Within limit";
    }
  } else if (rule.id === "R2_DTI") {
    applicantDisplay = derivedMetrics.debtToIncomeRatio + "%";
    limitDisplay = "Maximum " + threshold + "%";
    if (!rule.enabled) {
      explanation = "Not evaluated";
    } else if (derivedMetrics.debtToIncomeRatio > 55 && threshold <= 55) {
      pointsEarned = rule.maxPoints;
      triggered = true;
      explanation = "Above maximum";
    } else if (derivedMetrics.debtToIncomeRatio > threshold) {
      pointsEarned = Math.round(rule.maxPoints / 2);
      triggered = true;
      explanation = "Above maximum";
    } else {
      explanation = "Within limit";
    }
  } else if (rule.id === "R4_LTI") {
    const multipleValue = (derivedMetrics.loanToIncomeRatio / 100).toFixed(2);
    const limitMultiple = (threshold / 100).toFixed(2);
    applicantDisplay = multipleValue + "×";
    limitDisplay = "Maximum " + limitMultiple + "×";
    if (!rule.enabled) {
      explanation = "Not evaluated";
    } else if (derivedMetrics.loanToIncomeRatio > threshold) {
      pointsEarned = rule.maxPoints;
      triggered = true;
      explanation = "Above maximum";
    } else {
      explanation = "Within limit";
    }
  } else if (rule.id === "R6_DISPOSABLE_INCOME") {
    applicantDisplay = "₹" + derivedMetrics.netDisposableIncome.toLocaleString("en-IN") + " / month";
    limitDisplay = "Minimum ₹" + threshold.toLocaleString("en-IN");
    if (!rule.enabled) {
      explanation = "Not evaluated";
    } else if (derivedMetrics.netDisposableIncome < threshold) {
      pointsEarned = rule.maxPoints;
      triggered = true;
      explanation = "Below minimum";
    } else {
      explanation = "Meets minimum";
    }
  }

  return {
    ruleId: rule.id,
    label: rule.label,
    enabled: rule.enabled,
    triggered,
    pointsEarned,
    maxPoints: rule.maxPoints,
    applicantDisplay,
    limitDisplay: rule.enabled ? limitDisplay : "Not selected",
    explanation
  };
}

function determineDecision(riskScore) {
  if (riskScore <= DECISION_THRESHOLDS.approveMax) {
    return "Approve";
  }
  if (riskScore <= DECISION_THRESHOLDS.reviewMax) {
    return "Review";
  }
  return "Decline";
}

function generateApplicationId() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return "APP-" + randomDigits;
}

function evaluateApplication(rawInput, rulesConfig = DEFAULT_RULES_CONFIG, submittedBy = "UNKNOWN") {
  const inputCheck = validateApplication(rawInput);
  if (!inputCheck.isValid) {
    return {
      success: false,
      fieldErrors: inputCheck.errors,
      configError: null,
      result: null
    };
  }

  const configCheck = validateRulesConfig(rulesConfig);
  if (!configCheck.isValid) {
    return {
      success: false,
      fieldErrors: {},
      configError: configCheck.errorMessage,
      result: null
    };
  }

  const cleanInputs = {
    applicantName: rawInput.applicantName ? rawInput.applicantName.trim() : submittedBy,
    requestedAmount: Number(rawInput.requestedAmount),
    loanTenure: Number(rawInput.loanTenure),
    annualIncome: Number(rawInput.annualIncome),
    employmentMonths: Number(rawInput.employmentMonths),
    creditScore: Number(rawInput.creditScore),
    creditHistoryMonths: Number(rawInput.creditHistoryMonths),
    missedPayments12m: Number(rawInput.missedPayments12m),
    monthlyDebt: Number(rawInput.monthlyDebt),
    monthlyExpenses: Number(rawInput.monthlyExpenses)
  };

  const derivedMetrics = calculateDerivedMetrics(cleanInputs);
  const ruleBreakdown = [];
  let totalEarnedPoints = 0;
  let totalPossiblePoints = 0;

  for (let i = 0; i < rulesConfig.length; i++) {
    const rule = rulesConfig[i];
    const ruleResult = evaluateSingleRule(rule, cleanInputs, derivedMetrics);
    ruleBreakdown.push(ruleResult);
    if (rule.enabled) {
      totalEarnedPoints += ruleResult.pointsEarned;
      totalPossiblePoints += rule.maxPoints;
    }
  }

  const riskScore = Math.round((totalEarnedPoints / totalPossiblePoints) * 100);
  const decision = determineDecision(riskScore);

  const result = {
    applicationId: generateApplicationId(),
    submittedBy,
    applicantName: cleanInputs.applicantName,
    inputs: cleanInputs,
    derivedMetrics,
    riskScore,
    decision,
    officerOverride: null,
    ruleBreakdown,
    evaluatedAt: new Date().toISOString()
  };

  return {
    success: true,
    fieldErrors: {},
    configError: null,
    result
  };
}

export { evaluateApplication };