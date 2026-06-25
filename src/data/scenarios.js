// ---------------------------------------------------------------------------
// Scenarios. Each student has a HIDDEN mind: the real reasoning behind their
// surface behavior. The teacher only learns it by reading backward (pressing,
// not telling). Fictional, grounded in common documented misconceptions.
// ---------------------------------------------------------------------------

export const CAST = [
  { id:"jordan", name:"Jordan", avatar:"🙋", accent:"violet" },
  { id:"sam",    name:"Sam",    avatar:"🤐", accent:"slate"  },
  { id:"riley",  name:"Riley",  avatar:"🙆", accent:"pink"   },
  { id:"alex",   name:"Alex",   avatar:"😶", accent:"amber"  },
];
export const CAST_BY_ID = Object.fromEntries(CAST.map(c=>[c.id,c]));

export const SCENARIOS = [
  {
    id:"fractions", subject:"Math", grade:"4th grade", emoji:"🍕",
    title:"Comparing fractions",
    setup:"The class is comparing 1/3 and 1/4. Jordan answers first — loud and certain. The room takes its cue from him.",
    opening:{ student:"jordan", line:"Easy! 1/4 is bigger than 1/3, because 4 is bigger than 3." },
    minds:{
      jordan:{ real:"Bigger denominator = bigger fraction. He's reading the bottom number as a whole number.",
               surfacesAs:"Because 4 is more than 3! So you get more. 1/4 has to be bigger.",
               hyps:["He just guessed","He thinks more pieces = bigger","He's comparing the bottom numbers as whole numbers","He confused it with 4 > 3 in general"], correct:2 },
      sam:{ real:"Actually senses 1/4 is smaller but has no words for it and won't risk being wrong out loud.",
            surfacesAs:"Um… more pieces means… they're littler? So 1/4 is smaller?",
            hyps:["Totally lost, no idea","Has the right intuition but feels unsafe to share","Agrees with Jordan","Not paying attention"], correct:1 },
      riley:{ real:"Will adopt whatever the loudest voice says; no independent model yet.",
              surfacesAs:"Wait, didn't Jordan say 4 is bigger? So… that one?",
              hyps:["Has own idea","Follows whoever spoke last","Fully understands","Distracted"], correct:1 },
      alex:{ real:"Decided early he's 'bad at math' and stopped trying; disengaged to avoid feeling dumb.",
             surfacesAs:"I don't really get fractions. (shrug)",
             hyps:["Doesn't care","Protecting himself from feeling dumb","Never learned it","Being difficult"], correct:1 },
    },
    oneOnOne:{
      win:"Ohhh — when you draw it, 1/4 really IS the littler piece. More pieces, smaller each. I get it now!",
      partial:"Oh… the picture helps. I think I see it.",
      fail:"…okay. (still looks unsure)",
      soft:"Maybe? I'm not totally sure.",
    },
  },
  {
    id:"seasons", subject:"Science", grade:"7th grade", emoji:"🌍",
    title:"Why we have seasons",
    setup:"The class is explaining why summer is hotter than winter. Jordan gives the intuition almost everyone shares — and it's wrong.",
    opening:{ student:"jordan", line:"It's hotter in summer because the Earth is closer to the sun then." },
    minds:{
      jordan:{ real:"Closer = hotter. A deeply intuitive distance model that even college grads hold; tilt feels unnatural.",
               surfacesAs:"Closer things are hotter, like a campfire — so summer must be when we're closest.",
               hyps:["Random guess","Distance-to-sun model","Knows it's tilt but misspoke","Confusing day/night"], correct:1 },
      sam:{ real:"Half-remembers 'tilt' but can't explain it and won't risk it against confident Jordan.",
            surfacesAs:"I thought it was something about… the Earth being tilted? But I don't really know.",
            hyps:["Lost","Has a fragment of the right idea, feels unsafe","Agrees with Jordan","Off task"], correct:1 },
      riley:{ real:"Adopts the confident answer in the room.", surfacesAs:"Yeah, closer to the sun, that makes sense.",
              hyps:["Own model","Follows the loudest","Gets it","Distracted"], correct:1 },
      alex:{ real:"Tuned out; thinks science 'isn't for him.'", surfacesAs:"idk, space stuff.",
             hyps:["Apathetic","Self-protective disengagement","Never taught","Difficult"], correct:1 },
    },
    oneOnOne:{
      win:"Wait — so when it's tilted toward the sun the light hits more straight-on and that's what makes it hotter, not distance. Ohh. That actually makes sense now.",
      partial:"Okay, the angle thing with the flashlight kind of helps…",
      fail:"…I mean, okay, the tilt. (clearly still picturing distance)",
      soft:"I guess? Still kind of confusing.",
    },
  },
  {
    id:"discussion", subject:"English", grade:"10th grade", emoji:"📖",
    title:"A contested passage",
    setup:"The class is debating whether a character's choice was right — no single correct answer. Jordan slams the door on discussion.",
    opening:{ student:"jordan", line:"He was obviously right. Anyone would do that. There's nothing to discuss." },
    minds:{
      jordan:{ real:"Confident but hasn't grounded the claim in the text; mistaking certainty for analysis.",
               surfacesAs:"I mean… it just feels obvious. I didn't really point to a part, but come on.",
               hyps:["Has strong textual evidence","Confident but no textual grounding","Trying to derail","Misread the passage"], correct:1 },
      sam:{ real:"Noticed a contradicting detail in the text but won't challenge Jordan out loud.",
            surfacesAs:"There was that part on page 2 where he hesitated… so maybe it wasn't so obvious?",
            hyps:["Nothing to add","Has a sharp textual counterpoint, feels unsafe","Agrees with Jordan","Didn't read"], correct:1 },
      riley:{ real:"Goes with the confident take.", surfacesAs:"Yeah, Jordan's probably right.",
              hyps:["Own reading","Follows confidence","Deep analysis","Off task"], correct:1 },
      alex:{ real:"Disengaged; 'not a reader.'", surfacesAs:"didn't really finish it.",
             hyps:["Lazy","Self-protective","Couldn't access the text","Difficult"], correct:1 },
    },
    oneOnOne:{
      win:"Yeah… that part where he hesitated kind of proves it wasn't obvious to HIM either. I could actually write about that. Okay, I have something now.",
      partial:"Hm, pointing to the hesitation part helps me see there's more to it.",
      fail:"…okay, sure, there's more than one side. (unconvinced)",
      soft:"Maybe there's another reading, I guess.",
    },
  },
];
export const SCENARIO_BY_ID = Object.fromEntries(SCENARIOS.map(s=>[s.id,s]));
