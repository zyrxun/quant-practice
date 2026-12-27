/* Interview chains: one setup, four questions, each harder than the last, the way a trader pushes in a technical round.
   Written for this app. [question, answer, how, hint, tolerance]. Every answer is checked again by tests/chains.py. */
window.CHAINS = [
  { id: "reroll", t: "Roll again?", on: "Stopping", qs: [
    ["I roll a fair die and pay you what it shows, in dollars. What's a fair price to play?", 3.5, "(1 + 2 + 3 + 4 + 5 + 6) ÷ 6 = 3.5.", "Average the six faces."],
    ["Same game: a die pays its face in dollars. Now you may roll once more if you don't like the first roll, but you must keep the second. What's a fair price?", 4.25, "A new roll is worth 3.5, so keep 4, 5 and 6. That's 1/2 × 5 + 1/2 × 3.5 = 4.25.", "What is a fresh roll worth? Keep anything above it."],
    ["Same game, but you may re-roll up to twice. What's a fair price?", 14 / 3, "With one re-roll left the game is worth 4.25, so keep only 5 and 6 on the first roll: 1/3 × 5.5 + 2/3 × 4.25 = 14/3, about 4.67.", "Start from the last roll and work backwards."],
    ["Now you may re-roll as often as you like, but each re-roll costs $1. What's the game worth before the first roll?", 4, "Say it's worth V. A re-roll is worth V − 1. Keeping 3 or more gives V = 4/6 × 4.5 + 2/6 × (V − 1), so V = 4. Check: a re-roll is worth 3, so 3 is a tie.", "Call the value V, and write one line about it."]] },
  { id: "streak", t: "Heads in a row", on: "States", qs: [
    ["You flip a fair coin until you see two heads in a row. How many flips does it take on average?", 6, "E = 1 + ½A + ½E from the start, and A = 1 + ½ × 0 + ½E after one head. Solve: A = 4 and E = 6.", "Two states: nothing yet, and one head."],
    ["You flip a fair coin until you see heads then tails, in that order. How many flips on average?", 4, "Wait 2 flips for the first head, then 2 more for the first tail after it.", "After a head, what can go wrong?"],
    ["You flip one fair coin. You win if HH shows up before HT. What's your chance?", 0.5, "Wait for the first head. The very next flip settles it: heads gives HH, tails gives HT.", "What happens right after the first head?"],
    ["You flip a fair coin until you see three heads in a row. How many flips on average?", 14, "For k heads in a row it's 2^(k+1) − 2, so 16 − 2 = 14.", "Build on the answer for two heads: 6 flips to get there, then one more flip."]] },
  { id: "maxmin", t: "Higher and lower die", on: "Expected value", qs: [
    ["You roll two fair dice. What's the chance that the higher one shows a 6?", 11 / 36, "1 − (5/6)² = 11/36.", "Take away the chance of no six."],
    ["You roll two fair dice. What's the average of the higher one?", 161 / 36, "The chance that the higher is k is (2k − 1)/36. The sum of k(2k − 1)/36 is 161/36, about 4.47.", "The higher one is k in 2k − 1 of the 36 rolls."],
    ["You roll two fair dice. What's the average of the lower one?", 91 / 36, "Higher + lower is always the total, which averages 7. So it's 7 − 161/36 = 91/36, about 2.53.", "What do the higher and the lower always add up to?"],
    ["You roll two fair dice. What's the covariance of the higher and the lower one? Two decimals.", 0.9452, "Higher × lower is just the product of the dice, which averages 3.5² = 12.25. Take away 161/36 × 91/36 = 11.30 to get 0.95.", "Higher × lower is the same as die 1 × die 2.", 0.006]] },
  { id: "loaded", t: "The loaded die", on: "Bayes", qs: [
    ["A bag has two dice. One is fair and one always shows 6. You pick one at random, roll it, and see a 6. What's the chance it's the loaded one?", 6 / 7, "Out of 12 tries, the loaded die gives 6 sixes and the fair one gives 1. So 6/7.", "Count sixes over 12 tries, 6 with each die."],
    ["Same bag: one fair die, one that always shows 6. You picked one at random and rolled one 6. What's the chance that the next roll of that die is also a 6?", 37 / 42, "6/7 × 1 + 1/7 × 1/6 = 36/42 + 1/42 = 37/42, about 0.88.", "Weigh each die by how likely it is now."],
    ["Same bag. You've seen one 6 from your die. I'll pay you $10 if the next roll is a 6. What's that worth, in dollars?", 8.8095, "10 × 37/42 = $8.81.", "Use the chance from before.", 0.01],
    ["Same bag. The next roll is also a 6, so you've seen two in a row. What's the chance now that it's the loaded one?", 36 / 37, "The loaded die gives two sixes every time, the fair one 1 time in 36. So 36/37.", "How often does the fair die give two sixes?"]] },
  { id: "deck", t: "Cards from a deck", on: "Expected value", qs: [
    ["You turn over cards from a shuffled 52-card deck, one at a time. How many of the top 10 are aces on average? Two decimals.", 10 / 13, "Each card is an ace with chance 1/13, so 10/13, about 0.77.", "Add up the chance for each place.", 0.004],
    ["You turn over cards from a shuffled 52-card deck until the first ace. How many cards do you turn on average, counting the ace?", 10.6, "4 aces split the other 48 cards into 5 gaps of 9.6 on average. Then add the ace: 10.6.", "The aces cut the other cards into equal gaps."],
    ["From a shuffled 52-card deck, I look at the second card and tell you it's red. What's the chance that the first card is red?", 25 / 51, "25 red cards are left among the other 51. The order doesn't matter.", "Does it matter which one you look at first?"],
    ["A deck has 2 red and 2 black cards, shuffled. Turn them one at a time: red pays you $1, black costs you $1. You can stop whenever you like. What's the game worth?", 2 / 3, "Red first (½): stop with $1. Black first (½): you're at −$1, and with 2 red and 1 black left, playing on is worth 4/3, so you end with 1/3 on average. ½ × 1 + ½ × 1/3 = 2/3.", "You can never lose if you play to the end."]] },
  { id: "ruin", t: "Three dollars to ten", on: "Random walks", qs: [
    ["You have $3 and bet $1 at a time on a fair coin, until you reach $10 or $0. What's the chance you reach $10?", 0.3, "In a fair game it's what you have ÷ the target.", "Your average money never changes."],
    ["You have $3 and bet $1 at a time on a fair coin until you hit $10 or $0. How many bets does it take on average?", 21, "Distance down × distance up: 3 × 7 = 21.", "There's a one-line rule with the two distances."],
    ["Same game from $3 to $10 or $0, on a fair coin. What's your average profit in dollars?", 0, "0.3 × 7 − 0.7 × 3 = 0. Fair bets can't add up to an edge.", "Use the chance you worked out first.", 0.001],
    ["Now you win each $1 bet 60% of the time. Starting at $3, what's the chance you reach $10 before $0? Two decimals.", 0.71612, "r = 0.4 ÷ 0.6 = 2/3. (1 − r³) ÷ (1 − r¹⁰) = 0.7037 ÷ 0.9827 = 0.72.", "(1 − r^start) ÷ (1 − r^target), with r = lose ÷ win.", 0.006]] },
  { id: "stick", t: "Breaking a stick", on: "Continuous", qs: [
    ["A 1-metre stick breaks at a random point. How long is the shorter piece on average, in metres?", 0.25, "The shorter piece is anywhere from 0 to ½, evenly, so ¼.", "What values can the shorter piece take?"],
    ["A 1-metre stick breaks at two random points. What's the chance that the three pieces make a triangle?", 0.25, "Every piece has to be under ½. That covers ¼ of the square of break points.", "When do three pieces fail to make a triangle?"],
    ["A 1-metre stick breaks at two random points. How long is the shortest of the three pieces on average, in metres?", 1 / 9, "For n pieces the shortest averages 1/n². So 1/9.", "Take the shortest piece off all three. What's left?", 0.002],
    ["A 1-metre stick breaks at two random points. How long is the longest piece on average, in metres?", 11 / 18, "(1/3)(1 + 1/2 + 1/3) = 11/18, about 0.61.", "(1/n)(1 + 1/2 + … + 1/n).", 0.003]] },
  { id: "dicemkt", t: "A market on three dice", on: "Making a market", qs: [
    ["Make me a market on the sum of three dice. First, what's your fair value?", 10.5, "3 × 3.5 = 10.5.", "One die averages 3.5."],
    ["Before you quote the sum of three dice, how wide is it? Give the standard deviation, two decimals.", 2.9580, "One die has variance 35/12. Three have 8.75, and √8.75 = 2.96.", "Variances add up. One die is 35/12.", 0.006],
    ["You quoted the sum of three dice at 10 bid, 11 ask, and I sold you 2 at 10. The first die shows a 2. What's the new fair value?", 9, "2 + 3.5 + 3.5 = 9.", "One die is known now."],
    ["You bought 2 at 10 and fair value on the three dice is now 9. What's your profit so far? Use a minus sign for a loss.", -2, "2 × (9 − 10) = −2. You're long, so your next prices should sit a little lower.", "Size × (value now − price paid)."]] },
  { id: "kelly", t: "How big?", on: "Bet sizing", qs: [
    ["You have $100. A coin lands heads 60% of the time and pays even money. What's your average profit on a $20 bet on heads, in dollars?", 4, "0.6 × 20 − 0.4 × 20 = $4.", "Win × chance, minus loss × chance."],
    ["A coin lands heads 60% of the time and pays even money. What share of your money does Kelly say to bet?", 0.2, "At even money it's p − q = 0.6 − 0.4 = 20%.", "At even money, Kelly is just the edge."],
    ["A bet wins 40% of the time and pays 2 to 1. What share of your money does Kelly say to bet?", 0.1, "p − q/b = 0.4 − 0.6/2 = 0.1.", "p − q ÷ b, where b is what a dollar wins."],
    ["You start with $100 and bet 20% of what you have each time, at even money. You win once and lose once. How much do you have, in dollars?", 96, "100 × 1.2 × 0.8 = $96. A win and a loss don't cancel out, and that's why size matters.", "Multiply, don't add."]] },
  { id: "tree", t: "Options with no formula", on: "Options", qs: [
    ["A share is at 100. Tomorrow it's 120 or 80, each equally likely. Rates are zero. What's a call with strike 100 worth?", 10, "½ × 20 + ½ × 0 = 10. The average price is 100, so those are the right chances to price with.", "What does the call pay in each case?"],
    ["A share at 100 goes to 120 or 80. How many shares do you hold to hedge one sold call with strike 100?", 0.5, "The call moves by 20 while the share moves by 40. 20 ÷ 40 = 0.5. That's delta.", "Change in the call ÷ change in the share."],
    ["A share is at 100, rates are zero, and the 100 call is worth 10. What's the 100 put worth?", 10, "Put-call parity: call − put = share − strike = 0, so the put is 10 too.", "Call − put = share − strike."],
    ["The share is at 100 and tomorrow it's 130 or 80. Rates are zero. What's the 100 call worth?", 12, "Pick the chance that makes the share fair: 130p + 80(1 − p) = 100, so p = 0.4. Then 0.4 × 30 = 12. How likely you think each one is doesn't matter, because you can hedge.", "First find the chance of 130 that makes 100 the average."]] },
  { id: "corr", t: "How things move together", on: "Correlation", qs: [
    ["X has variance 4, Y has variance 9, and their correlation is 0.5. What's the variance of X + Y?", 19, "Covariance = 0.5 × 2 × 3 = 3. Then 4 + 9 + 2 × 3 = 19.", "Turn correlation into covariance first."],
    ["X has variance 4, Y has variance 9, and their correlation is 0.5. What's the variance of X − Y?", 7, "4 + 9 − 2 × 3 = 7.", "The covariance changes sign."],
    ["Three assets all have the same correlation with each other. What's the lowest it can be?", -0.5, "The variance of the sum is 3 + 6ρ for unit variances. It can't be negative, so ρ ≥ −1/2.", "The variance of a sum can't be negative."],
    ["A and B have correlation 0.8. B and C have correlation 0.8. What's the lowest that A and C can have?", 0.28, "0.8 × 0.8 − √(1 − 0.64) × √(1 − 0.64) = 0.64 − 0.36 = 0.28.", "Think of angles: ab − √(1 − a²)√(1 − b²)."]] },
  { id: "company", t: "Buying a company", on: "Adverse selection", qs: [
    ["A company is worth a random amount from 0 to 100 to its owner, evenly spread. The owner knows it and sells if your bid is at least that. You bid 60 and the owner accepts. What's it worth to the owner on average?", 30, "Accepting tells you it's worth 60 or less, so 30 on average.", "What does the yes tell you?"],
    ["Same company, worth 0 to 100 to the owner, who sells at your bid or below. It's worth 1.5 times as much to you. What's your average profit from bidding 60, counting the times the owner says no?", -9, "60% of the time you get 1.5 × 30 = 45 for 60. That's 0.6 × −15 = −9.", "Work out what you own when the owner says yes."],
    ["Same company, still worth 1.5 times as much to you as to the owner, who only sells when it's worth your bid or less. What should you bid?", 0, "At any bid b you own something worth 0.75b on average. You always overpay, so don't bid.", "For a bid of b, what's it worth on average when you win?", 0.001],
    ["Now it's worth 3 times as much to you, and the owner still only sells at your bid or below. What's your average profit from bidding 60?", 18, "0.6 × (3 × 30 − 60) = 0.6 × 30 = 18.", "The same steps with 3 in place of 1.5."]] },
  { id: "odds", t: "Two bookmakers", on: "Arbitrage", qs: [
    ["A bookmaker pays 1.80 for each $1 on player A, counting your stake. What chance does that price imply? Two decimals.", 1 / 1.8, "1 ÷ 1.80 = 0.556.", "1 ÷ the price.", 0.006],
    ["One bookmaker offers 1.80 on A and 2.10 on B, and one of them must win. What do the implied chances add up to, in percent? One decimal.", 103.17, "55.6% + 47.6% = 103.2%. The extra 3.2% is the bookmaker's cut.", "Add 1 ÷ price for each player.", 0.08],
    ["Another bookmaker offers 2.00 on A, and the first still has 2.10 on B. You want $100 back whoever wins. How much do you stake in total, in dollars? One decimal.", 97.62, "100 ÷ 2 + 100 ÷ 2.1 = 50 + 47.6 = $97.6.", "Stake 100 ÷ price on each.", 0.06],
    ["You stake $97.62 in total and get $100 back whoever wins. What's your profit as a percentage of what you staked? One decimal.", 2.44, "2.38 ÷ 97.62 = 2.4%. Then ask what could go wrong: limits, a price that moves before the second bet, or a bookmaker who won't pay.", "Profit ÷ stake.", 0.05]] },
  { id: "floors", t: "The lift", on: "Counting", qs: [
    ["5 people get in a lift. Each picks one of 10 floors at random. What's the chance they all pick different floors? Two decimals.", 0.3024, "10 × 9 × 8 × 7 × 6 ÷ 10⁵ = 0.30.", "Take them one at a time.", 0.004],
    ["5 people each pick one of 10 floors at random. How many times does the lift stop on average? One decimal.", 4.0951, "Each floor is picked with chance 1 − 0.9⁵ = 0.41, and there are 10 floors.", "Add up the chance of a stop at each floor.", 0.05],
    ["5 people each pick one of 10 floors at random. How many pairs of people pick the same floor on average?", 1, "There are 10 pairs, and each matches with chance 1/10.", "Count pairs, not people."],
    ["10 people each pick one of 10 floors at random. How many floors does nobody pick, on average? One decimal.", 3.4868, "10 × 0.9¹⁰ = 3.5. Close to 10/e, which is a good thing to say out loud.", "What's the chance that one floor is missed?", 0.05]] },
  { id: "unif", t: "Random numbers from 0 to 1", on: "Continuous", qs: [
    ["You draw three random numbers from 0 to 1. What's the average of the largest?", 0.75, "n ÷ (n + 1) = 3/4.", "Three points cut the line into four equal gaps on average."],
    ["You draw two random numbers from 0 to 1. What's the chance that they add up to less than 1?", 0.5, "Half of the unit square is under the line x + y = 1.", "Draw the square."],
    ["You draw three random numbers from 0 to 1. What's the chance that they add up to less than 1?", 1 / 6, "The corner of the cube has volume 1/3! = 1/6.", "The next shape up from the triangle.", 0.002],
    ["You keep drawing random numbers from 0 to 1 until the total passes 1. How many draws does it take on average? Two decimals.", 2.71828, "The chance you need more than n draws is 1/n!. Add those up and you get e.", "Add up the chance that you're still going after 0, 1, 2, … draws.", 0.006]] },
  { id: "spread", t: "Why there's a spread", on: "Adverse selection", qs: [
    ["A share is worth 100 or 110, equally likely. 20% of traders know which, and the rest buy or sell at random. Someone buys. What's the chance that it's worth 110?", 0.6, "If it's 110, a buy has chance 0.2 + 0.4 = 0.6. If it's 100, it's 0.4. So 0.6 ÷ (0.6 + 0.4) = 0.6.", "How likely is a buy in each case?"],
    ["Same share: 100 or 110, and 20% of traders know which. What ask price makes you break even when someone buys?", 106, "Its value after a buy is 0.6 × 110 + 0.4 × 100 = 106.", "Your ask should be what it's worth given a buy."],
    ["Same share: 100 or 110, and 20% of traders know which. What's the break-even gap between your bid and your ask?", 2, "By symmetry the bid is 104. So 106 − 104 = 2.", "Work out the bid the same way."],
    ["Now half of the traders know which it is, 100 or 110. What's the break-even gap between your bid and your ask?", 5, "A buy now means 110 with chance 0.75. The ask is 107.5, the bid is 102.5, and the gap is 5. More informed traders, wider prices.", "The gap grows with the share of informed traders."]] }
];
window.Chains = (function () {
  "use strict";
  const get = id => CHAINS.find(c => c.id === id), seenAt = c => Seen.key("chain:" + c.id);
  const make = c => ({ title: c.t, intro: `${c.t}${/[?!]$/.test(c.t) ? "" : "."} Four questions on one idea, and each one builds on the last. Say your reasoning out loud before you type.`, qs: c.qs.map(([q, val, why, hint, tol]) => Object.assign({ k: "type", type: c.t, q, val, ans: String(Math.round(val * 10000) / 10000).replace("-", "−"), why, hint, stat: "chain", pace: 90, fx: seenAt(c) }, tol ? { tol } : Number.isInteger(val) ? { exact: true } : {})) });
  /* the one he hasn't had for longest, and never the same one twice in a run */
  const pick = (rng, o) => { o = o || {}; if (o.chain && get(o.chain)) return make(get(o.chain)); const used = o.used || (o.used = []), l = Sets.fresh(rng, CHAINS.filter(c => !used.includes(c.id)), c => "chain:" + c.id); used.push(l[0].id); return make(l[0]); };
  return { get, make, pick };
})();
