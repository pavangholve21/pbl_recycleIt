export const calculateFinalPrice = (centerPrice, marginConfig) => {
  if (!marginConfig) return centerPrice;
  let margin = 0;
  if (marginConfig.marginType === "fixed") {
    margin = marginConfig.value;
  } else if (marginConfig.marginType === "percentage") {
    margin = (centerPrice * marginConfig.value) / 100;
  }
  // Apply min/max caps
  if (marginConfig.minMargin && margin < marginConfig.minMargin)
    margin = marginConfig.minMargin;
  if (marginConfig.maxMargin && margin > marginConfig.maxMargin)
    margin = marginConfig.maxMargin;
  return centerPrice + margin;
};