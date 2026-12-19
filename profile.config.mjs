// Everything on the profile that is written by hand. The numbers come from data/stats.json.
export default {
  user: 'john-smilga', // the GitHub handle
  name: 'Yanis Smilga',
  initials: 'YS',
  codeName: 'developer', // the variable name in the intro code
  fileName: 'yanis-smilga.ts', // the editor tab
  path: '~/yanis-smilga', // top right of the title bar
  badgeLabel: '@yanis-smilga', // under the initials badge

  // The hero card, shown as a small TypeScript object. Keys show in this order.
  intro: {
    role: 'Senior Full Stack Developer',
    builds: 'from shelf price to promo: software for grocers',
    learnsInPublic: 'as Coding Addict',
    location: 'Nashville Metropolitan Area',
  },

  // The row of buttons under the hero card (up to five fit one row).
  links: [
    { id: 'website', label: 'WEBSITE', url: 'https://codingaddict.dev' },
    { id: 'youtube', label: 'YOUTUBE', url: 'https://www.youtube.com/@CodingAddict' },
    { id: 'linkedin', label: 'LINKEDIN', url: 'https://www.linkedin.com/in/yanis-smilga-659100177/' },
  ],

  // The day-job card: private work, described in general terms only. Folder names are jokes on purpose.
  work: [
    { dir: 'price-check-aisle-5/', what: 'tracks the market and competitors, suggests prices' },
    { dir: 'deal-with-it/', what: 'promotion planner for weekly deals' },
    { dir: 'lettuce-talk/', what: 'CRM for retail sales teams' },
    { dir: 'back-room/', what: 'auth, hosted login and a shared nav for every app' },
  ],

  // The main project: its own section above the day-job card.
  main: [
    {
      name: 'rainy-day-insurance-platform',
      url: 'https://github.com/john-smilga/rainy-day-insurance-platform',
      description: 'React app and Express API on ECS Fargate, with all infrastructure in Terraform',
      language: 'TypeScript · Terraform · AWS',
    },
    {
      name: 'live site',
      url: 'https://rainydayplatform.com',
      description: 'The web app and the API on one address, served through CloudFront',
      language: 'AWS',
    },
  ],

  // Public side projects. Each one gets a card; the section is hidden while empty.
  building: [
    {
      name: 'running-farm-animals-svg',
      url: 'https://github.com/john-smilga/running-farm-animals-svg',
      description: 'A cow and a pig that run, brake and breathe. One SVG outline each, no animation library',
      language: 'TypeScript',
    },
    {
      name: 'live demo',
      url: 'https://running-farm-animals.netlify.app/',
      description: 'Watch the cow and the pig run in your browser',
      language: 'Netlify',
    },
  ],

  // One-line descriptions for the most-starred repos (GitHub has none for them).
  repoDescriptions: {
    'react-projects': 'React projects from my React course',
    'javascript-basic-projects': 'Vanilla JavaScript projects from my JavaScript course',
    'node-express-course': 'Node and Express tutorial and projects',
    'react-course-v3': 'Content and projects for my React course',
    'react-advanced-2020': 'Advanced React: hooks and the projects that go with them',
    'VS-CODE-SETUP': 'The VS Code extensions and settings I use',
  },

  stack: [
    { key: 'frontend', items: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'TanStack Query', 'AG Grid'] },
    { key: 'backend', items: ['Node.js', 'Express', 'GraphQL', 'PostgreSQL', 'Neon', 'Drizzle', 'Redis', 'Kafka', 'Zod'] },
    { key: 'testing', items: ['Vitest', 'Jest', 'Playwright', 'Testing Library'] },
    { key: 'infra', items: ['AWS', 'Terraform', 'Pulumi', 'AWS CDK', 'Docker', 'Turborepo', 'Railway', 'PostHog'] },
    { key: 'ai', items: ['Claude Code', 'Codex'] },
  ],
};
