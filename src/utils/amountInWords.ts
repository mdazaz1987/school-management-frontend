const ONES = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen',
  'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const INDIAN: [number, string][] = [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand']];
const WESTERN: [number, string][] = [[1000000000, 'Billion'], [1000000, 'Million'], [1000, 'Thousand']];

function words(n: number, scales: [number, string][]): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : '');
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} Hundred${n % 100 ? ` and ${words(n % 100, scales)}` : ''}`;
  const [size, name] = scales.find(([s]) => n >= s)!;
  const rest = n % size;
  return `${words(Math.floor(n / size), scales)} ${name}${rest ? `${rest < 100 ? ' and' : ''} ${words(rest, scales)}` : ''}`;
}

/** 15150 as "Fifteen Thousand One Hundred and Fifty Only", in lakhs and crores for rupees. */
export function amountInWords(amount: number, currency?: string): string {
  const cents = Math.round(amount * 100);
  const scales = currency === 'INR' ? INDIAN : WESTERN;
  const part = cents % 100;
  const fraction = part ? ` and ${currency === 'INR' ? `${words(part, scales)} Paise` : `${part}/100`}` : '';
  return `${words(Math.floor(cents / 100), scales)}${fraction} Only`;
}
