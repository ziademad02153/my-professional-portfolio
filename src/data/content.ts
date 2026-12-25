// All site copy lives here. Facts come from the CV and the project READMEs.
export type Prop = 'ball' | 'disc' | 'cube' | 'ring' | 'gem' | 'can';
export interface Project {
  slug: string;
  name: string;
  verb: string;
  glyph: 'wave' | 'mist' | 'cite' | 'pass';
  line: string;
  image: string;
  more?: string[];
  alts?: Record<string, string>;
  text: string;
  result: string;
  status: string;
  stack: string[];
  links: [string, string][];
  prop: Prop;
  palette: string[];
}

export const person = {
  name: 'Ziad Emad Allam',
  short: 'Ziad',
  role: 'AI software engineer and researcher.',
  pitch: 'I build AI products, and the tests that prove they work.',
  email: 'ziademadbts@gmail.com',
  github: 'https://github.com/ziademad02153',
  linkedin: 'https://www.linkedin.com/in/ziad-emad-allam-02153z',
  orcid: 'https://orcid.org/0009-0008-4323-791X',
};
const git = (repo: string): [string, string] => ['Code on GitHub', `${person.github}/${repo}`];

export const projects: Project[] = [
  {
    slug: 'zedx',
    name: 'ZEDX AI',
    verb: 'Listens',
    glyph: 'wave',
    line: 'AI voice interviews with a scored report. 20,000+ users.',
    image: '/work/zedx.webp',
    more: ['/work/zedx-4.webp', '/work/zedx-3.webp', '/work/zedx-5.webp', '/work/zedx-2.webp'],
    prop: 'ball',
    palette: ['#0b120c', '#4fae2b', '#c9f29b', '#111111', '#f3fbef'],
    text: 'A voice interview simulator that reads your CV and the job description, asks follow-up questions, then writes a scored report. Founded and built alone.',
    result: '20,000+ users, 490 premium subscribers and 2 business customers, in 30 languages.',
    status: '',
    stack: ['React', 'Supabase', 'LLM APIs', 'Speech to text', 'Text to speech'],
    links: [['Visit the site', 'https://zedx-ai.tech/'], git('ZEDX-AI-Simulator')],
  },
  {
    slug: 'cozy',
    name: 'Cozy Fragrances',
    verb: 'Sells',
    glyph: 'mist',
    line: 'Online perfume store. 5M visitors, EGP\u00a07.5M in sales.',
    image: '/work/cozy.webp',
    more: ['/work/cozy-2.webp', '/work/cozy-3.webp', '/work/cozy-4.webp', '/work/cozy-5.webp'],
    prop: 'can',
    palette: ['#0c0c0c', '#c9791f', '#f1e3c8', '#3a2a1a', '#f7f5f0'],
    text: 'The full online store for an Egyptian niche perfume house. Shoppers browse by collection, compare 30 and 50 ml sizes, read notes and wear tips, check reviews, then add to cart or buy in one step, with WhatsApp help on every page.',
    result: 'Designed and built by Ziad. 5 million visitors and EGP\u00a07.5 million in sales.',
    status: 'Client project, delivered and handed over.',
    stack: ['Shopify', 'Store design', 'Product pages', 'Reviews', 'WhatsApp support'],
    links: [['Visit the live store', 'https://cozyfragrances.shop/']],
  },
  {
    slug: 'ragura',
    name: 'RAGURA',
    verb: 'Cites',
    glyph: 'cite',
    line: 'Answers on engineering standards, with the exact clause.',
    image: '/work/ragura.webp',
    more: ['/work/ragura-4.webp', '/work/ragura-5.webp', '/work/ragura-2.webp', '/work/ragura-3.webp'],
    alts: {
      '/work/ragura-4.webp': 'Flow chart: from a question to an answer checked against the standard',
      '/work/ragura-5.webp': 'Flow chart: from a PDF file to numbered, searchable clauses',
    },
    prop: 'ring',
    palette: ['#04070f', '#1c9be6', '#9fdcff', '#4a4be0', '#eef6ff'],
    text: 'Engineers ask about a standard in Arabic or English and get an answer that cites the exact clause and opens the original page. Every value is checked before it is shown.',
    result: '2,000+ standards indexed and 93% correct on 500 questions written by engineers.',
    status: 'Runs on an internal PhotonX server and is used by 350+ engineers. There is no public demo.',
    stack: ['React', 'FastAPI', 'ChromaDB', 'Ollama'],
    links: [git('ai-standards-assistant')],
  },
  {
    slug: 'tracefold',
    name: 'Tracefold',
    verb: 'Tests',
    glyph: 'pass',
    line: 'AI writes the tests. People approve them.',
    image: '/work/tracefold.webp',
    more: ['/work/tracefold-2.webp', '/work/tracefold-3.webp'],
    prop: 'cube',
    palette: ['#0c1222', '#06a8e8', '#b9ecff', '#e0504f', '#f4f8fb'],
    text: 'An on-premise model writes and repairs tests for Python and embedded C/C++. A second model separates code bugs from test bugs, and a person approves each behaviour in plain language.',
    result: '99% line coverage and a 71% mutation score in an ESP32 firmware trial.',
    status: 'Runs on company servers. The code and screenshots are public.',
    stack: ['React', 'TypeScript', 'FastAPI', 'Docker'],
    links: [git('tracefold')],
  },
];

// [text, bold?] pairs
// Projects not shown here: 25 on the personal GitHub (counted 25 Dec 2026) and, from Ziad, more than 30 on the company account.
export const more = 50;
export const cv = '/Ziad-Emad-Allam-CV.pdf';
export const statement: [string, boolean][] = [
  ['I build ', false],
  ['AI systems ', true],
  ['that ', false],
  ['hold up ', true],
  ['in ', false],
  ['real work.', true],
];
export const about =
  'Ziad builds AI products that search, read, listen and speak, and the tests that show they can be trusted. Some run inside engineering teams, others serve paying customers. His research asks one question: when a model answers, how do you know it is right?';
export const word = 'TOOLKIT';
export const skills: { head: string[]; items: string[] }[] = [
  { head: ['AI'], items: ['LLM APIs', 'RAG and search', 'Local models', 'Speech in and out', 'MCP'] },
  { head: ['WEB', '&', 'DESKTOP'], items: ['React and Next.js', 'Node.js', 'FastAPI', 'Electron', 'Three.js'] },
  {
    head: ['TEST', '&', 'HARDWARE'],
    items: ['Test automation', 'Hardware in the loop', 'NI-DAQ', 'PyQt', 'Signal analysis'],
  },
  { head: ['DATA', '&', 'DEVOPS'], items: ['PostgreSQL', 'Supabase', 'Docker', 'Git', 'CI/CD'] },
];
export const facts: [string, string][] = [
  ['BASED IN', 'Benha, Egypt'],
  ['WORKING AT', 'PhotonX, R&D'],
  ['LANGUAGES', 'Arabic and English'],
  ['MAIL', person.email],
];
export const jobs = [
  {
    role: 'R&D AI Software Engineer',
    at: 'PhotonX',
    logo: 'photonx',
    when: 'Sep 2026 to now',
    text: 'SaaS platforms and internal AI tools from end to end, used by more than 350 engineers.',
  },
  {
    role: 'Founder and Lead Architect',
    at: 'ZEDX AI',
    logo: 'zedx',
    when: 'Dec 2025 to now',
    text: 'The whole product, from first design to paying customers: live voice interviews, reports, payments and subscriptions.',
  },
  {
    role: 'R&D Software Engineer',
    at: 'Elaraby Group',
    logo: 'elaraby',
    when: 'Jun 2024 to Sep 2026',
    text: 'Python test automation that replaced LabVIEW: $70,000 saved a year, and test accuracy up from 42% to 91%.',
  },
  {
    role: 'Software Engineer',
    at: 'OpenQQuantify',
    logo: 'oqq',
    when: 'Jan 2025 to Nov 2025',
    text: 'LLM features that automated 30% of customer support queries, and prompt pipelines that raised accuracy by 25%.',
  },
  {
    role: 'Associate Software Engineer',
    at: 'micro1',
    logo: 'micro1',
    when: 'Jan 2025 to Jun 2025',
    text: 'Remote contract with the New York AI company.',
  },
  {
    role: 'Peer Reviewer',
    at: 'Elsevier',
    logo: 'elsevier',
    when: 'Nov 2026 to now',
    text: 'Five completed reviews for the journal Information Processing & Management.',
  },
];
export const certificates: { name: string; by: string; year: string; image?: string; proof?: string }[] = [
  {
    name: 'Generative AI Professional',
    by: 'Oracle Cloud',
    year: '2025',
    image: 'oracle',
    proof:
      'https://catalog-education.oracle.com/ords/certview/sharebadge?id=54C68AC70BE9B0399CE5AD8A35959544909545789EE3728EEA7EC80C3BC1905D',
  },
  { name: 'GCI World Data Science', by: 'University of Tokyo, Matsuo-Iwasawa Lab', year: '2026', image: 'tokyo' },
  {
    name: 'Python Data Associate',
    by: 'DataCamp',
    year: '2025',
    image: 'datacamp-python',
    proof: 'https://www.datacamp.com/certificate/PDA0012177505187',
  },
  { name: 'Certified Software Engineer', by: 'micro1', year: '2026', image: 'micro1' },
  { name: 'Data Analysis and Visualization', by: 'American University in Cairo', year: '2025', image: 'auc' },
  {
    name: 'Certificate of Reviewing',
    by: 'Elsevier, Information Processing & Management',
    year: '2026',
    image: 'elsevier',
    proof: 'https://lnkd.in/p/eTqQTwcV',
  },
  {
    name: 'Building with the Claude API',
    by: 'Anthropic',
    year: '2026',
    image: 'claude-api',
    proof: 'https://academy.claude.com/verify/9e16e514c159a2c45fd9287c8edf902c',
  },
  {
    name: 'Claude Code 101',
    by: 'Anthropic',
    year: '2026',
    image: 'claude-code',
    proof: 'https://academy.claude.com/verify/dd65358ba4f4645e194099386bfb1e9b',
  },
  {
    name: 'AI Fluency',
    by: 'Anthropic',
    year: '2026',
    image: 'claude-fluency',
    proof: 'https://academy.claude.com/verify/d64c260570314a40cee1bdabad4cb315',
  },
  {
    name: 'Automated Testing for LLMOps',
    by: 'DeepLearning.AI and CircleCI',
    year: '2025',
    image: 'llmops',
    proof: 'https://learn.deeplearning.ai/accomplishments/05f1d614-ad5f-4d0c-8fe8-b2dec0c868a1?usp=sharing',
  },
  {
    name: 'JavaScript RAG Web Apps',
    by: 'DeepLearning.AI and LlamaIndex',
    year: '2024',
    image: 'llamaindex',
    proof: 'https://learn.deeplearning.ai/accomplishments/cb1dad22-2035-4794-b07a-385aebe2e419?usp=sharing',
  },
  {
    name: 'JavaScript Essentials 2',
    by: 'Cisco Networking Academy',
    year: '2024',
    image: 'cisco',
    proof: 'https://www.credly.com/badges/ccdda077-725a-45dd-8f67-22b090c79c23',
  },
  {
    name: 'Developer Career Path',
    by: 'Microsoft Learn',
    year: '2025',
    image: 'microsoft',
    proof:
      'https://learn.microsoft.com/api/achievements/share/en-us/ZiadEmadAllam-7292/QTR78QCE?sharingId=4D8AA13A756315ED',
  },
  {
    name: 'Azure Monitor, Key Vault and API Management modules',
    by: 'Microsoft Learn',
    year: '2025',
    image: 'azure',
    proof:
      'https://learn.microsoft.com/api/achievements/share/en-us/ZiadEmadAllam-7292/URH5QJC3?sharingId=4D8AA13A756315ED',
  },
  {
    name: 'Understanding Artificial Intelligence',
    by: 'DataCamp',
    year: '2025',
    image: 'datacamp-ai',
    proof: 'https://www.datacamp.com/skill-verification/UAI9947591029',
  },
];
export const strengths = [
  {
    head: 'Shipped\nProducts',
    lead: 'Built alone,\nused by thousands.',
    body: 'An AI interview platform in 30 languages, taken from first commit to paying customers by one person.',
  },
  {
    head: 'Checked\nAnswers',
    lead: 'Every answer\npoints to its source.',
    body: 'Retrieval over engineering standards that cites the exact clause and page, tested on questions engineers wrote.',
  },
  {
    head: 'Open\nQuestions',
    lead: 'Research beside\nthe engineering.',
    body: 'Papers on hallucination, Arabic retrieval and AI code review, plus peer review for a journal in the field.',
  },
];
export const tubeText = 'Build it. Test it. Prove it.   ';
