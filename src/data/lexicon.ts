/** Seed lexicon of technical terms common in diploma / engineering / commerce syllabi. */
export const TECH_LEXICON: readonly string[] = [
  "deadlock", "mutual exclusion", "hold and wait", "no preemption", "circular wait", "semaphore",
  "mutex", "process", "thread", "scheduling", "paging", "segmentation", "virtual memory",
  "starvation", "resource allocation graph", "banker's algorithm", "critical section",
  "polymorphism", "inheritance", "encapsulation", "abstraction", "method overloading",
  "method overriding", "compile time", "runtime", "dynamic binding", "interface", "constructor",
  "class", "object", "array", "linked list", "stack", "queue", "binary tree", "recursion",
  "algorithm", "complexity", "database", "normalization", "primary key", "foreign key",
  "transistor", "diode", "resistor", "capacitor", "voltage", "current", "ohm's law",
  "transformer", "induction motor", "torque", "stress", "strain", "modulus of elasticity",
  "thermodynamics", "entropy", "enthalpy", "debit", "credit", "debit balance", "credit balance",
  "trial balance", "ledger", "journal", "depreciation", "balance sheet", "assets", "liabilities",
  "round robin", "time quantum", "burst time", "context switch", "cpu scheduling", "protocol", "router", "tcp", "ip address", "bandwidth", "latency", "compiler", "interpreter",
];

export const STOPWORDS: ReadonlySet<string> = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "is", "are", "was", "were", "be",
  "been", "it", "its", "this", "that", "these", "those", "with", "as", "by", "at", "from", "can",
  "will", "which", "when", "then", "than", "there", "their", "they", "we", "you", "not", "no",
  "but", "if", "so", "such", "into", "also", "each", "all", "any", "one", "two", "has", "have",
  "had", "may", "must", "should", "would", "could", "more", "most", "other", "some", "only",
  "chapter", "figure", "example", "page", "unit", "section", "following", "called", "used",
  "using", "use", "given", "known", "since", "where", "what", "how", "why", "while", "between",
  "time", "first", "second", "simple", "fixed", "small", "smallest", "large", "minimum", "maximum",
  "average", "long", "short", "does", "make", "makes", "gets", "very", "many", "much", "same", "different",
]);
