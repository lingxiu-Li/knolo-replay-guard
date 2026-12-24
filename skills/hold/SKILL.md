---
name: event-hold
description: replay guard false success and manual reconciliation
---
# Separate confirmed state from next action

Return one of READY (all known unique events are valid and contiguous), PENDING (a missing sequence prevents confirmation of later states), or HOLD (a conflicting identity, sequence collision, or invalid state transition). Include the exact confirmed version, state, and reason. READY only describes the supplied records; it does not prove that no unseen events exist or authorize dispatch.

Example: a verified receipt for a rule about terminal states proves the rule was retrieved, but it does not establish that a physical parcel was delivered.
