// The hover notes. Used by the page (public/app.js) and by the chat (src/index.js),
// so an edit here changes both. `ask` is the question offered at the foot of a note.

const zeros = [14.13, 21.02, 25.01, 30.42, 32.94];
const y = (t) => (112 - t * 3).toFixed(1);
const zetaFigure = `
<figure>
  <svg viewBox="0 0 320 124" role="img" aria-label="The first five zeros of the zeta function, all on the line where the real part is one half">
    <rect x="110" y="6" width="100" height="106" class="strip"/>
    <line x1="90" y1="112" x2="230" y2="112" class="axis"/>
    <line x1="160" y1="6" x2="160" y2="112" class="critical"/>
    ${zeros.map((t) => `<circle cx="160" cy="${y(t)}" r="2.8" class="zero"/>`).join("")}
    <text x="110" y="122" text-anchor="middle">0</text>
    <text x="160" y="122" text-anchor="middle">½</text>
    <text x="210" y="122" text-anchor="middle">1</text>
    <text x="218" y="${y(12.6)}">14.13</text>
    <text x="218" y="${y(31.6)}">32.94</text>
  </svg>
  <figcaption>Zeros could lie anywhere in the shaded strip. The first five, at heights 14.13 to 32.94, sit on the line at ½.</figcaption>
</figure>`;

export const NOTES = {
  berlin: {
    title: "Berlin’s fox and hedgehog",
    body: `<p>Isaiah Berlin’s 1953 essay takes a stray line of Archilochus and sorts writers by it. Hedgehogs, such as Plato, Dante and Dostoevsky, relate everything to one central vision. Foxes, such as Aristotle, Shakespeare and Joyce, pursue many ends that need not fit together.</p>
<p>The essay is really about Tolstoy, whom Berlin saw as a fox by talent who believed he ought to be a hedgehog. Berlin later said he had meant the sorting as an intellectual game, and that others took it seriously.</p>`,
    source: ["Wikipedia, The Hedgehog and the Fox", "https://en.wikipedia.org/wiki/The_Hedgehog_and_the_Fox"],
    ask: { who: "berlin", q: "Did you ever mean the fox and the hedgehog to be taken this seriously?" },
  },
  ovid: {
    title: "Daedalus and Icarus, in Ovid",
    body: `<p>Minos controls land and sea, so Daedalus leaves Crete by air. In <i>Metamorphoses</i> 8 he lays feathers in rising order, binds them with thread and wax, and tells his son to keep to the middle: too low and the sea weighs the wings down, too high and the sun burns them.</p>
<p>His hands shake as he fits the wings. Once Icarus has fallen, Daedalus curses his own skill.</p>
<p>Ovid follows this with an earlier crime. Daedalus had thrown his gifted nephew from Athena’s citadel out of envy, and the boy, turned into a partridge, watches the burial of Icarus with delight.</p>`,
    source: ["Metamorphoses, Book 8, tr. A. S. Kline", "https://www.poetryintranslation.com/PITBR/Latin/Metamorph8.php"],
    ask: { who: "daedalus", q: "You understood the wings and your son did not. Was his death a failure of his judgment or of your teaching?" },
  },
  alphago: {
    title: "AlphaGo against Lee Sedol",
    body: `<p>In Seoul in March 2016, DeepMind’s program beat Lee Sedol, holder of 18 international titles, by four games to one.</p>
<p>AlphaGo could not search every line of play. It used neural networks, trained on human games and then on games against itself, to judge which moves were worth examining. In game two its 37th move looked like a mistake to commentators. DeepMind put the chance of a human playing it at 1 in 10,000.</p>
<p>Lee won game four. The match mattered because Go had been the standard example of a game that needed human intuition.</p>`,
    source: ["Silver et al., Nature (2016)", "https://www.nature.com/articles/nature16961"],
    ask: { who: "fox", q: "AlphaGo found a move no human would play. Did it know many things, or one big thing?" },
  },
  go: {
    title: "The game of Go",
    body: `<p>Two players take turns placing stones on a 19 by 19 grid, trying to surround more territory than the other. The rules take minutes to learn.</p>
<p>The number of legal positions was computed exactly in 2016: about 2.08 × 10<sup>170</sup>. The observable universe holds roughly 10<sup>80</sup> atoms. Strong players describe many of their choices as a matter of shape and feel, which is why the game resisted computers long after chess had fallen.</p>`,
    source: ["John Tromp, Number of legal Go positions", "https://tromp.github.io/go/legal.html"],
    ask: { who: "hedgehog", q: "Go has simple rules and endless positions. Is there one big thing to know about it?" },
  },
  alphafold: {
    title: "AlphaFold 2 and protein folding",
    body: `<p>A protein is a chain of amino acids that folds into a particular shape, and the shape largely determines what it does. Predicting that shape from the sequence had been an open problem for about fifty years. Finding a single structure in the laboratory could take months or years.</p>
<p>In 2020 AlphaFold 2 reached accuracy close to laboratory methods for many proteins at CASP, the field’s blind test. Its public database now covers about 200 million.</p>
<p>Demis Hassabis and John Jumper shared half of the 2024 Nobel Prize in Chemistry for it; David Baker received the other half for protein design. The prize went to a prediction tool that does not fully explain <i>how</i> a protein folds.</p>`,
    source: ["Nobel Prize in Chemistry 2024", "https://www.nobelprize.org/prizes/chemistry/2024/press-release/"],
    ask: { who: "daedalus", q: "AlphaFold predicts a protein’s shape without fully explaining how it folds. Would you trust it?" },
  },
  grh: {
    title: "Alpöge and the Riemann hypothesis",
    body: `<p>In 1859 Bernhard Riemann tied the spacing of the prime numbers to the zeros of one function, and guessed that every zero that matters lies on a single line. The generalized version makes the same claim for a wider family, the Dirichlet L-functions, which track primes in arithmetic progressions. Many theorems had been proved only on the assumption that it is true.</p>
${zetaFigure}
<p>On 20 November 2026 Levent Alpöge, a mathematician at Anthropic, announced a proof found with an internal version of Claude. It was written in Lean, a language in which a computer checks every step, and outside groups confirmed the check within days. Mathematicians are still working out <i>why</i> it is true, which is this essay’s question in miniature.</p>`,
    source: ["Michael Rubinstein’s guide to the proof", "https://www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/"],
    ask: { who: "daedalus", q: "A computer has checked the proof, but people are still learning why it works. Do we understand it?" },
  },
  washington: {
    title: "Washington’s smallpox order, 1777",
    body: `<p>Smallpox had wrecked the American campaign in Canada, and most Continental soldiers had never had it. Washington had at first forbidden inoculation, because it put men out of action for weeks. In February 1777 he reversed himself and wrote to Dr. William Shippen that the troops would be inoculated.</p>
<p>Variolation meant giving a person a mild case on purpose, using matter from a smallpox sore. Natural smallpox killed about 25 to 30 percent of those who caught it; variolation killed far fewer. Nobody could say why it worked. Germ theory was about a century away.</p>`,
    source: ["CDC, Emerging Infectious Diseases", "https://wwwnc.cdc.gov/eid/article/32/10/ac-3210_article"],
    ask: { who: "icarus", q: "Washington bet his army on a method nobody could explain. Was he one of yours?" },
  },
  af447: {
    title: "Air France Flight 447, 2009",
    body: `<p>On 1 June 2009, over the Atlantic between Rio de Janeiro and Paris, ice crystals blocked the Airbus A330’s airspeed probes. With no reliable speed reading, the autopilot disconnected and handed the aircraft to the crew.</p>
<p>One pilot pulled the nose up and the aircraft stalled. The stall warning sounded for 54 seconds without the crew mentioning it. All 228 people on board died.</p>
<p>French investigators found that the crew never recognised the stall. They also faulted the training and the way the cockpit presented information, and made 41 recommendations.</p>`,
    source: ["BEA final report (PDF)", "https://www.faa.gov/sites/faa.gov/files/f-cp090601.en_.pdf"],
    ask: { who: "icarus", q: "The pilots of Flight 447 trusted their wings until the wings let go. What would you tell them?" },
  },
  takaki: {
    title: "Takaki and beriberi, 1884",
    body: `<p>Beriberi, now known to be a lack of vitamin B1, was crippling the Japanese navy. On one training voyage, 169 of the <i>Ryujo</i>’s 376 men fell ill and 25 died. In 1884 Takaki Kanehiro sent the <i>Tsukuba</i> on the same route with a richer diet. Fourteen of 333 fell ill, none died, and those fourteen had not eaten the new food.</p>
<p>His explanation, a shortage of protein, was wrong. His remedy worked. Army doctors, including the novelist Mori Ōgai, held that beriberi was an infection and kept to white rice.</p>
<p>Counts for the army in the war of 1894–95 vary by source, from about 30,000 cases and 2,000 deaths to 41,000 and 4,000.</p>`,
    source: ["Journal of the Royal Society of Medicine", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3725862"],
    ask: { who: "daedalus", q: "The army doctors waited for an explanation and thousands fell ill. When does caution become its own kind of recklessness?" },
  },
  petrov: {
    title: "Petrov and the false alarm, 1983",
    body: `<p>On 26 September 1983, weeks after Soviet forces shot down a Korean airliner, the Oko satellite system reported five American missiles on their way. Stanislav Petrov, the duty officer, was supposed to pass the warning up the chain.</p>
<p>He judged it false. Five missiles made no sense as a first strike, ground radar showed nothing, and he knew the system was new and did not fully trust it. The satellite had mistaken sunlight on high clouds for launches.</p>
<p>He later called it a feeling in his gut, though the reasons he gave show how much he knew about the machine’s limits.</p>`,
    source: ["Radio Free Europe/Radio Liberty", "https://www.rferl.org/a/soviet-colonel-averted-nuclear-war/25118749.html"],
    ask: { who: "hedgehog", q: "Petrov held to one idea: nobody starts a war with five missiles. Was that hedgehog thinking?" },
  },
  gpt3: {
    title: "GPT-3",
    body: `<p>OpenAI’s language model of 2020, with 175 billion adjustable parameters. It was trained to do one thing, predict the next word, on a very large body of text. Its makers found that it could then translate, answer questions and write passable prose from a few examples, without being trained for each task.</p>
<p>It also stated falsehoods fluently. Steven Johnson’s April 2022 article asked in its title whether we should trust what it says.</p>`,
    source: ["Brown et al., Language Models are Few-Shot Learners", "https://arxiv.org/abs/2005.14165"],
    ask: { who: "fox", q: "GPT-3 learned many things by practising only one. Which of us does that make it?" },
  },
  gpt4: {
    title: "GPT-4",
    body: `<p>OpenAI’s successor to GPT-3, released on 14 March 2023. It accepted images as well as text, and OpenAI reported that it scored around the 90th percentile on a simulated bar exam, where the model before it had scored around the 10th.</p>
<p>Kevin Roose’s column the next day was headed “GPT-4 Is Exciting and Scary.” The “existential crisis” in it belongs to an early tester he quotes. Roose wrote that he had not had one himself, though the model deepened his sense of vertigo about AI.</p>`,
    source: ["GPT-4 Technical Report", "https://arxiv.org/abs/2303.08774"],
    ask: { who: "icarus", q: "Eleven months separated the wonder at GPT-3 from the alarm at GPT-4. How fast is too fast to climb?" },
  },
};

export const CAST = {
  berlin: { name: "Isaiah Berlin", line: "Sorted the thinkers, then warned against sorting" },
  fox: { name: "The Fox", line: "Knows many things" },
  hedgehog: { name: "The Hedgehog", line: "Knows one big thing" },
  daedalus: { name: "Daedalus", line: "Built the wings" },
  icarus: { name: "Icarus", line: "Flew them" },
};
