---
name: event-identity
description: replay guard identity and delivery retry
---
# A delivery receipt is not a business event

In the synthetic Replay Guard protocol, the identity of a webhook is the pair (producer, event ID), not the HTTP delivery ID. When that pair and its normalized payload are identical, retries produce one business event, never a second state change. Two different producers can legitimately reuse an event ID.

Example: sensor A sends event E7 version 1 three times with different delivery IDs. Record a single version 1. Sensor B's E7 is independent. Inspect the producer and event identity before drawing conclusions from a raw count of HTTP requests.
