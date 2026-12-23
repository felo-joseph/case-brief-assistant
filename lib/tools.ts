// One place for what each tool is called, what it does and how to use it. This is also the order they appear in.
export type ToolId = 'precedent' | 'cases' | 'check' | 'ask';
export type Tool = { id: ToolId; href: string; name: string; what: string; when: string; steps: [string, string, string]; color: string; tint: string };
export const TOOLS: Tool[] = [
  { id: 'precedent', href: '/precedent', name: 'Find Precedent', what: 'Add the case you are arguing. See the decisions that help you, and the ones the other side could use against you.', when: 'You have a moot court problem, a mock trial case or a paper with a side to defend.', steps: ['Add your case as a PDF or text', 'Pick your side', 'See cases for you and against you'], color: '#a33a12', tint: '#fbe8de' },
  { id: 'cases', href: '/cases', name: 'Cases', what: 'Read the whole case with dissents clearly labeled, and get a brief of it with quotes you can check.', when: 'You have been assigned a case, or you half remember one.', steps: ['Search a name, citation or topic', 'Open the case at the right page', 'Get a brief, highlight it and add notes'], color: '#1c3768', tint: '#e6ecf7' },
  { id: 'check', href: '/check', name: 'Is it real?', what: 'Paste a paragraph or open a PDF, and see which cited cases match a real one.', when: 'You are about to turn in a paper, or an AI tool gave you a list of cases.', steps: ['Paste your writing or open a PDF', 'We look up every citation', 'Fix anything that is not marked Found'], color: '#1f6b4a', tint: '#e0f0e7' },
  { id: 'ask', href: '/ask', name: 'Ask a question', what: 'Get a short, plain answer to a legal question, with links to where it came from.', when: 'A word or idea in your reading makes no sense and you want a straight answer.', steps: ['Type your question', 'Read a short, plain answer', 'Open the sources behind it'], color: '#0e5a66', tint: '#dceef0' },
];
export const tool = (id: ToolId) => TOOLS.find((t) => t.id === id)!;
