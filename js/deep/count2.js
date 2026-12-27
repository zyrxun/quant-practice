/* Harder counting: stairs and gaps, grid paths and one-sided paths, hats and overlaps, symmetry and hands.
   count2.check.js re-derives every number by listing cases. */
(function () {
  "use strict";
  const T = (type, q, val, tol, ans, hint, why, x) => Object.assign({ k: "type", type, q, val, tol, ans, hint, why }, x);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), fr = (a, b) => { const g = gcd(a, b); return b / g === 1 ? String(a / g) : `${a / g}/${b / g}`; }, dec = x => String(Math.round(x * 1000) / 1000);
  const fact = n => (n < 2 ? 1 : n * fact(n - 1)), C = (n, k) => { if (k < 0 || k > n) return 0; let v = 1; for (let i = 1; i <= k; i++) v = v * (n - k + i) / i; return Math.round(v); };
  const count = (type, q, v, hint, why) => T(type, q, v, .001, v.toLocaleString("en-US"), hint, why, { exact: true });
  const chance = (type, q, a, b, hint, why) => T(type, q, a / b, .006, a % b === 0 ? String(a / b) : `${fr(a, b)} ${Math.abs(dec(a / b) - a / b) < 1e-9 ? "=" : "≈"} ${dec(a / b)}`, hint, why);
  const steps = (n, S) => { const w = [1]; for (let i = 1; i <= n; i++) w[i] = S.reduce((t, s) => t + (i >= s ? w[i - s] : 0), 0); return w; };
  const down = (n, k) => Array.from({ length: k }, (_, i) => n - i).join(" × "), ch = (n, k) => `C(${n}, ${k})`, chw = (n, k) => `C(${n}, ${k}) = ${C(n, k)}`;
  const D = [1, 0, 1, 2, 9, 44, 265, 1854], words = ["no", "one", "two", "three", "four", "five", "six", "seven"];
  const A = "Stairs and gaps", B = "Grid paths", H = "Hats and overlaps", S = "Symmetry and hands";
  const mix = r => r.pick([
    [n => `${n} coworkers drop identical-looking phones in a tray, and each picks one up at random.`, "coworkers", "their own phone"],
    [n => `${n} players put their keys in a bowl, and the keys are handed back at random, one each.`, "players", "their own keys"],
    [n => `${n} friends each bring a gift. The gifts are shuffled and given out at random, one each.`, "friends", "the gift they brought"],
    [n => `${n} students swap test papers for grading. The papers are handed out at random, one each.`, "students", "their own paper"]]);

  (window.DEEP = window.DEEP || []).push({
    id: "count2", n: "Harder counting",
    why: "Interviewers use these to see if you can swap a scary count for a short one, by looking at the last step, the overlap or the symmetry.",
    must: [
      "If something is built one step at a time, split by the last step. Steps of 1 or 2 give 1, 2, 3, 5, 8, 13, where each number is the sum of the two before.",
      "Choosing k things from n in a row with no two side by side: C(n − k + 1, k).",
      "Grid routes that only go right or up: C(right + up, up). To force a corner, multiply the two halves. To avoid it, subtract.",
      "With n ups and n downs in random order, the chance you never go below zero is 1 ÷ (n + 1).",
      "The chance that nobody gets their own item is about 1/e, or 37%, for any group of 4 or more. On average, exactly 1 person gets their own.",
      "Before you count, ask what is equally likely. Any one of k cards is first with chance 1/k."],
    skip: [
      "Generating functions (turning counts into the coefficients of a polynomial). A small table does the job in an interview.",
      "Proofs for general n, such as three or more candidates in a vote or walks between two walls. Those are research-level questions.",
      "Learning every poker hand count by heart. Learn how to build one and you can build them all.",
      "Long overlap sums with four or more groups. It's rare that you need more than three terms by hand."],
    asks: [
      ["Jane Street", "Says final rounds can include probability problems, but not the kind of math you'd meet in advanced college courses.", "https://janestreet.com/trading-interviews"]],
    read: "Introduction to Probability by Blitzstein and Hwang, chapter 1 (counting, story proofs and the matching problem). The authors have a free online copy.",
    lessons: [
      { id: "count2-steps", t: "Look at the last step", sum: "Split by how it ends, and a big count becomes a small sum.", types: [A],
        steps: [
          ["Ask how it ended", "You climb stairs 1 or 2 at a time. Your last move was a 1 or a 2, so you came from one step below or from two below."],
          ["Add the two counts", "Ways to reach step n = ways to reach step n − 1 + ways to reach step n − 2. Starting 1, 2, it goes 3, 5, 8, 13, 21, 34."],
          ["Change the moves, change the sum", "If you can climb 1 or 3, add the counts from one below and three below. Write a small table from the bottom up."],
          ["No two heads in a row", "It's the same trick. A row of flips ends in T, or in TH. So the counts are 2, 3, 5, 8, 13 for 1, 2, 3, 4, 5 flips."],
          ["Picking a fixed number with no neighbors", "Set the n − k things you don't pick in a row. They leave n − k + 1 gaps, counting both ends. Put your k picks in different gaps: C(n − k + 1, k)."]],
        eg: { q: "There are 9 desks in a row. In how many ways can you pick 4 desks so that no two are side by side?", work: ["The 5 desks you don't pick make 6 gaps, counting both ends.", "Your 4 desks go in 4 different gaps.", "C(6, 4) = 15."], a: "15 ways" },
        rule: ["Any number of picks: split by the last step.", "Exactly k picks with no neighbors: C(n − k + 1, k)."],
        traps: ["Starting the table at the wrong place. With 1s and 2s, two stairs have 2 ways, not 1. Always list the first two by hand.", "Forgetting the gaps at the two ends. 5 things in a row have 6 gaps, not 4."] },
      { id: "count2-paths", t: "Paths that stay on one side", sum: "A route is a word made of two letters. Bad routes can be flipped and counted.", types: [B],
        steps: [
          ["A route is a word", "Walk 5 blocks east and 3 north, and each route is a word with 5 Es and 3 Ns. Pick where the Ns go: C(8, 3) = 56."],
          ["Through a corner, or around it", "To pass a corner, multiply the routes to it by the routes from it. To avoid it, take that away from all routes."],
          ["Never below zero", "Now think of +1 and −1 steps. Take n of each, so you end at 0. How many orders never dip below 0?"],
          ["Flip the bad ones", "A bad path touches −1. From its first touch on, swap every up and down. Now it ends at −2, and every path to −2 comes from one bad path."],
          ["The short answer", "There are C(2n, n − 1) bad paths out of C(2n, n). That's n ÷ (n + 1) of them, so the good share is 1 ÷ (n + 1). With a ups and b downs it's (a + 1 − b) ÷ (a + 1)."],
          ["Strictly ahead the whole way", "A gets a votes and B gets b, with a bigger. The chance that A leads after every single vote is (a − b) ÷ (a + b)."]],
        eg: { q: "A trader starts with no shares. She makes 4 one-share buys and 4 one-share sells, in random order. What's the chance she is never short (below zero shares)?", work: ["All orders: C(8, 4) = 70.", "Bad orders touch −1. Flipped, they have 3 buys and 5 sells: C(8, 3) = 56.", "Good: 70 − 56 = 14, and 14/70 = 1/5.", "Check with the short rule: 1 ÷ (4 + 1)."], a: "1/5, or 20%" },
        rule: ["Never below zero, n ups and n downs: 1 ÷ (n + 1).", "Always strictly ahead: (a − b) ÷ (a + b)."],
        traps: ["Mixing up “never behind” with “always ahead”. Ask if a tie is allowed, because the answers are different.", "Adding routes through two corners without taking away the routes through both. Those were counted twice."] },
      { id: "count2-hats", t: "Nobody gets their own", sum: "Add the singles, take away the pairs, add back the triples.", types: [H],
        steps: [
          ["Two groups that overlap", "In A or B = A + B − both. You take “both” away because you counted it twice."],
          ["Three groups", "Add the three singles, take away the three pairs, then add back the one triple. This is called inclusion-exclusion."],
          ["Hand back n phones at random", "Any one person gets their own with chance 1/n. A given pair both do with chance 1 ÷ (n × (n − 1))."],
          ["The overlaps shrink fast", "All the singles add up to 1, all the pairs to 1/2, all the triples to 1/6. So the chance of no match is 1 − 1 + 1/2 − 1/6 + 1/24 and so on."],
          ["It settles at 37%", "That sum heads to 1/e, about 0.368. For 4 people it's 9/24 = 0.375, and past that it hardly moves. So say “about 1/e” straight away."],
          ["The counts to know", "The number of ways nobody matches is 1, 2, 9, 44 and 265 for 2, 3, 4, 5 and 6 people."]],
        eg: { q: "4 people pick up 4 coats at random. What's the chance that exactly one of them gets their own?", work: ["Choose who matches: 4 ways.", "The other 3 must all be wrong: 2 ways.", "4 × 2 = 8 orders out of 4 × 3 × 2 × 1 = 24."], a: "8/24 = 1/3" },
        rule: ["No match: 1/2 − 1/6 + 1/24 − …, close to 1/e or 37%.", "The average number of matches is 1, however big the group is."],
        traps: ["Using (1 − 1/n)^n as the exact answer. The people aren't independent. It's a good rough check, but it isn't exact.", "Thinking a big group makes “no match” much more or less likely. More people, but each match is rarer."] },
      { id: "count2-sym", t: "Symmetry first, then build", sum: "Look for things that are equally likely. Only count if you must.", types: [S],
        steps: [
          ["Forget the rest", "Which of these 5 cards comes up first? Every other card in the deck is noise. Each of the 5 is first with chance 1/5."],
          ["Orders are equally likely", "Three different cards can come in 6 orders. So the chance that they come in rising order is 1/6."],
          ["Put one down and place the other", "In a random 8-player knockout, put the best player anywhere. The second best has 7 places left and 4 are in the other half. They meet in the final with chance 4/7."],
          ["Win, lose or tie", "If both sides are the same, more heads than tails is as likely as fewer. So it's (1 − chance of a tie) ÷ 2."],
          ["Building a hand", "Choose the ranks first, then the suits. Two jobs that differ (a triple and a pair) are an ordered choice. Two jobs that are the same (two pairs) aren't."]],
        eg: { q: "How many 5-card hands from 52 are a full house (three of one rank and two of another)?", work: ["Rank of the triple: 13. Rank of the pair: 12. The jobs differ, so order matters.", "Suits of the triple: C(4, 3) = 4. Suits of the pair: C(4, 2) = 6.", "13 × 12 × 4 × 6 = 3,744."], a: "3,744 hands" },
        rule: ["Say “by symmetry” and name what is equally likely.", "Ranks first, then suits."],
        traps: ["Counting two pairs with 13 × 12. Kings and fours is the same as fours and kings, so it's C(13, 2) = 78.", "Saying two players meet in the final with chance 1/2. The second player can't take the first one's place, so it's a bit more."] }],
    types: {
      [A]: ["Stairs and gaps", "Step sizes, no two in a row, no neighbors", 120],
      [B]: ["Grid paths", "Routes, corners, never going below zero", 130],
      [H]: ["Hats and overlaps", "Nobody gets their own, at least one missing", 120],
      [S]: ["Symmetry and hands", "Who comes first, knockouts, card hands", 120] },
    fresh: {
      [A]: [
        r => { const n = r.int(4, 11), w = steps(n, [1, 2]), q = r.pick([`You climb ${n} stairs, taking 1 or 2 at a time. In how many different ways can you do it?`, `A vending machine takes $1 and $2 coins, one after another. In how many different orders of coins can you pay exactly $${n}?`, `You lay 1-foot and 2-foot planks end to end to make a path ${n} feet long. How many different patterns are there?`]);
          return count(A, q, w[n], "What was the last move? Add the two counts it could have come from.", `Each count is the sum of the two before it.\nFrom 1 to ${n}: ${w.slice(1).join(", ")}.`); },
        r => { const Z = r.pick([[1, 3], [1, 4], [2, 3], [1, 2, 3], [1, 2, 4], [2, 5], [1, 5]]), n = r.int(6, 10), w = steps(n, Z), l = Z.length === 2 ? Z.join(" or ") : `${Z[0]}, ${Z[1]} or ${Z[2]}`;
          return count(A, `A robot moves along a line. Each hop is ${l} feet. In how many different ways can it go exactly ${n} feet?`, w[n], `Write a table from 0 up. Each entry adds the entries ${l} places back.`, `Start with 1 way to be at 0. Then ways(n) = ${Z.map(z => `ways(n − ${z})`).join(" + ")}.\nFrom 0 to ${n}: ${w.join(", ")}.`); },
        r => { const n = r.int(3, 8), w = steps(n + 1, [1, 2]), g = w[n + 1], t = 2 ** n, [x, y] = r.pick([["heads", "H"], ["tails", "T"]]), o = y === "H" ? "T" : "H", m = r.int(0, 2);
          const why = `A good row ends in ${o}, or in ${o}${y}. So each count is the sum of the two before it.\nFor 1 to ${n} flips: ${Array.from({ length: n }, (_, i) => w[i + 2]).join(", ")}.`;
          if (m === 0) return count(A, `You flip a coin ${n} times. How many of the ${t} possible results have no two ${x} in a row?`, g, `How can a good row end? In ${o}, or in ${o}${y}.`, why);
          return m === 1 ? chance(A, `You flip a fair coin ${n} times. What is the chance that you never get two ${x} in a row?`, g, t, `Count the good rows, then divide by 2^${n}.`, `${why}\n${g} ÷ ${t}.`) : chance(A, `You flip a fair coin ${n} times. What is the chance that you get two ${x} in a row at least once?`, t - g, t, "Find the chance that it never happens, and take it from 1.", `${why}\n1 − ${g}/${t} = ${fr(t - g, t)}.`); },
        r => { const n = r.int(7, 13), k = r.int(2, Math.min(4, Math.floor((n + 1) / 2) - 1)), v = C(n - k + 1, k), q = r.pick([`A row has ${n} seats. In how many ways can you pick ${k} of them so that no two are side by side?`, `You choose ${k} gym days from the next ${n} days, and never two days in a row. In how many ways can you do it?`, `${k} of ${n} street lamps in a row will be switched off, but never two neighbors. How many ways are there to choose them?`]);
          return count(A, q, v, `Line up the ${n - k} you don't pick. How many gaps do they make?`, `The ${n - k} others make ${n - k + 1} gaps, counting both ends.\nPick ${k} of the gaps: ${ch(n - k + 1, k)} = ${v}.`); },
        r => { const n = r.int(4, 12), w = steps(n, [1, 2]), c = r.pick([0, 1]);
          return count(A, c ? `You climb a staircase 1 or 2 stairs at a time, and there are exactly ${w[n]} different ways to do it. How many stairs are there?` : `A row of tiles is made from 1-inch and 2-inch pieces. There are exactly ${w[n]} different patterns. How many inches long is the row?`, n, "Write out 1, 2, 3, 5 and keep adding the last two.", `For lengths 1, 2, 3 and so on: ${w.slice(1).join(", ")}.\n${w[n]} is number ${n} in the list.`); },
        r => { const a = r.int(3, 8), b = r.int(2, Math.min(4, a)), g = C(a + 1, b), t = C(a + b, b), [x, y] = r.pick([["buy orders", "sell orders"], ["blue cards", "red cards"], ["adults", "children"], ["wins", "losses"]]);
          return chance(A, `${a} ${x} and ${b} ${y} are put in a random row. What is the chance that no two ${y} are next to each other?`, g, t, `Set out the ${a} ${x} first. The ${y} go in the gaps.`, `Places for the ${y}: ${chw(a + b, b)} in all.\n${a} ${x} make ${a + 1} gaps, so ${chw(a + 1, b)} are good.\n${g}/${t}${gcd(g, t) > 1 ? ` = ${fr(g, t)}` : ""}.`); },
        r => { const n = r.int(6, 10), k = r.int(2, n - 2), w = steps(n, [1, 2]), v = w[n] - w[k] * w[n - k];
          return count(A, `You climb ${n} stairs, 1 or 2 at a time. Stair number ${k} is broken, so you must never step on it. In how many ways can you get to the top?`, v, "All ways, minus the ways that do step on the broken stair.", `All ways: ${w[n]}.\nWays that step on it: ${w[k]} to get there × ${w[n - k]} for the rest = ${w[k] * w[n - k]}.\n${w[n]} − ${w[k] * w[n - k]} = ${v}.\nOr jump it: ${w[k - 1]} × ${w[n - k - 1]} = ${v}.`); }],
      [B]: [
        r => { const a = r.int(3, 7), b = r.int(2, 4), v = C(a + b, b), q = r.pick([`You walk ${a} blocks east and ${b} blocks north, always along the streets and never going back. How many different routes are there?`, `A stock makes ${a} up moves and ${b} down moves. In how many different orders can that happen?`, `A robot goes from the bottom left corner to the top right corner of a grid that is ${a} squares wide and ${b} squares high, along the lines. It only moves right or up. How many routes are there?`]);
          return count(B, q, v, `It's a word with ${a + b} letters. Where do the ${b} go?`, `There are ${a + b} moves, and you choose which ${b} are the second kind.\n${ch(a + b, b)} = ${down(a + b, b)} ÷ ${fact(b)} = ${v}.`); },
        r => { const a = r.int(3, 5), b = r.int(3, 5), x = r.int(1, a - 1), y = r.int(1, b - 1), to = C(x + y, y), on = C(a + b - x - y, b - y), all = C(a + b, b), m = r.int(0, 2), base = `A courier goes ${a} blocks east and ${b} blocks north, always moving east or north. A café stands at the corner ${x} east and ${y} north of the start.`;
          const w = `Routes to the café: ${chw(x + y, y)}. From the café on: ${chw(a + b - x - y, b - y)}.\n${to} × ${on} = ${to * on} routes pass it.`;
          if (m === 0) return count(B, `${base} How many routes pass the café?`, to * on, "Count the routes to it and the routes from it, then multiply.", w);
          return m === 1 ? count(B, `${base} How many routes do not pass the café?`, all - to * on, "All routes, minus the ones that pass it.", `${w}\nAll routes: ${chw(a + b, b)}.\n${all} − ${to * on} = ${all - to * on}.`) : chance(B, `${base} All routes are equally likely. What is the chance the courier passes the café?`, to * on, all, "Routes through the café ÷ all routes.", `${w}\nAll routes: ${chw(a + b, b)}.\n${to * on}/${all}${gcd(to * on, all) > 1 ? ` = ${fr(to * on, all)}` : ""}.`); },
        r => { const b = r.int(2, 8), a = b + r.int(0, 4), m = r.pick([0, 1]), g = a + 1 - b, q = `You start with no shares. You make ${a} one-share buys and ${b} one-share sells, in random order.`;
          const w = `Flip every bad order after it first hits −1. The share of bad orders is ${b} ÷ (${a} + 1) = ${fr(b, a + 1)}.`;
          return m ? chance(B, `${q} What is the chance that you are never short, meaning never below zero?`, g, a + 1, "Good share = (a + 1 − b) ÷ (a + 1), with a buys and b sells.", `${w}\n1 − ${fr(b, a + 1)} = ${fr(g, a + 1)}.`) : chance(B, `${q} What is the chance that you are short (below zero) at some point?`, b, a + 1, "Bad share = b ÷ (a + 1), with a buys and b sells.", w); },
        r => { const b = r.int(1, 7), a = b + r.int(1, 6), q = r.pick([`In an office vote, Ann gets ${a} votes and Bo gets ${b}. The votes are read out in random order. What is the chance that Ann is strictly ahead after every single vote?`, `A quiz ends with ${a} points for the Reds and ${b} for the Blues, one point at a time. Every order is equally likely. What is the chance that the Reds led the whole way, with no tie after the first point?`]);
          return chance(B, q, a - b, a + b, "Strictly ahead the whole way: (a − b) ÷ (a + b).", `(${a} − ${b}) ÷ (${a} + ${b}) = ${a - b}/${a + b}${gcd(a - b, a + b) > 1 ? ` = ${fr(a - b, a + b)}` : ""}.`); },
        r => { const n = r.int(2, 6), v = C(2 * n, n) / (n + 1), q = r.pick([`A stack of plates starts empty. ${n} plates are added and ${n} are taken away, one at a time, and it ends empty. How many orders of adding and taking are possible?`, `A price starts at 100 and makes ${n} moves of +1 and ${n} moves of −1. In how many orders does it never go below 100?`, `You walk ${n} blocks east and ${n} blocks north. At every point you must have gone at least as far east as north. How many routes are there?`]);
          return count(B, q, v, `All orders ÷ (n + 1), with n = ${n}.`, `All orders: ${chw(2 * n, n)}.\nOne in ${n + 1} of them never dips below the start: ${C(2 * n, n)} ÷ ${n + 1} = ${v}.`); },
        r => { const n = r.int(4, 8), k = r.int(1, 3); let e = 0, m = 0; for (let h = 0; h <= n; h++) { const s = 2 * h - n; if (s >= k) e += C(n, h); if (s > k) m += C(n, h); } const v = e + m, t = 2 ** n;
          return chance(B, `A price goes up 1 or down 1 at each step, like a fair coin flip. It takes ${n} steps. What is the chance that it is ever ${k} or more above the start?`, v, t, `If it touches +${k}, it's as likely to finish above as below. Flip the path after the first touch.`, `Finishing at ${k} or more: ${e} of ${t} paths. All of these touched +${k}.\nPaths that touched +${k} but finished below it flip into paths that finish above +${k}: ${m}.\n${e} + ${m} = ${v}, and ${v}/${t}${gcd(v, t) > 1 ? ` = ${fr(v, t)}` : ""}.`); },
        r => { const a = r.int(4, 5), b = r.int(3, 5), x1 = r.int(1, 2), y1 = r.int(1, 2), x2 = r.int(x1 + 1, a - 1), y2 = r.int(y1, b - 1), R = (x, y) => C(x + y, y), p = R(x1, y1) * R(a - x1, b - y1), q = R(x2, y2) * R(a - x2, b - y2), z = R(x1, y1) * R(x2 - x1, y2 - y1) * R(a - x2, b - y2), v = p + q - z;
          return count(B, `You walk ${a} blocks east and ${b} blocks north, only moving east or north. There's a shop at the corner (${x1} east, ${y1} north) and another at (${x2} east, ${y2} north). How many routes pass at least one shop?`, v, "First + second − both.", `Past the first: ${R(x1, y1)} × ${R(a - x1, b - y1)} = ${p}.\nPast the second: ${R(x2, y2)} × ${R(a - x2, b - y2)} = ${q}.\nPast both: ${R(x1, y1)} × ${R(x2 - x1, y2 - y1)} × ${R(a - x2, b - y2)} = ${z}.\n${p} + ${q} − ${z} = ${v}.`); }],
      [H]: [
        r => { const n = r.int(3, 7), m = mix(r), z = r.pick([0, 1]), t = fact(n), sum = Array.from({ length: n - 1 }, (_, i) => `${i % 2 ? "− " : i ? "+ " : ""}1/${fact(i + 2)}`).join(" ");
          return chance(H, `${m[0](n)} What is the chance that ${z ? `at least one of the ${m[1]} gets` : `none of the ${m[1]} gets`} ${m[2]}?`, z ? t - D[n] : D[n], t, z ? "Find the chance that nobody does first." : "1/2 − 1/6 + 1/24 − … It gets close to 1/e very fast.", `Nobody: ${sum} = ${fr(D[n], t)}${n > 3 ? ", close to 37%" : ""}.${z ? `\n1 − ${fr(D[n], t)} = ${fr(t - D[n], t)}.` : ""}`); },
        r => { const n = r.int(3, 6), m = mix(r);
          return count(H, `${m[0](n)} In how many ways can that happen so that none of the ${m[1]} gets ${m[2]}?`, D[n], "The counts go 1, 2, 9, 44, 265. Or take all orders ÷ e and round.", `All orders: ${fact(n)}. Dividing by e (2.718) gives about ${(fact(n) / Math.E).toFixed(1)}, and the nearest whole number is always right.\nSo ${D[n]}.`); },
        r => { const n = r.int(4, 6), k = r.int(1, n - 2), m = mix(r), v = C(n, k) * D[n - k], t = fact(n);
          return chance(H, `${m[0](n)} What is the chance that exactly ${words[k]} of the ${m[1]} ${k === 1 ? "gets" : "get"} ${m[2]}?`, v, t, `Choose who matches. Then the other ${n - k} must all be wrong.`, `Who matches: ${chw(n, k)}.\nThe other ${n - k} all wrong: ${D[n - k]} way${D[n - k] === 1 ? "" : "s"}.\n${C(n, k)} × ${D[n - k]} = ${v}, out of ${t}: ${fr(v, t)}.`); },
        r => { const [a, b] = r.pick([[2, 3], [2, 5], [3, 4], [3, 5], [4, 5], [4, 6], [6, 9], [2, 7], [6, 10]]), N = r.pick([60, 100, 120, 150, 180, 200, 300]), l = a * b / gcd(a, b), x = Math.floor(N / a), y = Math.floor(N / b), z = Math.floor(N / l), v = x + y - z, no = r.pick([0, 1]);
          return count(H, `How many of the whole numbers from 1 to ${N} can be divided by ${no ? `neither ${a} nor ${b}` : `${a} or ${b} (or both)`}?`, no ? N - v : v, `Both means divisible by ${l}. Take those away once.`, `By ${a}: ${x}. By ${b}: ${y}. By both, so by ${l}: ${z}.\n${x} + ${y} − ${z} = ${v}.${no ? `\n${N} − ${v} = ${N - v}.` : ""}`); },
        r => { const n = r.int(3, 6), all = r.pick([0, 1]), t = 3 ** n, miss = 3 * 2 ** n - 3, [who, where, p] = r.pick([["coworkers", "lunch places", "lunch place"], ["orders", "exchanges", "exchange"], ["tourists", "museums", "museum"]]);
          return chance(H, `${n} ${who} each go to one of 3 ${where}, picked at random. What is the chance that ${all ? `every ${p} gets at least one` : `at least one ${p} gets nobody`}?`.replace("gets nobody", who === "orders" ? "gets none" : "gets nobody"), all ? t - miss : miss, t, `Add the chance that each ${p} is empty, then fix the overlaps.`, `One given ${p} empty: 2^${n} = ${2 ** n} of the ${t} results. There are 3 of them: ${3 * 2 ** n}.\nTwo given ones empty: 1 result each, 3 pairs. Take away 3.\nAt least one empty: ${miss}/${t}${gcd(miss, t) > 1 ? ` = ${fr(miss, t)}` : ""}.${all ? `\nNone empty: 1 − ${fr(miss, t)} = ${fr(t - miss, t)}.` : ""}`); },
        r => { const n = r.int(4, 12), m = mix(r), t = n * (n - 1), k = r.int(0, 2), one = m[1].slice(0, -1);
          const [q, v] = [["neither of them gets " + m[2], t - 2 * (n - 1) + 1], ["at least one of the two gets " + m[2], 2 * (n - 1) - 1], ["Ava gets " + m[2].replace("their", "her").replace("they", "she") + " but Ben doesn't get his", n - 2]][k];
          const w = `One given person matches with chance 1/${n}. Both match with chance 1/${n} × 1/${n - 1} = 1/${t}.`;
          return chance(H, `${m[0](n)} Ava and Ben are two of the ${n} ${m[1]}. What is the chance that ${q}?`, v, t, "Ava + Ben − both.", k === 2 ? `${w}\nAva but not Ben: 1/${n} − 1/${t} = ${fr(v, t)}.` : `${w}\nAt least one: 1/${n} + 1/${n} − 1/${t} = ${fr(2 * (n - 1) - 1, t)}.${k ? "" : `\nNeither: 1 − ${fr(2 * (n - 1) - 1, t)} = ${fr(v, t)}.`}`); }],
      [S]: [
        r => { const N = r.pick([4, 8, 16, 32, 64]), m = r.int(0, 2), g = r.pick(["tennis", "chess", "darts", "table tennis", "pool"]);
          if (m === 0) return chance(S, `${N} players enter a ${g} knockout with a random draw. The better player always wins. What is the chance that the best two players meet in the final?`, N / 2, N - 1, "Put the best player anywhere. Where must the second best be?", `The second best has ${N - 1} places left, and ${N / 2} of them are in the other half.\n${N / 2}/${N - 1}.`);
          if (m === 1) return chance(S, `${N} players enter a ${g} knockout with a random draw. The better player always wins. What is the chance that the best two players meet in the first round?`, 1, N - 1, "The best player's first opponent is equally likely to be anyone else.", `The best player has ${N - 1} equally likely first opponents, and one of them is the second best.\n1/${N - 1}.`);
          return chance(S, `${N} equally good players enter a ${g} knockout with a random draw, and every match is a coin flip. What is the chance that you and your friend play each other at some point?`, 2, N, "How many matches are there in all? How many pairs of players?", `There are ${N - 1} matches, since each match knocks out one player.\nThere are ${N * (N - 1) / 2} pairs, all equally likely to be a match.\n${N - 1} ÷ ${N * (N - 1) / 2} = ${fr(2, N)}.`); },
        r => { const k = r.int(2, 9), c = r.pick([[`Your name and ${k} others are drawn from a hat in random order. What is the chance that yours comes out before all ${k} others?`], [`You and ${k} friends are among 60 people called in random order for a flight. What is the chance that you are called before all ${k} friends?`], [`A bag has 1 gold coin, ${k} silver coins and 20 copper coins. You draw them one at a time. What is the chance that the gold one comes out before every silver one?`]])[0];
          return chance(S, c, 1, k + 1, `Look only at the ${k + 1} that matter. Everything else is noise.`, `Among those ${k + 1}, each is equally likely to come first.\n1/${k + 1}.`); },
        r => { const s = r.pick([4, 6, 8, 10, 12]), k = r.pick([2, 3]), up = r.pick(["bigger", "smaller"]), v = C(s, k), t = s ** k;
          return chance(S, `You roll a fair ${s}-sided die ${k === 2 ? "twice" : "three times"}. What is the chance that ${k === 2 ? `the second roll is ${up} than the first` : `each roll is ${up} than the one before`}?`, v, t, "Pick which numbers come up. Only one order of them works.", `Sets of ${k} different numbers: ${chw(s, k)}. Each set has one good order.\n${v} ÷ ${t}${gcd(v, t) > 1 ? ` = ${fr(v, t)}` : ""}.`); },
        r => { const m = r.pick([0, 1]);
          if (m) { const n = r.pick([4, 6, 8, 10]), side = r.pick(["heads than tails", "tails than heads"]), tie = C(n, n / 2), t = 2 ** n; return chance(S, `You flip a fair coin ${n} times. What is the chance of more ${side}?`, (t - tie) / 2, t, "More and fewer are equally likely. Take out the tie first.", `Tie: ${chw(n, n / 2)} out of ${t}.\n(${t} − ${tie}) ÷ 2 = ${(t - tie) / 2}, and ${fr((t - tie) / 2, t)}.`); }
          const s = r.pick([4, 6, 8, 10, 12, 20]), k = r.pick(["You and a friend each roll", "You and the dealer each roll"]); return chance(S, `${k} a fair ${s}-sided die. What is the chance that yours is higher?`, s - 1, 2 * s, "Higher and lower are equally likely. Take out the tie first.", `Tie: 1/${s}.\n(1 − 1/${s}) ÷ 2 = ${fr(s - 1, 2 * s)}.`); },
        r => { const R = r.pick([5, 6, 7, 8, 9, 10, 13]), m = r.int(0, 3), d = `A deck has ${R} ranks in 4 suits, so ${4 * R} cards. How many different 5-card hands `;
          const [q, v, w] = [
            ["have four cards of the same rank?", R * (4 * R - 4), `Rank: ${R}. The fifth card: any of the other ${4 * R - 4}.\n${R} × ${4 * R - 4} = ${R * (4 * R - 4)}.`],
            ["are a full house (three of one rank and two of another)?", R * (R - 1) * 24, `Ranks: ${R} for the triple, ${R - 1} for the pair. Suits: 4 × 6.\n${R} × ${R - 1} × 24 = ${R * (R - 1) * 24}.`],
            ["are two pairs (two of one rank, two of another, and a fifth card of a third rank)?", C(R, 2) * 36 * (4 * R - 8), `The two pair ranks: ${chw(R, 2)}. Suits: 6 × 6. Fifth card: ${4 * R - 8}.\n${C(R, 2)} × 36 × ${4 * R - 8} = ${C(R, 2) * 36 * (4 * R - 8)}.`],
            ["are all one suit?", 4 * C(R, 5), `Suit: 4. Ranks: ${chw(R, 5)}.\n4 × ${C(R, 5)} = ${4 * C(R, 5)}.`]][m];
          return count(S, d + q, v, "Choose the ranks first, then the suits.", w); },
        r => { const R = r.pick([5, 6, 7, 8, 9, 10, 13]), N = 4 * R, m = r.int(0, 2), d = `You get 3 cards from a shuffled deck of ${N} (${R} ranks in 4 suits). What is the chance that `, t = (N - 1) * (N - 2);
          if (m === 0) return chance(S, d + "they are all the same suit?", (R - 1) * (R - 2), t, "The first card can be anything. The next two must match its suit.", `First card: anything.\nThen ${R - 1}/${N - 1} × ${R - 2}/${N - 2} = ${fr((R - 1) * (R - 2), t)}.`);
          if (m === 1) return chance(S, d + "they all have different ranks?", (N - 4) * (N - 8), t, "Deal them one at a time and dodge the ranks you have.", `First card: anything.\nSecond: ${N - 4}/${N - 1}. Third: ${N - 8}/${N - 2}.\nMultiply: ${fr((N - 4) * (N - 8), t)}.`);
          return chance(S, d + "exactly two of them have the same rank?", 9 * (N - 4), t, "Which card is the odd one out? There are 3 choices.", `Say the first two match and the third doesn't: 3/${N - 1} × ${N - 4}/${N - 2}.\nThe odd card can be in any of 3 places, so × 3.\n${fr(9 * (N - 4), t)}.`); },
        r => { const g = r.pick([2, 3, 4]), s = r.int(g === 2 ? 3 : 2, 6), n = g * s; let a = 1, b = 1; const p = []; for (let i = 1; i < g; i++) { a *= s * (g - i); b *= n - i; p.push(`${s * (g - i)}/${n - i}`); } const w = r.pick([["people", "teams"], ["traders", "desks"], ["students", "tables"]]);
          return chance(S, `${n} ${w[0]} are split at random into ${g} ${w[1]} of ${s}. ${g === 2 ? "Two" : g === 3 ? "Three" : "Four"} of them are friends. What is the chance that ${g === 2 ? "the two" : `all ${g === 3 ? "three" : "four"}`} end up at different ${w[1]}?`.replace("at different teams", "on different teams"), a, b, "Place the friends one at a time. How many open spots are still good?", `The first friend can go anywhere.\n${p.length === 1 ? `The other has ${s} good spots out of ${n - 1}: ${fr(a, b)}.` : `The others: ${p.join(" × ")} = ${fr(a, b)}.`}`); }]
    },
    fixed: [
      [A, "Stairs in 1s and 2s give the counts 1, 2, 3, 5, 8. Why is each one the sum of the two before?", ["The last move was a 1 or a 2", "Each stair can be used twice", "Half of all routes use only 1s", "Order doesn't matter here"], 0, "Your last move came from one stair below or two below. Those two groups don't overlap, so you add them."],
      [A, "You want k of n chairs in a row, no two side by side. Which count is right?", ["C(n, k) − (n − 1)", "C(n − k + 1, k)", "C(n − k − 1, k)", "C(n, k) ÷ 2^k"], 1, "The n − k empty chairs make n − k + 1 gaps, counting both ends. Put your k in different gaps."],
      [B, "Which of these pairs of results are equally likely in a random order of 5 ups and 5 downs?", ["Never below zero, and never above zero", "Always ahead, and never ahead", "Never below zero, and below zero at least once", "Ending above zero, and ending at zero"], 0, "Swap every up and down, and one turns into the other. Both have chance 1/6."],
      [B, "You flip a bad path after it first touches −1. The path used to end at 0. Where does it end now?", ["At 0", "At −1", "At −2", "At +2"], 2, "It was 1 above the line at −1. After the flip it's 1 below it, so at −2. That lets you count the bad paths as plain paths to −2."],
      [H, "About how likely is it that nobody in a group of 200 gets their own hat back?", ["Almost 0", "About 37%", "About 63%", "Almost 1"], 1, "It's about 1/e for any group of 4 or more. The size of the group hardly matters."],
      [H, "50 phones are handed back at random. How many people get their own on average?", ["Exactly 1", "About 0.37", "About 2.7", "50/2 = 25"], 0, "Each person has a chance of 1/50, and there are 50 of them. 50 × 1/50 = 1, for any group size."],
      [H, "5 letters go in 5 addressed envelopes at random. What's the chance that exactly 4 are right?", ["5/120", "1/120", "0", "1/24"], 2, "If 4 are right, the last letter has only its own envelope left. So it's right too."],
      [S, "You flip 11 fair coins and I flip 10. What's the chance that you get more heads?", ["Exactly 1/2", "A bit more than 1/2", "10/21", "11/21"], 0, "You have more heads than me or more tails than me, never both and never neither. By symmetry each is 1/2."],
      [S, "Why is a full house 13 × 12 for the ranks, but two pairs C(13, 2)?", ["A full house has more cards", "Triple and pair are different jobs", "Two pairs have a fifth card", "Suits matter in a full house"], 1, "Three kings and two fours isn't three fours and two kings. But a pair of kings and a pair of fours is the same hand either way round."],
      [S, "Half of the subsets of {1, …, 9} have a total above 22. What makes that easy to see?", ["Swap each subset with what's left out", "Most of the subsets are small", "The average number is 5", "There are 9 numbers, which is odd"], 0, "All nine add up to 45. A subset and what it leaves out share the 45, so exactly one of them is 23 or more."]],
    mat: []
  });
})();
