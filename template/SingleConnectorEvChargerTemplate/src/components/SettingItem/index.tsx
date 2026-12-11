import React from 'react';
import { useAdmin } from '@/hooks/useAdmin';
import { useDevice } from '@ray-js/panel-sdk';

import BoolItem from './BoolItem';
import StringItem from './StringItem';
import NumberItem from './NumberItem';
import EnumItem from './EnumItem';
import BitmapItem from './BitmapItem';
import { FlatListItemProps } from '../FlatListItem';

interface Props extends FlatListItemProps {
  code: string;
  tips?: string;
  readonly?: boolean;
  min?: number;
  max?: number;
}

export default function SettingItem({ code, readonly = false, ...props }: Props) {
  const item = useDevice(d => d.dpSchema[code]);
  const isAdmin = useAdmin();

  switch (item?.property?.type) {
    case 'bool':
      return (
        <BoolItem
          {...props}
          code={item.code}
          key={item.code}
          readonly={readonly}
          disabled={!isAdmin}
        />
      );
    case 'value':
      return (
        <NumberItem
          {...props}
          code={item.code}
          key={item.code}
          readonly={readonly}
          disabled={!isAdmin}
        />
      );
    case 'enum':
      return (
        <EnumItem
          {...props}
          code={item.code}
          key={item.code}
          readonly={readonly}
          disabled={!isAdmin}
        />
      );
    case 'string':
      return (
        <StringItem
          {...props}
          code={item.code}
          key={item.code}
          readonly={readonly}
          disabled={!isAdmin}
        />
      );
    case 'bitmap':
      return <BitmapItem {...props} code={item.code} key={item.code} readonly={readonly} />;
    default:
  }
  return null;
}
