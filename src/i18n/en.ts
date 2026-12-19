/**
 * English strings. The source of truth for keys; other languages mirror this shape.
 * Keep sentences short and plain (no accounting words).
 */
const en = {
  common: {
    appName: 'GharHisab',
    continue: 'Continue',
    cancel: 'Cancel',
    confirm: 'Confirm',
    save: 'Save',
    back: 'Back',
    retry: 'Try again',
  },
  welcome: {
    tagline: 'Salary, leave and payments for home help, in one clear record.',
    getStarted: 'Get started',
  },
  status: {
    working: 'Worked',
    weekly_off: 'Weekly off',
    absent: 'Absent',
    under_review: 'Under review',
    leave: 'On leave',
    owner_day_off: 'Day off (paid)',
    not_employed: 'Not employed',
    paid: 'Paid',
    pending: 'Pending',
  },
  salary: {
    expected: 'Agreed for this month',
    earnedSoFar: 'Earned so far',
    deductions: 'Absences',
    paid: 'Paid',
    pending: 'Still to pay',
    overpaid: 'Paid extra',
    underReview: 'Under review',
    explain: {
      rate: '{{salary}} ÷ {{days}} days = {{rate}} per day',
      partialMonth: 'Worked {{active}} of {{days}} days this month: {{amount}}',
      absence: 'Absent on {{date}}: −{{amount}}',
      underReview: 'Under review, {{date}}: {{amount}} (not taken off yet)',
      payable: 'Salary for this month: {{amount}}',
      credit: 'Extra paid last month: −{{amount}}',
      paid: 'Paid so far: −{{amount}}',
      pending: 'Still to pay: {{amount}}',
      overpaid: 'Paid extra: {{amount}} (counts toward next month)',
    },
  },
  empty: {
    noHelpersTitle: 'No helpers yet',
    noHelpersBody: 'Add your helper to keep track of salary, leave and payments.',
  },
  dev: {
    componentsTitle: 'Components',
  },
};

export default en;

type DeepStringify<T> = { [K in keyof T]: T[K] extends string ? string : DeepStringify<T[K]> };
/** Shape every translation must follow. */
export type Translation = DeepStringify<typeof en>;
