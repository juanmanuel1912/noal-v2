# Feature: "Open to Invite" Signal + Direct/Targeted Invitations — Design Plan

## Context

Two related asks:
1. Make the existing "Open" badge on discover cards more visible, with catchier copy (e.g. "Open to invite you to dinner — it's free!") — straightforward, being handled separately.
2. Show people who DON'T currently have an open invitation in the discover feed too, visually distinguished ("off" state), where swiping right on them opens the create-invitation form pre-filled to invite that specific person (confirmed).

This second part requires real design decisions since it introduces a concept that doesn't exist yet: an invitation created FOR a specific person, rather than an open invitation anyone can request to join.

## Questions

### Question 1: Is a "direct invitation" private to that one person, or still open to everyone?

A) **Private/targeted** — once created, this invitation is visible ONLY to the specific person it was created for. It does NOT appear in the general discover feed for anyone else. The targeted person can Accept or Decline directly — no "4 requests, pick one" flow needed since there's only ever one possible participant.

B) **Still a normal open invitation** — creating it from a "let's invite this person" starting point just pre-fills the form, but the resulting invitation behaves exactly like any other (appears in everyone's discover feed, anyone can request to join, the original targeted person has no special priority).

X) Other (please describe after [Answer]: tag below)

[Answer]: A

### Question 2: Who shows up as "off" (available to be invited) in the discover feed?

A) Any onboarded user who currently has no open (AVAILABLE) invitation of their own AND no pending direct invitation already waiting on them — automatically, no opt-in required

B) Same as A, but only if the user has explicitly opted in via a profile setting ("Open to being invited") — protects users who don't want strangers creating invitations targeting them

X) Other (please describe after [Answer]: tag below)

[Answer]: B

### Question 3: Where does the combined feed live?

A) Same Discover swipe deck as today — it now mixes both open invitations (swipe right = request to join) AND "off" people (swipe right = open pre-filled create form) in one deck

B) Keep Discover as-is (open invitations only) and add a SEPARATE new tab/section for browsing "people open to being invited"

X) Other (please describe after [Answer]: tag below)

[Answer]: A

### Question 4: Where does the targeted person see/respond to a direct invitation?

A) A new "Direct Invites" section, separate from the existing "Requested" tab (since this is a fundamentally different flow — they didn't request anything, someone invited them directly)

B) Folded into the existing Invitations tab's "Requested" view, just with a visual distinction (e.g. a "Someone wants to invite you!" badge)

X) Other (please describe after [Answer]: tag below)

[Answer]: B