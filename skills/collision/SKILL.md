---
name: event-collision
description: replay guard conflicting payload identity collision
---
# A conflicting event is a hold

The same producer plus event ID with divergent normalized payload is an identity collision, not a correction or harmless retry. Quarantine affected entities rather than picking one payload based on arrival order. Two distinct event IDs at the same producer/entity/version are a sequence collision, even if their states agree.

Example: producer P sends E17 with parcel X version 2 IN_TRANSIT, then E17 with parcel Y version 2 DELIVERED. Hold both X and Y; neither payload has privileged precedence. Ask for an authoritative corrected record.
