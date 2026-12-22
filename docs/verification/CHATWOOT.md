# Chatwoot local verification • 22 December 2026

**PARTIALLY VERIFIED.** Visitor submission was confirmed. Receipt of a public agent reply remains pending.

- Chrome opened Sabaq with an isolated MongoDB instance, selected Ask Noor and then Talk to support. The real local website inbox and widget SDK were used.
- The home page and SDK returned HTTP 200. Sidekiq had a current Redis heartbeat.
- The widget loaded with HTTP 200 after earlier failed page loads. Its visitor POST returned 200 and the submitted text appeared in the widget. A read-only marker count confirmed exactly one matching saved test message. Only page requests were retried.

## Stability caveat

During concurrent regression tests, PostgreSQL briefly reported recovery mode and the widget returned HTTP 500. Rails logged database and Redis connection problems and Rack request timeouts. PostgreSQL subsequently reported ready, the containers were healthy or running and the live widget test proceeded. Near-full Docker swap coincided with these failures. The cause of recovery was not independently established. Recheck host capacity before sustained use. The separate offline support form passed the automated suite. No private inbox contents or credentials are included here.
