import React, { isValidElement, ReactElement, ReactNode, useMemo, useRef, useState } from 'react';
import { View, getSystemInfoSync } from '@ray-js/ray';
import styles from './index.module.less';

interface IProps {
  className?: string;
  style?: React.CSSProperties;
  content: string;
  open?: boolean;
  onClickOverlay?: (e: RayTouchEvent) => void;
  onClick?: (e: RayTouchEvent) => void;
}

/** Ray 触摸事件的最小结构（仅用到位图冒泡拦截） */
type RayTouchEvent = {
  origin?: { stopPropagation: () => void };
  stopPropagation?: () => void;
};

/** 节点查询结果（boundingClientRect） */
type NodeRect = { left: number; right: number; width: number; height: number };

/** 生成节点查询用的随机 id */
function getUuiD(randomLength = 8): string {
  return `U${Number(Math.random().toString().substr(2, randomLength) + Date.now()).toString(36)}`;
}

/** 透传子元素的 className 与 style 到触发节点 */
function useChildrenProps(children?: ReactNode) {
  return useMemo(() => {
    if (!isValidElement(children)) {
      return {};
    }
    const element = children as ReactElement;
    return element.props ?? {};
  }, [children]);
}

const MAX_WIDTH = 240; // 气泡最大宽度 px

/** 摘要卡右上角的问号气泡提示，点击触发、全屏遮罩关闭，按触发节点位置自适应箭头与左右边界 */
const Popover: React.FC<IProps> = props => {
  const { children, content, open, onClickOverlay, onClick, ...restProps } = props;

  const ref = useRef<HTMLDivElement>(null);
  const [uuid] = useState<string>(getUuiD());
  const [style, setStyle] = useState({});
  const [arrowStyle, setArrowStyle] = useState({});

  const {
    className: childrenClassName,
    style: childrenStyle,
    ...childrenProps
  } = useChildrenProps(children);

  const getRect = () =>
    new Promise<NodeRect>((resolve: (value: NodeRect | PromiseLike<NodeRect>) => void) => {
      ty.createSelectorQuery()
        .select(`#${uuid}`)
        .boundingClientRect((result: NodeRect) => resolve(result))
        .exec((): void => undefined);
    });

  const stopPropagation = (e: RayTouchEvent) => {
    e.origin?.stopPropagation();
    e.stopPropagation?.();
  };

  const _onClick = async (e: RayTouchEvent) => {
    stopPropagation(e);
    const curRect = await getRect();
    const { windowWidth } = getSystemInfoSync();
    if (curRect.left < 18) {
      setArrowStyle({ left: `18px` });
    } else if (windowWidth - curRect.right < 18) {
      setArrowStyle({ right: `18px` });
    } else {
      setArrowStyle({ left: `${curRect.left}px` });
    }
    if (curRect.left + curRect.width / 2 - MAX_WIDTH / 2 < 0) {
      setStyle({ left: 0 });
    } else if (curRect.left + curRect.width / 2 - MAX_WIDTH / 2 > windowWidth - MAX_WIDTH) {
      setStyle({ right: 0 });
    } else {
      setStyle({
        left: `calc(${curRect.left}px + ${curRect?.height / 2}px)`,
        transform: `translateX(-50%)`,
      });
    }
    onClick?.(e);
  };

  return (
    <View
      className={styles.container}
      {...restProps}
      onTouchEnd={stopPropagation}
      onClick={stopPropagation}
    >
      {open && (
        <View
          onClick={e => onClickOverlay?.(e)}
          onTouchMove={e => onClickOverlay?.(e)}
          style={{
            position: 'fixed',
            top: 0,
            bottom: 0,
            right: 0,
            left: 0,
            zIndex: '1000',
          }}
        />
      )}
      <View
        id={uuid}
        ref={ref}
        onClick={_onClick}
        style={childrenStyle}
        className={childrenClassName}
        {...childrenProps}
      >
        {children}
      </View>
      {open && (
        <View
          style={{
            width: 0,
            height: 0,
            borderLeft: '20rpx solid transparent',
            borderRight: '20rpx solid transparent',
            borderBottom: '20rpx solid rgba(0, 0, 0, 0.6)',
            position: 'fixed',
            zIndex: '1001',
            marginTop: '8rpx',
            ...arrowStyle,
          }}
        />
      )}
      {open && (
        <View
          style={{
            zIndex: '1001',
            position: 'fixed',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            marginTop: '28rpx',
            ...style,
          }}
        >
          <View
            style={{
              maxWidth: `${MAX_WIDTH * 2}rpx`,
              width: 'fit-content',
              background: 'rgba(0, 0, 0, 0.6)',
              borderRadius: '24rpx',
              padding: '24rpx',
              color: '#ffffff',
              fontWeight: 400,
              fontSize: '28rpx',
              lineHeight: '32rpx',
              wordWrap: 'break-word',
              textAlign: 'center',
              wordBreak: 'break-all',
            }}
          >
            {content}
          </View>
        </View>
      )}
    </View>
  );
};

Popover.displayName = 'Popover';
Popover.defaultProps = {
  open: false,
};
export default Popover;
