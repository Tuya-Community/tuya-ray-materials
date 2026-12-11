import Render from './index.rjs';

// eslint-disable-next-line no-undef
Component({
  properties: {
    currencyCode: {
      type: String,
      observer(newValue) {
        if (newValue) {
          this.rjs?.setCurrencySymbol?.(newValue);
        }
      },
    },
  },
  lifetimes: {
    attached() {
      this.rjs = new Render(this);
      if (this?.data?.currencyCode) {
        this.rjs.setCurrencySymbol?.(this?.data?.currencyCode);
      }
    },
  },
  methods: {
    _setCurrencySymbol(currencyCode, currencySymbol) {
      this.triggerEvent('Change', { currencyCode, currencySymbol });
    },
  },
});
