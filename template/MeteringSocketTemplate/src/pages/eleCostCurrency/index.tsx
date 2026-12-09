import React, { useEffect, useRef, useState } from 'react';
import { setNavigationBarTitle, View, ScrollView, showLoading, hideLoading } from '@ray-js/ray';
import { Button, Cell, Icon, Dialog, Field } from '@ray-js/smart-ui';
import { useDevice } from '@ray-js/panel-sdk';
import Strings from '@/i18n';
import { getCurrencyList, getDeviceCurrency, saveDeviceCurrency } from '@tuya-miniapp/cloud-api';
import { getCustomCurrencyUnits, setCustomCurrencyUnits, CustomCurrencyUnit } from '@/api';
import { useThemeColor } from '@/hooks/panelConfig';
import { svgIcons } from '@/res/svgIcons';
import styles from './index.module.less';

const MAX_CUSTOM_UNITS = 5;

/** 费用单位页：预置货币列表 + 自定义单位（新增/编辑/删除，经 DeviceKit 设备属性持久化） */
const EleCostCurrency = () => {
  const themeColor = useThemeColor();
  const devId = useDevice(device => device.devInfo.devId);
  const [presetList, setPresetList] = useState<{ code: string; symbol: string }[]>([]);
  const [customList, setCustomList] = useState<CustomCurrencyUnit[]>([]);
  const [savedCustomList, setSavedCustomList] = useState<CustomCurrencyUnit[]>([]);
  const [selected, setSelected] = useState('');
  const [inputUnit, setInputUnit] = useState('');
  const [addVisible, setAddVisible] = useState(false);
  const [editing, setEditing] = useState(false);
  const saving = useRef(false);

  useEffect(() => {
    setNavigationBarTitle({ title: Strings.getLang('eleCostCurrencyTitle') });
    initData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initData = async () => {
    const [currencyCode, presets, customs] = await Promise.all([
      getDeviceCurrency({ devId }).catch(() => ''),
      getCurrencyList().catch(() => []),
      getCustomCurrencyUnits(devId).catch(() => []),
    ]);
    const availablePresets = presets || [];
    const availableCustoms = customs.filter(
      item =>
        !availablePresets.some(preset => preset.code === item.code || preset.symbol === item.code)
    );
    const units = availablePresets.concat(availableCustoms);
    const activeUnit =
      units.find(item => item.code === currencyCode) ||
      units.find(item => item.symbol === currencyCode);
    setSelected(activeUnit?.code ?? currencyCode ?? '');
    setPresetList(availablePresets);
    setCustomList(availableCustoms);
    setSavedCustomList(availableCustoms);
  };

  const onSelect = async (unit: { code: string; symbol: string }) => {
    if (editing || saving.current || selected === unit.code) return;
    saving.current = true;
    try {
      showLoading({ title: '' });
      // 预置单位保存 ISO 编码；自定义单位 code 与 symbol 相同
      await saveDeviceCurrency({ devId, currency: unit.code });
      setSelected(unit.code);
    } catch (error) {
      // 保存失败保持原选中态的展示，下次进入以云端为准
    } finally {
      saving.current = false;
      hideLoading();
    }
  };

  /** 新增自定义单位：与预置/自定义重复时直接关闭，上限 5 个 */
  const onAddConfirm = async () => {
    if (saving.current) return;
    const unit = inputUnit.replace(/^\s+|\s+$/g, '');
    setAddVisible(false);
    setInputUnit('');
    if (!unit) return;
    const all = presetList.concat(customList);
    if (all.some(item => item.code === unit || item.symbol === unit)) return;
    if (customList.length >= MAX_CUSTOM_UNITS) return;
    const next = customList.concat([{ code: unit, symbol: unit }]);
    saving.current = true;
    try {
      await setCustomCurrencyUnits(devId, next);
      setCustomList(next);
      setSavedCustomList(next);
    } catch (error) {
      // 保存失败保留现有列表
    } finally {
      saving.current = false;
    }
  };

  const onDelete = (unitCode: string) => {
    if (saving.current) return;
    setCustomList(prev => prev.filter(item => item.code !== unitCode));
  };

  const onToggleEdit = async () => {
    if (saving.current) return;
    if (!editing) {
      setEditing(true);
      return;
    }
    saving.current = true;
    try {
      await setCustomCurrencyUnits(devId, customList);
      setSavedCustomList(customList);
      setEditing(false);
    } catch {
      // 保留未保存的编辑，允许再次保存。
    } finally {
      saving.current = false;
    }
  };

  const onCancelEdit = () => {
    if (saving.current) return;
    setEditing(false);
    setCustomList(savedCustomList);
  };

  const renderRow = (unit: CustomCurrencyUnit, isCustom: boolean) => (
    <View className={styles.row} key={unit.code}>
      {isCustom && editing && unit.code !== selected && (
        <View className={styles.deleteAction}>
          <Button
            type="danger"
            round
            customStyle={{ width: '40rpx', padding: 0 }}
            onClick={() => onDelete(unit.code)}
          >
            −
          </Button>
        </View>
      )}
      <View className={styles.card}>
        <Cell
          title={unit.symbol}
          clickable={!editing}
          border={false}
          onClick={() => onSelect(unit)}
          slot={
            selected === unit.code
              ? { rightIcon: <Icon name={svgIcons.selected} size="28rpx" color={themeColor} /> }
              : undefined
          }
        />
      </View>
    </View>
  );

  return (
    <View className={styles.container}>
      <ScrollView className={styles.scrollContent} scrollY>
        <View className={styles.content}>
          <View className={styles.editActions}>
            {editing ? (
              <Button customStyle={{ padding: 0 }} onClick={onCancelEdit}>
                {Strings.getLang('cancel')}
              </Button>
            ) : (
              <View />
            )}
            <Button customStyle={{ padding: 0 }} onClick={onToggleEdit}>
              {Strings.getLang(editing ? 'save' : 'edit')}
            </Button>
          </View>
          {customList.map(item => renderRow(item, true))}
          {presetList.map(item => renderRow(item, false))}
        </View>
      </ScrollView>
      {customList.length < MAX_CUSTOM_UNITS && !editing && (
        <View className={styles.footer}>
          <Button round block type="primary" color={themeColor} onClick={() => setAddVisible(true)}>
            {Strings.getLang('add')}
          </Button>
        </View>
      )}
      <Dialog
        show={addVisible}
        title={Strings.getLang('addUnits')}
        useSlot
        showCancelButton
        confirmButtonColor={themeColor}
        confirmButtonText={Strings.getLang('save')}
        cancelButtonText={Strings.getLang('cancel')}
        onConfirm={onAddConfirm}
        onCancel={() => {
          setAddVisible(false);
          setInputUnit('');
        }}
      >
        <View className={styles.dialogField}>
          <Field
            placeholder={Strings.getLang('pleaseInput')}
            inputAlign="left"
            value={inputUnit}
            border={false}
            maxlength={5}
            onInput={e => setInputUnit(e.detail)}
          />
        </View>
      </Dialog>
    </View>
  );
};

export default EleCostCurrency;
