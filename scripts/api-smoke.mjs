// Live API smoke test: node scripts/api-smoke.mjs [baseUrl]
// Runs the three required /api/viva/turn checks against a running server (no keys needed).
const BASE = process.argv[2] ?? "http://localhost:3000";
const KEYS = ["transcript", "feedback_speech", "missing_concepts", "next_question", "scores"];
let failures = 0;

function check(name, ok, detail = "") {
  console.info(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures += 1;
}

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
}

function wavInfo(base64) {
  const b = Buffer.from(base64, "base64");
  const header = b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WAVE";
  const rate = b.readUInt32LE(24);
  let silent = 0;
  for (let i = 44; i + 1 < b.length && b.readInt16LE(i) === 0; i += 2) silent += 1;
  return { header, bytes: b.length, leadingMs: (silent * 1000) / rate };
}

function checkTurn(label, res) {
  check(`${label}: HTTP 200`, res.status === 200, `status ${res.status}`);
  check(`${label}: schema keys`, KEYS.every((k) => k in res.body) && typeof res.body.session_token === "string");
  const w = wavInfo(res.body.audio.base64);
  check(`${label}: audio WAV header + non-empty`, w.header && w.bytes > 44, `${w.bytes} bytes`);
  check(`${label}: >= 100 ms leading silence`, w.leadingMs >= 100, `${w.leadingMs} ms`);
}

const page = await fetch(BASE);
const html = await page.text();
check("main screen loads without keys", page.status === 200 && html.includes("VidyaVaani") && html.includes("main-content"));
const health = await (await fetch(`${BASE}/api/health`)).json();
check("health reports providers", health.status === "ok", JSON.stringify(health.providers));

const ingest = await post("/api/ingest", { sampleId: "os-deadlock", language: "hi-en" });
check("ingest sample chapter", ingest.status === 200 && ingest.body.questions.length === 3);
let token = ingest.body.sessionToken;

const clean = await post("/api/viva/turn", { sessionToken: token, clientTranscript: "Deadlock tab hota hai jab processes ek dusre ke resource ka wait karte hain. Chaar conditions hain: mutual exclusion, hold and wait, no preemption aur circular wait.", clientConfidence: 0.92 });
checkTurn("(a) clean Hinglish answer", clean);
check("(a) positive feedback", /Bahut badhiya/.test(clean.body.feedback_speech) && clean.body.scores.conceptual_accuracy >= 75, clean.body.feedback_speech);
token = clean.body.session_token;

const noisy = await post("/api/viva/turn", { sessionToken: token, clientTranscript: "kshh ... sss", clientConfidence: 0.3 });
checkTurn("(b) noisy low-confidence", noisy);
check("(b) retry prompt, no penalty", noisy.body.status === "retry" && noisy.body.scores === null, noisy.body.feedback_speech);
token = noisy.body.session_token;

const partial = await post("/api/viva/turn", { sessionToken: token, clientTranscript: "Banker's algorithm safe state check karta hai", clientConfidence: 0.9 });
checkTurn("(c) incomplete answer", partial);
check("(c) exactly one follow-up question", partial.body.status === "follow_up" && typeof partial.body.next_question === "string", partial.body.next_question);

console.info(failures === 0 ? "\nALL SMOKE CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
