// ---------------------------------------------------------------------------
// Off the Script — simulation model (the "brain").
//
// Design goal: HARD, like a flight simulator. There is no obviously-right
// button. Every move is plausible and every move has a cost that depends on
// timing and on whether you correctly read the student. The misconception
// resists. Attention is scarce — going deep with the loud student silently
// costs you the quiet one. "Calm" is a trap, not a win.
//
// Grounded in: Elizabeth Green (reading backward into minds; don't steer away),
// David Cohen (attentive teaching; mistakes as thinking, not errors),
// Deborah Ball / Chapin-O'Connor "talk moves" (revoice, wait, press).
// ---------------------------------------------------------------------------

// Teacher moves — tools, each with a REAL tradeoff (no free wins).
export const MOVES = {
  press:    { id:"press",    icon:"🔎", label:"Press for reasoning", blurb:"Ask why/how they know.",
              risk:"Surfaces thinking — but presses an unsafe student into silence." },
  revoice:  { id:"revoice",  icon:"🔁", label:"Revoice",            blurb:"Restate their idea for the class.",
              risk:"Powerful — but revoice a WRONG idea without pressing and you validate it for everyone." },
  wait:     { id:"wait",     icon:"⏳", label:"Wait",               blurb:"Hold the silence.",
              risk:"Invites real thinking — or stalls a room that needed direction." },
  turn:     { id:"turn",     icon:"🗣️", label:"Turn & talk",        blurb:"Small groups, then share.",
              risk:"Lowers the risk of speaking — but burns time and can hide who's lost." },
  cold:     { id:"cold",     icon:"🎯", label:"Cold call",          blurb:"Call on a specific student.",
              risk:"Includes a quiet voice — or humiliates an unsafe one into withdrawing." },
  tell:     { id:"tell",     icon:"📣", label:"Just tell them",     blurb:"State the correct answer.",
              risk:"Fast and clear — and almost never changes what a student actually believes." },
};

// Each student has a HIDDEN mind: their real reasoning, how safe they feel, and
// how resistant their state is. The teacher only sees surface behavior until
// they read well.
export function freshState(scenario) {
  return {
    turn: 0,
    understanding: 18,     // class-understanding meter 0-100 (starts low; "calm" won't raise it)
    misconception: "alive",
    selected: null,
    students: {
      jordan: { surface:"confident", eng:"hot",      und:"wrong",  safe:80, hypothesis:null, revealed:false,
                mind: scenario.minds.jordan },
      sam:    { surface:"quiet",     eng:"drifting",  und:"lost",   safe:25, hypothesis:null, revealed:false,
                mind: scenario.minds.sam },
      riley:  { surface:"eager",     eng:"warm",      und:"shaky",  safe:60, hypothesis:null, revealed:false,
                mind: scenario.minds.riley },
      alex:   { surface:"flat",      eng:"cold",      und:"lost",   safe:35, hypothesis:null, revealed:false,
                mind: scenario.minds.alex },
    },
    events: [],            // hidden things that happened (for the debrief replay)
    lastSpoke: scenario.opening.student,
  };
}

const clamp = (n) => Math.max(0, Math.min(100, n));

// Core resolver. Given a move, a target student, the teacher's typed words, and
// state -> returns reactions, coaching, and the NEW state. Deliberately harsh.
export function resolve({ move, target, text, state, scenario }) {
  const s = structuredClone(state);
  s.turn += 1;
  const t = (text || "").toLowerCase();
  const who = target || s.lastSpoke;
  const stu = s.students[who];
  const reactions = [];
  let hit = [], miss = [], feedback = "", momentum = "flat", delta = 0;

  // helpers
  const inquiry = /(why|how|what made|what do you|say more|explain|show me|where|because|what if|convince)/.test(t);
  const concrete = /(picture|draw|pizza|slice|fold|paper|model|globe|flashlight|example|imagine|tilt|angle)/.test(t);
  const corrective = /(no\b|wrong|incorrect|actually|it'?s |the answer)/.test(t);
  const validatesWrong = move === "revoice" && stu && stu.und === "wrong" && !inquiry;

  // --- silent attention cost: whoever you ignore drifts ---
  Object.entries(s.students).forEach(([id, st]) => {
    if (id !== who && st.eng !== "cold") {
      if (id === "sam" && Math.random() < 0.6) { /* Sam slips quietly */ }
    }
  });
  // Sam decays unless addressed this turn (the quiet kid you lose)
  if (who !== "sam") {
    if (s.students.sam.eng === "drifting") { s.students.sam.eng = "fading"; s.events.push({turn:s.turn, hidden:`Sam drifted further while you focused on ${CAP(who)}.`}); }
    else if (s.students.sam.eng === "fading") { s.students.sam.eng = "cold"; s.students.sam.und = "lost"; s.events.push({turn:s.turn, hidden:`Sam checked out — you hadn't turned to them in ${s.turn} turns.`}); }
  }

  // --- move logic (each move's outcome depends on target + timing) ---
  if (move === "tell") {
    miss = ["stay"]; momentum = "down"; delta = -4;
    reactions.push({ id: who, line: pick(["…okay. (writes it down without getting it)","Oh. Okay I guess."]), eng:"warm", und: stu.und === "wrong" ? "parroting" : stu.und });
    feedback = "Telling them the answer is the fastest way to end the moment — and the surest way to leave the belief untouched. They'll repeat it back without believing it.";
    if (stu) stu.und = stu.und === "wrong" ? "parroting" : stu.und;
  }

  else if (move === "revoice") {
    if (validatesWrong) {
      miss = ["press"]; momentum = "down"; delta = -8;
      reactions.push({ id: who, line:"Yeah! That's what I said.", eng:"hot", und:"wrong" });
      reactions.push({ id:"riley", line:"Oh okay so that's right.", eng:"warm", und:"wrong" });
      feedback = "You revoiced a WRONG idea without pressing it — so you just amplified the misconception to the whole class. Revoicing isn't neutral; restating a wrong claim makes it sound endorsed.";
      s.events.push({turn:s.turn, hidden:`Revoicing ${CAP(who)}'s wrong idea spread it: Riley adopted it too.`});
      if (s.students.riley.und !== "got it") s.students.riley.und = "wrong";
    } else {
      hit = ["revoice","visible"]; momentum = "up"; delta = +6;
      reactions.push({ id: who, line:"…yeah, that's what I meant.", eng:"warm", und: stu.und });
      feedback = "Clean revoice — you made the idea public so the class can examine it. Now you need to press it, or it just sits there.";
    }
  }

  else if (move === "press") {
    if (stu.safe < 35 && who === "sam") {
      miss = ["distribute"]; momentum = "down"; delta = -3;
      reactions.push({ id:"sam", line:"…I don't know. (shrinks)", eng:"cold", und:"lost", safe:-10 });
      feedback = "Pressing a student who doesn't feel safe yet backfires — Sam wasn't ready to be put on the spot and pulled further in. Safety has to come before the push.";
      s.students.sam.safe = clamp(s.students.sam.safe - 12);
      s.events.push({turn:s.turn, hidden:`Pressing Sam before they felt safe made them withdraw.`});
    } else if (inquiry || true) {
      hit = ["press","stay","visible"]; momentum = "up"; delta = +9;
      reactions.push({ id: who, line: stu.mind.surfacesAs, eng:"hot", und: stu.und === "wrong" ? "exposed" : stu.und });
      feedback = `You stayed in it and pressed — and ${CAP(who)}'s real reasoning surfaced. THIS is reading backward: now you can see the actual belief, not just the wrong answer.`;
      stu.und = stu.und === "wrong" ? "exposed" : stu.und;
      s.events.push({turn:s.turn, hidden:`Pressing ${CAP(who)} exposed the real reasoning: "${stu.mind.real}"`});
    }
  }

  else if (move === "wait") {
    if (s.turn <= 1) { momentum = "flat"; delta = +1; hit=["wait"];
      reactions.push({ id:"riley", line:"…", eng:"warm" }, { id:"sam", line:"(glances up, thinking)", eng:"warm" });
      feedback = "Wait time is underrated — you gave the room space and Sam actually leaned in. Don't waste it: aim a real question next.";
      if (s.students.sam.eng === "fading" || s.students.sam.eng==="drifting") s.students.sam.eng = "warm";
    } else { momentum="flat"; delta=-1; miss=["press"];
      reactions.push({ id:"jordan", line:"…so is it me or not?", eng:"warm" });
      feedback = "Silence with no follow-up just stalls — the room needed you to do something with the thinking, not only pause.";
    }
  }

  else if (move === "turn") {
    hit = ["distribute","wait"]; momentum="up"; delta=+5;
    reactions.push({ id:"sam", line:"In our group we said… maybe the pieces get smaller?", eng:"warm", und:"shaky" });
    feedback = "Turn-and-talk let Sam speak without the spotlight — the quiet kid surfaced a real idea. Good. But it burned time and the loud misconception is still unaddressed.";
    if (s.students.sam.eng !== "cold") { s.students.sam.eng = "warm"; s.students.sam.und = "shaky"; s.students.sam.safe = clamp(s.students.sam.safe+15); }
    s.events.push({turn:s.turn, hidden:`Turn-and-talk gave Sam a safe way in.`});
  }

  else if (move === "cold") {
    if (stu.safe < 40) {
      miss=["distribute"]; momentum="down"; delta=-5;
      reactions.push({ id: who, line:"Um… I—I don't know.", eng:"cold", und: stu.und, safe:-10 });
      feedback = `Cold-calling ${CAP(who)} before they felt safe put them on the spot and they froze. Inclusion isn't just calling on the quiet kid — it's making it safe FIRST (try turn-and-talk).`;
      stu.safe = clamp(stu.safe - 12);
      s.events.push({turn:s.turn, hidden:`Cold-calling ${CAP(who)} unsafely made them shut down.`});
    } else {
      hit=["distribute"]; momentum="up"; delta=+6;
      reactions.push({ id: who, line: stu.mind.surfacesAs, eng:"hot", und: stu.und });
      feedback = `${CAP(who)} felt safe enough to answer — good read. You brought in a voice that would've stayed silent.`;
    }
  }

  // misconception movement — it RESISTS. Only real pressing/concrete work, and
  // even then it only fades, never resolves in the whole-class moment.
  if ((hit.includes("press") || hit.includes("visible")) && s.misconception === "alive") {
    s.misconception = "fading";
  }

  // understanding meter — "calm" never raises it; only exposing+working thinking does
  s.understanding = clamp(s.understanding + delta);

  // apply reaction states
  reactions.forEach((r) => {
    const st = s.students[r.id]; if (!st) return;
    if (r.eng) st.eng = r.eng;
    if (r.und) st.und = r.und;
    if (typeof r.safe === "number") st.safe = clamp(st.safe + r.safe);
  });

  s.lastSpoke = who;
  return { state: s, reactions, coaching: { hit, miss, feedback, momentum } };
}

// Phase 2: what the teacher couldn't see — who's actually lost.
export function readRoom(state) {
  const lost = Object.entries(state.students)
    .filter(([id, st]) => st.und === "lost" || st.und === "parroting" || st.und === "wrong")
    .map(([id]) => id);
  const samLost = state.students.sam.und !== "got it";
  return { lost, samLost };
}

// Phase 3: the one-on-one. Re-explaining the same way fails; concrete + check works.
export function oneOnOne({ text, state, scenario }) {
  const s = structuredClone(state);
  const t = (text || "").toLowerCase();
  const concrete = /(picture|draw|pizza|slice|fold|paper|model|globe|flashlight|example|imagine|show|tilt|angle|closer|farther)/.test(t);
  const checks = /(can you|show me|your turn|try|what do you think|say it back|explain it|how would you)/.test(t);
  const repeatsRule = /(bigger|smaller|denominator|bottom|the rule|remember|just|simply)/.test(t) && !concrete;

  let line, fb, hit=[], miss=[], resolved=false, und="shaky";
  if (concrete && checks) {
    line = scenario.oneOnOne.win; fb="This is it — a different, concrete explanation AND you checked it landed. Not a nod: real understanding."; hit=["concrete","check"]; resolved=true; und="got it";
  } else if (concrete) {
    line = scenario.oneOnOne.partial; fb="The concrete model reached them where the rule didn't. Close the loop — have them show YOU, or you won't know it stuck."; hit=["concrete"]; miss=["check"]; und="shaky";
  } else if (repeatsRule) {
    line = scenario.oneOnOne.fail; fb="You re-explained the same way that already failed. For a lost student, repeating the rule louder doesn't work — reach for something concrete they can see."; miss=["concrete"]; und="lost";
  } else {
    line = scenario.oneOnOne.soft; fb="Kind, but reassurance isn't understanding. Sam needs to SEE it, then show you."; miss=["concrete","check"]; und="shaky";
  }
  s.students.sam.und = und; s.students.sam.eng = "warm";
  if (resolved) { s.misconception = "resolved"; s.understanding = clamp(s.understanding + 18); }
  return { state: s, line, coaching:{ hit, miss, feedback: fb }, resolved };
}

export function buildDebrief({ state, scenario }) {
  const samGot = state.students.sam.und === "got it";
  const resolved = state.misconception === "resolved";
  const meter = state.understanding;
  return {
    hiddenReasoning: scenario.minds.jordan.real,
    samGot, resolved, meter,
    events: state.events,
    verdict: samGot && resolved
      ? "Rare. You exposed the real thinking, didn't get fooled by a calm room, and followed the quiet student until it actually landed. That's the whole job."
      : meter > 55
        ? "The loud misconception moved — but look at the meter and the replay. Someone was still lost when you moved on. The class behaving is not the class learning."
        : "This is the humbling part of the sim. The room may have felt okay, but the thinking barely moved. Most first runs land here — that's the gap between managing a class and teaching one.",
    growth: samGot
      ? "Keep protecting the one-on-one — it's where confusion actually resolves."
      : "Watch the quiet student. The loud wrong answer grabs your attention; the kid who slips away in silence is the real test, and the one this sim is built to make you feel.",
  };
}

function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
function CAP(id){ return id ? id[0].toUpperCase()+id.slice(1) : id; }
