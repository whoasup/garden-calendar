# Garden Calendar · s11–s15


See the [s11 architecture decisions](../openspec/changes/s11-account-isolation/design.md) and [six required acceptance gates](S11-ACCEPTANCE.md).
Draft for review. The current release supports one owner, a private Wiki, 16 catalog species and a Moscow-day watering journal. See [release evidence](RELEASE.md) for outstanding manual checks. Existing changes remain open for explicit acceptance.

## Delivery order

- [s11-account-isolation](../openspec/changes/s11-account-isolation/proposal.md) — Allow independent users to join a server with separate private gardens.
- [s12-garden-membership](../openspec/changes/s12-garden-membership/proposal.md) — Let users care for multiple gardens together while keeping their personal gardens independent.
- [s13-care-workspace](../openspec/changes/s13-care-workspace/proposal.md) — Give each user a daily view of care across gardens, even with intermittent connectivity.
- [s14-garden-showcase](../openspec/changes/s14-garden-showcase/proposal.md) — Let owners show selected plants to other accounts on the same server.
- [s15-knowledge-notifications](../openspec/changes/s15-knowledge-notifications/proposal.md) — Share care experience across the server and deliver actionable reminders through channels chosen by each user.

## Proposed garden permissions

| Role | Read | Complete care | Edit plants and comment | Assign and manage members | Publish or delete garden |
|---|---|---|---|---|---|
| Owner | Yes | Yes | Yes | Yes | Yes |
| Garden admin | Yes | Yes | Yes | Yes | No |
| Member | Yes | Yes | Yes | No | No |
| Temporary helper | Yes | Yes | No | No | No |
| Viewer | Yes | No | No | No | No |

Server administration grants no garden membership. Garden admins cannot change ownership. Registration and garden invitations require separate consent. Accepting a garden invitation is optional.

## Release decisions

Use the order above for acceptance. Start s11 on an empty database. There are no deployed instances. No import of pre-s11 data or compatibility with old schemas, API contracts or URLs is required. Verify isolation with fresh accounts before release. Introduce the garden switcher in s12, then the responsive shell in s13. Preserve EN/RU, Catppuccin Latte and Mocha, private SSR and one-tap watering. Test account switching and revoked access at every stage. Offline revocation takes effect on reconnect. Validate restore with media on both storage backends in s14.

Proposed defaults for review include operator bootstrap, local storage, authenticated showcases, one-off and fixed-interval procedures. Split s15 into article publishing, inbox, then optional channels. Push and Telegram involve external providers even though community access stays local. Keep message previews generic by default.

Defer federation, trading, social feeds, growth journals, seasonal scheduling, automated recommendations, offline editing and full media galleries. Existing manual acceptance gaps remain tracked in [progress](progress.md).
