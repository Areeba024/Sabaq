# Sabaq · Quran Tutor Match
A family describes what they want to learn, compares teachers and books a free 30-minute trial. The adult account manages the learners and messages.

## 01 · How the MERN app works
React draws the pages. Vite builds them. When I click Book, the browser sends a request to Express running on Node.js. The server checks my session, learner, teacher and time. Mongoose saves the booking in MongoDB. A unique index stops two people taking the same slot, even if they click together. Cancelling releases the slot and the learner’s trial with that teacher.

## 02 · How AI search works
MiniLM runs locally. It represents a search and each teacher’s description as lists of 384 numbers called embeddings. Cosine similarity measures how closely their meanings match. Sabaq adds points for preferences such as Urdu and evening lessons. Filters then remove teachers who cannot meet selected requirements. A match score measures fit, not teaching quality.

## 03 · How Noor answers
Noor checks for religious rulings first and refers recognised questions to a qualified scholar. It handles child registration directly. For tutor searches it uses the ranking system. For help it retrieves a relevant article and shows its title. Optional Ollama can rephrase the article. The learner must still confirm any booking through the app.

## 04 · How teacher screening works
A teacher submits a profile, phone, certificate and weekly times. The server checks the file type and size and looks for contact details in public text. The score gives 30 points for certificate and qualifications, 20 for experience, 25 for how relevant the teaching statement is, 15 for completeness and 10 for availability.

At 75 by default, applicants who meet every requirement can teach adults. Others wait for review with reasons. Only an admin who checks the certificate can enable child bookings. A valid file alone cannot prove a qualification. Each decision keeps its score breakdown.

## 05 · How n8n sends reminders
Booking changes create notification jobs. A worker checks every 30 seconds and queues reminders in the hour before a trial. It skips obsolete jobs and checks consent. In live mode it sends an authenticated request to n8n. The workflow tries WhatsApp through WAHA, then SMS on failure. Acceptance means the workflow accepted the request. Only the receiving device confirms delivery. Demo mode sends no phone messages.
