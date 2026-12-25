import { amountInWords } from './amountInWords';

test.each([
  [15150, 'INR', 'Fifteen Thousand One Hundred and Fifty Only'],
  [0, 'INR', 'Zero Only'],
  [100005, 'INR', 'One Lakh and Five Only'],
  [12345678, 'INR', 'One Crore Twenty Three Lakh Forty Five Thousand Six Hundred and Seventy Eight Only'],
  [99.5, 'INR', 'Ninety Nine and Fifty Paise Only'],
  [1250000, 'USD', 'One Million Two Hundred and Fifty Thousand Only'],
  [10.05, 'USD', 'Ten and 5/100 Only'],
])('%s %s', (amount, currency, text) => {
  expect(amountInWords(amount, currency)).toBe(text);
});
