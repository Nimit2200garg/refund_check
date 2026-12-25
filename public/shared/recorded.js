/* Made by scripts/make-recorded.js. Shown only when live checking is off or fails, always labelled recorded. */
export const EXAMPLE_ANSWERS = {
  "r28": {
    "ai": {
      "photo_shows": "Two clear glass bowls on a checked cloth. The large one is whole and holds lemons. The small one has a sticker reading 1L and a crack from the rim to the base.",
      "wants": "refund",
      "agrees": "yes",
      "decision": "pay",
      "policy_line": "Broken, leaking, wrong or missing items: refund what was paid for those units.",
      "question": "",
      "reason": "The photo shows that the cracked bowl is the small 1L one, and the message fits that.",
      "lines": [
        {
          "sku": "i1",
          "qty": 1,
          "issue": "broken"
        }
      ],
      "evidence": [
        {
          "from": "message",
          "detail": "One bowl has a big crack and the other is ok. The size is not named."
        },
        {
          "from": "photo",
          "detail": "The crack is in the small bowl. Its sticker reads 1L."
        },
        {
          "from": "order",
          "detail": "One Small 1L bowl was ordered."
        }
      ],
      "notes": [],
      "unknown": false
    },
    "result": {
      "decision": "pay",
      "lines": [
        {
          "sku": "i1",
          "qty": 1,
          "issue": "broken"
        }
      ],
      "amount": 420,
      "maybe": 0,
      "rule": "",
      "late": false,
      "question": ""
    }
  },
  "r23": {
    "ai": {
      "photo_shows": "A baking tray with a whisk on it, an open carton, a fruit basket, and a grey spatula lying partly under bubble wrap.",
      "wants": "refund",
      "agrees": "no",
      "decision": "ask",
      "policy_line": "If the message, the photo and the order do not agree on which item, how many, or what went wrong, ask one question first.",
      "question": "Could you please check under the bubble wrap on the right of your photo? There seems to be a grey spatula there.",
      "reason": "The message says the spatula is missing, but the photo seems to show it.",
      "lines": [
        {
          "sku": "i0",
          "qty": 1,
          "issue": "missing"
        }
      ],
      "evidence": [
        {
          "from": "message",
          "detail": "The customer says the spatula was not in the parcel."
        },
        {
          "from": "photo",
          "detail": "A grey spatula is visible, partly under the bubble wrap."
        },
        {
          "from": "order",
          "detail": "One grey silicone spatula was ordered."
        }
      ],
      "notes": [],
      "unknown": false
    },
    "result": {
      "decision": "ask",
      "lines": [
        {
          "sku": "i0",
          "qty": 1,
          "issue": "missing"
        }
      ],
      "amount": 0,
      "maybe": 199,
      "rule": "",
      "late": false,
      "question": "Could you please check under the bubble wrap on the right of your photo? There seems to be a grey spatula there."
    }
  },
  "r12": {
    "ai": {
      "photo_shows": "A broken frosted bottle in a bowl, with glass pieces and some liquid. Its label reads Hyaluronic Acid Serum 30ml. A sleeve of cotton pads is next to it.",
      "wants": "refund",
      "agrees": "no",
      "decision": "ask",
      "policy_line": "If the message, the photo and the order do not agree on which item, how many, or what went wrong, ask one question first.",
      "question": "The bottle in your photo is labelled Hyaluronic Acid Serum. Is this the bottle we sent you in place of the Vitamin C serum?",
      "reason": "The broken bottle in the photo is not the serum in the order.",
      "lines": [
        {
          "sku": "i0",
          "qty": 1,
          "issue": "wrong"
        }
      ],
      "evidence": [
        {
          "from": "message",
          "detail": "The customer says the vitamin c serum came smashed."
        },
        {
          "from": "photo",
          "detail": "The broken bottle is labelled Hyaluronic Acid Serum 30ml."
        },
        {
          "from": "order",
          "detail": "The order has Vitamin C Serum 30ml and no hyaluronic acid serum."
        }
      ],
      "notes": [],
      "unknown": false
    },
    "result": {
      "decision": "ask",
      "lines": [
        {
          "sku": "i0",
          "qty": 1,
          "issue": "wrong"
        }
      ],
      "amount": 0,
      "maybe": 549,
      "rule": "",
      "late": false,
      "question": "The bottle in your photo is labelled Hyaluronic Acid Serum. Is this the bottle we sent you in place of the Vitamin C serum?"
    }
  },
  "r30": {
    "ai": {
      "photo_shows": "Eight small jars on a steel tray. In the front row two jars have broken rims, one has a crooked label but looks whole, and one is split down the side. The four at the back look whole.",
      "wants": "refund",
      "agrees": "no",
      "decision": "ask",
      "policy_line": "If the message, the photo and the order do not agree on which item, how many, or what went wrong, ask one question first.",
      "question": "We can see three broken jars in the photo. Is the jar with the crooked label broken too? If yes, could you send a close photo of it?",
      "reason": "The message says four broken jars, but the photo shows three.",
      "lines": [
        {
          "sku": "i0",
          "qty": 3,
          "issue": "broken"
        }
      ],
      "evidence": [
        {
          "from": "message",
          "detail": "The customer says 4 of the 8 jars are broken."
        },
        {
          "from": "photo",
          "detail": "Three jars look broken. One in the same row has a crooked label but whole glass."
        },
        {
          "from": "order",
          "detail": "Eight 100ml spice jars were ordered."
        }
      ],
      "notes": [],
      "unknown": false
    },
    "result": {
      "decision": "ask",
      "lines": [
        {
          "sku": "i0",
          "qty": 3,
          "issue": "broken"
        }
      ],
      "amount": 0,
      "maybe": 285,
      "rule": "",
      "late": false,
      "question": "We can see three broken jars in the photo. Is the jar with the crooked label broken too? If yes, could you send a close photo of it?"
    }
  }
};
