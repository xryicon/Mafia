# Woodcutting

Visit Skills → Woodcutting, or Mines & Quarries → Enter the woodland. Travel must finish before buying an axe or chopping; custody and pending street actions block work.

Buy a basic axe for $100. It becomes dedicated seasonal woodcutting equipment (not an inventory utility-slot item). Steel and Forester upgrades cost $500 and $1,500 at levels 5 and 10. Axes deal 1, 2 or 3 damage per swing; good timing adds one damage.

| Tree | Level | Strength | Logs | XP | Regrowth |
|---|---:|---:|---:|---:|---:|
| Pine | 1 | 6 | 2 | 20 | 30 seconds |
| Oak | 5 | 10 | 3 | 45 | 60 seconds |
| Ash | 10 | 14 | 4 | 80 | 90 seconds |

Trees are personal, with progress and cooldowns stored per season. Swing tokens rotate; server time enforces an 800 ms minimum and a 2.4-second repeating timing cycle (bonus at 0.9–1.5 seconds). Timing reflects server arrival and can be affected by latency; this is not bot detection.

Felling atomically awards carried logs and an immutable Woodcutting XP entry. Insufficient inventory capacity rolls back the complete swing. Retry receipts prevent duplicate charges, logs and XP. Rewards are never accepted from the browser.

Logs can be traded and stored using the existing item systems. No new crafting recipes are included. Owner → Skills can adjust the Woodcutting level curve without removing earned XP; level cap is 20. Rewards and axe prices are currently defined in the migration, not owner-editable controls.

Apply the woodcutting migration before deploying this UI. Database verification: `supabase/tests/woodcutting.sql`. Browser verification: `tests/e2e/woodcutting.spec.ts` plus the Skills suite.
