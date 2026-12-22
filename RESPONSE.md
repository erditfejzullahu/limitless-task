# Should writers have to answer every AI suggestion before review?

Let me start with an example. Anna writes an article. The AI tells her that one number has no source. She ignores it and submits. Ben reviews the article and sends it back because of that same number. Both of them lost time, and nobody can see that Anna was warned.

I understand why the customer wants to stop this. But "stop everyone until every suggestion is answered" is a solution, and I would first like to be sure about the problem. The three people I heard from each describe a different one:

| What they said                       | What I take from it                                                         |
| ------------------------------------ | --------------------------------------------------------------------------- |
| Users skip obvious suggestions       | This may cause extra reviews. We should check if it really does.            |
| We need a clearer audit trail        | This needs a record of what people did. It doesn't need a blocked button.   |
| A blanket rule will slow people down | I agree. With 20 small suggestions, many people would just click them away. |

**What I would do:** save every response, for every team. Then let each team decide if it wants to stop submissions, and only for the suggestions that matter.

I could be wrong about this, so the first two sections are about finding out.

## 1. Questions I would ask

**The customer**

1. **Can you tell me about the last time a skipped suggestion caused a problem?** A real case tells me more than a feature request.
2. **Do you want fewer reviews, proof for an audit, or both?** This is my most important question. If you only need proof, we may not have to stop anyone.
3. **What does "actively reviewed" mean to you?** Is clicking "dismiss" enough, or should people give a reason?
4. **Does "all" really mean all?** A missing source and a missing comma are not equally serious.
5. **What should happen when someone is in a hurry?** Somebody will have a deadline and one open suggestion.

**People in our company**

6. **Reviewers:** what do you send back most often, and had the AI already pointed it out?
7. **The AI team:** how often are the suggestions wrong? I don't want to force people to answer bad advice.
8. **Support and sales:** is this one customer, or do others ask for it too? Did we promise it to anyone?

## 2. How I would learn more without the customer

A week is enough to learn a lot. I would go in this order:

1. **Use the product myself.** I would submit something with open suggestions and see what happens. Maybe they are just easy to miss.
2. **Look at the data.** Is content with open suggestions sent back more often than other content? Which types of suggestions do people dismiss most?
3. **Read about 30 pieces of content that were sent back.** For each one, had the AI already found the problem? This also works if our data is poor.
4. **Talk to a few reviewers and writers.** Numbers show me what people do, but not why they do it.
5. **Search old support messages** for similar requests and for complaints about the suggestions.

I would be careful with the data. Careful writers may answer more suggestions _and_ write better texts, so one doesn't prove the other.

By the end of the week, I want to know which of these is true:

| If I find that…                                | Then I would…                                |
| ---------------------------------------------- | -------------------------------------------- |
| Skipped suggestions rarely cause extra reviews | Save the responses, but not stop anyone      |
| People don't notice the suggestions            | Make them easier to see first                |
| Many suggestions are wrong                     | Improve them before asking people to answer  |
| A few serious types cause most of the trouble  | Build the ticket below, for those types only |

## 3. Developer-ready ticket

### Let teams require a response to important AI suggestions

**Problem:** Writers can submit without looking at the AI suggestions. Reviewers then send back things the AI had already found, and there is no record of what the writer decided.

**User story:** As a team admin, I want writers to respond to important suggestions before they submit, so that reviewers don't have to point out the same things again.

**What to build**

1. **Respond:** a writer can accept or dismiss each suggestion. A reason is optional.
2. **Record:** we save who responded, when, to which suggestion, and what they chose. This is on for all teams, and reviewers can see it next to the content.
3. **Require:** a team setting, **off by default**. The admin chooses which types of suggestions need a response before submitting.
4. **Submit anyway:** an admin can skip the rule, but has to give a reason. We save that too.

**It is done when**

- With the setting off, submitting works exactly like today.
- With the setting on, an open required suggestion stops the submission. A message says how many are left and links to the first one.
- Other open suggestions never stop anyone.
- The server checks the rule, so nobody can get around it by skipping the button.
- If the writer edits the text, answered suggestions stay answered. Only new ones need a response. A suggestion that no longer fits closes by itself and is saved as "outdated".
- While the AI is still working, submitting waits for it. If the AI fails or needs more than 30 seconds, the writer can submit, and we save that this happened. Our problem should not stop their work.
- Turning the setting on doesn't affect content that is already in review.
- The buttons and messages work with a keyboard and a screen reader.

**Not in this ticket:** exporting the record, different rules per person, and a "dismiss all" button. The last one would make it too easy to skip everything.

**How we know it helps:** less content comes back for something the AI had already found. We measure this before and after. I would also watch how fast people dismiss suggestions. If they click through ten in five seconds, the rule only adds clicks, and we should rethink it.

**Assumptions** (please correct me if one is wrong)

- Every suggestion has an ID and a type.
- Every submission goes through our server.
- "Team admin" already exists as a role.
- The customer accepts "dismiss" without a reason as a response.
- 30 seconds is my guess, not a measured number.

**Open questions**

| Question                                        | Who can answer     | Needed for          |
| ----------------------------------------------- | ------------------ | ------------------- |
| Is the goal fewer reviews, proof, or both?      | Customer           | Starting _Require_  |
| Which types are important enough to require?    | AI team, reviewers | Starting _Require_  |
| Do some dismissals need a reason?               | Customer           | Finishing _Respond_ |
| How long do we keep the record? Who can see it? | Legal              | Releasing _Record_  |

**Dependencies**

- **AI team:** the type of each suggestion, and a signal for "still working" and "failed".
- **Design:** the message, the buttons and the setting.
- **Reviewers:** they need to pick a reason when they send content back. Without that, we can't measure if this helps.

**Where to start:** _Respond_ and _Record_. They are useful for every team and don't depend on the customer's answer about blocking. _Require_ and _Submit anyway_ come after that.
