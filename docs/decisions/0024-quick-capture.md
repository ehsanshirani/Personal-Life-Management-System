# ADR 0024: Quick capture

- Status: Accepted
- Date: 2027-01-01

## Context

Opening the right form and filling in each field is slow for something that fits in one sentence, such as "I spent 2 million tomans on clothes". The sentences are Persian and personal, and a wrong guess about money must not be stored.

## Decision

- One sentence only fills in a form. Nothing is stored before the user has seen the usual form and saved it.
- The sentence is read by rules in `packages/shared/src/capture`, on the device. There is no AI and no request, so it costs nothing, works the same on the web and on the phone, and gives the same answer each time.
- The word lists are in the section `capture.words` of `fa.json`, and the names of months and weekdays come from the calendar. A new word needs no new code.
- An amount needs a currency or a scale, such as "thousand". A bare number counts only when it is large and written like an amount. Without a currency, toman is meant. "2 million and 500" leaves out the thousand, as in speech. "250 tomans" is said for 250 thousand, so an amount below 1000 tomans is left open: it stays in the title and the user enters it.
- A day without a year is the last such day for a transaction, because spending is recorded afterwards, and the next one for everything else. When the last one is more than half a year ago, the next one is meant: "instalment 30 Bahman" is then a payment to come and a task. After a word such as "bought", the day belongs to what was bought and stays in the title.
- An hour without a part of the day is between 7:00 and 18:59, or in the evening for a dinner or a party. "12 at night" is the start of the next day.
- An amount makes a transaction, unless the sentence is an instruction or names a future day without saying that the money was spent or received: that is a task. A time or a word such as "meeting" makes an event, and "note:" makes a note. Everything else is a task.
- The user can choose another kind, and the sentence is then read again as that kind. What the kind has no field for stays in the title, so nothing is lost silently.
- When in doubt, words stay in the title. A date that does not exist is not corrected. Two categories or accounts that fit equally well give none.
- The name of a category stays in the title, because it is often the only word that is left.

## Consequences

- The reader knows only the forms it was given. Free language is understood in part, and the line under the field shows what was understood.
- An amount in a currency that the chosen account does not have is not copied to the form, and the user is told.
- Ranges, recurrence, and reminders in the sentence are not read. They stay in the title, and the user sets them in the form.
