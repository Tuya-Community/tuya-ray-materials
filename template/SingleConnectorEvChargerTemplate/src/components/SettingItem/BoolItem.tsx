import Strings from '@/i18n';
import { useActions, useDevice, useProps } from '@ray-js/panel-sdk';
import { DialogInstance, Switch } from '@ray-js/smart-ui';
import React, { FC, useCallback, useState } from 'react';
import { showToast } from '@ray-js/ray';
import { Button } from '../button';
import FlatListItem, { FlatListItemProps } from '../FlatListItem';

// Keep the action button busy briefly after sending a write-only command.
const BUTTON_LOADING_MS = 1_000;

interface Props extends FlatListItemProps {
  code: string;
  alwaysTrue?: boolean;
  disabled?: boolean;
  tips?: string;
  successTips?: string;
  failTips?: string;
  confirmButtonColor?: string;
  useLink?: boolean;
  readonly?: boolean;
}

const BoolItem: FC<Props> = ({
  code,
  alwaysTrue,
  tips,
  successTips,
  failTips,
  readonly,
  disabled,
  confirmButtonColor,
  useLink,
  title,
  ...props
}) => {
  const actions = useActions();
  const [loading, setLoading] = useState(false);
  const schema = useDevice(d => d.dpSchema[code]);
  const { mode } = schema || {};
  const checked = useProps(d => d[code]);

  const handleLoading = useCallback(() => {
    setLoading(true);

    setTimeout(() => {
      setLoading(false);
    }, BUTTON_LOADING_MS);
  }, []);

  const handleToggle = useCallback(() => {
    if (readonly || disabled) {
      return;
    }

    actions[code].toggle();
  }, [code, mode, disabled, readonly]);

  const handleClick = useCallback(() => {
    if (readonly || disabled) {
      return;
    }
    // 只下发的dp，只发true
    if (mode === 'wr' || alwaysTrue) {
      if (tips) {
        DialogInstance.confirm({
          confirmButtonColor: confirmButtonColor || 'var(--main-theme)',
          title: Strings.getDpLang(code),
          message: tips,
          confirmButtonText: Strings.getLang('dsc_confirm'),
          cancelButtonText: Strings.getLang('cancel'),
          beforeClose: action => {
            if (action === 'confirm') {
              handleLoading();
              actions[code].on({
                success: () => {
                  successTips && showToast({ title: successTips, icon: 'success' });
                },
                fail: () => {
                  failTips && showToast({ title: failTips, icon: 'error' });
                },
              });
            }
            return true;
          },
        });
      } else {
        handleLoading();
        actions[code].on({
          success: () => {
            successTips && showToast({ title: successTips, icon: 'success' });
          },
          fail: () => {
            failTips && showToast({ title: failTips, icon: 'error' });
          },
        });
      }
    }
  }, [code, mode, disabled, readonly, alwaysTrue, tips, successTips, failTips]);

  /**
   * mode
   * ro: 只上报
   * wr: 只下发
   * rw: 可下发可上报
   */
  return (
    <FlatListItem
      {...props}
      arrow={!readonly && (mode === 'wr' || alwaysTrue) && useLink}
      title={title || Strings.getDpLang(code)}
      value={mode === 'ro' && checked != null ? Strings.getDpLang(code, checked) : ''}
      Action={
        <>
          {mode === 'rw' && !alwaysTrue && (
            <Switch checked={checked} disabled={disabled} onChange={handleToggle} />
          )}
          {(mode === 'wr' || alwaysTrue) && !useLink && (
            <Button onClick={handleClick} size="small">
              {Strings.getLang('param_wr_put')}
            </Button>
          )}
        </>
      }
      onClick={!((mode === 'wr' || alwaysTrue) && !useLink) && handleClick}
    />
  );
};

export default BoolItem;
