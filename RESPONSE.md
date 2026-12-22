# Requiring a response to AI suggestions before review

> "Users should be prevented from submitting for review until all AI suggestions have been actively reviewed and given a response."

**In short:** the request describes a solution. Behind it are two different problems: avoidable review rounds, and missing proof that suggestions were considered. Blocking submission may help with the first. The second only needs us to record what people do. I would record responses for everyone, and make blocking a setting that teams turn on, limited to the suggestions that matter.

## 1. Questions I would ask

**To the customer, about the problem**

1. Can you walk me through the last time a skipped suggestion caused trouble? What did it cost you?
2. Is the main goal fewer review rounds, proof for an audit, or both? If you could only have one, which?
3. If it's proof: who asks for it, what must it show, and how long must it be kept?

**To the customer, about the rule**

4. Does "all" include minor style suggestions, or only certain types?
5. What counts as a response? Is "dismiss" enough, or do you need a reason?
6. Who should be able to submit anyway, for example shortly before a deadline?
7. Should this apply to every team and content type, or only some?

**To internal stakeholders**

8. Reviewers: which issues that the AI had already flagged do you keep sending back?
9. Support and sales: is this one customer or a pattern? Has it been promised to anyone?
10. The AI team: how often are suggestions wrong, and do we know how severe each one is?
11. Legal or compliance: does a stored response, with a name and a reason, create any obligations?

Question 2 matters most. The answer decides whether we need to block anyone at all.

## 2. How I would learn more in the meantime

**Product data.** Useful comparisons, if we already track these events:

- How many suggestions are open at the moment of submission, by type and by team?
- Is content with open suggestions sent back more often than content without? This tests the main assumption behind the request.
- When content is sent back, is the reason something the AI had flagged?
- How often are suggestions dismissed, and which types? A type that is nearly always dismissed is probably noise, and forcing a response to it would only annoy people.

These comparisons show a link, not a cause: careful authors may both answer suggestions and write better drafts. Comparing drafts by the same author would help.

**A manual sample.** Read around 30 pieces of content that were sent back and note whether the AI had flagged the issue. This takes about a day and works even without good tracking.

**People.** Talk to two or three reviewers and a few authors at other customers. Ask customer success for similar requests, and support for complaints about suggestions.

**The product itself.** Submit something with 20 open suggestions. Is it even clear that they are there? People may be missing them rather than ignoring them, which is a cheaper problem to fix.

**What would change my mind**

| If we find                                   | Then                                      |
| -------------------------------------------- | ----------------------------------------- |
| Open suggestions rarely lead to extra rounds | Build the record only, without blocking   |
| Authors don't notice the suggestions         | Improve visibility first                  |
| Most suggestions of some type are wrong      | Fix or hide that type before requiring it |
| A few serious types cause most extra rounds  | Block on those types only                 |

## 3. Developer-ready ticket

### Let teams require a response to important AI suggestions before review

**Problem.** Authors can submit content while AI suggestions are unanswered. Reviewers then send back issues that were already flagged, and nobody can see afterwards whether a suggestion was considered.

**Goal.** Fewer review rounds caused by issues the AI had flagged, and a reliable record of how each suggestion was handled, without slowing down teams that don't need this.

**User story.** As a team admin, I want authors to respond to important suggestions before they submit, so that reviewers don't repeat what the AI already found.

#### Scope

1. **Respond.** Each suggestion can be _accepted_ or _dismissed_. A dismissal can include an optional reason.
2. **Record.** Every response is stored for all teams, whether or not they require one.
3. **Require.** A team setting, **off by default**: "Require a response before review". The admin chooses which suggestion types it covers.
4. **Submit anyway.** Admins can submit despite open suggestions, and must give a reason.

**Not included:** requirements per user or content type, exporting the record, changes to how suggestions are generated, and answering many suggestions at once (see open questions).

#### Acceptance criteria

**Submitting**

- Given the setting is off, submitting works as it does today.
- Given the setting is on and required suggestions are open, when the author submits, then submission is stopped, a message says how many are left, and a link leads to the first one.
- Given all required suggestions have a response, submitting works.
- Given only suggestions of types that aren't required are open, submitting works.
- Given an admin submits anyway and enters a reason, submitting works and the reason is recorded.
- The rule is enforced on the server, so the API can't be used to get around it.

**Suggestions that change**

- Given suggestions are still being generated, the author sees that and can wait or submit. Suggestions that arrive later don't pull the content back.
- Given the AI service fails or is unavailable, submitting is **not** blocked, and the record says that suggestions were unavailable.
- Given the flagged text was edited so the suggestion no longer applies, it closes by itself and is recorded as _outdated_, not as answered.
- Given new suggestions appear after an edit, only the new ones need a response.

**Record**

- Each entry stores the suggestion, its type, the response, the reason if given, who responded, when, and the content version.
- Entries can't be edited. Changing a response adds a new entry.
- Reviewers see the responses next to the content.

**Turning it on**

- Content that is already in review is not affected. Drafts follow the setting at the moment they are submitted.
- The message and responses work with a keyboard and a screen reader.

#### Measuring success

Record the state before launch, so there is something to compare with.

- **Main measure:** share of submissions sent back for an issue the AI had flagged.
- **Watch for harm:** time from first draft to submission, and abandoned drafts.
- **Watch for box-ticking:** dismissals within a few seconds of each other, and how often "submit anyway" is used. If these rise while extra rounds don't fall, the rule isn't working and we should reconsider it.

#### Rollout

Release the record first, for everyone. Then offer the setting to the requesting customer and one or two others behind a feature flag. Decide on wider release after comparing the measures above.

#### Assumptions

- _A1:_ Every suggestion has a stable ID and a type.
- _A2:_ All submissions go through one server endpoint.
- _A3:_ "Team admin" exists as a role.
- _A4:_ The customer accepts a dismissal without a reason as a response.
- _A5:_ Accepting a suggestion applies the change; the author can still edit it afterwards.

#### Open questions

| Question                                                  | Who can answer     | Needed before      |
| --------------------------------------------------------- | ------------------ | ------------------ |
| Is the goal fewer rounds, an audit record, or both?       | Customer           | Building _Require_ |
| Must a dismissal have a reason, at least for some types?  | Customer, legal    | Building _Respond_ |
| How long do we keep the record, and who can see it?       | Legal, security    | Releasing _Record_ |
| Which types should be required by default when turned on? | AI team, reviewers | Building _Require_ |
| Do we need "dismiss all", or does it defeat the purpose?  | Customer, design   | Wider release      |

#### Dependencies

- **AI team:** stable IDs, types, and a signal for "still generating" and "failed".
- **Design:** the stopped-submission message, the response controls and the setting.
- **Data:** events for responses, stopped submissions and "submit anyway".
- **Legal or security:** retention and access for the record.

#### Suggested split

1. Store responses, and show them to authors and reviewers. _Useful by itself; not blocked by the customer's answer._
2. Handle outdated, failed and still-generating suggestions.
3. Add the setting and enforce it on the server.
4. Add "submit anyway" with a reason.
5. Add measurement. _Start this together with step 1, so there is a baseline._
