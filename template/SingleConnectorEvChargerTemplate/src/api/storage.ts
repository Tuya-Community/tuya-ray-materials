import { getStorage, setStorage } from '@ray-js/ray';

export default {
  setItem(key: string, value: string | boolean) {
    return new Promise<void>((resolve, reject) => {
      setStorage({ key, data: JSON.stringify({ value }), success: resolve, fail: reject });
    });
  },

  getItem(key: string) {
    return new Promise<unknown>((resolve, reject) => {
      getStorage({
        key,
        success({ data }) {
          try {
            resolve(typeof data === 'string' ? JSON.parse(data)?.value : undefined);
          } catch (error) {
            reject(error);
          }
        },
        fail: reject,
      });
    });
  },
};
