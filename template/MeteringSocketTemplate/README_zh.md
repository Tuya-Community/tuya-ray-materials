[English](README.md) | 简体中文

## 单路计量插座面板模板

面向单路计量插座的 Ray 小程序面板模板，覆盖首页控制、电量统计、运行时长、
电量预算、电费设置、设备日志与能源数据清除。

## 1. 使用须知

使用该模板开发前，需要对 Ray 框架有基本的了解，建议先查阅
[Ray 开发文档](https://developer.tuya.com/cn/miniapp/develop/ray/guide/overview)。

## 2. 快速上手

在项目根目录运行 `yarn install --frozen-lockfile` 和 `yarn build`。
使用 IDE 打包时打开项目根目录，保留 `miniprogramRoot` 指向 `dist/tuya`。
打包器需要读取 Ray 工程配置才能正确处理图表渲染脚本。

[使用 Ray 开发通用面板](https://developer.tuya.com/cn/miniapp-codelabs/codelabs/panelmore-guide/index.html#0)

## 3. 适用范围

- 目标产品：单路计量插座。参考 DP 定义见 `src/devices/schema.ts`。
- 模板内入口均按运行时 DP Schema 渲染：缺失 DP 自动隐藏；产测校准 DP 不进入用户界面。
- 群组设备：隐藏摘要卡与定时入口，保留设置与底部开关。

## 4. 能力依赖

- TTT 依赖
  - BaseKit: 3.0.6
  - MiniKit: 3.0.0
  - DeviceKit: 3.0.0
  - BizKit: 3.0.1
  - HomeKit: 3.0.2
  - baseversion: 2.30.1
- npm 依赖
  - Ray 和 Ray CLI 1.7.86，SmartUI 2.13.7
  - `@tuya-miniapp/cloud-api@1.3.0`（能源计费、预算、货币、峰谷电价、设备日志、数据清除）
  - `@ray-js/charts-library@^0.0.3`（统计图表）
- 云能力授权：部署前请在[小程序开发者平台](https://platform.tuya.com/miniapp/)的
  「开发设置 - 云能力」中为上述接口授权；电量/电费统计还需产品在 IoT 平台开启
  电量统计高级能力，否则接口返回空数据或报错。
- 功能页依赖
  - 设备详情功能页：`settings`
  - 电工定时功能页：`ElectricianTimer`
    （必须保持注册，否则首页定时/倒计时入口无法打开）

### 构建工具依赖例外

锁文件保留三项工具链传递预发布依赖，沿用上游指定的版本以维持构建兼容性。

| 锁定依赖                   | 上游用途                                    |
| -------------------------- | ------------------------------------------- |
| `gensync@1.0.0-beta.2`     | Babel core 构建流程。该依赖尚无稳定发布版本 |
| `@polka/url@1.0.0-next.29` | Ray 包分析器的 `sirv` URL 解析              |
| `resolve@2.0.0-next.5`     | React ESLint 插件的模块路径解析             |

三项依赖用于构建与静态检查。上游工具改用稳定版本后，再检查锁文件并更新。

## 5. 面板功能

- 首页：标题栏、用电/电费/运行时长摘要卡（可点击跳转）、中央主开关、倒计时提示、
  定时/倒计时/设置入口、底部开关。
- 统计页：实时电流/功率/电压，电量与电费历史图表（日/周/月/年，电费不支持按日），
  预算与电费设置入口。
- 运行时长：今日、前 7 个完整自然日、前 30 个完整自然日（历史区间不含当天）。
- 预算：日/周/月电量与电费预算，沿用源校验规则，批量保存。
- 电费设置：费用单位（预置列表 + 最多 5 个自定义单位，经设备属性存储）、峰谷电价
  （最多 5 个时段，跨午夜重叠检测）、电费预算。
- 设置：上电状态、指示灯模式、童锁、过充保护、DP 日志（每页 30 条倒序）、
  能源历史数据清除（双步确认）。

## 6. 功能实现

| 功能               | 源码入口                                                                                                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 开关和可选设备控制 | [首页](src/pages/home/index.tsx)、[设置](src/pages/setting/index.tsx)及 [DP 定义](src/devices/schema.ts)                                                                         |
| 电量和电费历史统计 | [统计页](src/pages/statistic/index.tsx)和[周期、图表转换](src/utils/statistics.ts)                                                                                               |
| 运行时长           | [运行时长页](src/pages/runtime/index.tsx)和 [API 适配](src/api/runtime.ts)                                                                                                       |
| 币种、电价和预算   | [币种](src/pages/eleCostCurrency/index.tsx)、[电价](src/pages/eleCostPrice/index.tsx)、[电量预算](src/pages/eleUsageWarn/index.tsx)和[电费预算](src/pages/eleCostWarn/index.tsx) |
| 日志、清除和定时   | [日志 API](src/api/logs.ts)、[设置](src/pages/setting/index.tsx)和[功能页注册](src/global.config.ts)                                                                             |

能源计费调用云 SDK，DP 日志走 Highway。模板使用的云 SDK 版本仍通过 ATOP
调用能源计费接口。外部项目接入前需核对传输通道和目标项目的云能力授权。

## 7. 已知行为与限制

- 免费设备日志默认仅保证近 7 天，实际范围以目标项目的授权与数据为准。
- 预算告警由云端触发：模板只负责阈值读写，推送表现请在真机上验证。
- 运行时长按参考项目口径将分钟换算为小时；目标项目实际返回单位请在真机核验。
- 能源数据清除不可恢复，会清空电量/电费历史。

## 8. UI 组件口径

交互控件全部使用 SmartUI（Icon、Button、Cell、Field、Dialog、Popup、Switch、
Tabs、SwipeCell、Loading、Empty、PickerView）。例外清单：

- 首页中央主开关：自绘 320rpx/280rpx 圆角方形，与参考产品一致（SmartUI 无等价形态）。
- Ray 基础布局组件（View / Text / Image / ScrollView）。
- 统计图表由 `@ray-js/charts-library`（EleChartCard）渲染。
- 图标：`src/res/svgIcons.ts` 内联 SVG data-URI，经 SmartUI Icon 以 mask 方式渲染，
  颜色通过 `color` 属性（含 CSS 变量）控制。

## 9. 问题反馈

如有疑问请访问链接并提交反馈：https://tuyaos.com/viewforum.php?f=37

## 10. 许可证

[许可证详情](LICENSE)

## 11. 更新日志

### [1.3.0] - 2026-09-17

- 自参考计量插座产品迁移完整功能：首页、统计、运行时长、预算、电费设置、
  设置、DP 日志与数据清除。
- 云接口迁移至公开包 `@tuya-miniapp/cloud-api`。
- 深浅色跟随平台（`:root[theme]` + CSS 变量），页面无 JS 主题状态，背景使用 `--app-B1`。
- 移除 redux、dpKit、子 UI 素材适配及未使用的脚手架代码。
