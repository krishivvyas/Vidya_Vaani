import type { SampleChapter } from "./types";

export const DEADLOCK_CHAPTER: SampleChapter = {
  id: "os-deadlock",
  title: "Operating Systems: Deadlocks",
  subject: "Operating Systems",
  text: `A deadlock is a situation in an operating system where a set of processes are blocked because each process is holding a resource and waiting for another resource held by some other process. None of the processes can proceed, so the system makes no progress.
A deadlock can arise only if four conditions hold simultaneously. Mutual exclusion: at least one resource is non-sharable, so only one process can use it at a time. Hold and wait: a process holds at least one resource while waiting to acquire additional resources. No preemption: a resource cannot be forcibly taken away from a process; it is released only voluntarily. Circular wait: a closed chain of processes exists where each process waits for a resource held by the next process in the chain.
Deadlock prevention ensures that at least one of the four conditions can never hold. For example, circular wait is prevented by imposing a total ordering on resource types and requesting resources in increasing order. Hold and wait is prevented by requiring a process to request all resources at once.
Deadlock avoidance uses advance information about resource needs. The Banker's algorithm checks whether granting a request keeps the system in a safe state, a state in which there is a safe sequence of processes that can all finish. If the request leads to an unsafe state, the process waits.
Deadlock detection allows deadlocks to occur, detects them using a resource allocation graph or wait-for graph, and then recovers by terminating processes or preempting resources. A cycle in the wait-for graph indicates a deadlock.
Starvation is different from deadlock: in starvation a process waits indefinitely because other processes keep getting the resource, even though the system as a whole is making progress.`,
  questions: [
    {
      topic: "Deadlock conditions",
      text: {
        en: "What is a deadlock in an operating system? Explain its four conditions.",
        "gu-en": "Operating system ma deadlock su che, ane teni char conditions samjhavo?",
        "hi-en": "Operating system mein deadlock kya hota hai, aur uski chaar conditions samjhaiye?",
        "mr-en": "Operating system madhe deadlock mhanje kay, ani tyachya char conditions samjhavun sanga?",
        "ta-en": "Operating system-la deadlock na enna, adhoda naalu conditions-a vilakkunga?",
      },
      speech: {
        "gu-en": "Operating system માં deadlock શું છે, અને તેની ચાર conditions સમજાવો?",
        "hi-en": "Operating system में deadlock क्या होता है, और उसकी चार conditions समझाइए?",
        "mr-en": "Operating system मध्ये deadlock म्हणजे काय, आणि त्याच्या चार conditions समजावून सांगा?",
      },
      rubric: [
        { concept: "processes blocked waiting for each other's resources", keywords: ["waiting", "blocked", "resource", "wait"] },
        { concept: "mutual exclusion", keywords: ["non-sharable", "one process at a time"] },
        { concept: "hold and wait", keywords: ["holding", "hold"] },
        { concept: "no preemption", keywords: ["preemption", "forcibly", "cannot be taken"] },
        { concept: "circular wait", keywords: ["circular", "cycle", "chain"] },
      ],
    },
    {
      topic: "Banker's algorithm",
      text: {
        en: "How does the Banker's algorithm work in deadlock avoidance, and what is a safe state?",
        "gu-en": "Deadlock avoidance ma Banker's algorithm kevi rite kaam kare che, ane safe state etle su?",
        "hi-en": "Deadlock avoidance mein Banker's algorithm kaise kaam karta hai, aur safe state kya hai?",
        "mr-en": "Deadlock avoidance madhe Banker's algorithm kasa kaam karto, ani safe state mhanje kay?",
        "ta-en": "Deadlock avoidance-la Banker's algorithm epdi work aagudhu, safe state na enna?",
      },
      speech: {
        "gu-en": "Deadlock avoidance માં Banker's algorithm કેવી રીતે કામ કરે છે, અને safe state એટલે શું?",
        "hi-en": "Deadlock avoidance में Banker's algorithm कैसे काम करता है, और safe state क्या है?",
        "mr-en": "Deadlock avoidance मध्ये Banker's algorithm कसा काम करतो, आणि safe state म्हणजे काय?",
      },
      rubric: [
        { concept: "advance information about maximum resource need", keywords: ["advance", "maximum", "need", "in advance"] },
        { concept: "safe state", keywords: ["safe sequence", "safe"] },
        { concept: "request granted only if system stays safe", keywords: ["grant", "request", "check"] },
        { concept: "unsafe request makes the process wait", keywords: ["unsafe", "wait"] },
      ],
    },
    {
      topic: "Deadlock vs starvation",
      text: {
        en: "What is the difference between deadlock and starvation? Give an example.",
        "gu-en": "Deadlock ane starvation vacche su difference che? Ek example aapo.",
        "hi-en": "Deadlock aur starvation mein kya difference hai? Ek example dijiye.",
        "mr-en": "Deadlock ani starvation madhe kay farak aahe? Ek example dya.",
        "ta-en": "Deadlock-kum starvation-kum enna difference? Oru example kudunga.",
      },
      speech: {
        "gu-en": "Deadlock અને starvation વચ્ચે શું difference છે? એક example આપો.",
        "hi-en": "Deadlock और starvation में क्या difference है? एक example दीजिए।",
        "mr-en": "Deadlock आणि starvation मध्ये काय फरक आहे? एक example द्या।",
      },
      rubric: [
        { concept: "deadlock means no process can proceed", keywords: ["no progress", "none", "stuck", "all blocked"] },
        { concept: "starvation means one process waits indefinitely", keywords: ["indefinitely", "forever", "long time"] },
        { concept: "in starvation the system still makes progress", keywords: ["progress", "other processes", "keep getting"] },
      ],
    },
  ],
};
