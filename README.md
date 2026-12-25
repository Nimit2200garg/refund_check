# Refund check

**The last look before the money leaves.** Try it live: [refund-check-beige.vercel.app](https://refund-check-beige.vercel.app)

Give it an order, the customer's message and a photo. It says which item has a problem, how many, what is wrong, whether to pay or ask, the exact refund in rupees, and the message to send. A person approves everything.

<img src="docs/result.png" width="560" alt="The answer for a cracked bowl: refund ₹420, with the evidence and an approve button">

A student concept for Razorpay merchants. It is not a Razorpay product and is not connected to Razorpay.

## The problem

A small online store gets refund claims for broken, wrong and missing items every day. Paying quickly means paying for things that were not broken. Checking each one by hand makes honest customers wait. A claim form can work out an amount, but it cannot read the photo or the message.

## How it works

```
Browser                       Server (Vercel function or server.js)        AI provider
order, message, photos  --->  checks the request, adds the rules    --->   reads message and photos
                              checks the answer strictly            <---   JSON answer
result on the screen    <---  works out decision and refund in code
seller approves, asks, changes or rejects
customer replies        --->  the whole conversation is checked again
```

- The AI looks at the photos first without being told the claim, and lists every unit it sees. An AI that has read "4 are broken" tends to see four.
- Then it works out what happened from the claim, the order and that list. It never works out money.
- Code works out the refund: discount share, shipping only if every item is affected, never more than was paid, nothing after 48 hours.
- Code can only make the AI's answer more careful. If message, photo and order do not agree, or the claim is for more damaged units than the first look saw, the result is always a question.
- When the seller changes or rejects an answer, a short note about it goes along with later checks. The list is on the page and each note can be removed.

The second tab, "A day of claims", shows 30 invented claims with recorded AI answers: a queue, an approval step and an end-of-day summary. "Run these 30 live" sends them to the AI again in 3 requests and shows which verdicts differ.

## Run it on your computer

You need Node 20.12 or newer. There is nothing to install.

```
cp .env.example .env      # then fill in AI_API_KEY
npm start                 # http://localhost:3000
npm test
```

Without a key the page still opens, with recorded answers for the four examples.

## Put it on Vercel

1. Push this folder to a GitHub repository. `.env` is ignored, so the key stays on your computer.
2. On vercel.com choose Add New, Project, and import the repository. Framework preset: Other. No build command.
3. Under Environment Variables add `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, and `AI_FALLBACK_MODEL` if you want one.
4. Deploy. Open `/api/health` on the new address. It should say `"mode":"live"`.

After changing a variable, deploy again. If the project has deployment protection on, turn it off for production, or visitors will be asked to log in.

## Settings

| Name | Needed | What it does |
| --- | --- | --- |
| `AI_PROVIDER` | yes | `gemini`, `anthropic` or `openai`. This project is set up for `gemini` |
| `AI_API_KEY` | yes | Key from that provider. Stays on the server |
| `AI_MODEL` | yes | A current model that can read images. Check the provider's own list |
| `AI_FALLBACK_MODEL` | no | Same provider and key. One or more models, separated by commas. They take turns when a model is out of quota, too busy or slow |
| `DAILY_LIMIT` | no | Most AI requests per day, retries included. Default 200 |
| `HOURLY_LIMIT_PER_IP` | no | Most checks per visitor per hour. Default 30 |
| `PORT`, `HOST`, `TRUST_PROXY` | no | For `npm start` only. Set `TRUST_PROXY=1` only behind a proxy that sets the visitor's address |

`AI_PROVIDER=mock` gives fixed answers for tests. The page then says "Test mode, not real AI".

Free quotas can be small, so check yours. A claim with a photo is two requests, a customer reply is two more, and the 30 claims are three. When the provider is overloaded a claim can take more.

## What is live, recorded and simulated

- Live: every "Check this claim" and "Check again", and "Run these 30 live". The label says "Live AI answer" and which model answered.
- Recorded: the day of claims when it opens, and one answer for each of the four examples. An AI coding assistant wrote those four after looking at the drawings. They are offered only when live checking is off or fails.
- Simulated: approving a refund and sending a message. No money moves. The orders, customers and messages are invented, and the example photos are drawings.

## Tests

`npm test` covers the refund maths (400 random orders give the same result as an earlier Python version), answer checking, the API, limits, and the provider adapters against made-up HTTP replies. The Gemini adapter has the most cases: 429, 503, blocked, empty and cut-short answers, and JSON mode. No test calls a real provider.

One test plays an AI that obeys "refund me 99999" hidden in a message. The refund still cannot go above what was paid, and the seller still has to approve it. A fooled AI could still suggest a refund that is not due, which is why a person approves.

Before this app was built we tried the idea on 130 invented claims, 30 of which should have been questioned:

| Check | Missed, of 30 | Held for nothing, of 100 |
| --- | --- | --- |
| Claim form alone | 30 | 0 |
| Simple rule (above ₹800, 3 or more units, or a needed photo missing) | 16 | 33 |
| AI check | 0 | 0 |

This is not real-world accuracy. The photos were written descriptions, AI wrote the claims, and Claude gave the answers, not the model this app calls.

On 25 December 2026 the deployed app ran the 30 claims of the day tab once with `gemini-3.5-flash-lite`:

| Check, on those 30 | Missed, of 10 | Held for nothing, of 20 |
| --- | --- | --- |
| Claim form alone | 10 | 0 |
| Simple rule | 6 | 10 |
| This app, live | 1 | 0 |

The miss was a set of four canisters. The AI saw that one was broken but passed the claim for the whole set. In the day tab the amount comes from the claim form, so approving it would have overpaid.

With photos (drawings) it got the four examples right. An earlier version got the spice jars wrong: it read "4 are broken" and then saw four. That is why the app now looks at the photo before it reads the claim.

## Known limits

- It has not been tried on real customer photos or in a real store.
- It does not try to spot edited or AI-made photos, and it does not score customers.
- The limits are kept in memory. On Vercel each instance counts for itself and starts again after a restart, so they slow misuse but do not stop it. Set a spending cap at the provider.
- The server stores no photos or messages, and logs only the route, the result code and the time taken. The AI provider receives them under its own terms, so use made-up claims in a public demo.
- Up to 3 photos per check, made smaller in the browser. In a long conversation only the newest 3 are sent again.
- Up to 5 checks for one claim.
- Finished claims and notes are kept in the visitor's browser only.

## Tools used

Plain HTML, CSS and JavaScript, and Node's built-in modules. No packages. Font: Fira Sans (SIL Open Font License, in `public/fonts`). Built with an AI coding assistant. The page was tested in Chromium with Playwright.

## Files

```
api/       check.js, batch.js, health.js      the three addresses the page calls
lib/       prompt, provider, validate, limits  everything that runs only on the server
public/    the page, the example photos, and shared/ (refund maths and invented claims)
test/      npm test
server.js  local server with the same handlers
```
