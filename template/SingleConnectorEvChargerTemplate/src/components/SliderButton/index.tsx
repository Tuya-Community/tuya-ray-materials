import React from 'react';
import Origin from './origin';
import './origin/index.less';

export type SliderButtonProps = {
  className?: string;
  disabled?: boolean;
  children?: React.ReactElement;
  onSlideEnd?: () => void;
  restart?: number;
};

export default function SliderButton({ className, children, disabled, onSlideEnd, restart }) {
  return (
    <Origin
      custom-class={className || ''}
      disabled={disabled}
      bindslideEnd={onSlideEnd}
      restart={restart}
    >
      {children}
    </Origin>
  );
}
