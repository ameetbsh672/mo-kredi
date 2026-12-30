# Mo Kredi

Offline hire purchase checker for Mauritius. It works out the real yearly rate of a deal from the shop's figures, compares it with the 12% cap, and tracks the payments.

- `npx expo start --go --lan` runs it in Expo Go (SDK 58)
- `npm test` checks the calculations
- `npm run typecheck` and `npm run lint`

`src/lib/deal.ts` holds all the calculations and the saved data shape. `src/lib/rules.ts` holds every number that comes from the law.

<!-- screenshots:start -->
<table>
  <tr>
    <td align="center" valign="top"><img src="docs/screenshots/check.png" width="240" alt="The real yearly rate"><br>The real yearly rate</td>
    <td align="center" valign="top"><img src="docs/screenshots/tracker.png" width="240" alt="Payments and the halfway point"><br>Payments and the halfway point</td>
    <td align="center" valign="top"><img src="docs/screenshots/compare.png" width="240" alt="Deals side by side"><br>Deals side by side</td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/screenshots/rights.png" width="240" alt="Your rights, with sections"><br>Your rights, with sections</td>
  </tr>
</table>

<sub>Rendered in a browser. System controls look different on a phone.</sub>
<!-- screenshots:end -->

## How open questions were settled

Read in the [Act](https://www.mra.mu/download/TheHirePurchaseAndCreditSaleAct1964.pdf) (amended to August 2025) and the [Regulations 2000](https://www.mcci.org/media/35807/hire-purchase-and-credit-sale-charges-regulations-2000.pdf):

- **Nominal rate.** The First Schedule of the Regulations defines the monthly rate as APR / 12, so the yearly rate is the monthly rate × 12.
- **Half the price** means half the hire purchase price: deposit, price and charges together (sections 2, 4(6) and 11).
- **Fees.** Section 4(5) and (6) say the price may not include other costs or fees, except late charges and legal costs. Installation is separate (section 19). The app shows the rate with and without fees and tells the buyer to ask what they are for.
- **Late charge:** the cap plus 2 points a year on the overdue amount (regulation 7).
- **Ending early:** a hirer who keeps the goods pays the rest of the price without the remaining charges (section 5(5)). The app estimates that amount.
- **12% cap:** no later change was found on 30 December 2026. This is a web search, not a check of every Government Gazette.

## Before a release build

- Ask the consumer protection unit whether 12% is still the cap, and have someone who knows the law check `src/lib/i18n.ts` (the `r_` texts).
- Have a fluent speaker check the Kreol in `src/lib/i18n.ts`.
- `app.json` blocks the `INTERNET` permission. A development build needs it to reach Metro, so remove that line for one.
- In Google Play's financial features declaration, describe the app as information only. It offers no credit.
