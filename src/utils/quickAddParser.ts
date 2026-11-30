import { CurrencyCode, ExpenseCategory } from '../types/finance';

export interface ParsedQuickExpense {
  amount: number;
  title: string;
  category: ExpenseCategory;
}

const CURRENCY_SYMBOL_BY_CODE: Record<CurrencyCode, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
};

const CATEGORY_KEYWORD_GROUPS: { category: ExpenseCategory; keywords: string[] }[] = [
  {
    category: 'Healthcare',
    keywords: [
      'medicine',
      'meds',
      'pharmacy',
      'medical',
      'chemist',
      'apollo',
      '1mg',
      'pharmeasy',
      'netmeds',
      'doctor',
      'clinic',
      'hospital',
      'checkup',
      'lab',
      'xray',
      'dental',
      'dentist',
      'optician',
      'glasses',
      'therapy',
      'physio',
      'vitamin',
      'tablet',
      'syrup',
      'health',
    ],
  },
  {
    category: 'Bills',
    keywords: [
      'water bill',
      'gas bill',
      'electricity',
      'electric',
      'power bill',
      'wifi',
      'broadband',
      'internet',
      'recharge',
      'postpaid',
      'prepaid',
      'mobile bill',
      'dth',
      'cylinder',
      'lpg',
      'rent',
      'maintenance',
      'society',
      'emi',
      'loan',
      'insurance',
      'tax',
      'subscription',
      'icloud',
      'google one',
      'jio',
      'airtel',
      'bsnl',
      'bill',
      'bills',
    ],
  },
  {
    category: 'Travel',
    keywords: [
      'uber',
      'ola',
      'rapido',
      'auto',
      'rickshaw',
      'cab',
      'taxi',
      'metro',
      'bus',
      'train',
      'irctc',
      'flight',
      'indigo',
      'airindia',
      'petrol',
      'diesel',
      'fuel',
      'cng',
      'parking',
      'toll',
      'fastag',
      'commute',
      'ferry',
      'travel',
      'trip',
      'bike',
    ],
  },
  {
    category: 'Groceries',
    keywords: [
      'grocery',
      'groceries',
      'milk',
      'doodh',
      'bread',
      'eggs',
      'butter',
      'cheese',
      'paneer',
      'curd',
      'dahi',
      'vegetable',
      'vegetables',
      'veggies',
      'sabzi',
      'fruit',
      'fruits',
      'rice',
      'atta',
      'flour',
      'dal',
      'oil',
      'sugar',
      'salt',
      'masala',
      'kirana',
      'supermarket',
      'dmart',
      'bigbasket',
      'blinkit',
      'zepto',
      'instamart',
      'jiomart',
      'ration',
    ],
  },
  {
    category: 'Food & Dining',
    keywords: [
      'ice cream',
      'cold drink',
      'chai',
      'tea',
      'coffee',
      'cafe',
      'starbucks',
      'ccd',
      'lunch',
      'dinner',
      'breakfast',
      'brunch',
      'snack',
      'snacks',
      'food',
      'meal',
      'restaurant',
      'dhaba',
      'biryani',
      'pizza',
      'burger',
      'momos',
      'samosa',
      'dosa',
      'idli',
      'thali',
      'maggi',
      'noodles',
      'roll',
      'sandwich',
      'cake',
      'pastry',
      'bakery',
      'juice',
      'lassi',
      'shake',
      'swiggy',
      'zomato',
      'dominos',
      'kfc',
      'mcdonald',
      'subway',
      'canteen',
      'tiffin',
      'mess',
      'water',
      'soda',
    ],
  },
  {
    category: 'Entertainment',
    keywords: [
      'movie',
      'cinema',
      'pvr',
      'inox',
      'bookmyshow',
      'netflix',
      'hotstar',
      'disney',
      'spotify',
      'youtube',
      'zee5',
      'sonyliv',
      'gaming',
      'game',
      'steam',
      'ps5',
      'concert',
      'bowling',
      'party',
      'outing',
      'ticket',
    ],
  },
  {
    category: 'Education',
    keywords: [
      'books',
      'book',
      'notebook',
      'pen',
      'stationery',
      'printout',
      'print',
      'xerox',
      'photocopy',
      'course',
      'udemy',
      'coursera',
      'tuition',
      'coaching',
      'school',
      'college',
      'fees',
      'exam',
      'library',
      'workshop',
    ],
  },
  {
    category: 'Shopping',
    keywords: [
      'amazon',
      'flipkart',
      'myntra',
      'ajio',
      'meesho',
      'nykaa',
      'shopping',
      'clothes',
      'shirt',
      'tshirt',
      'jeans',
      'shoes',
      'sneakers',
      'bag',
      'watch',
      'gift',
      'electronics',
      'charger',
      'cable',
      'headphone',
      'earphones',
      'zudio',
      'decathlon',
      'mall',
    ],
  },
  {
    category: 'Personal',
    keywords: [
      'haircut',
      'salon',
      'barber',
      'parlour',
      'spa',
      'gym',
      'fitness',
      'protein',
      'skincare',
      'grooming',
      'laundry',
      'dryclean',
      'ironing',
      'tailor',
      'cosmetics',
      'perfume',
      'personal',
    ],
  },
];

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function detectExpenseCategory(text: string): ExpenseCategory {
  const lower = text.toLowerCase();
  for (const group of CATEGORY_KEYWORD_GROUPS) {
    for (const kw of group.keywords) {
      const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(kw)}(?:$|[^a-z0-9])`, 'i');
      if (pattern.test(lower)) {
        return group.category;
      }
    }
  }
  return 'Other';
}

function formatTitle(raw: string): string {
  const cleaned = raw
    .replace(/^[\s\-:–—,|]+|[\s\-:–—,|]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Parses a natural single-line expense input such as:
 * "Chai 20", "Uber 250", "₹150 lunch", "250rs petrol", "2 chai 40".
 */
export function parseQuickExpense(input: string): ParsedQuickExpense | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Match numbers optionally paired with leading/trailing currency indicators
  const amountRegex =
    /(?:^|\s)((?:[₹$€£]|rs\.?|inr|usd|eur|gbp)\s*)?(\d+(?:,\d{3})*(?:\.\d{1,2})?)(?:\s*(?:rs\.?|inr|usd|eur|gbp))?(?=\s|$|[^\d.])/gi;

  const matches: {
    fullStart: number;
    fullEnd: number;
    value: number;
    hasCurrency: boolean;
  }[] = [];

  let match: RegExpExecArray | null;
  while ((match = amountRegex.exec(trimmed)) !== null) {
    const rawNum = match[2].replace(/,/g, '');
    const value = Math.round(Number(rawNum) * 100) / 100;
    if (!Number.isFinite(value) || value <= 0 || value > 1_000_000_000) {
      continue;
    }
    const prefixSpaceLen = match[0].startsWith(' ') ? 1 : 0;
    const hasCurrency = Boolean(match[1]) || /(?:rs\.?|inr|usd|eur|gbp)\s*$/i.test(match[0]);
    matches.push({
      fullStart: match.index + prefixSpaceLen,
      fullEnd: match.index + match[0].length,
      value,
      hasCurrency,
    });
  }

  if (matches.length === 0) return null;

  // Prefer the last currency-tagged amount; otherwise use the last numeric amount in the phrase
  const currencyMatches = matches.filter((m) => m.hasCurrency);
  const chosen =
    currencyMatches.length > 0
      ? currencyMatches[currencyMatches.length - 1]
      : matches[matches.length - 1];

  const remaining = `${trimmed.slice(0, chosen.fullStart)} ${trimmed.slice(chosen.fullEnd)}`;
  const title = formatTitle(remaining).slice(0, 120);
  if (!title) return null;

  const category = detectExpenseCategory(title);

  return {
    amount: chosen.value,
    title,
    category,
  };
}

export function formatQuickPreviewAmount(amount: number, currency: CurrencyCode): string {
  const symbol = CURRENCY_SYMBOL_BY_CODE[currency] || '₹';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
  }).format(amount);
  return `${symbol}${formatted}`;
}
