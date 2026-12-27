# Refund check: AI build log

Nimit Garg, BITS Pilani · Track 1, Recover and Grow with AI

Live app: [refund-check-beige.vercel.app](https://refund-check-beige.vercel.app) · Code: [github.com/Nimit2200garg/refund_check](https://github.com/Nimit2200garg/refund_check)

AI let one person do the work of a small team: ten ideas compared, three prototypes built, 145 claims tested and a live app with 52 automated tests.

## AI tools and models

| Tool | What I used it for |
| --- | --- |
| Claude (Anthropic) | Research, topic ideas, critique, code, test claims, and first drafts of the note, deck and video script |
| Google Gemini, `gemini-3.5-flash-lite`, with `gemini-3.8-flash` and `gemini-3.6-flash` as backups | The AI inside the app. It reads the customer's message and photo |

The app is hosted on Vercel and the code is on GitHub.

## How I set up the AI

- **Separate agents for separate jobs.** One agent suggested topics and another rated them on a fixed scorecard. The critic did not see the reasoning behind the work it was judging.
- **Critique before code.** After the first prototype, an idea had to survive a review before anything was built.
- **Pass marks first.** For the two larger test rounds, the pass mark was set before any claims were written.

## Key prompts

What I asked Claude (shortened, spelling tidied):

> "First let the critic analyse your discount leak agent idea."

> "We can deploy 2 agents, one generating topics and one rating and reviewing them."

> "Keep going through iterations of checking, reviewing and then improving it. You can increase the sample size to better the product."

> "The product has to be a working AI product which does a particular job, takes in an input, gives an output."

What the app asks Gemini (extracts, the full text is in [`lib/prompt.js`](lib/prompt.js)):

> "Nobody has told you what the customer says, because you must not guess it. Report only what you see."

> "Never accuse the customer."

> "Do not work out any refund amount. Code does that."

## Stage by stage

| Stage | What AI did | What I decided |
| --- | --- | --- |
| Find the problem | Compared ten ideas with Razorpay's products and rival tools, and rated a shortlist | Dropped ideas that Razorpay already covers or that sit too far from payments, then picked refunds |
| Test the idea | Wrote and scored 145 made-up claims over three rounds | Asked for a bigger sample and more review rounds |
| Build the product | Wrote the code, including the refund maths and safety checks | Rejected a recorded demo. It had to take an input, do the job and give an output |
| Go live | Prepared the deployment and fixed what live tests found | Wanted it on its own link, independent of the tool that built it. Created the repository, connected Vercel and added the AI key |
| Pitch it | Drafted the note, deck and script | Sent versions back until they told a clear product story |

## AI output I rejected

**The first Refund check demo.** Claude built a page that replayed recorded answers. It explained the problem well, but it was not a product. I sent it back and asked for something that takes a claim and gives an answer. It became the live app.

## AI output that was corrected

**The spice jars.** In a live test, the customer wrote that four jars were broken. Gemini read that, then saw four broken jars in the photo and suggested ₹380. The photo shows three. Claude fixed it with a two-step check:

1. The AI lists every item in the photo before it is told the claim.
2. Code compares the two counts. If the claim is higher, the app asks the customer.

It now asks "3 or 4?", and the refund becomes ₹285 once the customer replies.

## Who did what

- **AI:** suggested the options, wrote the code and the tests, wrote the test claims, and drafted the documents.
- **Me:** decided what to drop, which problem to pick and what the product had to do, set the standard for each version, and set up the accounts and hosting.

## How it was checked

- **Live app, 30 made-up claims:** it caught 9 of the 10 that needed a question and held none of the 20 good ones. A fixed rule caught 4 and held 10.
- **The one it missed:** a set of four canisters. The AI saw that one was broken but passed the claim for the whole set.
- **Earlier rounds:** 15, 30 and 100 claims, answered by Claude. In the first round a plain form did nearly as well as AI, so the product moved from calculating refunds to checking claims before payment.
- **Code:** 52 automated tests cover the refund maths, the answer checks, the limits and AI failures.

## Known limitations and risks

- It has not been tried on real customer photos or in a real store. The claims were made up and the photos were written descriptions or drawings, so these scores are not real-world accuracy.
- Refunds are simulated. The app is not connected to Razorpay.
- It does not detect edited or AI-made photos, so some fraud will get through.
- When the free Gemini service is busy, a check can take around 45 seconds. If the AI fails, nothing is paid and the claim goes to a person.
- The business figures in the note and deck rest on stated assumptions. A pilot on 1,000 past claims would test them first.
