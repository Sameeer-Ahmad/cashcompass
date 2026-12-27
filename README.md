# CashCompass

A free app for keeping track of your own money. You add what you earn, spend and save. CashCompass shows what's left for the month, which bills are due, and how close you are to your savings goals.

**Live app: [cashcompass-app.vercel.app](https://cashcompass-app.vercel.app)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/home/dashboard-dark.webp">
  <img src="public/home/dashboard-light.webp" alt="The Dashboard with the money left this month and a chart of where the money went">
</picture>

The pictures show an invented user.

## What you can do

- **Dashboard:** see how much is left this month, and how much you can still spend each day.
- **Transactions:** add what you spent, received, saved or moved. Search and filter them, record refunds, and undo a delete.
- **Bank & Cash:** keep the balance of your bank accounts, cash, wallets and cards in one place.
- **Budget:** plan how much goes to needs, wants and savings, and set a limit for each category.
- **Savings Goals:** see how much to save each month to have something on time.
- **Monthly Bills:** see what's due and what's paid.
- **Repeating Transactions:** set up your salary or a subscription once, then just confirm it when the day comes.
- **Reports:** compare months, categories and accounts.
- **Money Guide:** ask why your spending changed, get a limit for each category, and find small ways to save. It uses Google Gemini.
- **Your data:** add a bank statement as a CSV file, download your transactions, or delete your account with everything in it.

It works on phones and computers, in a light and a dark theme. All amounts are in Indian rupees.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/home/goal-dark.webp">
    <img src="public/home/goal-light.webp" width="32%" align="top" alt="A savings goal for a trip">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/home/bills-dark.webp">
    <img src="public/home/bills-light.webp" width="32%" align="top" alt="The bills of the month">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/home/plan-dark.webp">
    <img src="public/home/plan-light.webp" width="32%" align="top" alt="A plan for needs, wants and savings">
  </picture>
</p>

## Built with

| Part           | Tools                                        |
| -------------- | -------------------------------------------- |
| App            | React 19, TypeScript, Vite, React Router     |
| Look           | Tailwind CSS 4, Lucide icons                 |
| Login and data | Firebase Authentication, Cloud Firestore     |
| Money Guide    | Google Gemini, called from a Vercel function |
| Hosting        | Vercel                                       |

The charts, forms and dialogs are made for this app, without a chart or component library.

## How the Money Guide works

The app does the maths, and Gemini only explains it.

1. The app adds up your month and sends only the amounts and category ids, never your name, email or notes.
2. The server checks your login and counts the request. Each person gets 10 a day.
3. Gemini answers in simple words. It can only suggest amounts the app worked out.
4. The answer is saved, and nothing changes until you say so.

## Good to know

- People can read and change only their own data. The [Firestore rules](firestore.rules) make sure of it.
- The Gemini key stays on the server, so nobody can see it in the browser.
- Money is saved in paise, as whole numbers, because decimals like 0.1 + 0.2 aren't exact in JavaScript.
- Balances are always worked out from the transactions, so they can't be out of step.

## Run it on your computer

You need Node.js 22.22 and Java 25, or newer. You don't need a Firebase account, because it runs with practice data.

```bash
git clone https://github.com/Sameeer-Ahmad/cashcompass.git
cd cashcompass
npm install
npm run emulators
```

Keep that terminal open, and run this in a second one:

```bash
npm run dev:emulators
```

Open http://localhost:5173 and create an account with any email. The link to confirm it shows up in the first terminal.

To use your own Firebase project and Gemini key, copy [.env.example](.env.example) to `.env.local`, fill it in, and run `npm run dev`.
