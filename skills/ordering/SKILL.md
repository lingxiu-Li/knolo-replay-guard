---
name: event-ordering
description: replay guard sequence gap and out of order handling
---
# Sequence gaps are pending, not false successes

Events are sequenced per producer and entity starting at 1. Receiving version 3 before version 2 does not justify manufacturing version 2. Verify identities and detect collisions, then apply only the contiguous valid prefix from version 1. Unseen later versions stay pending. Never use arrival time as a substitute for the version.

Example: a fictional parcel has version 1 PACKED and 3 DELIVERED. Version 2 is absent. Report PACKED as the last confirmed state and identify version 2 as missing; do not report DELIVERED.
