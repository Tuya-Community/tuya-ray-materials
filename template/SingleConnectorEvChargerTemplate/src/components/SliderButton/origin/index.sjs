const queryComponent = (ownerInstance, selector) => {
  return ownerInstance.selectComponent(selector);
};

const startData = {
  moving: false,
  startX: 0,
  btnwidth: 0,
  maxwidth: 0,
};

const touchStart = function (event, ownerInstance) {
  const { clientX } = event.touches[0];

  const container = queryComponent(ownerInstance, '.slider-button-slider-container');
  const maxwidth = container.getBoundingClientRect().width;
  const thunder = queryComponent(ownerInstance, '.slider-button-thunder-container');
  const btnwidth = thunder.getBoundingClientRect().width;

  // 初始化辅助数据
  startData.moving = true;
  startData.startX = clientX;
  startData.btnwidth = btnwidth;
  startData.maxwidth = maxwidth;
};
const touchMove = function (event, ownerInstance) {
  if (!startData.moving) return;

  const { clientX } = event.touches[0];
  const { startX, btnwidth, maxwidth } = startData;
  const tempMoveDistance = clientX - startX;

  setMoveDistance(ownerInstance, tempMoveDistance);

  if (tempMoveDistance + btnwidth >= maxwidth) {
    startData.moving = false;
    ownerInstance.callMethod('slideEnd');
    // setTimeout(() => {
    //   setMoveDistance(ownerInstance, 0);
    // }, 500);
  }
};
const touchEnd = function (event, ownerInstance) {
  if (!startData.moving) return;

  startData.moving = false;
  setMoveDistance(ownerInstance, 0);
};

const restart = function (newValue, oldValue, ownerInstance) {
  if (startData.btnwidth) {
    setMoveDistance(ownerInstance, 0);
  }
};

const setMoveDistance = function (ownerInstance, distance) {
  const target = queryComponent(ownerInstance, '.slider-button-slider');
  const { btnwidth, maxwidth } = startData;

  const moveDistance = Math.max(btnwidth, Math.min(btnwidth + distance, maxwidth));

  target.setStyle({
    transform: `translateX(calc(-100% + ${moveDistance}px))`,
  });
};

module.exports = {
  touchMove,
  touchEnd,
  touchStart,
  restart,
};
