# Replay Guard — verified rules for unreliable webhook deliveries

A fictional parcel system sees the same request three times, a later version before a missing one, and a cancelled shipment suddenly reported delivered. Counting requests or trusting the last received state produces a plausible but wrong answer. Replay Guard gives a local agent six retrievable rules and a deterministic calculator that distinguishes READY / PENDING / HOLD. It never calls an external service or performs dispatch.

## 30-second reviewer lab

Download [review.html](review.html) and open it in a modern browser, without installing anything. The initial scenario deliberately presents v3 before v2. Compare the last arrival with the confirmed prefix, then click **Next event** to recover the valid sequence. Try a late duplicate, cross-entity event ID collision and an invalid terminal transition. Reset and Run all are real actions on the same `replay.mjs` logic, not scripted answers. The embedded exact Knowledge Image has a browser SHA-256 check; that check is intentionally distinct from CLI receipt replay.

`node review/build.mjs --check` confirms the generated single HTML file exactly matches the source engine, preset data, template and original pinned proof. All content is local and synthetic. No network, no login, no dispatch.

## Reproduce

Requirements: Node 22+ and Python 3.9+. Linux has been tested. The verification runner uses the installed packages’ JavaScript entrypoints instead of platform-specific shell shims. See the [reproduction workflow](.github/workflows/reproduce.yml) and actual [Actions results](https://github.com/lingxiu-Li/knolo-replay-guard/actions) for Windows and macOS status; configuring a matrix is not evidence of passing it. Dependencies are pinned to the versions named in Knolo challenge #294. Install once, with no lifecycle scripts:

```sh
npm ci --ignore-scripts --no-audit --no-fund
node --test replay.test.mjs review/scenarios.test.mjs
node review/build.mjs --check
python verify_saved.py
node cli.mjs examples/arrival.json
python verify_pack.py rebuilt-proof
```

The sample has two identity-collision entities held, one gap pending at PACKED, one correctly ordered delivery ready, and one terminal transition held at CANCELLED. It deliberately puts later events first and retransmits a duplicate. The identity key is (producer,eventId); only the five modeled fields are normalized. Different IDs at one sequence version are treated as corrupt, even if the states agree. A collision conservatively prevents asserting any state for the whole affected entity. With no identity or sequence collision, only a contiguous valid prefix is confirmed. No estimate is substituted for a missing event. Empty input returns no entities.

## Evidence

`skills/` has six original knowledge cards, `replay.mjs` is the pure decision function, `replay.test.mjs` tests model behavior, and `examples/` contains a synthetic input and output. The verification runner uses an isolated home, the official Box and MCP package binaries, copies an export to a separate mount, and runs six targeted searches; it verifies and cites each real receipt with CLI. An unmatched search must return no hits, and verifying a corrupted copy must fail.

```sh
node_modules/.bin/knolo receipt verify fresh-proof/ordering.receipt.json --pack fresh-proof/skills.v5
node_modules/.bin/knolo receipt cite fresh-proof/ordering.receipt.json --pack fresh-proof/skills.v5
```

The saved `fresh-proof/pin.json` contains the actual image pin; `fresh-proof/verification.json` contains six real verification and citation results. Test coverage includes eight focused scenarios and 15,360 enumerated valid/gap/invalid stream cases (the enumeration includes repeats), checked against a separate sequential state oracle. No production claims are made. All inputs are fictional, and no private logs, secrets, or real customer data are included. Query receipts demonstrate the pinned rule retrieval; they do **not** demonstrate a shipment physically moved, a production webhook was authenticated, or a business action was authorized.

The sample does not model provider-specific signature verification, durable transactional storage, concurrent writers, or eventual missing-event resolution. Production use requires the provider's actual specifications and idempotent effects.

Based on documented Knolo pack and receipt standards: https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md and https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md. Original synthetic content, code, and tests generated and tested with ChatGPT assistance. No human independent testing is claimed.

## License and authorship

Apache-2.0, see [LICENSE](LICENSE). This standalone submission was created and tested using ChatGPT with the account owner’s authorization; the work and examples are original to this entry.
