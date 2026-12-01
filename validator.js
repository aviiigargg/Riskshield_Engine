import { INPUT_LIMITS } from "./config.js";

function validateApplication(data) {
  const errors = {};

  const amount = Number(data.requestedAmount);
  if (data.requestedAmount === "" || data.requestedAmount === null || isNaN(amount)) {
    errors.requestedAmount = "Please enter a valid loan amount.";
  } else if (amount < INPUT_LIMITS.requestedAmount.min || amount > INPUT_LIMITS.requestedAmount.max) {
    errors.requestedAmount = "Loan amount must be between 1,000 and 50,00,000.";
  }

  const tenure = Number(data.loanTenure);
  if (data.loanTenure === "" || data.loanTenure === null || isNaN(tenure)) {
    errors.loanTenure = "Please select a loan tenure.";
  } else if (tenure < INPUT_LIMITS.loanTenure.min || tenure > INPUT_LIMITS.loanTenure.max) {
    errors.loanTenure = "Loan tenure must be between 6 and 60 months.";
  }

  const income = Number(data.annualIncome);
  if (data.annualIncome === "" || data.annualIncome === null || isNaN(income)) {
    errors.annualIncome = "Please enter a valid annual income.";
  } else if (income < INPUT_LIMITS.annualIncome.min || income > INPUT_LIMITS.annualIncome.max) {
    errors.annualIncome = "Annual income must be between 12,000 and 5,00,00,000.";
  }

  const emp = Number(data.employmentMonths);
  if (data.employmentMonths === "" || data.employmentMonths === null || isNaN(emp) || !Number.isInteger(emp)) {
    errors.employmentMonths = "Employment duration must be a whole number of months.";
  } else if (emp < INPUT_LIMITS.employmentMonths.min || emp > INPUT_LIMITS.employmentMonths.max) {
    errors.employmentMonths = "Employment duration must be between 0 and 600 months.";
  }

  const score = Number(data.creditScore);
  if (data.creditScore === "" || data.creditScore === null || isNaN(score) || !Number.isInteger(score)) {
    errors.creditScore = "Credit score must be a whole number.";
  } else if (score < INPUT_LIMITS.creditScore.min || score > INPUT_LIMITS.creditScore.max) {
    errors.creditScore = "Credit score must be between 300 and 850.";
  }

  const history = Number(data.creditHistoryMonths);
  if (data.creditHistoryMonths === "" || data.creditHistoryMonths === null || isNaN(history) || !Number.isInteger(history)) {
    errors.creditHistoryMonths = "Credit history must be a whole number of months.";
  } else if (history < INPUT_LIMITS.creditHistoryMonths.min || history > INPUT_LIMITS.creditHistoryMonths.max) {
    errors.creditHistoryMonths = "Credit history must be between 0 and 600 months.";
  }

  const missed = Number(data.missedPayments12m);
  if (data.missedPayments12m === "" || data.missedPayments12m === null || isNaN(missed) || !Number.isInteger(missed)) {
    errors.missedPayments12m = "Missed payments must be a whole number.";
  } else if (missed < INPUT_LIMITS.missedPayments12m.min || missed > INPUT_LIMITS.missedPayments12m.max) {
    errors.missedPayments12m = "Missed payments must be between 0 and 12.";
  }

  const debt = Number(data.monthlyDebt);
  if (data.monthlyDebt === "" || data.monthlyDebt === null || isNaN(debt)) {
    errors.monthlyDebt = "Please enter valid monthly debt payments.";
  } else if (debt < INPUT_LIMITS.monthlyDebt.min || debt > INPUT_LIMITS.monthlyDebt.max) {
    errors.monthlyDebt = "Monthly debt must be 0 or greater.";
  }

  const expenses = Number(data.monthlyExpenses);
  if (data.monthlyExpenses === "" || data.monthlyExpenses === null || isNaN(expenses)) {
    errors.monthlyExpenses = "Please enter valid monthly expenses.";
  } else if (expenses < INPUT_LIMITS.monthlyExpenses.min || expenses > INPUT_LIMITS.monthlyExpenses.max) {
    errors.monthlyExpenses = "Monthly expenses must be 0 or greater.";
  }

  const isValid = Object.keys(errors).length === 0;
  return { isValid, errors };
}

function validateRulesConfig(rulesConfig) {
  let activeCount = 0;

  for (let i = 0; i < rulesConfig.length; i++) {
    const rule = rulesConfig[i];
    if (rule.enabled) {
      activeCount++;
      const thresholdValue = Number(rule.threshold);
      if (isNaN(thresholdValue) || thresholdValue < rule.minThreshold || thresholdValue > rule.maxThreshold) {
        return {
          isValid: false,
          errorMessage: rule.label + " limit must be between " + rule.minThreshold + " and " + rule.maxThreshold + "."
        };
      }
    }
  }

  if (activeCount === 0) {
    return {
      isValid: false,
      errorMessage: "At least one scoring parameter must be enabled."
    };
  }

  return { isValid: true, errorMessage: null };
}

export { validateApplication, validateRulesConfig };