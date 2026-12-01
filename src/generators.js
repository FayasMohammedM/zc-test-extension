/**
 * Sample data generators tailored for Zoho Creator 6 field types and semantic labels.
 * Supports test modes: 'realistic', 'minimal', 'boundary'.
 * Exposed on window.ZCSampleGenerators so content.js can use it across all frames.
 */
(function (global) {
  'use strict';

  const LOCALES = {
    US: {
      firstNames: ['Alex', 'Jordan', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Jamie', 'Avery'],
      lastNames: ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Wilson'],
      cities: ['Austin', 'Seattle', 'Denver', 'Boston', 'Chicago', 'San Diego', 'Atlanta'],
      states: ['Texas', 'Washington', 'Colorado', 'Massachusetts', 'Illinois', 'California', 'Georgia'],
      countries: ['United States'],
      streets: ['742 Evergreen Terrace', '1200 Market Street', '450 Lexington Ave', '88 Pinehurst Blvd'],
      postal: () => String(randInt(10001, 99950)),
      phone: () => `+1555${randInt(200, 999)}${randInt(1000, 9999)}`,
      phoneLocal: () => `555${randInt(200, 999)}${randInt(1000, 9999)}`,
      companies: ['Acme Corp', 'Northstar Systems', 'BluePeak Solutions', 'Vertex Labs', 'Summit Tech']
    },
    IN: {
      firstNames: ['Aarav', 'Vivaan', 'Ananya', 'Diya', 'Karthik', 'Priya', 'Rohan', 'Sneha'],
      lastNames: ['Sharma', 'Verma', 'Iyer', 'Nair', 'Patel', 'Reddy', 'Gupta', 'Kulkarni'],
      cities: ['Chennai', 'Bengaluru', 'Hyderabad', 'Mumbai', 'Pune', 'Kochi', 'Coimbatore'],
      states: ['Tamil Nadu', 'Karnataka', 'Telangana', 'Maharashtra', 'Kerala'],
      countries: ['India'],
      streets: ['42 Anna Salai', '18 MG Road', '7B Jubilee Hills', '104 Indiranagar 100ft Rd'],
      postal: () => String(randInt(600001, 641045)),
      phone: () => `+9198${randInt(10000000, 99999999)}`,
      phoneLocal: () => `98${randInt(10000000, 99999999)}`,
      companies: ['Zylker Technologies', 'Vanguard Softwares', 'Crestline Infotech', 'Kaveri Logistics']
    },
    UK: {
      firstNames: ['Oliver', 'Amelia', 'George', 'Isla', 'Harry', 'Ava', 'Jack', 'Mia'],
      lastNames: ['Taylor', 'Davies', 'Evans', 'Thomas', 'Roberts', 'Walker', 'Wright'],
      cities: ['London', 'Manchester', 'Bristol', 'Edinburgh', 'Leeds', 'Birmingham'],
      states: ['Greater London', 'Greater Manchester', 'West Yorkshire', 'Midlothian'],
      countries: ['United Kingdom'],
      streets: ['221B Baker Street', '14 Kingfisher Lane', '88 Victoria Road', '5 Abbey Close'],
      postal: () => `SW1A ${randInt(1, 9)}AA`,
      phone: () => `+447700${randInt(100000, 999999)}`,
      phoneLocal: () => `07700${randInt(100000, 999999)}`,
      companies: ['Albion Digital', 'Thames Consulting', 'Crown & Oak Ltd', 'Sterling Works']
    }
  };

  const LOREM_WORDS = [
    'sample', 'verification', 'testing', 'workflow', 'record', 'automation',
    'portal', 'customer', 'invoice', 'onboarding', 'standard', 'approved',
    'processed', 'validated', 'scheduled', 'priority', 'enterprise', 'active'
  ];

  const ALNUM_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'.split('');
  const WORD_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_'.split('');
  const LOWER_ALNUM_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789'.split('');

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function formatDate(date, formatHint) {
    const yyyy = date.getFullYear();
    const mm = pad2(date.getMonth() + 1);
    const dd = pad2(date.getDate());
    const mmm = MONTHS_SHORT[date.getMonth()];
    const hint = (formatHint || '').toLowerCase();

    if (hint.includes('dd-mmm-yyyy')) return `${dd}-${mmm}-${yyyy}`;
    if (hint.includes('dd/mm/yyyy')) return `${dd}/${mm}/${yyyy}`;
    if (hint.includes('dd-mm-yyyy')) return `${dd}-${mm}-${yyyy}`;
    if (hint.includes('mm/dd/yyyy')) return `${mm}/${dd}/${yyyy}`;
    if (hint.includes('mm-dd-yyyy')) return `${mm}-${dd}-${yyyy}`;
    if (hint.includes('yyyy/mm/dd')) return `${yyyy}/${mm}/${dd}`;
    return `${yyyy}-${mm}-${dd}`;
  }

  function generateDate(isPastDob, formatHint) {
    const now = new Date();
    const d = new Date(now);
    if (isPastDob) {
      d.setFullYear(now.getFullYear() - randInt(22, 55));
      d.setMonth(randInt(0, 11));
      d.setDate(randInt(1, 28));
    } else {
      d.setDate(now.getDate() + randInt(-15, 30));
    }
    return formatDate(d, formatHint);
  }

  function generateTime(is12Hour, includeSeconds) {
    const h24 = randInt(9, 17);
    const m = pick(['00', '15', '30', '45']);
    const s = includeSeconds ? ':00' : '';
    if (is12Hour) {
      const ampm = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${pad2(h12)}:${m}${s} ${ampm}`;
    }
    return `${pad2(h24)}:${m}${s}`;
  }

  function generateSentence(wordCount) {
    const words = [];
    for (let i = 0; i < wordCount; i++) {
      words.push(pick(LOREM_WORDS));
    }
    words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
    return words.join(' ') + '.';
  }

  const DIAL_CODE_GENERATORS = {
    '+1': () => `${randInt(201, 989)}${randInt(200, 999)}${randInt(1000, 9999)}`,
    '+91': () => `${pick(['6', '7', '8', '9'])}${randInt(100000000, 999999999)}`,
    '+44': () => `7${randInt(100000000, 999999999)}`,
    '+971': () => `5${pick(['0', '2', '4', '5', '6', '8'])}${randInt(1000000, 9999999)}`,
    '+966': () => `5${randInt(10000000, 99999999)}`,
    '+65': () => `${pick(['8', '9'])}${randInt(1000000, 9999999)}`,
    '+61': () => `4${randInt(10000000, 99999999)}`,
    '+49': () => `1${pick(['5', '6', '7'])}${randInt(10000000, 99999999)}`,
    '+33': () => `${pick(['6', '7'])}${randInt(10000000, 99999999)}`,
    '+60': () => `1${randInt(10000000, 99999999)}`
  };

  const LOCALE_DEFAULT_DIAL = {
    US: '+1',
    IN: '+91',
    UK: '+44'
  };

  function generatePhoneForCountry(dialCode, includeDialPrefix) {
    let code = (dialCode || '').trim();
    const match = code.match(/\+\d{1,4}/);
    code = match ? match[0] : '';

    const gen = DIAL_CODE_GENERATORS[code];
    const national = gen ? gen() : `${pick(['7', '8', '9'])}${randInt(10000000, 99999999)}`;
    return includeDialPrefix && code ? `${code}${national}` : national;
  }

  function clampMaxLength(str, maxLength) {
    if (maxLength && maxLength > 0 && str.length > maxLength) {
      return str.slice(0, maxLength);
    }
    return str;
  }

  /**
   * Lightweight, zero-dependency regex-to-sample-string generator.
   * Supports ^/$, character classes [A-Z0-9], \d/\w/\s, quantifiers {n}, {m,n}, +, *, ?,
   * groups (...), and alternations (a|b).
   */
  function generateFromRegex(rawPattern) {
    if (!rawPattern || typeof rawPattern !== 'string') return null;
    let src = rawPattern.trim();
    if (src.startsWith('/') && src.lastIndexOf('/') > 0) {
      const lastSlash = src.lastIndexOf('/');
      src = src.slice(1, lastSlash);
    } else if (src.toLowerCase().startsWith('regex:')) {
      src = src.slice(6).trim();
    }

    function pickFromCharClass(cls) {
      const pool = [];
      let i = 0;
      if (cls[0] === '^') {
        // Negated class: fall back to safe alphanumeric
        return pick(ALNUM_CHARS);
      }
      while (i < cls.length) {
        if (cls[i] === '\\' && i + 1 < cls.length) {
          const next = cls[i + 1];
          if (next === 'd') pool.push(...'0123456789');
          else if (next === 'w') pool.push(...WORD_CHARS);
          else if (next === 's') pool.push(' ');
          else pool.push(next);
          i += 2;
        } else if (i + 2 < cls.length && cls[i + 1] === '-') {
          const start = cls.charCodeAt(i);
          const end = cls.charCodeAt(i + 2);
          for (let c = start; c <= end && pool.length < 128; c++) {
            pool.push(String.fromCharCode(c));
          }
          i += 3;
        } else {
          pool.push(cls[i]);
          i += 1;
        }
      }
      return pool.length > 0 ? pick(pool) : 'A';
    }

    function splitTopLevelAlternation(expr) {
      const parts = [];
      let depth = 0;
      let inClass = false;
      let start = 0;
      for (let i = 0; i < expr.length; i++) {
        const ch = expr[i];
        if (ch === '\\') { i++; continue; }
        if (ch === '[' && !inClass) inClass = true;
        else if (ch === ']' && inClass) inClass = false;
        else if (!inClass) {
          if (ch === '(') depth++;
          else if (ch === ')' && depth > 0) depth--;
          else if (ch === '|' && depth === 0) {
            parts.push(expr.slice(start, i));
            start = i + 1;
          }
        }
      }
      parts.push(expr.slice(start));
      return parts;
    }

    function evalExpr(expr) {
      const alts = splitTopLevelAlternation(expr);
      if (alts.length > 1) {
        return evalExpr(pick(alts));
      }

      let out = '';
      let i = 0;
      while (i < expr.length) {
        const ch = expr[i];
        if (ch === '^' || ch === '$') {
          i++;
          continue;
        }

        let unitGen = null;
        if (ch === '\\' && i + 1 < expr.length) {
          const esc = expr[i + 1];
          i += 2;
          if (esc === 'd') unitGen = () => String(randInt(0, 9));
          else if (esc === 'w') unitGen = () => pick(WORD_CHARS);
          else if (esc === 's') unitGen = () => ' ';
          else unitGen = () => esc;
        } else if (ch === '[') {
          let j = i + 1;
          while (j < expr.length) {
            if (expr[j] === '\\') { j += 2; continue; }
            if (expr[j] === ']') break;
            j++;
          }
          const cls = expr.slice(i + 1, j);
          i = j + 1;
          unitGen = () => pickFromCharClass(cls);
        } else if (ch === '(') {
          let depth = 1;
          let inClass = false;
          let j = i + 1;
          while (j < expr.length && depth > 0) {
            if (expr[j] === '\\') { j += 2; continue; }
            if (expr[j] === '[' && !inClass) inClass = true;
            else if (expr[j] === ']' && inClass) inClass = false;
            else if (!inClass) {
              if (expr[j] === '(') depth++;
              else if (expr[j] === ')') depth--;
            }
            j++;
          }
          let inner = expr.slice(i + 1, j - 1);
          if (inner.startsWith('?:')) inner = inner.slice(2);
          i = j;
          unitGen = () => evalExpr(inner);
        } else if (ch === '.') {
          i++;
          unitGen = () => pick(LOWER_ALNUM_CHARS);
        } else {
          i++;
          unitGen = () => ch;
        }

        // Parse quantifier
        let minRep = 1;
        let maxRep = 1;
        if (i < expr.length) {
          if (expr[i] === '?') {
            minRep = 0; maxRep = 1; i++;
          } else if (expr[i] === '*') {
            minRep = 0; maxRep = 2; i++;
          } else if (expr[i] === '+') {
            minRep = 1; maxRep = 3; i++;
          } else if (expr[i] === '{') {
            const m = expr.slice(i).match(/^\{(\d+)(?:,(\d*))?\}/);
            if (m) {
              minRep = parseInt(m[1], 10);
              maxRep = m[2] === undefined ? minRep : (m[2] === '' ? minRep + 3 : parseInt(m[2], 10));
              maxRep = Math.min(maxRep, 32);
              minRep = Math.min(minRep, maxRep);
              i += m[0].length;
            }
          }
        }

        const reps = randInt(minRep, maxRep);
        for (let r = 0; r < reps; r++) {
          out += unitGen();
        }
      }
      return out;
    }

    try {
      return evalExpr(src);
    } catch (_) {
      return null;
    }
  }

  /**
   * Generate a realistic value given field metadata.
   * @param {Object} meta - { kind, inputType, label, name, placeholder, formatHint, min, max, maxLength }
   * @param {Object} options - { locale, testMode, overrides }
   */
  function generateValue(meta, options) {
    const localeKey = (options && options.locale && LOCALES[options.locale]) ? options.locale : 'US';
    const testMode = (options && options.testMode) || 'realistic';
    const loc = LOCALES[localeKey];
    const overrides = (options && options.overrides) || {};

    const label = (meta.label || '').toLowerCase();
    const name = (meta.name || '').toLowerCase();
    const placeholder = (meta.placeholder || '').toLowerCase();
    const combined = `${label} ${name} ${placeholder}`.trim();

    // 1. Check user-defined custom overrides first (supports literal values OR /regex/ patterns)
    for (const [patternKey, customVal] of Object.entries(overrides)) {
      const p = patternKey.trim().toLowerCase();
      if (p && (label.includes(p) || name.includes(p))) {
        const valStr = String(customVal).trim();
        if ((valStr.startsWith('/') && valStr.lastIndexOf('/') > 0) || valStr.toLowerCase().startsWith('regex:')) {
          const generated = generateFromRegex(valStr);
          if (generated !== null) return clampMaxLength(generated, meta.maxLength);
        }
        return valStr;
      }
    }

    // 1b. If the field itself has an HTML5/Zoho pattern regex attribute, generate from it
    if (meta.pattern) {
      const fromAttr = generateFromRegex(meta.pattern);
      if (fromAttr !== null) return clampMaxLength(fromAttr, meta.maxLength);
    }

    const firstName = pick(loc.firstNames);
    const lastName = pick(loc.lastNames);
    const kind = meta.kind || 'text';

    // 2. Explicit HTML5 / ZC structural kinds
    if (kind === 'email' || /\b(e-?mail|mail_id)\b/.test(combined)) {
      if (testMode === 'minimal') return 'qa@a.co';
      return `${firstName.toLowerCase()}.${lastName.toLowerCase()}${randInt(10, 99)}@example.com`;
    }

    if (kind === 'url' || /\b(url|website|web_site|linkedin|portfolio|domain)\b/.test(combined)) {
      if (testMode === 'minimal') return 'https://a.co';
      return `https://www.${lastName.toLowerCase()}tech.example.com`;
    }

    if (kind === 'tel' || /\b(phone|mobile|cell|contact_no|telephone|whatsapp|fax)\b/.test(combined)) {
      const dialCode = meta.countryCode || LOCALE_DEFAULT_DIAL[localeKey] || '+1';
      const includePrefix = !meta.hasSeparateCountryCode && (placeholder.includes('+') || label.includes('international'));
      return generatePhoneForCountry(dialCode, includePrefix);
    }

    if (kind === 'date') {
      const isDob = /\b(dob|birth|born)\b/.test(combined);
      const hint = meta.formatHint || (meta.inputType === 'date' ? 'yyyy-MM-dd' : placeholder || 'dd-MMM-yyyy');
      return generateDate(isDob, meta.inputType === 'date' ? 'yyyy-MM-dd' : hint);
    }

    if (kind === 'datetime') {
      const isNative = meta.inputType === 'datetime-local';
      const d = generateDate(false, isNative ? 'yyyy-MM-dd' : (meta.formatHint || 'dd-MMM-yyyy'));
      const t = generateTime(!isNative && /am|pm/i.test(placeholder), !isNative && /ss/i.test(meta.formatHint || ''));
      return isNative ? `${d}T${t}` : `${d} ${t}`;
    }

    if (kind === 'time') {
      return generateTime(/am|pm/i.test(placeholder), false);
    }

    const isNumericSemantic = /\b(age|year|qty|quantity|count|units|seats|employees|number[_\s]?of|no[_\s]?of|price|amount|total|sub[_\s]?total|subtotal|grand[_\s]?total|cost|salary|revenue|fee|balance|rate|tax|vat|gst[_\s]?amount|percent|pct|discount|ownership|margin)\b/.test(combined);

    if (kind === 'number' || kind === 'decimal' || kind === 'currency' || kind === 'percent' || (kind === 'text' && isNumericSemantic)) {
      const min = typeof meta.min === 'number' && !Number.isNaN(meta.min) ? meta.min : 1;
      const max = typeof meta.max === 'number' && !Number.isNaN(meta.max) ? meta.max : (kind === 'percent' ? 100 : 1000);
      const lo = Math.max(min, 1);
      const hi = Math.max(lo + 1, Math.min(max, kind === 'percent' ? 100 : 5000));

      if (testMode === 'minimal') {
        return (kind === 'decimal' || kind === 'currency') ? `${lo}.00` : String(lo);
      }
      if (testMode === 'boundary') {
        const edge = max !== 1000 ? max : (kind === 'percent' ? 100 : 99999);
        return (kind === 'decimal' || kind === 'currency') ? `${edge}.99` : String(edge);
      }

      if (/\b(age)\b/.test(combined)) return String(randInt(21, 60));
      if (/\b(year)\b/.test(combined)) return String(randInt(2020, 2026));
      if (/\b(qty|quantity|count|units|seats|employees|number[_\s]?of|no[_\s]?of)\b/.test(combined)) return String(randInt(1, 25));

      if (kind === 'decimal' || kind === 'currency' || /\b(price|amount|total|sub[_\s]?total|subtotal|grand[_\s]?total|cost|salary|revenue|fee|balance|rate|tax|vat)\b/.test(combined)) {
        return (randInt(lo * 100, hi * 100) / 100).toFixed(2);
      }
      if (kind === 'percent' || /\b(percent|pct|discount|ownership|margin)\b/.test(combined)) {
        return String(randInt(5, 50));
      }
      return String(randInt(lo, hi));
    }

    // 3. Semantic text matching for Zoho Creator composite & text fields
    if (/\b(first[_\s]?name|fname|given[_\s]?name)\b/.test(combined)) return clampMaxLength(firstName, meta.maxLength);
    if (/\b(last[_\s]?name|lname|surname|family[_\s]?name)\b/.test(combined)) return clampMaxLength(lastName, meta.maxLength);
    if (/\b(middle[_\s]?name)\b/.test(combined)) return pick(['J.', 'M.', 'K.', 'R.']);
    if (/\b(full[_\s]?name|customer[_\s]?name|contact[_\s]?name|applicant|owner[_\s]?name|user[_\s]?name|name)\b/.test(combined)) {
      return clampMaxLength(`${firstName} ${lastName}`, meta.maxLength);
    }

    if (kind === 'textarea' || kind === 'richtext' || /\b(description|notes|remarks|comments|summary|details|bio|message)\b/.test(combined)) {
      if (testMode === 'minimal') return 'Sample note.';
      if (testMode === 'boundary') {
        const longText = `${generateSentence(14)} ${generateSentence(14)} ${generateSentence(12)}`;
        return clampMaxLength(longText, meta.maxLength || 500);
      }
      return clampMaxLength(`${generateSentence(8)} ${generateSentence(6)}`, meta.maxLength);
    }

    if (/\b(company|organization|organisation|business|merchant|vendor|account[_\s]?name|firm)\b/.test(combined)) {
      return clampMaxLength(pick(loc.companies), meta.maxLength);
    }

    if (/\b(street|address[_\s]?line|address1|addr1|building|landmark)\b/.test(combined)) {
      return clampMaxLength(pick(loc.streets), meta.maxLength);
    }
    if (/\b(address[_\s]?line[_\s]?2|address2|addr2|suite|apt|apartment)\b/.test(combined)) {
      return `Suite ${randInt(100, 950)}`;
    }
    if (/\b(city|town|district)\b/.test(combined)) return pick(loc.cities);
    if (/\b(state|province|region)\b/.test(combined)) return pick(loc.states);
    if (/\b(country|nation)\b/.test(combined)) return pick(loc.countries);
    if (/\b(zip|postal|pincode|pin[_\s]?code|postcode)\b/.test(combined)) return loc.postal();

    if (/\b(gst|gstin)\b/.test(combined)) return '33AABCU9603R1ZM';
    if (/\b(pan)\b/.test(combined)) return `ABCDE${randInt(1000, 9999)}F`;
    if (/\b(sku|code|ref|reference|serial|ticket|invoice[_\s]?no|order[_\s]?no|id)\b/.test(combined)) {
      return `TEST-${randInt(10000, 99999)}`;
    }
    if (/\b(title|subject|heading|designation|role|position)\b/.test(combined)) {
      return clampMaxLength(
        testMode === 'minimal' ? 'Test' : pick(['Senior Operations Manager', 'Q4 Sample Test Entry', 'Enterprise Onboarding Request', 'QA Verification Record']),
        meta.maxLength
      );
    }

    if (/\b(address)\b/.test(combined)) {
      return clampMaxLength(`${generateSentence(6)}`, meta.maxLength);
    }

    // Default Single Line fallback
    if (testMode === 'minimal') return 'Test';
    if (testMode === 'boundary') {
      const targetLen = meta.maxLength && meta.maxLength > 0 ? Math.min(meta.maxLength, 120) : 64;
      let s = `${generateSentence(8)} ${generateSentence(8)}`.replace(/\./g, '');
      while (s.length < targetLen) s += ' sample';
      return s.slice(0, targetLen);
    }

    return clampMaxLength(`Test ${generateSentence(3).replace('.', '')}`, meta.maxLength);
  }

  global.ZCSampleGenerators = {
    generateValue,
    generateFromRegex,
    generateDate,
    generateTime,
    randInt,
    pick
  };
})(typeof window !== 'undefined' ? window : globalThis);
