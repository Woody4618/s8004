/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/counter.json`.
 */
export type Counter = {
  "address": "H3HS3NsQe2fgWqSnyF1NcFmB6yaBu7ZVZ2YYN5QdNpHn",
  "metadata": {
    "name": "counter",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Created with Anchor"
  },
  "instructions": [
    {
      "name": "acceptReceipt",
      "docs": [
        "Agent accepts the receipt"
      ],
      "discriminator": [
        200,
        139,
        228,
        2,
        147,
        139,
        32,
        169
      ],
      "accounts": [
        {
          "name": "agentOwner",
          "docs": [
            "The agent owner must sign to accept"
          ],
          "signer": true
        },
        {
          "name": "agent",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  103,
                  101,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "agentOwner"
              }
            ]
          },
          "relations": [
            "receipt"
          ]
        },
        {
          "name": "receipt",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  99,
                  101,
                  105,
                  112,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "receipt.agent",
                "account": "receipt"
              },
              {
                "kind": "account",
                "path": "receipt.caller",
                "account": "receipt"
              },
              {
                "kind": "account",
                "path": "receipt.receipt_id",
                "account": "receipt"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "closeAgent",
      "docs": [
        "Close agent account (owner only)"
      ],
      "discriminator": [
        52,
        185,
        104,
        145,
        157,
        30,
        87,
        237
      ],
      "accounts": [
        {
          "name": "owner",
          "writable": true,
          "signer": true,
          "relations": [
            "agent"
          ]
        },
        {
          "name": "agent",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  103,
                  101,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "createReceipt",
      "docs": [
        "Create a receipt for work done by an agent",
        "Cost is split 50/50 between caller and agent"
      ],
      "discriminator": [
        187,
        57,
        104,
        13,
        15,
        1,
        219,
        99
      ],
      "accounts": [
        {
          "name": "caller",
          "writable": true,
          "signer": true
        },
        {
          "name": "agent",
          "docs": [
            "The agent account"
          ],
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  103,
                  101,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "agent.owner",
                "account": "agent"
              }
            ]
          }
        },
        {
          "name": "agentOwner",
          "docs": [
            "Agent owner pays half the cost"
          ],
          "writable": true
        },
        {
          "name": "receipt",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  99,
                  101,
                  105,
                  112,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "agent"
              },
              {
                "kind": "account",
                "path": "caller"
              },
              {
                "kind": "arg",
                "path": "receiptId"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "receiptId",
          "type": "u64"
        },
        {
          "name": "taskDescription",
          "type": "string"
        }
      ]
    },
    {
      "name": "rateAndCloseReceipt",
      "docs": [
        "Caller rates the receipt and closes it",
        "Agent's rating is updated and costs are refunded 50/50"
      ],
      "discriminator": [
        133,
        153,
        24,
        217,
        33,
        233,
        24,
        160
      ],
      "accounts": [
        {
          "name": "caller",
          "docs": [
            "The caller who created the receipt must sign to rate"
          ],
          "writable": true,
          "signer": true,
          "relations": [
            "receipt"
          ]
        },
        {
          "name": "agent",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  103,
                  101,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "agent.owner",
                "account": "agent"
              }
            ]
          },
          "relations": [
            "receipt"
          ]
        },
        {
          "name": "agentOwner",
          "docs": [
            "Agent owner receives half the refund"
          ],
          "writable": true
        },
        {
          "name": "receipt",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  99,
                  101,
                  105,
                  112,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "receipt.agent",
                "account": "receipt"
              },
              {
                "kind": "account",
                "path": "receipt.caller",
                "account": "receipt"
              },
              {
                "kind": "account",
                "path": "receipt.receipt_id",
                "account": "receipt"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "isPositive",
          "type": "bool"
        }
      ]
    },
    {
      "name": "registerAgent",
      "docs": [
        "Register a new agent with JSON data and initial rating"
      ],
      "discriminator": [
        135,
        157,
        66,
        195,
        2,
        113,
        175,
        30
      ],
      "accounts": [
        {
          "name": "owner",
          "writable": true,
          "signer": true
        },
        {
          "name": "agent",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  103,
                  101,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "agentData",
          "type": "string"
        }
      ]
    },
    {
      "name": "updateAgentData",
      "docs": [
        "Update agent data"
      ],
      "discriminator": [
        149,
        222,
        74,
        81,
        68,
        52,
        113,
        197
      ],
      "accounts": [
        {
          "name": "owner",
          "writable": true,
          "signer": true,
          "relations": [
            "agent"
          ]
        },
        {
          "name": "agent",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  97,
                  103,
                  101,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "owner"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "newAgentData",
          "type": "string"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "agent",
      "discriminator": [
        47,
        166,
        112,
        147,
        155,
        197,
        86,
        7
      ]
    },
    {
      "name": "receipt",
      "discriminator": [
        39,
        154,
        73,
        106,
        80,
        102,
        145,
        153
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "invalidReceiptStatus",
      "msg": "Invalid receipt status for this operation"
    },
    {
      "code": 6001,
      "name": "receiptNotAccepted",
      "msg": "Receipt must be accepted before rating"
    },
    {
      "code": 6002,
      "name": "unauthorized",
      "msg": "Unauthorized action"
    }
  ],
  "types": [
    {
      "name": "agent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "agentData",
            "type": "string"
          },
          {
            "name": "rating",
            "type": "i64"
          },
          {
            "name": "totalReceipts",
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "receipt",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "agent",
            "type": "pubkey"
          },
          {
            "name": "caller",
            "type": "pubkey"
          },
          {
            "name": "taskDescription",
            "type": "string"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "receiptStatus"
              }
            }
          },
          {
            "name": "rating",
            "type": {
              "option": "bool"
            }
          },
          {
            "name": "receiptId",
            "type": "u64"
          },
          {
            "name": "createdAt",
            "type": "i64"
          },
          {
            "name": "acceptedAt",
            "type": {
              "option": "i64"
            }
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "receiptStatus",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "pending"
          },
          {
            "name": "accepted"
          }
        ]
      }
    }
  ]
};
