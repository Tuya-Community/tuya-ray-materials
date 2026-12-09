export const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** 解析 #RRGGBB 为 [r, g, b]，用于主开关的阴影与渐变色计算 */
export const hexToRgb = (hex: string): [number, number, number] => {
  const normalized = hex.replace('#', '');
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
  ];
};

/** 格式化为 YYYYMMDD，供能源接口的日维度入参使用 */
export const formatDate = (date: Date) => {
  const year = `${date.getFullYear()}`;
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}${month}${day}`;
};

/**
 * 按系统 12/24 小时制格式化时刻。
 */
export const formatClock = (date: Date, is24Hour: boolean) => {
  const hours = date.getHours();
  const minutes = `${date.getMinutes()}`.padStart(2, '0');
  if (is24Hour) {
    return `${`${hours}`.padStart(2, '0')}:${minutes}`;
  }
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${`${hour12}`.padStart(2, '0')}:${minutes} ${period}`;
};

/**
 * 将中英文逗号替换为小数点并校验数字合法性。
 * replacedInput 为替换后的输入，isValidNumber 表示整体是否为合法数字，
 * filteredInput 在非法时提取开头的合法数字片段。
 */
export const replaceCommasAndValidate = (input: string | number) => {
  if (typeof input !== 'string' && typeof input !== 'number') {
    return { replacedInput: '', isValidNumber: false, filteredInput: '' };
  }
  const replacedInput = `${input || ''}`.replace(/，|,/g, '.');
  const numberValue = Number(replacedInput);
  const isValidNumber = !Number.isNaN(numberValue);
  let filteredInput = '';
  if (isValidNumber) {
    filteredInput = replacedInput;
  } else {
    const match = replacedInput.match(/-?\d+(\.\d+)?/);
    if (match) {
      filteredInput = match[0];
    }
  }
  return { replacedInput, isValidNumber, filteredInput };
};
