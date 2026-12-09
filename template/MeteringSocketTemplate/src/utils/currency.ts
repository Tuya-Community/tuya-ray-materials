/** 货币编码到符号的映射，未知编码原样展示 */
const CURRENCY_SYMBOLS: Record<string, string> = {
  CNY: '￥',
  USD: '$',
  EUR: '€',
  POUND: '£',
  FRANC: 'Fr',
  PESO: '$',
  RUPEE: '₨',
  KRONE: 'kr',
  REAL: 'R$',
};

export const currencySymbol = (code: string) => CURRENCY_SYMBOLS[code] || code;
