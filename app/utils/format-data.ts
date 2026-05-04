import DOMPurify from "isomorphic-dompurify";

/**
 * Helper to format number to KB, return string
 * n >= 1024 return MB else return KB
 */
export function FmtSizeKB(n: number): string {
  if (n >= 1024) return `${(n / 1024).toFixed(2)} MB`;
  return `${n.toFixed(2)} KB`;
}

/**
 * Helper to cut long hash, return string
 */
export function ShortHash(h: string): string {
  if (!h) return "";
  return h.length <= 14 ? h : `${h.slice(0, 10)}…${h.slice(-4)}`;
}

export type DateFormat = | "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD" | "DD MMM YYYY" | "dddd, DD MMM YYYY" | "DD MMM YYYY HH:mm" | "ISO";

/**
 * Format date into readable string
 */
export const FmtDate = (
  dateInput: string | Date,
  format: DateFormat = "DD MMM YYYY"
): string => {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const monthIndex = date.getMonth();
  const day = date.getDate();
  const dayOfWeekIndex = date.getDay();

  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  const daysOfWeek = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

  const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];

  const DD = String(day).padStart(2, "0");
  const MM = String(monthIndex + 1).padStart(2, "0");
  const monthName = months[monthIndex] ?? "";
  const MMM = monthName.slice(0, 3);
  const MMMM = monthName;
  const dddd = daysOfWeek[dayOfWeekIndex];

  switch (format) {
    case "DD/MM/YYYY":
      return `${DD}/${MM}/${year}`;

    case "MM/DD/YYYY":
      return `${MM}/${DD}/${year}`;

    case "YYYY-MM-DD":
      return `${year}-${MM}-${DD}`;

    case "DD MMM YYYY":
      return `${DD} ${MMM} ${year}`;

    case "dddd, DD MMM YYYY":
      return `${dddd}, ${DD} ${MMM} ${year}`;

    case "DD MMM YYYY HH:mm":
      return `${DD} ${MMM} ${year} ${hours}:${minutes}`;

    case "ISO":
      return date.toISOString();

    default:
      return `${DD} ${MMM} ${year}`;
  }
};

/**
 * Sanitizing HTML content
 */
export function SanitizeHtml(html: string) {
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
  });
}

export function sha256hex(str: string): string {
    function rightRotate(value: number, amount: number): number {
        return (value >>> amount) | (value << (32 - amount))
    }

    const mathPow = Math.pow
    const maxWord = mathPow(2, 32)
    let result = ""

    const words: number[] = []
    const asciiBitLength = str.length * 8

    // FIX: pre-size arrays
    const hash: number[] = new Array(8).fill(0)
    const k: number[] = new Array(64).fill(0)

    let primeCounter = 0
    const isComposite: Record<number, boolean> = {}

    for (let candidate = 2; primeCounter < 64; candidate++) {
        if (!isComposite[candidate]) {
            for (let i = candidate * candidate; i < 313; i += candidate) {
                isComposite[i] = true
            }

            if (primeCounter < 8) {
                hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0
            }

            k[primeCounter] = (mathPow(candidate, 1 / 3) * maxWord) | 0
            primeCounter++
        }
    }

    let i: number
    let j: number

    str += "\x80"
    while ((str.length % 64) !== 56) str += "\x00"

    for (i = 0; i < str.length; i++) {
        const code = str.charCodeAt(i)
        if (code >> 8) return ""

        words[i >> 2] = (words[i >> 2] ?? 0) | (code << (((3 - i) % 4) * 8))
    }

    words[words.length] = (asciiBitLength / maxWord) | 0
    words[words.length] = asciiBitLength

    for (j = 0; j < words.length; ) {
        const w: number[] = new Array(64).fill(0)

        for (i = 0; i < 16; i++) {
            w[i] = words[j + i] ?? 0
        }
        j += 16

        const oldHash = hash.slice()

        for (i = 0; i < 64; i++) {
            if (i >= 16) {
                const s0 =
                    rightRotate(w[i - 15]!, 7) ^
                    rightRotate(w[i - 15]!, 18) ^
                    (w[i - 15]! >>> 3)

                const s1 =
                    rightRotate(w[i - 2]!, 17) ^
                    rightRotate(w[i - 2]!, 19) ^
                    (w[i - 2]! >>> 10)

                w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) | 0
            }

            const a = hash[0]
            const b = hash[1]
            const c = hash[2]
            const d = hash[3]
            const e = hash[4]
            const f = hash[5]
            const g = hash[6]
            const h = hash[7]

            const temp1 =
                h! +
                (rightRotate(e!, 6) ^ rightRotate(e!, 11) ^ rightRotate(e!, 25)) +
                ((e! & f!) ^ (~e! & g!)) +
                k[i]! +
                w[i]!

            const temp2 =
                (rightRotate(a!, 2) ^ rightRotate(a!, 13) ^ rightRotate(a!, 22)) +
                ((a! & b!) ^ (a! & c!) ^ (b! & c!))

            hash[0] = (temp1 + temp2) | 0
            hash[1] = a!
            hash[2] = b!
            hash[3] = c!
            hash[4] = (d! + temp1) | 0
            hash[5] = e!
            hash[6] = f!
            hash[7] = g!
        }

        for (i = 0; i < 8; i++) {
            hash[i] = (hash[i]! + oldHash[i]!) | 0
        }
    }

    for (i = 0; i < 8; i++) {
        for (j = 3; j >= 0; j--) {
            const b = (hash[i]! >> (j * 8)) & 255
            result += (b < 16 ? "0" : "") + b.toString(16)
        }
    }

    return result
}