/* The quickest way to each kind of question. Quick sums get a method for the exact numbers;
   everything else gets the shortcut for its type. Shown under the working after an answer. */
window.Fast = (function () {
  "use strict";
  const num = s => parseFloat(String(s).replace(/,/g, "").replace("−", "-")), say = v => { const x = Math.round(v * 1e6) / 1e6; return (x < 0 ? "−" : "") + Gen.commas(Math.abs(x)); };

  /* ---------- quick sums ---------- */
  function add(a, b) {
    const s = [a, b].map(v => { const k = v >= 100 ? 100 : 10, r = Math.round(v / k) * k; return { v, r, d: r - v }; }).sort((x, y) => Math.abs(x.d) - Math.abs(y.d))[0], o = s.v === a ? b : a;
    if (s.d === 0 || Math.abs(s.d) > 15) { const [x, y] = [Math.max(a, b), Math.min(a, b)], big = Math.floor(y / 100) * 100 || Math.floor(y / 10) * 10; return big && big !== y ? `Add the big part first: ${say(x)} + ${say(big)} = ${say(x + big)}. Then + ${say(y - big)} = ${say(a + b)}.` : `${say(a)} + ${say(b)} = ${say(a + b)}, straight from left to right.`; }
    return `Round ${say(s.v)} to ${say(s.r)}: ${say(o)} + ${say(s.r)} = ${say(o + s.r)}. Then ${s.d > 0 ? "take off" : "add"} ${say(Math.abs(s.d))} = ${say(a + b)}.`;
  }
  function sub(a, b) {
    const k = b >= 100 ? 100 : 10, r = Math.ceil(b / k) * k; if (r === b) return `Take off ${say(b)} in one go: ${say(a - b)}.`;
    return r <= a ? `Count up instead. From ${say(b)} to ${say(r)} is ${say(r - b)}, and from ${say(r)} to ${say(a)} is ${say(a - r)}. Together ${say(a - b)}.` : `Count up from ${say(b)} to ${say(a)}: ${say(a - b)}.`;
  }
  function mul(a, b) {
    const by = (x, y) => { const r = Math.round(y / 10) * 10, d = r - y; return { x, y, r, d }; }, c = [by(a, b), by(b, a)].filter(o => o.r > 0).sort((m, n) => Math.abs(m.d) - Math.abs(n.d) || n.y - m.y)[0];
    for (const [x, y] of [[a, b], [b, a]]) { if (x === 25 && y % 4 === 0) return `× 25 is × 100 ÷ 4: ${say(y * 100)} ÷ 4 = ${say(a * b)}.`; if (x === 15) return `× 15 is × 10 plus half again: ${say(y * 10)} + ${say(y * 5)} = ${say(a * b)}.`; if (x === 11 && y < 100) return `× 11 is × 10 plus one more: ${say(y * 10)} + ${say(y)} = ${say(a * b)}.`; }
    if (Math.min(a, b) <= 3) return `Double${Math.min(a, b) === 3 ? " it, then add it once more" : " the tens, then the units"}: ${say(a * b)}.`;
    if (c && c.d === 0) return `${say(c.x)} × ${c.r / 10} = ${say(c.x * c.r / 10)}, then add a zero: ${say(a * b)}.`;
    if (c && Math.abs(c.d) <= 3) return `Round to ${c.r}: ${say(c.x)} × ${c.r} = ${say(c.x * c.r)}. Then ${c.d > 0 ? "take off" : "add"} ${say(c.x)} × ${Math.abs(c.d)} = ${say(c.x * Math.abs(c.d))}. That's ${say(a * b)}.`;
    const [x, y] = a >= b ? [b, a] : [a, b], t = Math.floor(y / 10) * 10; return `Split ${say(y)}: ${say(x)} × ${t} = ${say(x * t)}, and ${say(x)} × ${y - t} = ${say(x * (y - t))}. Together ${say(a * b)}.`;
  }
  function div(p, d) {
    if (d === 10) return `Take off a zero: ${say(p / 10)}.`;
    const q = p / d, r = Math.round(q / 10) * 10; if (!r || Math.abs(q - r) < 1e-9) return `Ask how many ${say(d)}s make ${say(p)}: ${say(q)}.`;
    const diff = p - d * r; return `Start from a round number: ${say(d)} × ${r} = ${say(d * r)}. That's ${say(Math.abs(diff))} too ${diff > 0 ? "small" : "big"}, which is ${say(d)} × ${say(Math.abs(diff) / d)}. So ${say(q)}.`;
  }
  function pct(p, b) {
    const t = b / 10, end = ` = ${say(p * b / 100)}.`;
    if (p === 25) return `A quarter: halve ${say(b)} twice. ${say(b / 2)}, then ${say(b / 4)}.`; if (p === 75) return `Three quarters: a quarter is ${say(b / 4)}, and × 3${end}`; if (p === 5) return `10% is ${say(t)}. Half of that is ${say(t / 2)}.`;
    if (p === 15) return `10% is ${say(t)}, 5% is ${say(t / 2)}. Together ${say(t * 1.5)}.`; if (p === 10) return `Move the point one place: ${say(t)}.`; return `10% is ${say(t)}. × ${p / 10}${end}`;
  }
  function frac(n, d, m) { return n === d - 1 ? `One ${{ 3: "third", 4: "quarter", 5: "fifth", 6: "sixth", 8: "eighth" }[d]} is ${say(m)} ÷ ${d} = ${say(m / d)}. Take it off: ${say(m - m / d)}.` : `Divide first, then multiply: ${say(m)} ÷ ${d} = ${say(m / d)}, × ${n} = ${say(m / d * n)}.`; }
  function sum(t) {
    let m; const D = /\./;
    if ((m = t.match(/^(\d+)\/(\d+) \+ (\d+)\/(\d+)$/))) { const [x, y] = [m[1] / m[2], m[3] / m[4]]; return `Know them as decimals: ${m[1]}/${m[2]} is ${say(x)} and ${m[3]}/${m[4]} is ${say(y)}. Together ${say(x + y)}.`; }
    if ((m = t.match(/^(\d+) × \? = (\d+\.\d)$/))) { const p = Math.round(m[2] * 10); return `Turn it round: ${m[2]} ÷ ${m[1]}. Ignore the point: ${say(p)} ÷ ${m[1]} = ${say(p / m[1])}, so ${say(p / m[1] / 10)}.`; }
    if ((m = t.match(/^(\d+)% of ([\d.,]+)$/))) return pct(+m[1], num(m[2])); if ((m = t.match(/^(\d+)\/(\d+) of ([\d.,]+)$/))) return frac(+m[1], +m[2], num(m[3]));
    if ((m = t.match(/^([\d.,]+) × \? = ([\d.,]+)$/))) return `Turn it round: ${m[2]} ÷ ${m[1]}. ${div(num(m[2]), num(m[1]))}`; if ((m = t.match(/^\? − ([\d.,]+) = ([\d.,]+)$/))) return `Turn it round: ${m[2]} + ${m[1]}. ${add(num(m[2]), num(m[1]))}`;
    if (!(m = t.match(/^([\d.,]+) ([+−×÷]) ([\d.,]+)$/))) return ""; const [a, b] = [num(m[1]), num(m[3])], o = m[2];
    if (D.test(m[1]) || D.test(m[3])) { const k = o === "×" ? (D.test(m[1]) ? [a * 10, b] : [a, b * 10]).map(Math.round) : [Math.round(a * 10), Math.round(b * 10)]; const r = o === "+" ? k[0] + k[1] : o === "−" ? k[0] - k[1] : k[0] * k[1]; return `Ignore the point: ${say(k[0])} ${o} ${say(k[1])} = ${say(r)}. Put it back: ${say(r / 10)}.`; }
    return { "+": add, "−": sub, "×": mul, "÷": div }[o](a, b);
  }
  /* which options the last digit rules out */
  function lastDigit(q) {
    if (!q.opts || q.opts.some(o => /[^\d.,−-]/.test(String(o)))) return ""; const e = o => String(o).slice(-1), hit = q.opts.filter(o => e(o) === e(q.opts[q.a])).length;
    return hit <= 2 ? ` Or check the last digit: only ${hit === 1 ? "one option ends" : `${hit} options end`} in ${e(q.opts[q.a])}.` : "";
  }

  /* ---------- everything else, by type. "*" is for the rest of that subject. ---------- */
  const TIPS = {
    num: {
      change: "One line on the calculator: new ÷ old − 1. Then check the size: 10% of the old number tells you if you should be above or below 10%.",
      margin: "One line: 1 − cost ÷ revenue. To check, take 10% of revenue and see how many times it fits into profit.",
      best: "You only need the winner. Take the fee off roughly in your head, drop any that are clearly behind, and only work out the last two.",
      perhead: "Cancel the zeros first. $ million divided by thousands of people gives $ thousands each.",
      forecast: "Do it in one line, such as × 1.1 × 1.1. The answer is always a little more than adding the percentages up, which rules out the trap.",
      points: "Work out both margins, then just subtract. A much bigger option is usually the percentage change trap.",
      share: "Add the column once and write the total down, because the next question often needs it again. Then part ÷ total.",
      ratio: "Work out each group on its own line, then compare. Look at the group sizes first, because a small share of a big group can win.",
      net: "One line: amount × (1 − fee) × rate. Don't round until the end.",
      units: "Turn $bn into $m first, find 1%, then halve or quarter it.",
      weighted: "The answer sits closest to the biggest group's number. That often leaves one option before you've done any sums.",
      fx: "Ask which number should be bigger. If NZ$1 buys less than one of the other, you need more NZD, so divide. That rules out about half the options.",
      cross: "One line: amount ÷ the first rate × the second rate. Never round in the middle.",
      breakeven: "Find the gain on one unit first, then cross the same zeros off both numbers before you divide.",
      whatif: "Only work out what changes: new units × new gain on each unit, minus the same fixed costs.",
      people: "Split the percentage: half, plus or minus a few tens and ones. Or find 1% and multiply.",
      "*": "Read the question before the table, and only look up the numbers it asks for."
    },
    prob: {
      atleast: "When you see “at least one”, go straight to 1 − the chance of none.",
      bayes: "Count out of a round number, such as 1,000. Then it's the group you want ÷ everyone who shows the sign. No formula needed.",
      noreplace: "For small numbers, multiply fractions down the draws, then multiply by the number of orders. It's quicker than writing out the counts.",
      waits: "The average wait is 1 ÷ the chance. Several waits in a row just add up.",
      extremes: "Chance that the highest is k or less, minus the chance that it's k − 1 or less. For two dice, picture the 6 by 6 grid.",
      bets: "Two lines: win × chance, lose × chance. Subtract. If you only need to know whether it's a good bet, compare the chance with 1 ÷ (odds + 1).",
      reroll: "Work out what a fresh roll is worth, and keep anything above it. For two re-rolls, start from the last one and work backwards.",
      race: "Ignore every roll that doesn't end the game. The answer is mine ÷ (mine + theirs).",
      turns: "First player's chance = their hit ÷ (1 − both miss).",
      ruin: "If the game is fair, it's what you have ÷ the target. If not, r = lose ÷ win, then (1 − r^start) ÷ (1 − r^target).",
      linear: "Count the places it could happen, then multiply by the chance in one place. Overlaps don't matter.",
      counting: "Ask if order matters. If not, use choose. “And then” means multiply, “or” means add.",
      states: "For a fair coin, learn these: HH takes 6 flips, HT takes 4, HHH takes 14. For the rest, write one line for each state.",
      market: "Find fair value first. Buy under it, sell over it, and your edge is the distance from fair value, not the gap between the prices.",
      "*": "Try it with tiny numbers first. The pattern usually shows after two or three cases."
    },
    seq: {
      step: "Subtract the first two, check it on the last two, and you're done.", times: "Divide the last number by the one before it. If it's whole, check it once more and answer.",
      grow: "Write the gaps under the numbers. If the gaps move by the same amount, add the next one.", twoops: "If one step goes up and the next comes down, look at each step on its own.",
      prev: "If the numbers grow by roughly 1.6 times, try adding the last two.", mixed: "If it jumps up and down, or has more than seven numbers, read every second one.",
      timesplus: "Divide neighbours. If it's nearly 2 or nearly 3, multiply by that and see what's left over.", powers: "Look for numbers that are one or two away from 4, 9, 16, 25, 36 or 8, 27, 64, 125.",
      primes: "Gaps of 2, 3, 5, 7, 11 are primes. If a gap is 11 after 7, that's the sign.", counter: "If it explodes, divide neighbours: 2, 3, 4, 5 means the multiplier goes up by one.",
      double: "If the gaps double, the next number is the last one plus twice the last gap.", parts: "Read the tops and the bottoms as two separate lists.",
      "*": "Check in this order: gaps, gaps of the gaps, dividing neighbours, every second number, sum of the last two or three. Move on after a minute."
    },
    trading: {
      "Ranking chances": "Turn each one into a rough percentage and compare with 50% first. You rarely need the exact number.",
      "Quick estimates": "Round to one figure, multiply, then go about 10% each side. Go wider only where you really rounded a lot.",
      "Fund against its shares": "Two sums only: the shares' asks against the fund's bid, then the shares' bids against the fund's ask.",
      "Same share, three exchanges": "Find the highest bid and the lowest ask. If the bid isn't above the ask, there's no trade.",
      "*": "Do the simplest version first, then add the twist one step at a time."
    },
    verbal: {
      "Reading for meaning": "Read the question first, then find the sentence that holds the answer. Drop options with words like “all”, “only” or “never” unless the text says so.",
      "Statements across tabs": "Take the most unusual word in the statement, find the tab it belongs to, and read only that part.",
      "*": "Find the statement's key word in the text and read that sentence and the one after. If neither settles it, it's “cannot say”."
    },
    watson: {
      Inference: "Pick “true” only if the text leaves no doubt. Most answers sit in “probably”.", Assumptions: "Say the opposite of the assumption. If the statement falls apart, it was assumed.", Deduction: "Draw two circles. If you can draw one picture where it fails, it doesn't follow.",
      Interpretation: "Ask if it follows beyond reasonable doubt from these facts only, not from what you know.", Arguments: "Strong means two things: it's about this exact question, and it would really matter. Miss one and it's weak.", "*": "Each part has its own rule. Read it once, then use only that."
    },
    logic: {
      "Grids of shapes": "Follow one thing at a time across a row: shape, then shading, then number, then direction. Cross off options after each one.", "Odd one out": "Ask what every picture has, then count: sides, dots, overlaps, blacks. Don't compare pairs.",
      "Codes, 1 step": "Follow only the first shape. Its new place gives the first digit, and that often leaves one option.", "Codes, 2 steps": "Follow one shape through both codes and cross off options, then a second one only if you need it.", "Codes, 3 steps": "Work backwards from the end for one shape, and forwards from the start for the same shape. Where they meet is the digit.",
      "Symbol grid, 4 by 4": "Look at the row and column of the question mark first. Together they often show three of the four.", "Symbol grid, 5 by 5": "Start with the row or column that has only one gap. Then come back to the question mark.", "*": "Change one thing at a time."
    },
    shl: {
      "Complete the table": "Do the gap that needs only one sum first. It usually unlocks the others.", "Fill the schedule": "Start with the rule that names a day or an end, then the rule that links two people.", "Put people in order": "Write blanks 1 to 5. Place the exact rules first and the “ahead of” rules last.",
      "Rank by a calculation": "Round both numbers and compare. Only the close pairs need the calculator.", "Set the bars": "Add up the ratio, find one part, multiply.", "Letter and number patterns": "Treat the letters and the numbers as two lists. Turn letters into places in the alphabet.", "*": "Look for the piece you can be sure of and start there."
    },
    aon: { "Not given": "If you can't find the exact word in any tab within 10 seconds, it's “cannot say”.", "Across two tabs": "Note the tab names before you start. The statement's nouns tell you which two you need.", "*": "Estimate. The statement is usually clearly over or under, so one decimal place is enough. You have about 20 seconds." },
    cm: {
      Growth: "Under 10%, adding the percentages is close. Then add a little for growth on growth.", "Break-even": "Gain on one unit first. Then cross off zeros.", "Market share": "Say it as before, after, change. Three short lines.", Payback: "Yearly gain after running costs, then cost ÷ gain.", "Price or volume": "Old profit on a unit ÷ new profit on a unit tells you how much volume you still need.",
      "Market size": "People × share who buy × times a year × price. Keep millions apart from the other numbers.", Capacity: "Find one machine or person for one hour first, then scale up.", Averages: "It sits closer to the bigger group. Estimate, then work it out.", "*": "Say each step out loud and keep the zeros apart: 5m × 12 is 5 × 12, then “million”."
    },
    case: { "*": "Say what you'd expect before you calculate, then check the answer against it. Keep your results on paper, because later questions use them again." },
    ib: {
      "Three statements": "Always the same order: income statement after tax, then cash flow, then balance sheet. For $10 more depreciation at 30% tax, cash goes up by the tax saved: $3.", Accounting: "Ask two things: did cash move, and is it in profit yet?", "Enterprise value": "Shares × price, plus debt, preferred and minority interest, minus cash. EV belongs to everyone, equity only to shareholders.",
      Valuation: "Match the top and the bottom: EV goes with sales, EBITDA or EBIT. Price goes with net income.", DCF: "The long-run value is usually 60% to 80% of the total, so check the growth rate and WACC first.", "M&A": "If the buyer's P/E is higher than the target's, an all-share deal adds to EPS. With cash or debt, compare the after-tax cost of the money with the target's earnings yield (1 ÷ P/E).",
      LBO: "Three ways to make money: pay down debt, grow EBITDA, sell at a higher multiple.", "*": "Give the one-line answer first, then the reason."
    },
    pe: {
      Returns: "Learn five: over 5 years, 1.6x is 10%, 2x is 15%, 2.5x is 20%, 3x is 25%, 3.7x is 30%. Over 3 years, 2x is 26%.", "Paper LBO": "Add up five years of free cash flow in one go if the numbers grow slowly, take it off the debt, then exit value − debt, ÷ equity in. Turn the multiple into IRR from memory.", "Quick returns": "Equity in, equity out, divide, then the IRR from memory.",
      Structure: "Ask who gets paid first. The later you're paid, the higher the return you want.", Screening: "Steady cash, low capex, room to improve, a clear buyer at the end. Check those four.", "Case numbers": "Fix EBITDA before anything else. Every multiple depends on it.", "*": "Lead with the decision and the price."
    },
    sql: { "*": "Write it in this order: FROM and JOIN, then WHERE, then GROUP BY, then SELECT. Run it after each piece." },
    excel: { "*": "Start from the function that matches the verb: “add up if” is SUMIFS, “count if” is COUNTIFS, “look up” is XLOOKUP or INDEX with MATCH, two columns multiplied is SUMPRODUCT." },
    py: { "*": "Run it line by line on paper with the smallest possible data. Look for the classic traps: positions start at 0, the end of a range isn't included, and missing values." },
    stats: {
      Bayes: "Count out of 10,000 people, then divide.", "A/B tests": "Turn rates into counts first. A relative lift multiplies the rate, it isn't added to it.", Averages: "It sits closer to the bigger group.", "Confidence intervals": "Standard error = spread ÷ √n. Two of them each side is about 95%.", Spread: "About 68% within one standard deviation, 95% within two.",
      Testing: "A p-value is the chance of seeing this if nothing changed. It isn't the chance that you're wrong.", "*": "Ask what the number would look like by luck alone, then compare."
    },
    da: { "One table": "Check the answer needs one row, one group or the whole table. That tells you WHERE, GROUP BY or neither.", "Several tables": "Start from the table that has one row for each thing you're counting. LEFT JOIN when you need the ones with no match.", "Reading dashboards": "Find the total first, then the share. Most wrong options come from using the wrong total.", "*": "Split the change by group before you look for a reason." },
    sjt: { "*": "The worst answer is usually the one that hides something or does nothing. Find it first. The best one acts now and tells the right person." }
  };
  function how(q, stat) {
    const b = q.stat || stat, t = String(q.type || "").replace(/^m:/, "");
    if (b === "trade") { const s = sum(String(q.q)); return s ? s + lastDigit(q) : ""; }
    const m = TIPS[b]; return m ? m[t] || m["*"] || "" : "";
  }
  return { how, sum };
})();
