// Built-in starting points for the Assessments editor ("Start from a template").
// Choosing one fills the form; nothing is saved until the user clicks Create.

export type AssessmentTemplate = {
  title: string;
  role: string;
  experience: string;
  timeEstimate: string;
  compensation: string;
  problem: string;
  sections: { heading: string; intro?: string; items: string[] }[];
  rubric: { criterion: string; weight: number }[];
  insight: string;
};

export const ASSESSMENT_TEMPLATES: AssessmentTemplate[] = [
  {
    title: "Build a reliable RAG API",
    role: "AI Engineer",
    experience: "2+ years experience",
    timeEstimate: "4–6 hours maximum",
    compensation: "₹6–6.6 LPA role",
    problem:
      "Build a small AI-powered knowledge assistant that answers questions from a collection of documents. It must provide evidence for its answers, acknowledge missing information, and avoid inventing facts.",
    sections: [
      {
        heading: "Required functionality",
        items: [
          "Document ingestion: accept PDF, TXT, or Markdown documents and split them into searchable chunks.",
          "Retrieval: implement semantic search using embeddings and a vector store of your choice.",
          "Question answering: use an LLM to generate answers grounded in retrieved content.",
          "Evidence: include source document names and relevant excerpts for answers.",
          "Reliability: when the documents don't contain the answer, clearly say that the information is unavailable.",
          "API: expose document ingestion and question-answering endpoints using FastAPI or an equivalent Python framework.",
          "Evaluation: create at least 10 test questions covering answerable questions, unanswerable questions, and questions requiring multiple pieces of evidence.",
        ],
      },
      {
        heading: "Technical requirements",
        items: [
          "Python and a clean, modular architecture.",
          "Environment variables for API keys and configuration.",
          "Automated tests for retrieval, API behavior, and failure cases.",
          "Docker support and setup documentation.",
          "Use an existing LLM API or a locally available model. Do not train a model from scratch.",
        ],
      },
      {
        heading: "Deliverables",
        items: [
          "GitHub repository or source code archive.",
          "README with setup instructions and architecture decisions.",
          "Sample documents and evaluation questions.",
          "Automated test results and a brief discussion of limitations.",
        ],
      },
    ],
    rubric: [
      { criterion: "Answer quality and grounding", weight: 30 },
      { criterion: "Retrieval and evaluation", weight: 25 },
      { criterion: "Backend and architecture", weight: 20 },
      { criterion: "Testing and reliability", weight: 15 },
      { criterion: "Documentation and trade-offs", weight: 10 },
    ],
    insight:
      "Whether the candidate understands production-oriented AI engineering beyond simply connecting an LLM API to a chat interface.",
  },
  {
    title: "Test a job application workflow",
    role: "QA Engineer",
    experience: "Freshers welcome",
    timeEstimate: "3–4 hours maximum",
    compensation: "₹4.5–4.8 LPA role",
    problem:
      "Assess a job application portal where candidates can browse job listings, view requirements, and submit applications. Identify defects, verify expected behavior, and automate the most important test cases.",
    sections: [
      {
        heading: "Testing scope",
        items: [
          "Job listings: verify that job titles, salaries, experience requirements, and descriptions are displayed correctly.",
          "Navigation: test that job links open the correct role and that navigation works as expected.",
          "Form validation: cover missing required fields, invalid email formats, whitespace-only input, and boundary cases.",
          "Submission behavior: verify success and failure handling, duplicate submissions, and prevention of accidental repeated requests.",
          "Error handling: consider network failures, slow responses, invalid data, and server errors.",
          "Cross-browser behavior: identify the most important compatibility checks.",
        ],
      },
      {
        heading: "Testing rules",
        intro:
          "Use the publicly accessible hiring portal for safe, non-destructive exploratory testing, or create a small local mock application for scenarios that require submitting test data. Do not submit fake applications to the live portal, alter production data, or run load tests.",
        items: [],
      },
      {
        heading: "Required deliverables",
        items: [
          "Test plan with prioritized scenarios.",
          "At least 15 well-written test cases, including positive, negative, and boundary cases.",
          "Automated tests for at least five high-priority scenarios using Playwright, Selenium, or an equivalent tool.",
          "Bug reports containing steps to reproduce, expected versus actual results, severity, and evidence where possible.",
          "README with setup instructions and test execution results.",
        ],
      },
    ],
    rubric: [
      { criterion: "Test coverage and scenario quality", weight: 25 },
      { criterion: "Bug identification and reporting", weight: 25 },
      { criterion: "Automation quality", weight: 25 },
      { criterion: "Prioritization and reasoning", weight: 15 },
      { criterion: "Documentation", weight: 10 },
    ],
    insight:
      "Whether a candidate can think systematically about quality, uncover edge cases, write maintainable automation, and communicate defects clearly, even without previous full-time experience.",
  },
];
