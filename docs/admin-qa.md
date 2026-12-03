# Super Admin manual QA checklist

## Authentication
- [ ] Create the first Super Admin with `npm run create-super-admin`.
- [ ] Sign in with the correct password and confirmed TOTP code.
- [ ] Confirm a wrong TOTP code returns a generic login error.
- [ ] Confirm repeated wrong TOTP codes from the same IP are rate-limited.
- [ ] Confirm five failed password attempts lock the account for 15 minutes.
- [ ] Confirm idle/absolute session expiry and logout.
- [ ] Confirm a Super Admin without TOTP is redirected to account setup before reaching the panel.
- [ ] Save recovery codes during TOTP setup; use one once, then verify replay is rejected.
- [ ] Change the password, verify reuse is rejected, and log out other sessions.
- [ ] Confirm `/admin/**` and `/api/admin/**` reject unauthenticated requests.
- [ ] Deactivate an admin and confirm all existing sessions fail immediately.
- [ ] Confirm a Super Admin cannot demote/deactivate themselves or remove the last active Super Admin.

## Role access
- [ ] Super Admin can access users, settings, refunds, manual confirm, audit, and delete data.
- [ ] Admin can manage registrations, payments, enquiries, exports, and check-in.
- [ ] Admin cannot access settings, users, audit, refunds, or manual confirmation.
- [ ] Volunteer can access only check-in.
- [ ] Volunteer search masks mobile and email and exposes no documents or payments.

## Registration and capacity
- [ ] Force closed blocks direct `POST /api/registrations`.
- [ ] Maintenance mode blocks registration and payment creation.
- [ ] Category capacity rejects the next oversubscription attempt.
- [ ] Two simultaneous registrations cannot oversell the category.
- [ ] Expired holds free capacity through the Vercel cron.

## Payment replay and refunds
- [ ] Replay `payment.captured` does not duplicate confirmation or bib assignment.
- [ ] Replay `payment.failed` keeps the registration pending and marks the payment failed.
- [ ] Reconcile a 15-minute-old created payment after captured payment exists.
- [ ] Refund with an idempotent key and verify the amount/reference/reason.
- [ ] Confirm refund and manual confirmation use the shared confirmation dialog, require a reason, and manual confirmation requires an external reference.
- [ ] Replay `refund.processed` does not duplicate state changes.
- [ ] Confirm the bib remains reserved after refund, per the fixed policy.
- [ ] Manually confirm with a reason and payment reference; verify the audit entry.

## Exports
- [ ] Download registrations, family, T-shirt, enquiries, and newsletter CSVs.
- [ ] Download the bib/timing CSV and verify it includes runner and family bibs, wave, reporting time, and start time.
- [ ] Regenerate a confirmed registration's receipt PDF from the registration drawer; verify a reason is required and the action is audited.
- [ ] Confirm a volunteer receives 403 for all CSV exports and sees masked email/mobile in check-in.
- [ ] Export values beginning with `=`, `+`, `-`, and `@`; confirm spreadsheet formula injection is escaped.
- [ ] Confirm every export creates an audit entry.

## Email delivery
- [ ] With `MAIL_PROVIDER` unset, verify payments and registration actions still complete without email delivery.
- [ ] With Resend configured, verify payment confirmation, cancellation, refund, and admin resend emails.
- [ ] Repeat with SendGrid configured and confirm the branded HTML/text alternatives are delivered.
- [ ] Simulate a provider rejection/network failure; verify payment confirmation still succeeds, a request-ID log is written without recipient PII, and the drawer displays “Email failed.”
- [ ] Verify missing provider configuration is shown as not configured rather than blocking the action.

## Enquiries and newsletter
- [ ] Search and paginate enquiries within each type tab and filter by status.
- [ ] Assign an enquiry, save internal notes, and progress it from new to in progress, then resolved or spam.
- [ ] Confirm invalid status transitions are rejected and each successful change is audited.
- [ ] Confirm the reply action opens a prefilled email.
- [ ] Search newsletter subscribers and export the filtered CSV; confirm the export is audited.

## Check-in
- [ ] Search by bib, reference, name, or mobile.
- [ ] Confirm pending/cancelled registrations show a warning and direct API updates are rejected.
- [ ] Mark primary runner kit and check-in separately.
- [ ] Mark family-member kit and check-in separately.
- [ ] Confirm duplicate primary-runner and family-member actions are blocked and show the original actor and timestamp.
- [ ] Confirm QR scanning works when BarcodeDetector is available and manual search remains available otherwise.
- [ ] Inspect volunteer search and POST responses; confirm mobile/email are masked and no payment or document fields are returned.
- [ ] Verify slow-network retry and optimistic UI behavior.

## Privacy
- [ ] Super Admin can anonymise a runner and remove photo/ID proof files.
- [ ] Confirm runner-data deletion uses a confirmation dialog with a required reason.
- [ ] Confirm no PII remains in registration/address/emergency/family fields.
- [ ] Confirm family photos are removed.
- [ ] Confirm the anonymise action and reason are audit logged.
- [ ] Confirm payment records and runner/family bib numbers remain unchanged after anonymization.
- [ ] Set the ID-proof retention period in event settings and confirm shortening it requires a reason.
- [ ] Before eligibility, verify `/api/cron/delete-id-proofs` deletes nothing; after event day plus the configured retention period, verify it removes ID proofs and clears their stored paths.
- [ ] Confirm the cron rejects requests without `Authorization: Bearer CRON_SECRET`.

## Observability and admin pages
- [ ] Confirm API responses include an `x-request-id` header and server errors are structured without runner PII.
- [ ] Trigger an admin page error and verify the error boundary offers a reset action.
- [ ] Confirm unauthorized admin pages show the friendly 403 page and unknown admin URLs show the friendly 404 page inside the shell.
