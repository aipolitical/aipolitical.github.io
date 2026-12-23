export const site = {
  operator: 'Arkadiusz Modzelewski',
  contactEmail: 'contact@amodzelewski.com',
  funding: 'Independent project with no funding.',
  repository: 'https://github.com/aipolitical/aipolitical.github.io',

  // The last part of your form's URL: https://tally.so/r/<id>. Leave empty until the form exists.
  tallyFormId: '',

  // Stated in the privacy notice. You must actually delete old submissions in Tally.
  retentionMonths: 12,

  // Question titles in the Tally form. The publishing script reads these questions only.
  tallyFields: {
    date: 'Date of the incident',
    country: 'Country',
    type: 'Type of incident',
    sources: 'Source links',
  },
};
