---
name: event-replay
description: replay guard deterministic valid state transitions
---
# Replay the prefix and validate transition rules

The invented state machine is PACKED → IN_TRANSIT → DELIVERED, with CANCELLED allowed from PACKED or IN_TRANSIT. DELIVERED and CANCELLED are terminal. Version 1 must be PACKED. Process an entity's unique ordered events; an invalid transition causes HOLD at that version and later versions are not applied.

Example: version 1 PACKED, version 2 CANCELLED, version 3 DELIVERED is not an ordinary delivery. Last confirmed state is CANCELLED and version 3 requires review. Do not send an external action based on an invalid transition.
