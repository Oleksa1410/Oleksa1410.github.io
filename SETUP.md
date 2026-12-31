# Налаштування сімейного бюджету на Neon і GitHub Pages

Ця інструкція описує повний шлях: від порожнього Neon-проєкту до сайту на GitHub Pages з власником і дружиною/чоловіком як учасниками.

> Застосунок уже написаний. Для роботи потрібні лише безкоштовний акаунт Neon і репозиторій GitHub. Пароль від Postgres у застосунок не потрапляє.

## 1. Створіть проєкт Neon

1. Зайдіть на [console.neon.tech](https://console.neon.tech) і створіть безкоштовний проєкт.
2. Регіон — **AWS** (Managed Better Auth доступний лише в AWS).
3. Не вмикайте **IP Allow** і **Private Networking** — із ними Neon Auth і Data API не працюватимуть.
4. Базу даних створюйте на **PostgreSQL 18 або нижчій версії**: Data API не підтримує PostgreSQL 19.
5. Назва проєкту й бази — будь-які. У прикладах нижче база називається `neondb`.

## 2. Увімкніть Neon Auth (email + пароль)

1. У Neon Console відкрийте проєкт → **Better Auth** (у деяких версіях консолі — **Auth**).
2. Увімкніть вхід **Sign-up with Email / Email and password**.
3. **Verify at Sign-up** рекомендовано залишити вимкненим. Якщо його ввімкнути, людина має підтвердити email кодом, а в застосунку поки немає окремого екрана для цього кроку.
4. У **Settings → Better Auth → Project Info** скопіюйте **Auth URL**. Він виглядає приблизно так:

   ```text
   https://ep-xxxxxxx.neonauth.eu-central-1.aws.neon.tech/neondb/auth
   ```

5. У **Auth → Configuration → Domains** додайте адресу майбутнього сайту:
   - `https://oleksa1410.github.io`

   Localhost-порти (зокрема `http://localhost:5173`) дозволені за замовчуванням, але якщо ви використовуєте інший домен або власний домен — додайте його теж. Протокол обов’язковий, слеш у кінці не потрібен.

> Trusted domains визначають не лише редиректи, а й дозволені `Origin` для входу/реєстрації. Без `https://oleksa1410.github.io` вхід на GitHub Pages завершиться помилкою `INVALID_ORIGIN`.

## 3. Увімкніть Data API

1. У Neon Console відкрийте **Postgres database → Data API**.
2. Натисніть **Configure Data API**.
3. Поставте позначку **Use Neon Auth** — Data API перевірятиме JWT від Neon Auth.
4. Поставте позначку **Grant public schema access** (основні права також продубльовані в SQL нижче).
5. Увімкніть **Enable Data API**.
6. На вкладці **API** скопіюйте **Data API URL**:

   ```text
   https://ep-xxxxxxx.apirest.eu-central-1.aws.neon.tech/neondb/rest/v1
   ```

7. У **Data API → Settings → Advanced settings → CORS allowed origins** додайте origin-адреси застосунку: `https://oleksa1410.github.io` і `http://localhost:5173`. Порожнє поле дозволяє запити з будь-якого домену (`*`) — це зручно для розробки, але для production краще обмежити список. Самі дані все одно захищені JWT і RLS, але CORS варто звузити.

## 4. Застосуйте схему

1. Відкрийте **SQL Editor** у Neon Console.
2. Вставте весь вміст файлу [`neon/schema.sql`](neon/schema.sql) і натисніть **Run**.
3. Поверніться на сторінку **Data API** і натисніть **Refresh schema cache** — Data API кешує схему й без оновлення може не побачити таблиці.

Скрипт створює:

- `members` — учасники бюджету;
- `invites` — одноразові запрошення;
- `categories` — категорії витрат і доходів;
- `transactions` — операції;
- `budgets` — місячні ліміти;
- `savings_goals` — скарбнички (сума, валюта UAH/USD/EUR/PLN, дедлайн, нотатка);
- `savings_contributions` — внески та зняття коштів зі скарбничок;
- RLS-політики: дані бачать лише учасники, запрошення — лише власник;
- функції `bootstrap_owner`, `bootstrap_available`, `redeem_invite`, `get_invite_info`, `update_my_name`;
- 18 стартових категорій.

Скрипт можна запускати повторно — він використовує `if not exists`, `create or replace` і не дублює стартові категорії. Якщо база вже налаштована, застосуйте послідовно [`neon/migrations/001_savings_goals.sql`](neon/migrations/001_savings_goals.sql) та [`neon/migrations/002_goal_currency.sql`](neon/migrations/002_goal_currency.sql), а потім натисніть **Refresh schema cache** у Data API.

## 5. Додайте адреси Neon у застосунок

У корені проєкту створіть `.env.local` (файл у `.gitignore`) з адресами з кроків 2 і 3:

```env
VITE_NEON_AUTH_URL=https://ep-xxxxxxx.neonauth.eu-central-1.aws.neon.tech/neondb/auth
VITE_NEON_DATA_API_URL=https://ep-xxxxxxx.apirest.eu-central-1.aws.neon.tech/neondb/rest/v1
```

Для GitHub Pages створіть такий самий за вмістом файл `.env.production` — його потрібно **закомітити**, бо під час збірки на GitHub Actions доступні лише файли репозиторію. Ці дві адреси є публічними: вони однаково потрапляють у JavaScript-бандл. Не додавайте туди пароль Postgres, `DATABASE_URL`, Neon API key чи паролі користувачів.

Приклад структури є у [`.env.example`](.env.example).

## 6. Запустіть локально й створіть власника

```powershell
npm ci
npm run dev
```

Відкрийте <http://localhost:5173>:

1. Натисніть **«Створити акаунт»**, вкажіть ім’я, email і пароль (мінімум 8 символів).
2. Після реєстрації застосунок побачить, що бюджет ще не створено, і запропонує **«Створити сімейний бюджет»**.
3. Введіть ім’я — ви станете **власником**. Цю дію можна зробити лише один раз.

> **Важливо:** не публікуйте сайт публічно до створення власника. Перший авторизований користувач на порожній базі стає власником; якщо сайт уже доступний стороннім, вони теоретично можуть зробити це першими. Репозиторій на цьому етапі тримайте приватним.

Якщо на порожній базі помилково створився не той власник, у SQL Editor можна виконати `delete from public.members;`, після чого зайти своїм акаунтом першим. Це видалить членство всіх користувачів (акаунти Neon Auth залишаться).

## 7. Додайте дружину/чоловіка та інших користувачів

У застосунку:

1. Відкрийте **«Учасники»**.
2. У блоці **«Запросити користувача»** введіть ім’я та email.
3. Натисніть **«Створити запрошення»** й скопіюйте посилання.
4. Надішліть посилання людині.

Що робить запрошений:

1. Відкриває посилання (воно містить одноразовий код).
2. Створює власний акаунт із власним паролем.
3. Приймає запрошення — і одразу бачить спільний бюджет.

Запрошення діє **7 днів** і використовується **один раз**. Скасувати його можна в розділі «Учасники» → «Запрошення». Посилання, створене на `localhost`, веде на `localhost`; для реального використання створюйте запрошення вже на опублікованому сайті.

## 8. Опублікуйте на GitHub Pages

Перед публікацією переконайтеся, що:

- власника вже створено (крок 6);
- `.env.production` містить обидві адреси Neon і закомічений;
- репозиторій `Oleksa1410/Oleksa1410.github.io` існує (це GitHub Pages user site, тому сайт віддається в корені).

Далі:

1. Зробіть репозиторій **публічним**: **Settings → General → Change repository visibility → Make public**. Безкоштовний GitHub Pages працює лише з публічними репозиторіями. Код застосунку стане видно всім, але паролів і даних бюджету в ньому немає: дані лежать у приватній базі Neon і захищені RLS.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions**. Не вибирайте «Deploy from a branch».
3. Переконайтеся, що адреса `https://oleksa1410.github.io` є в Neon Auth → Domains.
4. Закомітьте й запуште зміни в `main`:

   ```powershell
   git add .
   git commit -m "Family budget app"
   git push -u origin main
   ```

5. Відкрийте **Actions** у репозиторії. Workflow **Deploy to GitHub Pages** виконає `npm ci`, тести, збірку й публікацію. Після зеленого статусу сайт буде тут:

   **https://oleksa1410.github.io/**

Якщо репозиторій приватний, GitHub Pages для нього доступний лише на платних планах; у безкоштовному варіанті потрібен публічний репозиторій.

## 9. Як це працює зсередини

- GitHub Pages віддає лише статичні файли (React-бандл). Сервера в репозиторії немає.
- Під час входу Neon Auth перевіряє email і пароль і видає захищену сесію та короткоживучий JWT.
- Клієнт `@neon/neon-js` додає JWT до запитів **Neon Data API**.
- Data API виконує SQL під роллю `authenticated`. RLS-політики перевіряють, чи є користувач у `public.members`, чи він власник тощо.
- Паролі, сесії й акаунти зберігаються в схемі `neon_auth`, до якої застосунок не має прямого доступу.
- Щоб двічі не вводити пароль, сесія зберігається в cookie Neon Auth (`credentials: 'include'` у клієнті).
- Автооновлення даних — раз на 60 секунд і під час повернення на вкладку. Realtime-каналу немає; зміни з іншого пристрою можуть з’явитися із затримкою до хвилини.

## 10. Типові проблеми

| Симптом | Причина й рішення |
| --- | --- |
| Після входу `INVALID_ORIGIN` | Не доданий `Origin` сайту в **Auth → Configuration → Domains**. Додайте `https://oleksa1410.github.io` (і `http://localhost:5173`, якщо локально не працює). |
| «База даних ще не налаштована повністю» | Не виконано `neon/schema.sql` або не натиснуто **Refresh schema cache** у Data API. |
| `relation "public.members" does not exist` / `schema cache` | Те саме: виконайте SQL і оновіть кеш схеми. |
| «Невірний email або пароль» | Перевірте розкладку й пароль; якщо акаунт створювався з іншим email — введіть той email. |
| «Спочатку підтвердьте email» | У Neon Auth увімкнено обов’язкове підтвердження, а в застосунку немає екрана введення коду. Вимкніть **Verify at Sign-up** у налаштуваннях email/password. |
| Після реєстрації немає доступу | Акаунт створено, але людина не прийняла запрошення. Власник має створити запрошення й надіслати посилання. |
| Кнопка «Створити сімейний бюджет» не з’являється | Власник уже створений. Увійдіть акаунтом власника; якщо це неможливо — див. примітку про `delete from public.members;` у кроці 6. |
| GitHub Actions падає на `npm ci` | Немає `package-lock.json` у репозиторії або він не відповідає `package.json`. Виконайте `npm install` і закомітьте lock-файл. |
| Pages віддає 404 | Репозиторій приватний (потрібен публічний або платний план), не вибрано **Source: GitHub Actions** або workflow ще не завершився. |
| Invite-посилання відкриває `localhost`, а не сайт | Посилання створене локально. Створіть запрошення на опублікованому сайті. |

## 11. Корисні команди

```powershell
npm run dev
npm test
npm run build
npm run preview
```

Після зміни схеми в Neon завжди натискайте **Refresh schema cache** на сторінці Data API.

Документація Neon:

- [Managed Better Auth](https://neon.com/docs/auth/overview)
- [Neon Data API](https://neon.com/docs/data-api/get-started)
- [Trusted domains](https://neon.com/docs/auth/guides/configure-domains)
- [Email verification](https://neon.com/docs/auth/guides/email-verification)
