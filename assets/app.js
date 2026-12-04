/* SmartSpark Tools — three calculators, no libraries, nothing stored */

(function () {
  'use strict';

  var root = document.documentElement;
  var usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  var usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function money(v) { return Math.abs(v) >= 1000 ? usd0.format(Math.round(v)) : usd2.format(v); }
  function num(el, fallback) {
    var v = parseFloat(String(el.value).replace(/[^0-9.\-]/g, ''));
    return isFinite(v) && v >= 0 ? v : fallback;
  }
  function fvMonthly(monthly, annualRatePct, years) {
    var r = annualRatePct / 100 / 12;
    var n = Math.round(years * 12);
    if (r === 0) return monthly * n;
    return monthly * ((Math.pow(1 + r, n) - 1) / r);
  }

  /* ---------- theme ---------- */
  var toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('ss-theme', root.dataset.theme); } catch (e) {}
      var meta = document.querySelector('meta[name="theme-color"]:not([media])');
      if (meta) meta.setAttribute('content', root.dataset.theme === 'dark' ? '#070a12' : '#f5f6f9');
      if (typeof drawChart === 'function') drawChart();
    });
  }

  /* ---------- 01 subscription leak ---------- */
  var subList = document.getElementById('sub-list');
  var subYear = document.getElementById('sub-year');
  var subMonth = document.getElementById('sub-month');
  var subWeek = document.getElementById('sub-week');
  var subCount = document.getElementById('sub-count');
  var subFuture = document.getElementById('sub-future');
  var subCallout = document.getElementById('sub-callout');

  function subRows() {
    return Array.prototype.slice.call(subList.querySelectorAll('.sub-row'));
  }

  function rowMonthly(row) {
    var amount = parseFloat(row.querySelector('.amount').value);
    if (!isFinite(amount) || amount < 0) return 0;
    var cycle = row.querySelector('.cycle').value;
    return cycle === 'y' ? amount / 12 : amount;
  }

  function recalcSubs() {
    var monthlies = subRows().map(rowMonthly).filter(function (v) { return v > 0; });
    var monthly = monthlies.reduce(function (a, b) { return a + b; }, 0);
    var yearly = monthly * 12;

    subMonth.textContent = usd2.format(monthly);
    subYear.textContent = money(yearly);
    subWeek.textContent = usd2.format(monthly / 4.345);
    subCount.textContent = String(monthlies.length);
    subFuture.textContent = money(fvMonthly(monthly, 7, 10));

    var sorted = monthlies.slice().sort(function (a, b) { return a - b; });
    var drop = sorted.slice(0, Math.min(3, sorted.length)).reduce(function (a, b) { return a + b; }, 0);
    var keep = drop * 12;
    if (monthlies.length === 0) {
      subCallout.innerHTML = 'Add a subscription to see what it costs you over a year.';
    } else if (monthlies.length <= 3) {
      subCallout.innerHTML = 'You listed <b>' + monthlies.length + '</b> recurring charge' + (monthlies.length === 1 ? '' : 's') + '. Dropping the cheapest one saves <b class="mono">' + money(drop * 12) + '</b> a year.';
    } else {
      subCallout.innerHTML = 'Cancel the three cheapest and you keep <b class="mono">' + money(keep) + '</b> a year. That is a flight, not a rounding error.';
    }
  }

  function wireRow(row) {
    row.querySelectorAll('input, select').forEach(function (el) {
      el.addEventListener('input', recalcSubs);
      el.addEventListener('change', recalcSubs);
    });
    row.querySelector('.sub-del').addEventListener('click', function () {
      if (subRows().length <= 1) {
        row.querySelector('input[type="text"]').value = '';
        row.querySelector('.amount').value = '';
      } else {
        row.remove();
      }
      recalcSubs();
    });
  }

  if (subList) {
    subRows().forEach(wireRow);
    recalcSubs();

    document.getElementById('add-sub').addEventListener('click', function () {
      var row = document.createElement('div');
      row.className = 'sub-row';
      row.innerHTML =
        '<input type="text" placeholder="Subscription name" aria-label="Subscription name">' +
        '<select class="cycle" aria-label="Billing cycle"><option value="m">/month</option><option value="y">/year</option></select>' +
        '<div class="input"><span class="pre">$</span><input class="amount" type="number" min="0" step="0.01" value="" aria-label="Amount"></div>' +
        '<button class="sub-del" type="button" aria-label="Remove subscription">×</button>';
      subList.appendChild(row);
      wireRow(row);
      row.querySelector('input[type="text"]').focus();
      recalcSubs();
    });
  }

  /* ---------- 02 compound interest ---------- */
  var cStart = document.getElementById('c-start');
  var cMonthly = document.getElementById('c-monthly');
  var cRate = document.getElementById('c-rate');
  var cYears = document.getElementById('c-years');
  var cFinal = document.getElementById('c-final');
  var cContrib = document.getElementById('c-contrib');
  var cGrowth = document.getElementById('c-growth');
  var cShare = document.getElementById('c-share');
  var cCallout = document.getElementById('c-callout');
  var cChart = document.getElementById('c-chart');
  var yearsOut = document.getElementById('years-out');

  var lastSeries = null;

  function compoundSeries() {
    var start = num(cStart, 0);
    var monthly = num(cMonthly, 0);
    var rate = num(cRate, 7);
    var years = parseInt(cYears.value, 10) || 1;
    var r = rate / 100 / 12;
    var series = [];
    var balance = start;
    var contributed = start;
    var points = Math.min(96, Math.max(12, years * 4));

    for (var i = 0; i <= points; i++) {
      var monthsElapsed = Math.round((years * 12) * (i / points));
      balance = start * Math.pow(1 + r, monthsElapsed) + (r === 0 ? monthly * monthsElapsed : monthly * ((Math.pow(1 + r, monthsElapsed) - 1) / r));
      contributed = start + monthly * monthsElapsed;
      series.push({ year: years * (i / points), balance: balance, contributed: contributed });
    }
    return { series: series, start: start, monthly: monthly, rate: rate, years: years };
  }

  function drawChart() {
    if (!cChart || !lastSeries) return;
    var W = 420, H = 190, padL = 46, padR = 10, padT = 12, padB = 26;
    var series = lastSeries.series;
    var maxY = series[series.length - 1].balance || 1;
    var maxX = lastSeries.years || 1;

    function x(v) { return padL + (v / maxX) * (W - padL - padR); }
    function y(v) { return H - padB - (v / maxY) * (H - padT - padB); }

    var pathBalance = '', pathContrib = '';
    series.forEach(function (p, i) {
      pathBalance += (i === 0 ? 'M' : 'L') + x(p.year).toFixed(1) + ' ' + y(p.balance).toFixed(1);
      pathContrib += (i === 0 ? 'M' : 'L') + x(p.year).toFixed(1) + ' ' + y(p.contributed).toFixed(1);
    });
    var areaBalance = pathBalance + 'L' + x(maxX).toFixed(1) + ' ' + y(0) + 'L' + x(0) + ' ' + y(0) + 'Z';

    var grid = '';
    for (var g = 0; g <= 3; g++) {
      var gv = maxY * (g / 3);
      grid += '<line class="grid-line" x1="' + padL + '" y1="' + y(gv).toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y(gv).toFixed(1) + '"/>';
      grid += '<text x="' + (padL - 6) + '" y="' + (y(gv) + 3).toFixed(1) + '" text-anchor="end">' + shortMoney(gv) + '</text>';
    }

    var xTicks = '';
    var tickCount = maxX <= 10 ? 5 : 4;
    for (var t = 0; t <= tickCount; t++) {
      var xv = maxX * (t / tickCount);
      xTicks += '<text x="' + x(xv).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + Math.round(xv) + (t === tickCount ? 'y' : '') + '</text>';
    }

    var last = series[series.length - 1];
    cChart.innerHTML =
      grid +
      '<path class="area-total" d="' + areaBalance + '"/>' +
      '<path class="line-total" d="' + pathBalance + '"/>' +
      '<path class="line-contrib" d="' + pathContrib + '"/>' +
      '<circle class="dot" cx="' + x(last.year).toFixed(1) + '" cy="' + y(last.balance).toFixed(1) + '" r="3.6"/>' +
      xTicks;
  }

  function shortMoney(v) {
    if (v >= 1000000) return '$' + (v / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (v >= 1000) return '$' + Math.round(v / 1000) + 'k';
    return '$' + Math.round(v);
  }

  function recalcCompound() {
    var data = compoundSeries();
    lastSeries = data;
    var last = data.series[data.series.length - 1];
    var contributed = data.start + data.monthly * data.years * 12;
    var growth = last.balance - contributed;
    var share = last.balance > 0 ? Math.round((growth / last.balance) * 100) : 0;

    cFinal.textContent = money(last.balance);
    cContrib.textContent = money(contributed);
    cGrowth.textContent = money(growth);
    cShare.textContent = share + '%';
    yearsOut.textContent = data.years + (data.years === 1 ? ' year' : ' years');
    cCallout.innerHTML = growth <= 0
      ? 'With these numbers, the balance is almost entirely money you put in. Time and a positive return are what change that.'
      : 'Money you deposited is <b>' + (100 - share) + '%</b> of the final balance. The other <b>' + share + '%</b> is interest you did not work for.';
    drawChart();
  }

  if (cStart) {
    [cStart, cMonthly, cRate, cYears].forEach(function (el) {
      el.addEventListener('input', recalcCompound);
      el.addEventListener('change', recalcCompound);
    });
    recalcCompound();
    window.addEventListener('resize', drawChart);
  }

  /* ---------- 03 50/30/20 ---------- */
  var bIncome = document.getElementById('b-income');
  var bPreset = document.getElementById('b-preset');
  var bNeeds = document.getElementById('b-needs');
  var bWants = document.getElementById('b-wants');
  var bSavings = document.getElementById('b-savings');
  var bSave = document.getElementById('b-save');
  var bYear = document.getElementById('b-year');
  var bFuture = document.getElementById('b-future');
  var bNeedsBar = document.getElementById('b-needs-bar');
  var bWantsBar = document.getElementById('b-wants-bar');
  var bSavBar = document.getElementById('b-sav-bar');
  var needsLbl = document.getElementById('b-needs-lbl');
  var wantsLbl = document.getElementById('b-wants-lbl');
  var savLbl = document.getElementById('b-sav-lbl');

  function recalcBudget() {
    var income = num(bIncome, 0);
    var parts = (bPreset.value || '50,30,20').split(',').map(Number);
    var needs = income * parts[0] / 100;
    var wants = income * parts[1] / 100;
    var savings = income * parts[2] / 100;

    bNeeds.textContent = money(needs);
    bWants.textContent = money(wants);
    bSavings.textContent = money(savings);
    bSave.textContent = money(savings);
    bYear.textContent = money(savings * 12);
    bFuture.textContent = money(fvMonthly(savings, 7, 30));

    bNeedsBar.style.width = parts[0] + '%';
    bWantsBar.style.width = parts[1] + '%';
    bSavBar.style.width = parts[2] + '%';

    needsLbl.textContent = 'Needs · ' + parts[0] + '%';
    wantsLbl.textContent = 'Wants · ' + parts[1] + '%';
    savLbl.textContent = 'Savings · ' + parts[2] + '%';
  }

  if (bIncome) {
    [bIncome, bPreset].forEach(function (el) {
      el.addEventListener('input', recalcBudget);
      el.addEventListener('change', recalcBudget);
    });
    recalcBudget();
  }
})();
