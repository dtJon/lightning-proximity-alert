export const nowSeconds = (override: number = 0): number => {
  if (override == 0) {
    return Math.floor(Date.now() / 1000);
  } else return override;
};
