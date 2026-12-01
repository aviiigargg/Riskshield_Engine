const SAMPLE_APPLICATIONS = {
  approveCase: {
    label: "Approve Sample",
    data: {
      requestedAmount: 200000,
      loanTenure: 24,
      annualIncome: 1200000,
      employmentMonths: 48,
      creditScore: 760,
      creditHistoryMonths: 60,
      missedPayments12m: 0,
      monthlyDebt: 15000,
      monthlyExpenses: 25000
    }
  },
  reviewCase: {
    label: "Review Sample",
    data: {
      requestedAmount: 500000,
      loanTenure: 24,
      annualIncome: 1200000,
      employmentMonths: 36,
      creditScore: 620,
      creditHistoryMonths: 24,
      missedPayments12m: 3,
      monthlyDebt: 30000,
      monthlyExpenses: 40000
    }
  },
  declineCase: {
    label: "Decline Sample",
    data: {
      requestedAmount: 800000,
      loanTenure: 36,
      annualIncome: 600000,
      employmentMonths: 6,
      creditScore: 530,
      creditHistoryMonths: 8,
      missedPayments12m: 4,
      monthlyDebt: 32000,
      monthlyExpenses: 15000
    }
  }
};

function getSampleByKey(sampleKey) {
  if (SAMPLE_APPLICATIONS[sampleKey]) {
    return { ...SAMPLE_APPLICATIONS[sampleKey].data };
  }
  return null;
}

export { SAMPLE_APPLICATIONS, getSampleByKey };