const KHMER_ONES = {
    0: "សូន្យ",
    1: "មួយ",
    2: "ពីរ",
    3: "បី",
    4: "បួន",
    5: "ប្រាំ",
    6: "ប្រាំមួយ",
    7: "ប្រាំពីរ",
    8: "ប្រាំបី",
    9: "ប្រាំបួន"
};

const KHMER_TENS = {
    0: "",
    1: "ដប់",
    2: "ម្ភៃ",
    3: "សាមសិប",
    4: "សែសិប",
    5: "ហាសិប",
    6: "ហុកសិប",
    7: "ចិតសិប",
    8: "ប៉ែតសិប",
    9: "កៅសិប"
};

const KHMER_POSITIONS = ["", "ដប់", "រយ", "ពាន់", "ម៉ឺន", "សែន", "លាន"];

const ENGLISH_ONES = [
    "Zero",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine"
];

const ENGLISH_TEENS = [
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen"
];

const ENGLISH_TENS = [
    "",
    "Ten",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety"
];

const ENGLISH_SCALE_NAMES = ["", "Thousand", "Million", "Billion", "Trillion", "Quadrillion", "Quintillion"];

const CURRENCY_LABELS = {
    KHR: "រៀល",
    USD: "ដុល្លារ"
};

function normalizeNumberInput(value) {
    let normalized = value.trim().replace(/[^0-9.]/g, "");
    const parts = normalized.split(".");

    if (parts.length > 2) {
        normalized = parts[0] + "." + parts.slice(1).join("");
    }

    if (normalized.startsWith("0") && normalized.length > 1 && normalized[1] !== ".") {
        normalized = normalized.replace(/^0+/, "") || "0";
    }

    if (normalized.startsWith(".")) {
        normalized = "0" + normalized;
    }

    if (parts[1] && parts[1].length > 2) {
        normalized = parts[0] + "." + parts[1].slice(0, 2);
    }

    return normalized;
}

function validateNumberString(value) {
    if (!/^[0-9]+(\.[0-9]{1,2})?$/.test(value)) {
        throw new Error("Only positive numbers with up to two decimal places are supported.");
    }

    return value;
}

function chunkConvertKhmer(segment) {
    let result = "";

    for (let index = 0; index < segment.length; index += 1) {
        const position = segment.length - index;
        const digit = Number(segment[index]);

        if (position === 1) {
            if (digit > 0) {
                result += KHMER_ONES[digit];
            }
        } else if (position === 2) {
            result += KHMER_TENS[digit];
        } else if (digit > 0) {
            result += KHMER_ONES[digit] + KHMER_POSITIONS[position - 1];
        }
    }

    return result;
}

function convertWholeKhmer(value) {
    const cleaned = value.replace(/^0+/, "");
    if (cleaned === "") {
        return KHMER_ONES[0];
    }

    if (cleaned.length <= 6) {
        return chunkConvertKhmer(cleaned);
    }

    const high = cleaned.slice(0, -6);
    const low = cleaned.slice(-6);
    const highWords = chunkConvertKhmer(high);
    const lowWords = chunkConvertKhmer(low);

    return `${highWords}លាន${lowWords}`;
}

function getCurrencyNames(currency, language) {
    const names = {
        kh: {
            USD: { whole: "ដុល្លា", fraction: "សេន" },
            KHR: { whole: "រៀល", fraction: "សេន" }
        },
        en: {
            USD: { whole: "Dollar", fraction: "Cent" },
            KHR: { whole: "Riel", fraction: "Cent" }
        }
    };

    return (names[language] && names[language][currency]) || null;
}

function numberToKhmerWords(input, currency = "") {
    if (typeof input === "number") {
        input = input.toString();
    }

    if (typeof input !== "string") {
        throw new Error("Input must be a string or number.");
    }

    const normalized = normalizeNumberInput(input);
    const safeValue = validateNumberString(normalized);
    const [whole, fraction] = safeValue.split(".");

    if (/^0+$/.test(whole)) {
        const zero = KHMER_ONES[0];
        const currencyNames = getCurrencyNames(currency, "kh");
        return currencyNames ? `${zero} ${currencyNames.whole}` : zero;
    }

    const wholeWords = convertWholeKhmer(whole);
    const fractionWords = fraction ? chunkConvertKhmer(fraction.padEnd(2, "0")) : "";
    const currencyNames = getCurrencyNames(currency, "kh");

    if (!currencyNames) {
        return fraction ? `${wholeWords}ចុច${fractionWords}` : wholeWords;
    }

    if (fractionWords) {
        return `${wholeWords}${currencyNames.whole}${fractionWords}${currencyNames.fraction}`;
    }

    return `${wholeWords}${currencyNames.whole}`;
}

function convertEnglishChunk(number) {
    if (number === 0) {
        return "";
    }

    if (number < 10) {
        return ENGLISH_ONES[number];
    }

    if (number < 20) {
        return ENGLISH_TEENS[number - 10];
    }

    if (number < 100) {
        const tensValue = Math.floor(number / 10);
        const remainder = number % 10;
        return `${ENGLISH_TENS[tensValue]}${remainder ? ` ${ENGLISH_ONES[remainder]}` : ""}`;
    }

    const hundreds = Math.floor(number / 100);
    const remainder = number % 100;
    return `${ENGLISH_ONES[hundreds]} Hundred${remainder ? ` ${convertEnglishChunk(remainder)}` : ""}`;
}

function numberToEnglishWords(input, currency = "") {
    if (typeof input === "number") {
        input = input.toString();
    }

    if (typeof input !== "string") {
        throw new Error("Input must be a string or number.");
    }

    const normalized = normalizeNumberInput(input);
    const safeValue = validateNumberString(normalized);
    const [whole, fraction] = safeValue.split(".");

    const groups = [];
    let remaining = whole;
    while (remaining.length > 0) {
        groups.unshift(remaining.slice(-3));
        remaining = remaining.slice(0, -3);
    }

    const words = groups
        .map((group, index) => {
            const number = Number(group);
            if (number === 0) {
                return "";
            }

            const scaleName = ENGLISH_SCALE_NAMES[groups.length - 1 - index];
            return `${convertEnglishChunk(number)}${scaleName ? ` ${scaleName}` : ""}`.trim();
        })
        .filter(Boolean)
        .join(" ");

    const fractionNumber = fraction ? Number(fraction.padEnd(2, "0")) : 0;
    const fractionWords = fraction ? convertEnglishChunk(fractionNumber) : "";

    const currencyNames = getCurrencyNames(currency, "en");
    if (!words) {
        return currencyNames ? `Zero ${currencyNames.whole}${fractionWords ? ` ${fractionWords} ${currencyNames.fraction}` : ""}` : "Zero";
    }

    if (!currencyNames) {
        return fractionWords ? `${words} point ${fractionWords}` : words;
    }

    if (fractionWords) {
        return `${words} ${currencyNames.whole} ${fractionWords} ${currencyNames.fraction}`;
    }

    return `${words} ${currencyNames.whole}`;
}

function appendCurrencyLabel(words, currency) {
    if (!currency) {
        return words;
    }

    const label = CURRENCY_LABELS[currency] || currency;
    return `${words} (${label})`;
}

function setPlaceholder(resultBox) {
    resultBox.innerHTML = '<span class="placeholder">Converted text will appear here...</span>';
}

function initializeConverter() {
    const amountInput = document.getElementById("amount");
    const resultBox = document.getElementById("result");
    const copyBtn = document.getElementById("copyBtn");
    const statusEl = document.getElementById("status");
    const languageSelect = document.getElementById("language");
    const currencySelect = document.getElementById("currency");

    function updateResult() {
        const normalizedValue = normalizeNumberInput(amountInput.value);
        amountInput.value = normalizedValue;

        if (!normalizedValue) {
            setPlaceholder(resultBox);
            statusEl.textContent = "";
            return;
        }

        try {
            const words =
                languageSelect.value === "en"
                    ? numberToEnglishWords(normalizedValue, currencySelect.value)
                    : numberToKhmerWords(normalizedValue, currencySelect.value);
            resultBox.textContent = words;
            statusEl.textContent = "";
        } catch (error) {
            resultBox.textContent = "";
            statusEl.textContent = error.message;
        }
    }

    amountInput.addEventListener("input", updateResult);
    languageSelect.addEventListener("change", updateResult);
    currencySelect.addEventListener("change", updateResult);

    copyBtn.addEventListener("click", async () => {
        const text = resultBox.innerText.trim();

        if (!text || text === "Converted text will appear here...") {
            statusEl.textContent = "Nothing to copy";
            return;
        }

        try {
            await navigator.clipboard.writeText(text);
            statusEl.textContent = "Copied to clipboard";
        } catch (error) {
            statusEl.textContent = "Copy failed";
        }
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeConverter);
} else {
    initializeConverter();
}
