import { Debtor } from '../types';
import { recalculateDebtor } from '../utils/ledger';

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function daysAgo(days: number, hour = 14, minute = 20): string {
  const d = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function createSampleDebtors(): Debtor[] {
  const raw: Debtor[] = [
    {
      id: 'demo-1',
      name: 'Abdullayev Sardor',
      phone: '+998 90 412 33 18',
      note: "2 qop un, 5L o'simlik yog'i",
      balance: 450000,
      isDemo: true,
      createdAt: daysAgo(4, 11, 15),
      updatedAt: hoursAgo(2),
      transactions: [
        {
          id: 'demo-tx-1a',
          type: 'debt',
          amount: 150000,
          note: "5L o'simlik yog'i va choy",
          createdAt: hoursAgo(2),
        },
        {
          id: 'demo-tx-1b',
          type: 'debt',
          amount: 300000,
          note: '2 qop birinchi nav un',
          createdAt: daysAgo(4, 11, 15),
        },
      ],
    },
    {
      id: 'demo-2',
      name: 'Karimova Dilnoza',
      phone: '+998 93 581 09 44',
      note: 'Choy, shakar, bolalar tagligi',
      balance: 185000,
      isDemo: true,
      createdAt: daysAgo(6, 16, 40),
      updatedAt: daysAgo(1, 18, 10),
      transactions: [
        {
          id: 'demo-tx-2a',
          type: 'payment',
          amount: 100000,
          note: "Naqd to'lov",
          createdAt: daysAgo(1, 18, 10),
        },
        {
          id: 'demo-tx-2b',
          type: 'debt',
          amount: 285000,
          note: 'Choy, shakar, bolalar tagligi',
          createdAt: daysAgo(6, 16, 40),
        },
      ],
    },
    {
      id: 'demo-3',
      name: 'Toshmatov Jasurbek',
      phone: '+998 91 774 20 55',
      note: 'Qurilish mollari va sement',
      balance: 820000,
      isDemo: true,
      createdAt: daysAgo(5, 9, 30),
      updatedAt: daysAgo(2, 15, 45),
      transactions: [
        {
          id: 'demo-tx-3a',
          type: 'debt',
          amount: 500000,
          note: '5 qop sement',
          createdAt: daysAgo(2, 15, 45),
        },
        {
          id: 'demo-tx-3b',
          type: 'debt',
          amount: 320000,
          note: "Bo'yoq va mixlar",
          createdAt: daysAgo(5, 9, 30),
        },
      ],
    },
    {
      id: 'demo-4',
      name: 'Nazarova Malika',
      phone: '+998 94 215 67 80',
      note: 'Non, sut mahsulotlari',
      balance: 95000,
      isDemo: true,
      createdAt: daysAgo(1, 10, 5),
      updatedAt: hoursAgo(5),
      transactions: [
        {
          id: 'demo-tx-4a',
          type: 'debt',
          amount: 95000,
          note: 'Non, sariyog\', sut',
          createdAt: hoursAgo(5),
        },
      ],
    },
    {
      id: 'demo-5',
      name: 'Rahimov Bekzod',
      phone: '+998 97 302 11 90',
      note: "Go'sht va sabzavotlar",
      balance: 310000,
      isDemo: true,
      createdAt: daysAgo(7, 13, 20),
      updatedAt: daysAgo(3, 12, 0),
      transactions: [
        {
          id: 'demo-tx-5a',
          type: 'payment',
          amount: 140000,
          note: "Karta orqali to'landi",
          createdAt: daysAgo(3, 12, 0),
        },
        {
          id: 'demo-tx-5b',
          type: 'debt',
          amount: 450000,
          note: "3 kg go'sht, kartoshka, piyoz",
          createdAt: daysAgo(7, 13, 20),
        },
      ],
    },
    {
      id: 'demo-6',
      name: 'Yusupov Otabek',
      phone: '+998 90 618 45 12',
      note: "Ichimliklar va mevalar",
      balance: 0,
      isDemo: true,
      createdAt: daysAgo(9, 17, 0),
      updatedAt: daysAgo(1, 11, 30),
      settledAt: daysAgo(1, 11, 30),
      transactions: [
        {
          id: 'demo-tx-6a',
          type: 'payment',
          amount: 240000,
          note: "To'liq naqd yopildi",
          createdAt: daysAgo(1, 11, 30),
        },
        {
          id: 'demo-tx-6b',
          type: 'debt',
          amount: 240000,
          note: 'Ichimliklar va mevalar',
          createdAt: daysAgo(9, 17, 0),
        },
      ],
    },
    {
      id: 'demo-7',
      name: 'Soliyeva Gulnora',
      phone: '+998 99 845 77 03',
      note: 'Tozalash vositalari',
      balance: 0,
      isDemo: true,
      createdAt: daysAgo(12, 14, 10),
      updatedAt: daysAgo(4, 19, 0),
      settledAt: daysAgo(4, 19, 0),
      transactions: [
        {
          id: 'demo-tx-7a',
          type: 'payment',
          amount: 165000,
          note: "To'liq to'landi",
          createdAt: daysAgo(4, 19, 0),
        },
        {
          id: 'demo-tx-7b',
          type: 'debt',
          amount: 165000,
          note: 'Kir yuvish kukuni, sovun',
          createdAt: daysAgo(12, 14, 10),
        },
      ],
    },
  ];

  return raw.map((d) => recalculateDebtor(d));
}
