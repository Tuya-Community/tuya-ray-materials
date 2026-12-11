# 单枪充电桩面板模板

[English](README.md)

这是一个基于 Ray 和 TypeScript 的单枪充电桩面板模板，包含充电启停、实时计量、充电计划、历史记录和设备设置。实际功能由关联产品、设备上报和账号权限决定。

## 使用须知

- 使用与硬件及固件匹配的单枪充电桩产品，核对所需功能点（DP）的标识、类型、取值范围和单位。
- 准备有权限访问产品和面板小程序的涂鸦开发者账号，并安装 Tuya MiniApp IDE。 [面板小程序指南](https://developer.tuya.com/cn/miniapp/develop/ray/guide/start/quick-start)
- 用虚拟设备预览页面，用真实设备验证充电启停、实时读数和计划执行。

## 快速上手

1. 在涂鸦开发者平台创建匹配的单枪充电桩产品，记录产品 ID（PID），并创建面板小程序。
2. 在 Tuya MiniApp IDE 的模板列表中选择单枪充电桩模板。如果已取得源码，也可直接导入本目录。将工程关联到自己的面板小程序和产品。
3. 打开 **插件 → 面板工具**，选择关联产品下的设备并打开面板，确认首页能显示设备名称和当前充电状态。

也可以在项目目录运行以下命令。构建产物在 `dist/tuya`。

```sh
yarn install --frozen-lockfile
yarn build
```

## 能力依赖

| 能力 | 使用条件 |
| --- | --- |
| 充电启停与实时计量 | 产品定义对应功能点，设备上报状态和支持的计量值。控制取决于设备在线状态、充电条件和账号权限。 |
| 充电计划 | 产品同时支持 `smart_charger_switch` 和 `smart_schedule`，设备会回传计划数据。开启智能充电、关闭即插即充后，设备管理员可在非充电状态下管理计划。接入前核对固件支持的计划格式及容量。 |
| 充电记录与统计 | 模板锁定 `@tuya-miniapp/cloud-api@1.7.3`。在小程序开发者平台的 **开发设置 → 云能力** 为面板小程序开通相应权限，并确认测试设备已开通充电记录服务。 |

## 面板功能

- **充电桩**显示连接和充电状态、启停控件，以及设备上报的实时计量值。
- **定时**显示已有计划，支持有权限的用户编辑计划和时段。
- **历史**展示充电记录和统计。测试会话结束且记录可查询后，核对开始时间、结束时间和电量。
- **设置**根据产品功能显示充电限制、延时充电、即插即充、IC 卡管理等选项。

## 功能实现

| 模块 | 代码入口 |
| --- | --- |
| 首页与设备模型 | [首页](src/pages/home/index.tsx)按产品能力决定入口显隐。[设备模型](src/devices/index.ts)和[功能点标识](src/config/dpCodes.ts)说明面板使用的产品能力。 |
| 充电启停与实时计量 | [启动控制](src/pages/stations/Preparing/SwitchTip.tsx)发起启动请求，[充电中页面](src/pages/stations/Charing/index.tsx)展示实时数据并提供停止入口。状态以设备上报为准。 |
| 充电计划 | [计划页](src/pages/schedule/index.tsx)展示计划，[计划解析与编码](src/hooks/scheduleProtocol.ts)处理设备的计划格式。分别核对保存结果和设备到时执行情况。 |
| 充电记录与统计 | [历史页](src/pages/history/index.tsx)通过[充电记录查询](src/api/chargingRecords.ts)中的 `getChargePileRecordList` 按关联设备分页查询。电量按产品定义的倍率和单位展示。[统计模块](src/pages/history/Statistics.tsx)调用 `getChargePileStatistics`。 |
| 设备设置与多语言 | [设置页](src/pages/setting/index.tsx)按产品能力显示设置项。分别在[中文词条](src/i18n/zh.ts)和[英文词条](src/i18n/en.ts)中修改界面文案。 |

## 问题反馈

遇到接入问题时，可向涂鸦技术支持提供模板版本、IDE 版本和复现步骤。 [服务支持](https://developer.tuya.com/cn/docs/iot/troubleshooting?id=K9258orwg9heh)

## 更新日志

- **0.0.1** 提供单枪充电桩面板，包含充电启停、实时计量、充电计划、历史记录和统计、设备设置。

## 许可

本模板采用 [MIT 许可证](LICENSE)。

开发工具链中的 node-forge 许可见[第三方声明](THIRD_PARTY_NOTICES.md)。
