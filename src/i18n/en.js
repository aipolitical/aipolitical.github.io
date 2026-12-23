export default {
  siteName: 'AI Political Incidents',
  tagline: 'An Open Database of AI-Related Political Incidents',
  logoAlt: 'AI Political Incidents — An Open Database of AI-Related Political Incidents',
  skip: 'Skip to content',

  nav: {
    label: 'Main',
    incidents: 'Incidents',
    statistics: 'Statistics',
    submit: 'Submit an incident',
    about: 'About',
    privacy: 'Privacy',
  },

  types: {
    deepfake: 'Deepfake',
    'disinformation-campaign': 'Disinformation campaign',
    'bot-network': 'Bot network',
    surveillance: 'Surveillance',
    'chatbot-misinformation': 'Chatbot misinformation about politics or elections',
    'government-ai-use': 'Government use of AI',
    other: 'Other',
  },

  statuses: {
    confirmed: {
      label: 'Confirmed',
      description:
        'Established by reliable independent reporting, official findings or an admission by those involved.',
    },
    alleged: {
      label: 'Alleged',
      description: 'Claimed by at least one credible source but not yet independently verified.',
    },
    disputed: {
      label: 'Disputed',
      description:
        'Credible sources disagree, or a named party denies the account and offers supporting evidence.',
    },
  },

  fields: {
    id: 'ID',
    date: 'Date',
    country: 'Country',
    type: 'Type',
    status: 'Status',
    year: 'Year',
    involved: 'People or organisations involved',
    technology: 'AI technology used',
    sources: 'Sources',
    archived: 'archived copy',
    added: 'Added',
    updated: 'Last updated',
  },

  home: {
    title: 'Tracking how AI affects democracy and politics',
    intro:
      'We document incidents in which artificial intelligence affected elections, political figures, public debate or civic rights. Every entry lists its sources and says how well it is established.',
    latest: 'Latest incidents',
    all: 'Browse all incidents',
    empty: 'No incidents have been published yet.',
    download: 'Download the data',
    downloadText: 'The whole database is free to reuse under CC BY 4.0.',
  },

  list: {
    title: 'Incidents',
    search: 'Search incidents',
    any: 'All',
    reset: 'Clear filters',
    count: '{count} of {total} incidents',
    none: 'No incidents match your search.',
    noscript: 'Search and filters need JavaScript. All incidents are listed below.',
  },

  incident: {
    back: '← All incidents',
    sampleNotice: 'This is a fictional sample, not a real event.',
    correction: 'Report an error or request removal',
  },

  statistics: {
    title: 'Statistics',
    intro:
      'These figures describe what has been entered into this database. They do not measure how often incidents happen in the world.',
    byYear: 'Incidents by year',
    byCountry: 'Incidents by country',
    byType: 'Incidents by type',
    empty: 'There is nothing to count yet.',
    count: 'Incidents',
  },

  sampleBanner: 'Entries marked “Fictional sample” are invented examples and will be removed.',

  submit: {
    title: 'Submit an incident',
    intro:
      'You do not need a GitHub account. Every submission is checked by a person before anything is published.',
    tipsTitle: 'Before you start',
    tips: [
      'Include at least one link to a public source.',
      'Describe what happened and separate what you know from what you suspect.',
      'Do not include private information about yourself or anyone else.',
      'Your email address is optional and is never published.',
    ],
    loadNotice:
      'The form is provided by Tally (tally.so). Nothing is loaded from Tally until you press the button. Tally then receives your IP address and browser details, may use cookies, and, for spam protection, may load Google reCAPTCHA.',
    load: 'Load the submission form',
    openDirect: 'Or open the form on tally.so',
    formTitle: 'Incident submission form',
    closed: 'The online form is not open yet. Until then, you can send incidents by email to',
  },

  notFound: {
    title: 'Page not found',
    text: 'The page may have moved or the incident may have been removed.',
  },

  footer: {
    operator: 'Run by {operator}',
    license: 'Data licensed under CC BY 4.0',
    source: 'Source code and data on GitHub',
    corrections: 'Corrections and removal',
  },
};
