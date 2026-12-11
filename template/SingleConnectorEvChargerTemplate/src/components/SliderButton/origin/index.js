import charge from '@/res/slider-charge.svg';

// eslint-disable-next-line no-undef
Component({
  externalClasses: ['custom-class'],
  properties: {
    disabled: {
      type: Boolean,
      value: false,
    },
    restart: {
      type: Number,
      value: 0,
    },
  },
  data: {
    chargeIcon: charge,
  },
  methods: {
    slideEnd() {
      this.triggerEvent('slideEnd');
    },
  },
});
