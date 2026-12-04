# SmartSpark Tools

Free, no-sign-up money calculators for `SmartSpark Daily` (@smartspark_daily / @smartspark.daily) traffic. Static site, no build step, no backend.

## What is on the page

| Anchor | Tool | Math |
|---|---|---|
| `#leaks` | Subscription leak | monthly/yearly rows → monthly, yearly, weekly totals; 10-year opportunity cost at 7%/yr compounded monthly |
| `#compound` | Compound interest simulator | `FV = P(1+r)^n + m((1+r)^n − 1)/r`, monthly compounding, SVG chart of balance vs contributions |
| `#budget` | 50/30/20 split | take-home pay × preset (50/30/20, 60/25/15, 55/25/20, 45/25/30), plus 30-year value of the savings slice |

Everything runs client-side; nothing is stored or transmitted (only the light/dark preference sits in `localStorage`).

## Files

```
index.html          all three tools + recommendations + FAQ
assets/style.css    light/dark theme, responsive down to 360px
assets/app.js       calculator logic and SVG chart
assets/favicon.svg  icon
sitemap.xml         sitemap for Search Console
robots.txt          allow all + sitemap
```

## Editing

- Prices in the "Tools worth the $0 tier" cards are vendor terms; re-check them when touching that section.
- If a tool link becomes an affiliate link, add `rel="sponsored nofollow noopener"` and disclose it in the note under the grid.
- Keep the "not financial advice" line in the footer: the projections are hypothetical and the page says so.
