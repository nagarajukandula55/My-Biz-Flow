# AN Logistics partner service

Set `AN_LOGISTICS_URL` to the HTTPS origin of AN Logistics and `AN_LOGISTICS_INTEGRATION_KEY` to a random secret of at least 32 characters. Configure the same secret as `MY_BIZ_FLOW_INTEGRATION_KEY` on AN Logistics. Keep the key server-side in hosting secrets. Deploy the AN Logistics migration first. Use separate staging and production systems and keys.

An active partner owner opens Settings → Integrations → Manage AN Logistics, provides business and billing details and saved pickup and delivery locations, then requests activation. AN Logistics reviews and approves the service and commercial terms. The partner can then request bookings with package measurements and view status, tracking, documents, agreed terms and issued invoices. Invoices can be printed or saved as PDF. Status is refreshed when the page loads. Booking with DTDC remains manual.

Test two partner accounts, a pending and disabled connection, a booking retry, and access to documents before enabling production use. The connection does not charge a wallet or automatically book with DTDC.
