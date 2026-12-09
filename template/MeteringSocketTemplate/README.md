English | [简体中文](README_zh.md)

## Single-circuit Metering Socket Panel Template

A Ray miniapp panel template for single-circuit metering sockets, covering home control,
electricity statistics, runtime tracking, budgeting, electricity cost settings, device logs
and energy data cleanup.

## 1. Instructions

Before using this template, you should have a basic understanding of the Ray framework.
See the [Ray development documentation](https://developer.tuya.com/en/miniapp/develop/ray/guide/overview).

## 2. Quick start

Run `yarn install --frozen-lockfile` and `yarn build` from the project root.
To create an IDE package, open the project root and keep `miniprogramRoot` pointed at
`dist/tuya`. The packer needs the Ray project configuration to bundle the chart render script.

[Use Ray to develop a universal panel](https://developer.tuya.com/en/miniapp-codelabs/codelabs/panelmore-guide/index.html#0)

## 3. Scope

- Target product: single-circuit metering socket. See `src/devices/schema.ts` for the reference DP schema.
- Entry points in this template are rendered by the runtime DP schema: missing DPs are
  hidden automatically; factory-calibration DPs never appear in the UI.
- Group devices: summary cards and timer entries are hidden; settings and the bottom
  switch remain available.

## 4. Capability dependency

- TTT dependency
  - BaseKit: 3.0.6
  - MiniKit: 3.0.0
  - DeviceKit: 3.0.0
  - BizKit: 3.0.1
  - HomeKit: 3.0.2
  - baseversion: 2.30.1
- npm dependency
  - Ray and Ray CLI 1.7.86, SmartUI 2.13.7
  - `@tuya-miniapp/cloud-api@1.3.0` (energy billing, budgets, currency, peak-valley price,
    device logs, data cleanup)
  - `@ray-js/charts-library@^0.0.3` (statistics charts)
- Cloud API authorization: before deploying, authorize the cloud capabilities above for
  your miniapp in the [miniapp developer platform](https://platform.tuya.com/miniapp/)
  (Develop settings -> Cloud capabilities). Energy statistics additionally requires the
  electricity-statistics advanced capability enabled for the product on the IoT platform.
- Function page dependency
  - Device detail function page: `settings`
  - Electrician timer function page: `ElectricianTimer`
    (must stay registered, otherwise the home timer entries cannot open)

### Build-tool dependency exceptions

The lockfile retains three transitive prereleases. Keep the versions requested by
their upstream packages to preserve build-tool compatibility.

| Locked dependency          | Upstream use                                                               |
| -------------------------- | -------------------------------------------------------------------------- |
| `gensync@1.0.0-beta.2`     | Babel core build orchestration. The upstream package has no stable release |
| `@polka/url@1.0.0-next.29` | `sirv` URL parsing for Ray's bundle analyzer                               |
| `resolve@2.0.0-next.5`     | Module resolution for the React ESLint plugin                              |

These packages support building and linting. Review the lockfile when the tools
adopt stable replacements.

## 5. Panel functions

- Home: top bar, usage / cost / runtime summary cards (tap to navigate), central power
  switch, countdown tip, timer / countdown / settings entries, bottom switch.
- Statistics: real-time current / power / voltage, usage and cost history charts with
  day / week / month / year granularity (cost does not support day), entries to budget
  and cost settings.
- Runtime: today, last 7 complete days, last 30 complete days (history ranges never
  include today).
- Budgets: daily / weekly / monthly usage and cost budgets with source validation and
  batch save.
- Cost settings: currency unit (preset list + up to 5 custom units stored as device
  properties), peak-valley price (up to 5 periods, overnight overlap detection), cost
  budget.
- Settings: power-on status, indicator light mode, child lock, overcharge protection,
  DP logs (30 per page, newest first), energy data cleanup with double confirmation.

## 6. Feature implementation

| Feature                                   | Source entry                                                                                                                                                                                    |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Power switch and optional device controls | [Home](src/pages/home/index.tsx), [settings](src/pages/setting/index.tsx) and the [DP schema](src/devices/schema.ts)                                                                            |
| Usage and electricity cost history        | [Statistics page](src/pages/statistic/index.tsx) and [period and chart helpers](src/utils/statistics.ts)                                                                                        |
| Runtime                                   | [Runtime page](src/pages/runtime/index.tsx) and [runtime API adapter](src/api/runtime.ts)                                                                                                       |
| Currency, price and budgets               | [Currency](src/pages/eleCostCurrency/index.tsx), [price](src/pages/eleCostPrice/index.tsx), [usage budget](src/pages/eleUsageWarn/index.tsx) and [cost budget](src/pages/eleCostWarn/index.tsx) |
| Logs, cleanup and timer                   | [Log API adapter](src/api/logs.ts), [settings](src/pages/setting/index.tsx) and [function page registration](src/global.config.ts)                                                              |

The cloud SDK supplies the energy billing operations. DP logs use Highway. The SDK
version required by this template still uses ATOP for energy billing. Check the
transport and target project authorization before using those features in an external template.

## 7. Known behaviors and limits

- Free device logs cover roughly the last 7 days; the actual range depends on the
  authorization and data of the target project.
- Budget alerts are triggered by the cloud: this template only reads and writes the
  thresholds. Verify the push behavior on a real device.
- Runtime values are converted from minutes to hours as the reference does; verify the
  actual unit returned by the target project on a real device.
- Energy data cleanup is irreversible and clears usage / cost history.

## 8. UI component policy

All interactive controls use SmartUI (Icon, Button, Cell, Field, Dialog, Popup, Switch,
Tabs, SwipeCell, Loading, Empty, PickerView). Documented exceptions:

- Central power switch on the home page: custom 320rpx/280rpx rounded square, same as
  the reference product (no SmartUI equivalent).
- Ray basic layout components (View / Text / Image / ScrollView).
- Statistics charts rendered by `@ray-js/charts-library` (EleChartCard).
- Icons: inline SVG data URIs (`src/res/svgIcons.ts`) rendered by SmartUI Icon in mask
  mode; colors are controlled by the `color` property with CSS variables.

## 9. Problem feedback

If you have any questions, please visit the link and submit feedback: https://tuyaos.com/viewforum.php?f=37

## 10. License

[License details](LICENSE)

## 11. Changelog

### [1.3.0] - 2026-09-17

- Migrate the full feature set from the reference metering-socket product: home,
  statistics, runtime, budgets, cost settings, settings, DP logs and data cleanup.
- Cloud APIs migrated to the public `@tuya-miniapp/cloud-api` package.
- Dark/light theme follows the platform (`:root[theme]` + CSS variables), no JS theme
  state; page background uses `--app-B1`.
- Remove redux, dpKit, sub-UI asset adaptation and unused scaffold code.
