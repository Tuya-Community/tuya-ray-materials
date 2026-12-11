# Single-connector EV charger panel template

[简体中文](README_zh.md)

This Ray and TypeScript template provides charging controls, live metering, charging schedules, history, and device settings for a single-connector EV charger. Available features depend on the linked product, device reports, and account permissions.

## Before you begin

- Use a single-connector charger product that matches the hardware and firmware. Check the relevant data points (DPs), including their codes, types, ranges, and units.
- Use a Tuya developer account with access to the product and panel miniapp, and install Tuya MiniApp IDE. [Panel miniapp guide](https://developer.tuya.com/en/miniapp/develop/ray/guide/start/quick-start)
- Use a virtual device to preview the layout. Use a physical charger to verify start and stop, live readings, and schedule execution.

## Quick start

1. Create a compatible single-connector charger product on the Tuya Developer Platform and note its product ID (PID). Create a panel miniapp.
2. In Tuya MiniApp IDE, select the single-connector EV charger template if available, or import this directory if you already have the source. Link your panel miniapp and product.
3. Open **Plugins → Panel Tools**, select a device for the linked product, and open its panel. Confirm that the home screen displays the device name and charging status.

To build from the command line, run these commands from the project directory. The build output is in `dist/tuya`.

```sh
yarn install --frozen-lockfile
yarn build
```

## Capability dependencies

| Capability | Requirements |
| --- | --- |
| Charging control and live metering | The product defines the relevant DPs and the device reports its state and supported readings. Control depends on device connectivity, charging conditions, and account permissions. |
| Charging schedules | The product exposes `smart_charger_switch` and `smart_schedule`, and the device reports its schedule data. A device administrator can manage schedules while the charger is idle, with smart charging enabled and plug-and-charge disabled. Check the schedule format and capacity against the firmware. |
| Charging history and statistics | The template pins `@tuya-miniapp/cloud-api@1.7.3`. Grant the panel miniapp access to the relevant cloud capabilities under **Development Settings → Cloud Capabilities**, and enable charging records for the test device. |

## Panel features

- **Charger** shows connection and charging status, start and stop controls, and readings reported by the device.
- **Schedule** shows the current plans and lets eligible users edit plans and time slots.
- **History** shows charging records and statistics. After a test session ends and its record appears, check the start time, end time, and energy.
- **Settings** shows supported options such as charge limits, delayed charging, plug-and-charge, and IC card management.

## Implementation

| Area | Where to start |
| --- | --- |
| Homepage and device model | The [home page](src/pages/home/index.tsx) decides which tabs to show. See the [device model](src/devices/index.ts) and [DP codes](src/config/dpCodes.ts) for the product capabilities used by the panel. |
| Charging control and live metering | The [start control](src/pages/stations/Preparing/SwitchTip.tsx) sends the start request. The [charging view](src/pages/stations/Charing/index.tsx) shows live readings and provides the stop control. Confirm state changes against reports from the charger. |
| Charging schedules | The [schedule page](src/pages/schedule/index.tsx) displays plans. [Schedule parsing and encoding](src/hooks/scheduleProtocol.ts) handles the device's schedule format. Verify the saved plan and execution at the scheduled time. |
| Charging history and statistics | [History](src/pages/history/index.tsx) uses [charging record queries](src/api/chargingRecords.ts) based on `getChargePileRecordList`. The panel displays energy using the scale and unit defined for the product. [Statistics](src/pages/history/Statistics.tsx) uses `getChargePileStatistics`. |
| Device settings and translations | [Settings](src/pages/setting/index.tsx) selects options supported by the product. Edit the [English](src/i18n/en.ts) or [Chinese](src/i18n/zh.ts) UI strings. |

## Feedback

When contacting Tuya support about an integration issue, include your template version, IDE version, and steps to reproduce it. [Service and Support](https://developer.tuya.com/en/docs/iot/troubleshooting?id=K9258orwg9heh)

## Changelog

- **0.0.1** introduces the single-connector panel with charging controls, live metering, schedules, history, statistics, and device settings.

## License

This template is licensed under the [MIT License](LICENSE).

See [third-party notices](THIRD_PARTY_NOTICES.md) for the development toolchain's node-forge license.
