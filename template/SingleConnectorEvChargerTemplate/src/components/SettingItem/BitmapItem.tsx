import Strings from '@/i18n';
import { useDevice, useProps } from '@ray-js/panel-sdk';
import React, { FC } from 'react';
import FlatListItem, { FlatListItemProps } from '../FlatListItem';

interface Props extends FlatListItemProps {
  code: string;
  readonly?: boolean;
}

const BitmapItem: FC<Props> = ({ code, ...props }) => {
  const dpSchema = useDevice(d => d.dpSchema[code]);
  const value = useProps(d => d[code]);
  return (
    <FlatListItem
      {...props}
      title={Strings.getDpLang(code)}
      value={Strings.getFaultStrings(dpSchema.property, code, value, false)}
    />
  );
};

export default BitmapItem;
