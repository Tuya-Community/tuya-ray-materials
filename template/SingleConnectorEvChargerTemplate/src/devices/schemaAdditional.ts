export const additionalSchema = [
  {
    attr: 0,
    canTrigger: true,
    code: "sn",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "sn",
    id: 40,
    mode: "ro",
    name: "设备序列号",
    property: {
      type: "string",
      maxlen: 255
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "charge_record",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "charge_record",
    id: 41,
    mode: "rw",
    name: "本次充电记录",
    property: {
      type: "raw",
      maxlen: 128
    },
    type: "raw"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "smart_charger_switch",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "smart_charger_switch",
    id: 42,
    mode: "rw",
    name: "智能充电开关",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "smart_schedule",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "smart_schedule",
    id: 43,
    mode: "rw",
    name: "设置充电计划",
    property: {
      type: "raw",
      maxlen: 128
    },
    type: "raw"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "get_soc",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "get_soc",
    id: 44,
    mode: "rw",
    name: "获取车辆SOC",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "charge_limit_switch",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "charge_limit_switch",
    id: 45,
    mode: "rw",
    name: "充电上限开关",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "max_charge_limit",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "max_charge_limit",
    id: 46,
    mode: "rw",
    name: "充电上限设置",
    property: {
      range: [
        "70_percent",
        "80_percent",
        "90_percent",
        "100_percent"
      ],
      type: "enum"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "charge_power",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_lightning",
    id: 48,
    mode: "rw",
    name: "充电功率",
    property: {
      unit: "kW",
      min: 0,
      max: 99999,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "charge_current",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_lightning",
    id: 49,
    mode: "rw",
    name: "充电电流",
    property: {
      unit: "A",
      min: 0,
      max: 99999,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "charge_voltage",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_lightning",
    id: 50,
    mode: "rw",
    name: "充电电压",
    property: {
      unit: "V",
      min: 0,
      max: 99999,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "load_current_limit",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "load_current_limit",
    id: 52,
    mode: "rw",
    name: "负载上限",
    property: {
      unit: "kW",
      min: 0,
      max: 99999,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "load_balance_switch",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-gongneng",
    id: 53,
    mode: "rw",
    name: "负载均衡开关",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "charge_start_moment",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "charge_start_moment",
    id: 54,
    mode: "rw",
    name: "当前充电开始时间",
    property: {
      type: "string",
      maxlen: 255
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "offline_charging_records1",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "offline_charging_records1",
    id: 55,
    mode: "rw",
    name: "离线充电记录",
    property: {
      type: "raw",
      maxlen: 128
    },
    type: "raw"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "panel_heartbeat",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-shouji",
    id: 56,
    mode: "wr",
    name: "面板在线心跳",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "manufacture_id",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "manufacture_id",
    id: 57,
    mode: "rw",
    name: "制造ID",
    property: {
      type: "raw",
      maxlen: 128
    },
    type: "raw"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "charging_power_set",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon_charging_power_set",
    id: 58,
    mode: "rw",
    name: "最大充电功率",
    property: {
      unit: "kW",
      min: 0,
      max: 99999,
      scale: 1,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "voltage_current_3",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_lightning",
    id: 59,
    mode: "ro",
    name: "C相电压",
    property: {
      unit: "V",
      min: 0,
      max: 9999,
      scale: 1,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "B_phase_power",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "B_phase_power",
    id: 60,
    mode: "rw",
    name: "B相功率",
    property: {
      unit: "kW",
      min: 0,
      max: 99999,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "C_phase_power",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "C_phase_power",
    id: 63,
    mode: "rw",
    name: "C相功率",
    property: {
      unit: "kW",
      min: 0,
      max: 99999,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "Power_Current_onoff",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "Power_Current_onoff",
    id: 65,
    mode: "rw",
    name: "功率或电流设置生效",
    property: {
      range: [
        "power_set_on",
        "current_set_on"
      ],
      type: "enum"
    },
    type: "obj"
  }
] as const;
