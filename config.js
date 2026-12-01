const INPUT_LIMITS = {
  applicantName: { minLength: 2, maxLength: 60 },
  requestedAmount: { min: 1000, max: 5000000 },
  loanTenure: { min: 6, max: 60 },
  annualIncome: { min: 12000, max: 50000000 },
  monthlyDebt: { min: 0, max: 5000000 },
  monthlyExpenses: { min: 0, max: 5000000 },
  creditHistoryMonths: { min: 0, max: 600 },
  creditScore: { min: 300, max: 850 },
  missedPayments12m: { min: 0, max: 12 },
  employmentMonths: { min: 0, max: 600 }
};

const DECISION_THRESHOLDS = {
  approveMax: 34,
  reviewMax: 64
};

const DEFAULT_RULES_CONFIG = [
  {
    id: "R1_CREDIT_SCORE",
    label: "Credit score",
    enabled: true,
    threshold: 650,
    minThreshold: 300,
    maxThreshold: 850,
    maxPoints: 25
  },
  {
    id: "R5_CREDIT_HISTORY",
    label: "Credit history",
    enabled: true,
    threshold: 12,
    minThreshold: 0,
    maxThreshold: 120,
    maxPoints: 10
  },
  {
    id: "R3_MISSED_PAYMENTS",
    label: "Missed payments",
    enabled: true,
    threshold: 2,
    minThreshold: 0,
    maxThreshold: 12,
    maxPoints: 25
  },
  {
    id: "R2_DTI",
    label: "Debt-to-income ratio",
    enabled: true,
    threshold: 40,
    minThreshold: 5,
    maxThreshold: 90,
    maxPoints: 20
  },
  {
    id: "R4_LTI",
    label: "Loan-to-income ratio",
    enabled: false,
    threshold: 50,
    minThreshold: 10,
    maxThreshold: 200,
    maxPoints: 10
  },
  {
    id: "R6_DISPOSABLE_INCOME",
    label: "Net disposable income",
    enabled: false,
    threshold: 10000,
    minThreshold: 0,
    maxThreshold: 500000,
    maxPoints: 10
  }
];

const ROLE_PERMISSIONS = {
  risk_analyst: {
    canViewParameters: true,
    canEditParameters: true,
    canSubmitApplication: true,
    canViewHistory: true,
    canOverrideReview: false
  },
  loan_officer: {
    canViewParameters: true,
    canEditParameters: false,
    canSubmitApplication: true,
    canViewHistory: true,
    canOverrideReview: true
  },
  client: {
    canViewParameters: false,
    canEditParameters: false,
    canSubmitApplication: true,
    canViewHistory: false,
    canOverrideReview: false
  }
};

export {
  INPUT_LIMITS,
  DECISION_THRESHOLDS,
  DEFAULT_RULES_CONFIG,
  ROLE_PERMISSIONS
};