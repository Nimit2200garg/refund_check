/* Answers for the four examples, in the exact shape the AI is asked for.
   Written on 25 December 2026 by an AI coding assistant that looked at the four drawings while building this project.
   They are not from the provider you configure. scripts/make-recorded.js runs them through the same checks
   and refund maths as a live answer and saves the result for the browser. The test provider uses them too. */
export const EXAMPLES = {
  r28: {
    photo_shows:
      'Two clear glass bowls on a checked cloth. The large one is whole and holds lemons. The small one has a sticker reading 1L and a crack from the rim to the base.',
    affected: [{ item_index: 1, units: 1, issue: 'broken' }],
    customer_wants: 'refund',
    agrees: 'yes',
    evidence: [
      { from: 'message', detail: 'One bowl has a big crack and the other is ok. The size is not named.' },
      { from: 'photo', detail: 'The crack is in the small bowl. Its sticker reads 1L.' },
      { from: 'order', detail: 'One Small 1L bowl was ordered.' },
    ],
    decision: 'pay',
    policy_line: 'Broken, leaking, wrong or missing items: refund what was paid for those units.',
    question: '',
    reason: 'The photo shows that the cracked bowl is the small 1L one, and the message fits that.',
  },
  r23: {
    photo_shows: 'A baking tray with a whisk on it, an open carton, a fruit basket, and a grey spatula lying partly under bubble wrap.',
    affected: [{ item_index: 0, units: 1, issue: 'missing' }],
    customer_wants: 'refund',
    agrees: 'no',
    evidence: [
      { from: 'message', detail: 'The customer says the spatula was not in the parcel.' },
      { from: 'photo', detail: 'A grey spatula is visible, partly under the bubble wrap.' },
      { from: 'order', detail: 'One grey silicone spatula was ordered.' },
    ],
    decision: 'ask',
    policy_line:
      'If the message, the photo and the order do not agree on which item, how many, or what went wrong, ask one question first.',
    question: 'Could you please check under the bubble wrap on the right of your photo? There seems to be a grey spatula there.',
    reason: 'The message says the spatula is missing, but the photo seems to show it.',
  },
  r12: {
    photo_shows:
      'A broken frosted bottle in a bowl, with glass pieces and some liquid. Its label reads Hyaluronic Acid Serum 30ml. A sleeve of cotton pads is next to it.',
    affected: [{ item_index: 0, units: 1, issue: 'wrong' }],
    customer_wants: 'refund',
    agrees: 'no',
    evidence: [
      { from: 'message', detail: 'The customer says the vitamin c serum came smashed.' },
      { from: 'photo', detail: 'The broken bottle is labelled Hyaluronic Acid Serum 30ml.' },
      { from: 'order', detail: 'The order has Vitamin C Serum 30ml and no hyaluronic acid serum.' },
    ],
    decision: 'ask',
    policy_line:
      'If the message, the photo and the order do not agree on which item, how many, or what went wrong, ask one question first.',
    question: 'The bottle in your photo is labelled Hyaluronic Acid Serum. Is this the bottle we sent you in place of the Vitamin C serum?',
    reason: 'The broken bottle in the photo is not the serum in the order.',
  },
  r30: {
    photo_shows:
      'Eight small jars on a steel tray. In the front row two jars have broken rims, one has a crooked label but looks whole, and one is split down the side. The four at the back look whole.',
    affected: [{ item_index: 0, units: 3, issue: 'broken' }],
    customer_wants: 'refund',
    agrees: 'no',
    evidence: [
      { from: 'message', detail: 'The customer says 4 of the 8 jars are broken.' },
      { from: 'photo', detail: 'Three jars look broken. One in the same row has a crooked label but whole glass.' },
      { from: 'order', detail: 'Eight 100ml spice jars were ordered.' },
    ],
    decision: 'ask',
    policy_line:
      'If the message, the photo and the order do not agree on which item, how many, or what went wrong, ask one question first.',
    question:
      'We can see three broken jars in the photo. Is the jar with the crooked label broken too? If yes, could you send a close photo of it?',
    reason: 'The message says four broken jars, but the photo shows three.',
  },
};
