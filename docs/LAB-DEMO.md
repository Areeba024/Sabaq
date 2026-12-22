# Sabaq lab walkthrough

See [the one-page viva sheet](VIVA.md) for the architecture and AI explanation.

## Five-minute sequence

1. Open the design system from the footer. Change Emerald to Indigo and open Courses. Show how the same controls adopt the new palette. Return to the design page and replay the intro. The eyes appear once per tab and can be skipped. Reduced motion bypasses them.
2. Swipe the course shelf. Switch to the parent demo under Log in. Return home and search for “A gentle female Tajweed teacher for my child in Urdu in the evening”. Explain that MiniLM compares meaning and that the ranking also rewards concrete preferences.
3. Open Aisha Rahman, save her and book an available trial using the adult profile, Amina Khan. Point out the PKT time and preparation tip. Send a short message about arranging a meeting link. Open My classes and reschedule. Explain that Aisha is an unverified demo profile, so Rayyan cannot book another lesson with her. Open Progress to show the historical demo lesson. Use a different teacher if Amina already used her trial.
4. Log out, then use the Tutor button to enter Aisha’s account. Check the message and calendar. Modify future availability. Attendance controls appear once a lesson starts.
5. Log in as Admin. Check teaching style against course descriptions in People. This is a suggestion for a human reviewer. Show the booking counts, notification states, and Noor’s knowledge base. Add a help article and ask a matching question. Try “Trial fees” and “Find a Tajweed tutor” in Noor. To demonstrate confirmation in chat, use a parent account.
6. For the external demo, use only consented test accounts and complete INTEGRATIONS.md first. Demo mode never sends phone notifications. Verify real delivery on the receiving device, show the n8n execution and a Chatwoot conversation, and hide credentials.

## Presentation questions

**What problem does the app solve?** A family needs a human teacher who can listen, correct pronunciation and build a relationship. Sabaq delegates repetitive discovery, preparation and reminders to software. Parents choose the teacher, tutors give feedback and admins make approval decisions. Show the double-booking test to explain why the booking database controls availability.

**Who is it for?** Parents in Islamabad and Rawalpindi, adult learners, individual Quran teachers and small academies. The first version supports online trials with PKR prices and Pakistan time.

**Who would pay?** Our hypothesis is that independent tutors or academies may pay for qualified leads and scheduling. Families try the service for free. The current product collects no fees. Demonstration profiles are fictional.

**What counts as proof?** Ask real parents to complete a trial search and willing tutors to post genuine availability. With consent, record anonymised results in validation.csv. Track completed bookings, attendance and whether a tutor commits to a pilot at a stated price. Report the actual counts, including refusals. Do not present expressions of interest as purchases.

## Questions to practise

- Why do we use vector search alongside exact filters? Meaning helps match learning style. Availability and language can be strict requirements.
- How do two simultaneous requests behave? MongoDB unique indexes allow one active reservation. The other client receives HTTP 409 and can select another time.
- What if WhatsApp fails? The n8n workflow can try SMS. The app reports failed or uncertain attempts to admins. No consent means no delivery.
- What if a user asks Noor for a religious ruling? The assistant defers to a qualified scholar. The knowledge base is intended for platform support.
