export const coreSchema = [
  {
    attr: 0,
    canTrigger: true,
    code: "battery_percentage",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_battery",
    id: 2,
    mode: "ro",
    name: "电池电量",
    property: {
      unit: "%",
      min: 0,
      max: 1000,
      scale: 1,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "charge_cur_set",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-shezhi",
    id: 4,
    mode: "rw",
    name: "最大充电电流",
    property: {
      unit: "A",
      min: 1,
      max: 255,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 2048,
    canTrigger: true,
    code: "charger_events",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_puzzle",
    id: 8,
    mode: "rw",
    name: "充电会话",
    property: {
      type: "string",
      maxlen: 255
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "fault",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-baojing",
    id: 10,
    mode: "ro",
    name: "故障告警",
    property: {
      label: [
        "ov_cr",
        "ov2_cr_fault",
        "ov_vol",
        "undervoltage_alarm",
        "contactor_adhesion",
        "contactor_fault",
        "earth_fault",
        "meter_hardware_alarm",
        "scram_fault",
        "cp_fault",
        "meter_commu_fault",
        "card_reader_fault",
        "cir_short_fault",
        "adhesion_fault",
        "self_test_alarm",
        "leakagecurr_alarm",
        "high_temp"
      ],
      type: "bitmap",
      maxlen: 17
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "connection_state",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-zhuangtai",
    id: 13,
    mode: "ro",
    name: "连接状态",
    property: {
      range: [
        "controlpi_12v",
        "controlpi_12v_pwm",
        "controlpi_9v",
        "controlpi_9v_pwm",
        "controlpi_6v",
        "controlpi_6v_pwm",
        "controlpi_error"
      ],
      type: "enum"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "phonecall",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_mode",
    id: 15,
    mode: "rw",
    name: "客服热线",
    property: {
      type: "string",
      maxlen: 255
    },
    type: "obj"
  },
  {
    attr: 2048,
    canTrigger: true,
    code: "switch",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_power2",
    id: 18,
    mode: "rw",
    name: "充电云记录开关",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "voltage_current_2",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_lightning",
    id: 19,
    mode: "ro",
    name: "B相电压",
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
    code: "chargecard_id",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_power2",
    id: 20,
    mode: "rw",
    name: "充电卡卡号",
    property: {
      type: "string",
      maxlen: 255
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "cur_current_2",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_lightning",
    id: 21,
    mode: "ro",
    name: "B相电流",
    property: {
      unit: "A",
      min: 0,
      max: 9999,
      scale: 2,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "cur_current_3",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_lightning",
    id: 22,
    mode: "ro",
    name: "C相电流",
    property: {
      unit: "A",
      min: 0,
      max: 9999,
      scale: 2,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "system_version",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_mode",
    id: 23,
    mode: "ro",
    name: "软硬件版本",
    property: {
      type: "string",
      maxlen: 255
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "temp_current",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "{\"trigger\":\"direct\"}",
    iconname: "icon-dp_c",
    id: 24,
    mode: "ro",
    name: "当前温度",
    property: {
      unit: "℃",
      min: -40,
      max: 200,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 2048,
    canTrigger: true,
    code: "charge_energy_once",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-Ele",
    id: 25,
    mode: "ro",
    name: "单次充电量",
    property: {
      unit: "kW·h",
      min: 0,
      max: 999999,
      scale: 2,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "update_all_card",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dp_fly",
    id: 26,
    mode: "rw",
    name: "充电卡号群",
    property: {
      type: "raw",
      maxlen: 128
    },
    type: "raw"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "delay_set",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-setting",
    id: 30,
    mode: "rw",
    name: "随机延时设置",
    property: {
      unit: "s",
      min: 0,
      max: 3600,
      scale: 0,
      step: 1,
      type: "value"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "connect_indicate",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "Connect_indicate",
    id: 34,
    mode: "ro",
    name: "连接状态",
    property: {
      range: [
        "paired_connected",
        "unpaired_uncon",
        "paired_uncon"
      ],
      type: "enum"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "charge_discharge",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-dianliang",
    id: 35,
    mode: "rw",
    name: "充放电",
    property: {
      range: [
        "charge",
        "discharge",
        "disabled"
      ],
      type: "enum"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "auto_start_enabled",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "auto_start_enabled",
    id: 36,
    mode: "rw",
    name: "即插即充",
    property: {
      type: "bool"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "charger_work_mode",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "charger_work_mode",
    id: 37,
    mode: "rw",
    name: "工作模式",
    property: {
      range: [
        "charge_now",
        "charge_schedule"
      ],
      type: "enum"
    },
    type: "obj"
  },
  {
    attr: 0,
    canTrigger: true,
    code: "evse_state",
    defaultRecommend: false,
    editPermission: false,
    executable: true,
    extContent: "",
    iconname: "icon-zhuangtai",
    id: 38,
    mode: "rw",
    name: "充电桩状态",
    property: {
      range: [
        "not_plugged_in",
        "plugged_in_no_demand",
        "plugged_in_demand",
        "plugged_in_charging",
        "plugged_in_discharging",
        "session_ending",
        "fault"
      ],
      type: "enum"
    },
    type: "obj"
  },
] as const;
