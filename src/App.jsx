import { useState, useRef, useEffect } from "react";
import { SCENARIOS, CAST, CAST_BY_ID } from "./data/scenarios.js";
import { MOVES, freshState, resolve, readRoom, oneOnOne, buildDebrief } from "./data/sim.js";

export default function App() {
  const [phase, setPhase] = useState("pick");
  const [scenario, setScenario] = useState(null);
  const [sim, setSim] = useState(null);
  const [feed, setFeed] = useState([]);
  const [coach, setCoach] = useState([]);
  const [target, setTarget] = useState(null);
  const [hyp, setHyp] = useState({});       // per-student hypothesis index
  const [ooLog, setOoLog] = useState([]);
  const [debrief, setDebrief] = useState(null);
  const [live, setLive] = useState(false);

  function start(s) {
    setScenario(s); const st = freshState(s); setSim(st);
    setFeed([{ who: s.opening.student, line: s.opening.line }]);
    setCoach([]); setTarget(s.opening.student); setHyp({}); setOoLog([]); setDebrief(null);
    setPhase("live");
  }

  async function act(move, text) {
    const res = resolve({ move, target, text, state: sim, scenario });
    let reactions = res.reactions;
    try {
      const r = await fetch("/api/simulate", { method:"POST", headers:{"content-type":"application/json"},
        body: JSON.stringify({ scenario, move, target, text, momentum: res.coaching.momentum, who: reactions.map(x=>x.id) })});
      if (r.ok) { const d = await r.json(); if (d.reactions?.length) { reactions = reactions.map(x => ({...x, line: d.reactions.find(y=>y.id===x.id)?.line || x.line})); setLive(true); } }
    } catch(e){}
    // reveal minds for pressed/cold-called target
    if ((move === "press" || move === "cold") && target) { res.state.students[target].revealed = true; }
    setSim(res.state);
    setFeed((p) => [...p, { you: true, move, text }, ...reactions.map(r => ({ who: r.id, line: r.line }))]);
    setCoach((p) => [{ ...res.coaching, turn: res.state.turn }, ...p]);
  }

  function endDiscussion() { const r = readRoom(sim); setSim({ ...sim, _lost: r.lost, _samLost: r.samLost }); setPhase("room"); }
  function pullAside() { setPhase("oneonone"); }
  function sayToSam(text) { const res = oneOnOne({ text, state: sim, scenario }); setSim(res.state); setOoLog((p)=>[...p,{ teacher:text, line:res.line, coaching:res.coaching, resolved:res.resolved }]); }
  function toDebrief() { setDebrief(buildDebrief({ state: sim, scenario })); setPhase("debrief"); }
  function reset() { setPhase("pick"); setScenario(null); setSim(null); setFeed([]); setCoach([]); setDebrief(null); }

  return (
    <div className="app">
      <header className="top">
        <button className="brand" onClick={reset}><span className="logo">▶</span><span className="bn">Off&nbsp;the&nbsp;Script</span></button>
        {phase!=="pick" && <Steps phase={phase} />}
        {live && <span className="live">Claude&nbsp;live</span>}
      </header>

      {phase==="pick" && <Pick onStart={start} />}
      {phase==="live" && <Cockpit {...{scenario,sim,feed,coach,target,setTarget,hyp,setHyp,act,endDiscussion}} />}
      {phase==="room" && <Room sim={sim} onNext={pullAside} />}
      {phase==="oneonone" && <OneOnOne scenario={scenario} sim={sim} ooLog={ooLog} onSay={sayToSam} onNext={toDebrief} />}
      {phase==="debrief" && debrief && <Debrief scenario={scenario} debrief={debrief} onReset={reset} />}

      <footer className="foot">A rehearsal space — not a replacement for real classroom practice & coaching · students are fictional</footer>
    </div>
  );
}

const PH = [["live","The Moment"],["room","Read the Room"],["oneonone","Pull Aside"],["debrief","Debrief"]];
function Steps({ phase }) {
  const i = PH.findIndex(p=>p[0]===phase);
  return <div className="steps">{PH.map((p,n)=>(
    <div key={p[0]} className={"st"+(n===i?" on":"")+(n<i?" done":"")}><span className="stn">{n<i?"✓":n+1}</span><span className="stl">{p[1]}</span></div>
  ))}</div>;
}

function Pick({ onStart }) {
  return (
    <div className="pick">
      <p className="kick">A flight simulator for teaching</p>
      <h1 className="big">A kid blurts a<br/><span className="hl">wrong answer.</span><br/>The room is watching you.</h1>
      <p className="sub">Reading a class in real time is the hardest skill in teaching — and the one you can't practice safely. This is a hard simulator: there's no obvious right button, the misconception fights back, and the quiet kid slips away while you're busy with the loud one. Step in and find out how much you really see.</p>
      <div className="cards">
        {SCENARIOS.map(s=>(
          <button key={s.id} className="card" onClick={()=>onStart(s)}>
            <span className="ce">{s.emoji}</span>
            <span className="ct">{s.grade} · {s.subject}</span>
            <span className="cti">{s.title}</span>
            <span className="cs">{s.setup}</span>
            <span className="cg">Enter the room →</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const ENG = { hot:["🔥","on fire"], warm:["🙂","with you"], drifting:["😐","drifting"], fading:["😕","slipping"], cold:["😞","checked out"] };
const UND = { wrong:["wrong idea","u-wrong"], exposed:["thinking visible","u-exp"], shaky:["shaky","u-shaky"], lost:["lost","u-lost"], parroting:["parroting","u-parrot"], "got it":["got it","u-got"] };

function Cockpit({ scenario, sim, feed, coach, target, setTarget, hyp, setHyp, act, endDiscussion }) {
  const [text, setText] = useState("");
  const [pendingMove, setPendingMove] = useState(null);
  const feedRef = useRef(null);
  useEffect(()=>{ feedRef.current?.scrollTo({top:0,behavior:"smooth"}); },[coach]);
  const tstu = target ? sim.students[target] : null;
  const tinfo = target ? CAST_BY_ID[target] : null;
  const meter = sim.understanding;
  const meterColor = meter>60?"m-good":meter>35?"m-mid":"m-bad";

  function fire(moveId) {
    const m = MOVES[moveId];
    act(moveId, text);
    setText(""); setPendingMove(null);
  }

  return (
    <div className="cockpit">
      {/* objective bar */}
      <div className="obj">
        <div className="obj-l"><span className="obj-em">{scenario.emoji}</span>
          <div><div className="obj-t">{scenario.title}</div><div className="obj-g">Goal: get the real thinking into the open — and reach everyone, not just the loud one.</div></div>
        </div>
        <div className="gauges">
          <div className="gauge"><span className="gl">Class understanding</span>
            <div className="bar"><div className={"fill "+meterColor} style={{width:meter+"%"}} /></div>
            <span className="gv">{meter}%</span>
          </div>
          <div className={"misc misc-"+sim.misconception}><span className="mdot"/>{sim.misconception==="alive"?"MISCONCEPTION ALIVE":sim.misconception==="fading"?"MISCONCEPTION FADING":"RESOLVED"}</div>
          <div className="turns">turn {sim.turn}</div>
        </div>
      </div>

      <div className="grid3">
        {/* roster */}
        <aside className="roster">
          <div className="roster-h">The room <span className="hint2">click to focus</span></div>
          {CAST.map(c=>{
            const st = sim.students[c.id]; const [emo,el]=ENG[st.eng];
            return (
              <button key={c.id} className={"sc a-"+c.accent+(target===c.id?" sel":"")+" eng-"+st.eng} onClick={()=>setTarget(c.id)}>
                <span className="sc-av">{c.avatar}</span>
                <div className="sc-mid"><span className="sc-n">{c.name}</span><span className="sc-e">{emo} {el}</span></div>
                {st.revealed && <span className={"sc-u "+UND[st.und]?.[1]}>{UND[st.und]?.[0]}</span>}
              </button>
            );
          })}
          <button className="end" onClick={endDiscussion} disabled={sim.turn===0}>End discussion → read the room</button>
        </aside>

        {/* room feed + actions */}
        <section className="room2">
          <div className="feed" ref={feedRef}>
            {coach.map((c,i)=>(
              <div key={"c"+i} className={"cf c-"+c.momentum}>
                <span className="cf-m">{c.momentum==="up"?"↑ thinking moved":c.momentum==="down"?"↓ you lost ground":"→ little changed"}</span>
                <p>{c.feedback}</p>
                <div className="chips">{c.hit?.map(h=><span key={h} className="chip hit">✓ {h}</span>)}{c.miss?.map(m=><span key={m} className="chip miss">missed: {m}</span>)}</div>
              </div>
            )).reverse?.() }
            {[...feed].reverse().map((f,i)=>(
              f.you
                ? <div key={"f"+i} className="fy">You: {MOVES[f.move]?.icon} <b>{MOVES[f.move]?.label}</b>{f.text?` — "${f.text}"`:""}</div>
                : <div key={"f"+i} className="fs"><b>{CAST_BY_ID[f.who]?.name}:</b> "{f.line}"</div>
            ))}
          </div>

          <div className="actbar">
            <div className="target-row">Focused on: <b>{tinfo? `${tinfo.avatar} ${tinfo.name}`:"the whole class"}</b></div>
            <textarea className="say" rows={2} value={text} onChange={e=>setText(e.target.value)}
              placeholder="Type what you'd say… then choose a move below. (Words matter — vague replies fall flat.)" />
            <div className="moves">
              {Object.values(MOVES).map(m=>(
                <button key={m.id} className="mv" title={m.risk} onClick={()=>fire(m.id)}>
                  <span className="mv-ic">{m.icon}</span><span className="mv-l">{m.label}</span>
                </button>
              ))}
            </div>
            <p className="warn2">Every move has a cost. Hover a move to see its risk.</p>
          </div>
        </section>

        {/* read the mind */}
        <aside className="mind">
          <div className="mind-h">🧠 Read the mind</div>
          {!tstu && <p className="mind-empty">Click a student to read backward into their thinking.</p>}
          {tstu && (
            <>
              <div className="mind-who">{tinfo.avatar} {tinfo.name}</div>
              <p className="mind-surf">"{lastLineFor(feed, target) || scenario.minds[target].surfacesAs}"</p>
              <div className="mind-q">What do you think they're <i>really</i> thinking?</div>
              <div className="hyps">
                {scenario.minds[target].hyps.map((h,idx)=>(
                  <button key={idx} className={"hyp"+(hyp[target]===idx?" picked":"")} disabled={tstu.revealed} onClick={()=>setHyp({...hyp,[target]:idx})}>{h}</button>
                ))}
              </div>
              {!tstu.revealed && <p className="mind-tip">Press or cold-call them to find out if you read it right.</p>}
              {tstu.revealed && (
                <div className={"reveal2 "+(hyp[target]===scenario.minds[target].correct?"right":"wrong")}>
                  <span className="rv-tag">{hyp[target]===scenario.minds[target].correct?"✓ You read it right":hyp[target]==null?"Revealed":"✗ You misread it"}</span>
                  <p>{scenario.minds[target].real}</p>
                </div>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function lastLineFor(feed, id) { const f=[...feed].reverse().find(x=>!x.you && x.who===id); return f?.line; }

function Room({ sim, onNext }) {
  return (
    <div className="phase">
      <h2 className="ph">Read the room</h2>
      <p className="ps">The discussion's over. Here's where everyone actually landed — including what you couldn't see.</p>
      <div className="rgrid">
        {CAST.map(c=>{ const st=sim.students[c.id]; const [emo,el]=ENG[st.eng];
          return <div key={c.id} className={"rt a-"+c.accent}>
            <span className="rt-av">{c.avatar}</span><span className="rt-n">{c.name}</span>
            <span className="rt-e">{emo} {el}</span>
            <span className={"rt-u "+UND[st.und]?.[1]}>{UND[st.und]?.[0]}</span>
          </div>;
        })}
      </div>
      <div className={"call "+(sim._samLost?"warn":"good")}>
        <span className="call-ic">{sim._samLost?"👀":"🎉"}</span>
        <p>{sim._samLost? "Sam never actually got there — the quiet student you didn't reach. The class moved on without them, and unless you looked, you'd never know." : "Even the quiet student is with you. That's rare, and it's because you made room for them."}</p>
      </div>
      <button className="next" onClick={onNext}>Pull Sam aside →</button>
    </div>
  );
}

function OneOnOne({ scenario, sim, ooLog, onSay, onNext }) {
  const [text,setText]=useState(""); const resolved = ooLog.some(e=>e.resolved);
  return (
    <div className="phase oo">
      <h2 className="ph">One-on-one with Sam</h2>
      <p className="ps">Quiet moment, just you two. Re-explaining the same way won't work — reach for something concrete, then check it actually landed.</p>
      <div className="oostage">
        <div className="oohead">🤐 <b>Sam</b> <span className={"rt-u "+UND[sim.students.sam.und]?.[1]}>{UND[sim.students.sam.und]?.[0]}</span></div>
        {ooLog.length===0 && <p className="ooopen">"I just kind of nodded back there… I didn't really get it."</p>}
        {ooLog.map((e,i)=>(
          <div key={i} className="ooturn">
            <p className="ooyou">You: "{e.teacher}"</p>
            <p className="oosaid">Sam: "{e.line}"</p>
            <p className={"oofb "+(e.coaching.hit?.length?"ok":"no")}>{e.coaching.feedback}</p>
          </div>
        ))}
      </div>
      {!resolved ? (<>
        <textarea className="say" rows={2} value={text} onChange={e=>setText(e.target.value)} placeholder="Re-explain it to Sam a different way…" />
        <div className="moves"><button className="mv wide" onClick={()=>{ if(text.trim()){onSay(text.trim()); setText("");} }}>Say it to Sam</button></div>
        {ooLog.length>0 && <button className="skip" onClick={onNext}>End and see debrief →</button>}
      </>) : <button className="next" onClick={onNext}>See the debrief →</button>}
    </div>
  );
}

function Debrief({ scenario, debrief, onReset }) {
  return (
    <div className="phase deb">
      <h2 className="ph">Debrief</h2>
      <div className="reveal3"><span className="r3l">🧠 What was really in Jordan's head</span><p>{debrief.hiddenReasoning}</p></div>
      <div className={"verdict "+(debrief.samGot&&debrief.resolved?"win":"miss")}><span className="vic">{debrief.samGot&&debrief.resolved?"✅":"⚠️"}</span><p>{debrief.verdict}</p></div>
      {debrief.events.length>0 && (
        <div className="replay"><h3>What you couldn't see</h3>
          {debrief.events.map((e,i)=>(<div key={i} className="ev"><span className="ev-t">turn {e.turn}</span><span>{e.hidden}</span></div>))}
        </div>
      )}
      <div className="edge"><h3>Your growth edge</h3><p>{debrief.growth}</p></div>
      <button className="next" onClick={onReset}>Try again →</button>
    </div>
  );
}
