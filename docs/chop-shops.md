# Active chop shops

Enter from the Waterfront district, Inventory or any garage vehicle panel, at `/chop-shop`.

## Player flow
- Travel to the shop district and choose a stored stolen vehicle.
- Review the entry fee and explicitly confirm permanent dismantling. The vehicle cannot be driven, refuelled or sold afterward. The non-refundable fee is paid once when joining, including queued jobs.
- Choose wheels, doors, battery or engine. Remove four highlighted fasteners, disconnect the fittings, then drag the part to the tray (or use the keyboard-accessible lift button).
- Remove the battery before the engine. Each group awards real tradable inventory goods: four wheels, two doors, one battery or one engine. Inventory capacity applies atomically; a full inventory never consumes an unclaimed part.
- Each removed group adds 4 personal district heat by default. Scrap the shell for 2 scrap metal. Scrapping early permanently loses attached parts.
- Progress survives reloads and pauses. Pausing immediately frees the bay; resuming joins the queue again without another fee. Five minutes without work automatically pauses the job. Merely viewing an active job does not retain its bay. Queue polling maintains presence; absent queued players also pause.

## Public business
- One public chop shop at the Waterfront serves everyone, with two shared bays and a FIFO queue. The city operates it before a player buys it; city entry defaults to $350.
- A player at the Waterfront can buy the business for $5,000. No garage is required. Ownership is exclusive, but access stays public and does not require the owner to be online.
- Owners set customer fees between $0 and $300 by default and receive fees automatically. Their own cars enter free and still use a shared bay.
- Each $4,000 upgrade adds two bays, to a maximum of six. The owner cannot close the shop or block customers.
- Buying preserves existing jobs, work progress, paid fees and queue order. Fees are snapshotted on entry; a changed quote requires review.
- Legacy private shops accept no new jobs or installations. Existing customers can finish their saved jobs before using the public workshop.

## Economy / security
Owner economy settings: `chop_public_price`, `chop_upgrade_cost`, `chop_city_fee`, `chop_max_fee`, `chop_heat_per_part`, `chop_idle_seconds`.

Migrations: `20260924220000_chop_shops.sql` and `20260925010000_public_chop_shop.sql`. Apply before deploying the UI. Private RLS-protected shop/job/request tables; authenticated RPCs validate ownership, season, location, custody, street activity and server-side fees. The existing transaction lock serializes bay allocation, sales, travel and rewards. Each tool step has a fresh server token and minimum 500ms delay. This verifies ordered progression, not proof of human input or anti-bot protection. Retried requests return their original receipt.

Salvaged parts can be traded/stored now. Vehicle repairs, condition-based rewards, buyer contracts and tool upgrades are future extensions, not included.

Validation: database integration suite `supabase/tests/chop_shops.sql` and `supabase/tests/public_chop_shop.sql`; browser suite `tests/e2e/chop-shop.spec.ts`.
