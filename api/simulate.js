// /api/simulate — optional live-language layer. The simulation's pedagogy and
// difficulty are deterministic (client engine, by design). When a key is set,
// Claude rewrites the reacting students' lines in character for variety. No key
// or any error -> the client uses the engine's own lines. Never blocks play.
const MODEL = "claude-sonnet-4-6";
const CAST = {
  jordan:"Jordan — loud, confident, often wrong in a revealing way",
  sam:"Sam — quiet, unsafe to speak, real thinking only when invited gently",
  riley:"Riley — follows the most confident voice in the room",
  alex:"Alex — checked out, self-protective, thinks he's bad at this",
};
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error:"Use POST." });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(503).json({ error:"no_api_key" });
  try {
    const { scenario, move, target, text, momentum, who } = req.body;
    if (!scenario || !who) return res.status(400).json({ error:"missing fields" });
    const roster = (who||[]).map(id=>`- ${id}: ${CAST[id]||id}`).join("\n");
    const system = `You voice students in a HARD teaching simulation. Stay in character; never break.
Scenario: ${scenario.grade} ${scenario.subject} — "${scenario.title}". ${scenario.setup}
The teacher just used the move "${move}"${target?` aimed at ${target}`:""}${text?` and said: "${text}"`:""}.
The simulation says the momentum is "${momentum}" (down = the room closes/withdraws; up = real thinking surfaces). Honor that.
Write a short, realistic in-character line for each of these students reacting:
${roster}
Return ONLY JSON: {"reactions":[{"id":"...","line":"..."}]}`;
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method:"POST", headers:{"content-type":"application/json","x-api-key":key,"anthropic-version":"2023-06-01"},
      body: JSON.stringify({ model:MODEL, max_tokens:500, system, messages:[{role:"user",content:"Generate the lines."}] }),
    });
    if (!r.ok) return res.status(502).json({ error:"anthropic_error" });
    const data = await r.json();
    const out = JSON.parse((data.content||[]).filter(b=>b.type==="text").map(b=>b.text).join("").replace(/```json/gi,"").replace(/```/g,"").trim());
    return res.status(200).json(out);
  } catch (e) { return res.status(500).json({ error:"server_error", message:String(e) }); }
}
